import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getAuth, Auth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { 
  getFirestore, 
  Firestore, 
  collection, 
  doc, 
  setDoc, 
  getDocs, 
  deleteDoc 
} from 'firebase/firestore';
import { loadSettings } from './storage';
import { StudyDocument, DocumentChunk } from '../types';

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

export function initFirebase() {
  const settings = loadSettings();
  if (settings.firebaseConfig && settings.firebaseConfig.apiKey) {
    try {
      if (getApps().length === 0) {
        app = initializeApp(settings.firebaseConfig);
      } else {
        app = getApps()[0];
      }
      auth = getAuth(app);
      db = getFirestore(app);
      return { app, auth, db, configured: true };
    } catch (err) {
      console.warn('Firebase init error:', err);
      return { app: null, auth: null, db: null, configured: false };
    }
  }
  return { app: null, auth: null, db: null, configured: false };
}

export function isFirebaseConfigured(): boolean {
  const settings = loadSettings();
  return !!(settings.firebaseConfig && settings.firebaseConfig.apiKey);
}

export async function loginWithGoogle() {
  const { auth: currentAuth } = initFirebase();
  if (!currentAuth) throw new Error('Firebase is not configured. Please add your Firebase configuration in Settings.');
  const provider = new GoogleAuthProvider();
  return await signInWithPopup(currentAuth, provider);
}

export async function logoutUser() {
  const { auth: currentAuth } = initFirebase();
  if (currentAuth) {
    await signOut(currentAuth);
  }
}

/**
 * User-isolated Firestore document & vector chunk storage
 * Schema: users/{userId}/documents/{docId} and users/{userId}/documents/{docId}/chunks/{chunkId}
 */
export async function saveUserDocumentToFirebase(userId: string, studyDoc: StudyDocument): Promise<void> {
  const { db: firestore } = initFirebase();
  if (!firestore || !userId) return;

  try {
    const docRef = doc(firestore, 'users', userId, 'documents', studyDoc.id);
    const docData = { ...studyDoc, chunks: [] }; // Store metadata in document root
    await setDoc(docRef, docData);

    // Store chunks in subcollection
    if (studyDoc.chunks && studyDoc.chunks.length > 0) {
      for (const chunk of studyDoc.chunks) {
        const chunkRef = doc(firestore, 'users', userId, 'documents', studyDoc.id, 'chunks', chunk.id);
        await setDoc(chunkRef, chunk);
      }
    }
  } catch (err) {
    console.warn('[Firebase] Failed to save document to user scope in Firestore:', err);
  }
}

export async function deleteUserDocumentFromFirebase(userId: string, docId: string): Promise<void> {
  const { db: firestore } = initFirebase();
  if (!firestore || !userId) return;

  try {
    const docRef = doc(firestore, 'users', userId, 'documents', docId);
    await deleteDoc(docRef);
  } catch (err) {
    console.warn('[Firebase] Failed to delete document from Firestore:', err);
  }
}

export async function loadUserDocumentsFromFirebase(userId: string): Promise<StudyDocument[]> {
  const { db: firestore } = initFirebase();
  if (!firestore || !userId) return [];

  try {
    const docsCol = collection(firestore, 'users', userId, 'documents');
    const snap = await getDocs(docsCol);
    const docs: StudyDocument[] = [];

    for (const d of snap.docs) {
      const docData = d.data() as StudyDocument;
      // Load chunks
      const chunksCol = collection(firestore, 'users', userId, 'documents', docData.id, 'chunks');
      const chunkSnap = await getDocs(chunksCol);
      const chunks: DocumentChunk[] = [];
      chunkSnap.forEach(cd => chunks.push(cd.data() as DocumentChunk));
      docData.chunks = chunks;
      docs.push(docData);
    }

    return docs;
  } catch (err) {
    console.warn('[Firebase] Failed to load documents for user from Firestore:', err);
    return [];
  }
}
