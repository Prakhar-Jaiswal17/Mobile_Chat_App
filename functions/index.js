const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const logger = require('firebase-functions/logger');

initializeApp();
const db = getFirestore();

exports.notifyChatRecipient = onDocumentCreated(
  { document: 'conversations/{conversationId}/messages/{messageId}', region: 'us-central1' },
  async (event) => {
    const message = event.data?.data();
    if (!message?.recipientUid || !message?.senderUid) return;

    const [recipientTokens, senderSnapshot] = await Promise.all([
      db.collection('users').doc(message.recipientUid).collection('pushTokens').get(),
      db.collection('users').doc(message.senderUid).get(),
    ]);
    if (recipientTokens.empty) return;

    const sender = senderSnapshot.data() || {};
    const title = message.senderName || sender.name || message.senderUsername || 'New message';
    const payloads = recipientTokens.docs.map((tokenDoc) => ({
      to: tokenDoc.data().token,
      sound: 'default',
      priority: 'high',
      channelId: 'chat-messages',
      title,
      body: String(message.text || '').slice(0, 180),
      data: {
        type: 'chat-message',
        chatUid: message.senderUid,
        chatUsername: message.senderUsername || sender.username || '',
        chatName: title,
        avatarColor: message.senderAvatarColor || sender.avatarColor || '#D9B8A8',
        messageId: event.params.messageId,
      },
    }));

    try {
      const response = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(payloads),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(`Expo Push Service returned ${response.status}.`);
      const tickets = Array.isArray(result.data) ? result.data : [result.data];
      await Promise.all(tickets.flatMap((ticket, index) => (
        ticket?.status === 'error' && ticket.details?.error === 'DeviceNotRegistered'
          ? [recipientTokens.docs[index].ref.delete()]
          : []
      )));
    } catch (error) {
      logger.error('Could not deliver push notifications for this message.', error);
    }
  },
);
