import { initializeApp } from 'firebase/app';
import { GoogleAuthProvider, getAuth } from 'firebase/auth';
import {
  deleteDoc,
  doc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const OWNER_EMAIL = 'allisonic19@gmail.com';
export const DEFAULT_LETTER_ID = 'aton-alieya-11m-9f4k2x8q7m3p';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

function makeReplyId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `rep_${Date.now()}_${rand}`;
}

export function sanitizeLetterId(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '');
  if (cleaned.length >= 8 && cleaned.length <= 64) return cleaned;
  return DEFAULT_LETTER_ID;
}

export interface ReplyRecord {
  id: string;
  letterId: string;
  senderName: string;
  message: string;
  isRead: boolean;
  createdAtMs: number;
}

export async function submitReply(
  rawLetterId: string,
  rawSenderName: string,
  rawMessage: string,
): Promise<{ id: string; senderName: string; message: string }> {
  const letterId = sanitizeLetterId(rawLetterId);
  const senderName = rawSenderName.trim().slice(0, 80);
  const message = rawMessage.trim().slice(0, 1500);

  if (!senderName) {
    throw new Error('Please enter your name.');
  }
  if (!message) {
    throw new Error('Please write a short message first.');
  }

  const replyId = makeReplyId();
  const path = `letters/${letterId}/replies/${replyId}`;

  try {
    await setDoc(doc(db, 'letters', letterId, 'replies', replyId), {
      letterId,
      senderName,
      message,
      isRead: false,
      createdAt: serverTimestamp(),
    });
    return { id: replyId, senderName, message };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function setReplyReadStatus(
  rawLetterId: string,
  replyId: string,
  isRead: boolean,
): Promise<void> {
  const letterId = sanitizeLetterId(rawLetterId);
  const path = `letters/${letterId}/replies/${replyId}`;
  try {
    await updateDoc(doc(db, 'letters', letterId, 'replies', replyId), {
      isRead,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteReply(
  rawLetterId: string,
  replyId: string,
): Promise<void> {
  const letterId = sanitizeLetterId(rawLetterId);
  const path = `letters/${letterId}/replies/${replyId}`;
  try {
    await deleteDoc(doc(db, 'letters', letterId, 'replies', replyId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
