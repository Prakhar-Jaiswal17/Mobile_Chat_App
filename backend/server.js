const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const WebSocket = require('ws');

const port = Number(process.env.PORT || 3001);
const dataPath = path.join(__dirname, 'data', 'messages.json');
const contactsPath = path.join(__dirname, 'data', 'contacts.json');
const userIdPattern = /^[a-z0-9._]{3,20}$/;
const clients = new Map();
let writeQueue = Promise.resolve();
let contactsWriteQueue = Promise.resolve();

async function readMessages() {
  try {
    const raw = await fs.readFile(dataPath, 'utf8');
    const messages = JSON.parse(raw);
    return Array.isArray(messages) ? messages : [];
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

async function readContacts() {
  try {
    const raw = await fs.readFile(contactsPath, 'utf8');
    const contacts = JSON.parse(raw);
    return contacts && typeof contacts === 'object' && !Array.isArray(contacts) ? contacts : {};
  } catch (error) {
    if (error.code === 'ENOENT') return {};
    throw error;
  }
}

function storeContactPair(sender, recipient) {
  const write = contactsWriteQueue.then(async () => {
    const contacts = await readContacts();
    const senderContact = { username: sender.username, name: sender.name, avatarColor: sender.avatarColor };
    const recipientContact = { username: recipient.username, name: recipient.name, avatarColor: recipient.avatarColor };
    const upsert = (owner, person) => {
      const list = Array.isArray(contacts[owner]) ? contacts[owner] : [];
      contacts[owner] = [...list.filter((item) => item.username !== person.username), person];
    };
    upsert(sender.username, recipientContact);
    upsert(recipient.username, senderContact);
    await fs.mkdir(path.dirname(contactsPath), { recursive: true });
    const temporaryPath = `${contactsPath}.tmp`;
    await fs.writeFile(temporaryPath, JSON.stringify(contacts, null, 2));
    await fs.rename(temporaryPath, contactsPath);
    return contacts;
  });
  contactsWriteQueue = write.catch(() => {});
  return write;
}

function appendMessage(message) {
  const write = writeQueue.then(async () => {
    const messages = await readMessages();
    messages.push(message);
    await fs.mkdir(path.dirname(dataPath), { recursive: true });
    const temporaryPath = `${dataPath}.tmp`;
    await fs.writeFile(temporaryPath, JSON.stringify(messages, null, 2));
    await fs.rename(temporaryPath, dataPath);
  });
  writeQueue = write.catch(() => {});
  return write;
}

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  });
  response.end(JSON.stringify(payload));
}

async function readBody(request) {
  let body = '';
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 16_384) throw new Error('Request body is too large.');
  }
  return JSON.parse(body || '{}');
}

function broadcast(userId, payload) {
  const userClients = clients.get(userId);
  if (!userClients) return;
  const event = JSON.stringify(payload);
  for (const socket of userClients) {
    if (socket.readyState === WebSocket.OPEN) socket.send(event);
  }
}

