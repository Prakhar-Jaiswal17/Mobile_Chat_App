const serverUrl = (process.env.EXPO_PUBLIC_CHAT_SERVER_URL || '').replace(/\/$/, '');

export const isChatServerConfigured = Boolean(serverUrl);

export async function sendWebhookMessage({ senderId, recipientId, senderName, senderAvatarColor, text }) {
  if (!serverUrl) throw new Error('Set EXPO_PUBLIC_CHAT_SERVER_URL to connect to the chat server.');
  const response = await fetch(`${serverUrl}/webhooks/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ senderId, recipientId, senderName, senderAvatarColor, text }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Message could not be sent.');
  return result.message;
}

export async function linkContact({ senderId, senderName, senderAvatarColor, recipientId, recipientName, recipientAvatarColor }) {
  if (!serverUrl) throw new Error('Chat server is not configured. This contact is only saved on this device.');
  const response = await fetch(`${serverUrl}/webhooks/contacts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ senderId, senderName, senderAvatarColor, recipientId, recipientName, recipientAvatarColor }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Contact could not be synced.');
  return result.contacts;
}

export async function savePushToken(userId, token) {
  if (!serverUrl) throw new Error('Chat server is not configured.');
  const response = await fetch(`${serverUrl}/webhooks/push-tokens`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, token }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Push token could not be saved.');
}

export async function fetchConversation(userId, withUserId) {
  if (!serverUrl) return [];
  const query = new URLSearchParams({ userId, with: withUserId });
  const response = await fetch(`${serverUrl}/conversations?${query.toString()}`);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Messages could not be loaded.');
  return result.messages;
}

export function subscribeToMessages(userId, onMessage, onStatus) {
  if (!serverUrl) return () => {};
  const realtimeUrl = serverUrl.replace(/^http/, 'ws');
  let socket;
  let retryTimer;
  let stopped = false;
  let attempts = 0;
  const connect = () => {
    if (stopped) return;
    socket = new WebSocket(`${realtimeUrl}/realtime?userId=${encodeURIComponent(userId)}`);
    socket.onopen = () => {
      attempts = 0;
      onStatus?.('connected');
    };
    socket.onerror = () => onStatus?.('error');
    socket.onclose = () => {
      if (stopped) return;
      onStatus?.('disconnected');
      retryTimer = setTimeout(connect, Math.min(1000 * (2 ** attempts++), 15000));
    };
    socket.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload.type === 'message:new' && payload.message) onMessage(payload);
        if (payload.type === 'contact:new' && payload.contact) onMessage(payload);
        if (payload.type === 'contacts:snapshot' && Array.isArray(payload.contacts)) onMessage(payload);
      } catch {
        // Ignore malformed real-time events and keep the connection open.
      }
    };
  };
  connect();
  return () => {
    stopped = true;
    clearTimeout(retryTimer);
    socket?.close();
  };
}
