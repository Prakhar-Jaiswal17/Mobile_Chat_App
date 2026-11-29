import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';

function conversationId(uidA, uidB) {
  return [uidA, uidB].sort().join('__');
}

function toAppMessage(snapshot) {
  const data = snapshot.data();
  const createdAt = data.createdAt?.toDate?.() || new Date();
  return {
    id: snapshot.id,
    senderId: data.senderUsername,
    recipientId: data.recipientUsername,
    senderUid: data.senderUid,
    recipientUid: data.recipientUid,
    senderName: data.senderName,
    senderAvatarColor: data.senderAvatarColor,
    text: data.text,
    createdAt: createdAt.toISOString(),
  };
}

export async function findUserByUsername(username) {
  const cleanUsername = username.replace(/^@+/, '').trim().toLowerCase();
  const snapshot = await getDoc(doc(db, 'usernames', cleanUsername));
  if (!snapshot.exists()) throw new Error(`No ChatApp user was found for @${cleanUsername}.`);
  return snapshot.data();
}

export async function linkContact({ uid, username, name, avatarColor }) {
  const person = await findUserByUsername(username);
  if (person.uid === uid) throw new Error('You cannot add yourself as a contact.');
  const ownSnapshot = await getDoc(doc(db, 'users', uid));
  if (!ownSnapshot.exists()) throw new Error('Your account profile could not be found.');
  const ownProfile = ownSnapshot.data();
  const batch = writeBatch(db);
  batch.set(doc(db, 'users', uid, 'contacts', person.uid), {
    uid: person.uid,
    username: person.username,
    name: person.name,
    avatarColor: person.avatarColor || '#D9B8A8',
    addedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'users', person.uid, 'contacts', uid), {
    uid,
    username: ownProfile.username,
    name: ownProfile.name,
    avatarColor: ownProfile.avatarColor || '#D9B8A8',
    addedAt: serverTimestamp(),
  });
  await batch.commit();
  return { ...person, name: person.name || name, avatarColor: person.avatarColor || avatarColor };
}

export function subscribeToContacts(uid, onContacts, onError) {
  return onSnapshot(collection(db, 'users', uid, 'contacts'), (snapshot) => {
    onContacts(snapshot.docs.map((item) => ({ ...item.data(), id: `contact-${item.data().username}` })));
  }, onError);
}

export function subscribeToUserConversations(uid, onConversations, onError) {
  if (!uid) return () => {};
  return onSnapshot(query(collection(db, 'conversations'), where('memberUids', 'array-contains', uid)), (snapshot) => {
    onConversations(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })));
  }, onError);
}

export async function markConversationRead(uid, peerUid) {
  if (!uid || !peerUid) return;
  const conversationRef = doc(db, 'conversations', conversationId(uid, peerUid));
  const snapshot = await getDoc(conversationRef);
  if (!snapshot.exists()) return;
  await updateDoc(conversationRef, { [`unreadByUid.${uid}`]: 0 });
}

export async function fetchConversation(uid, peerUid) {
  if (!uid || !peerUid) return [];
  const path = collection(db, 'conversations', conversationId(uid, peerUid), 'messages');
  const snapshot = await getDocs(query(path, orderBy('createdAt', 'asc'), limit(300)));
  return snapshot.docs.map(toAppMessage);
}

export function subscribeToConversation(uid, peerUid, onMessage, onStatus) {
  if (!uid || !peerUid) return () => {};
  const path = collection(db, 'conversations', conversationId(uid, peerUid), 'messages');
  let isInitialSnapshot = true;
  return onSnapshot(query(path, orderBy('createdAt', 'asc'), limit(300)), (snapshot) => {
    onStatus?.('connected');
    if (isInitialSnapshot) {
      isInitialSnapshot = false;
      return;
    }
    snapshot.docChanges().forEach((change) => {
      if (change.type === 'added') onMessage({ type: 'message:new', message: toAppMessage(change.doc) });
    });
  }, () => onStatus?.('error'));
}

export async function sendWebhookMessage({ senderUid, recipientUid, senderUsername, recipientUsername, senderName, senderAvatarColor, text }) {
  if (!senderUid || !recipientUid || senderUid === recipientUid) throw new Error('Choose a valid contact to message.');
  const id = conversationId(senderUid, recipientUid);
  const conversationRef = doc(db, 'conversations', id);
  const members = [senderUid, recipientUid].sort();
  const message = {
    senderUid,
    recipientUid,
    senderUsername,
    recipientUsername,
    senderName,
    senderAvatarColor,
    text: text.trim().slice(0, 4000),
    createdAt: serverTimestamp(),
  };
  await setDoc(conversationRef, { memberUids: members }, { merge: true });
  const messageRef = doc(collection(conversationRef, 'messages'));
  await runTransaction(db, async (transaction) => {
    const conversation = await transaction.get(conversationRef);
    const data = conversation.exists() ? conversation.data() : {};
    const unreadByUid = { ...(data.unreadByUid || {}) };
    unreadByUid[recipientUid] = (Number(unreadByUid[recipientUid]) || 0) + 1;
    unreadByUid[senderUid] = Number(unreadByUid[senderUid]) || 0;
    transaction.set(conversationRef, {
      memberUids: members,
      updatedAt: serverTimestamp(),
      lastMessage: message.text,
      lastMessageAt: serverTimestamp(),
      lastMessageSenderUid: senderUid,
      unreadByUid,
    }, { merge: true });
    transaction.set(messageRef, message);
  });
  return toAppMessage({ id: messageRef.id, data: () => ({ ...message, createdAt: { toDate: () => new Date() } }) });
}

export async function savePushToken(uid, token) {
  const tokenId = encodeURIComponent(token);
  await setDoc(doc(db, 'users', uid, 'pushTokens', tokenId), { token, updatedAt: serverTimestamp() });
}

export async function removePushToken(uid, token) {
  await deleteDoc(doc(db, 'users', uid, 'pushTokens', encodeURIComponent(token)));
}