const server = http.createServer(async (request, response) => {
  if (request.method === 'OPTIONS') {
    sendJson(response, 204, {});
    return;
  }

  const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
  try {
    if (request.method === 'GET' && url.pathname === '/health') {
      sendJson(response, 200, { ok: true });
      return;
    }

    if (request.method === 'GET' && url.pathname === '/conversations') {
      const userId = (url.searchParams.get('userId') || '').toLowerCase();
      const withUserId = (url.searchParams.get('with') || '').toLowerCase();
      if (!userIdPattern.test(userId) || !userIdPattern.test(withUserId)) {
        sendJson(response, 400, { error: 'Valid userId and with values are required.' });
        return;
      }
      const messages = await readMessages();
      const conversation = messages.filter((message) => (
        (message.senderId === userId && message.recipientId === withUserId)
        || (message.senderId === withUserId && message.recipientId === userId)
      ));
      sendJson(response, 200, { messages: conversation });
      return;
    }

    if (request.method === 'POST' && url.pathname === '/webhooks/messages') {
      const body = await readBody(request);
      const senderId = typeof body.senderId === 'string' ? body.senderId.toLowerCase() : '';
      const recipientId = typeof body.recipientId === 'string' ? body.recipientId.toLowerCase() : '';
      const senderName = typeof body.senderName === 'string' ? body.senderName.trim().slice(0, 60) : '';
      const senderAvatarColor = typeof body.senderAvatarColor === 'string' && /^#[0-9a-f]{6}$/i.test(body.senderAvatarColor)
        ? body.senderAvatarColor
        : '#D9B8A8';
      const text = typeof body.text === 'string' ? body.text.trim() : '';
      if (!userIdPattern.test(senderId) || !userIdPattern.test(recipientId) || senderId === recipientId || !text || text.length > 4000) {
        sendJson(response, 400, { error: 'Provide different valid user IDs and a message up to 4000 characters.' });
        return;
      }
      const message = {
        id: randomUUID(),
        senderId,
        senderName,
        senderAvatarColor,
        recipientId,
        text,
        createdAt: new Date().toISOString(),
      };
      await appendMessage(message);
      broadcast(senderId, { type: 'message:new', message });
      broadcast(recipientId, { type: 'message:new', message });
      sendJson(response, 201, { message });
      return;
    }

    if (request.method === 'POST' && url.pathname === '/webhooks/contacts') {
      const body = await readBody(request);
      const senderId = typeof body.senderId === 'string' ? body.senderId.toLowerCase() : '';
      const recipientId = typeof body.recipientId === 'string' ? body.recipientId.toLowerCase() : '';
      const senderName = typeof body.senderName === 'string' ? body.senderName.trim().slice(0, 60) : '';
      const recipientName = typeof body.recipientName === 'string' ? body.recipientName.trim().slice(0, 60) : '';
      const validColor = (color) => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color) ? color : '#D9B8A8';
      if (!userIdPattern.test(senderId) || !userIdPattern.test(recipientId) || senderId === recipientId || !senderName || !recipientName) {
        sendJson(response, 400, { error: 'Provide two different valid usernames and display names.' });
        return;
      }
      const sender = { username: senderId, name: senderName, avatarColor: validColor(body.senderAvatarColor) };
      const recipient = { username: recipientId, name: recipientName, avatarColor: validColor(body.recipientAvatarColor) };
      const contacts = await storeContactPair(sender, recipient);
      broadcast(senderId, { type: 'contact:new', contact: recipient });
      broadcast(recipientId, { type: 'contact:new', contact: sender });
      sendJson(response, 200, { contacts: { sender: contacts[senderId], recipient: contacts[recipientId] } });
      return;
    }

    sendJson(response, 404, { error: 'Route not found.' });
  } catch (error) {
    const statusCode = error instanceof SyntaxError ? 400 : error.message === 'Request body is too large.' ? 413 : 500;
    sendJson(response, statusCode, { error: statusCode === 500 ? 'The chat server could not process the request.' : error.message });
  }
});

const webSocketServer = new WebSocket.Server({ noServer: true });
server.on('upgrade', (request, socket, head) => {
  const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
  const userId = (url.searchParams.get('userId') || '').toLowerCase();
  if (url.pathname !== '/realtime' || !userIdPattern.test(userId)) {
    socket.destroy();
    return;
  }
  webSocketServer.handleUpgrade(request, socket, head, (client) => {
    client.userId = userId;
    webSocketServer.emit('connection', client, request);
  });
});

webSocketServer.on('connection', (socket) => {
  const userId = socket.userId;
  if (!clients.has(userId)) clients.set(userId, new Set());
  clients.get(userId).add(socket);
  readContacts()
    .then((contacts) => {
      if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'contacts:snapshot', contacts: contacts[userId] || [] }));
    })
    .catch(() => {});
  socket.on('close', () => {
    const userClients = clients.get(userId);
    userClients?.delete(socket);
    if (userClients?.size === 0) clients.delete(userId);
  });
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Chat webhook and realtime server listening on port ${port}`);
});
