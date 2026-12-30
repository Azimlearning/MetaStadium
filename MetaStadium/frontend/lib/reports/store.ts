import { getApps, initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider, browserLocalPersistence, browserPopupRedirectResolver, connectAuthEmulator, initializeAuth,
  onAuthStateChanged, signInWithPopup, type Auth, type User,
} from 'firebase/auth';
import {
  collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore, limit, orderBy, query, runTransaction,
  serverTimestamp, setDoc, where, type Firestore,
} from 'firebase/firestore/lite';
import { firebaseConfig } from './config';
import { NO_REPORTS, aggregate, onePerPerson, type Aggregate, type ObstructionType } from './aggregate';

/**
 * Everything that talks to Firebase. Only ever loaded with `import()`, so
 * people who just look at seats never download it. What is allowed is decided
 * by firebase/firestore.rules, not here.
 */
export interface NewReport {
  venueId: string;
  blockId: string;
  rowStart: number;
  rowEnd: number;
  obstructionType: ObstructionType;
  /** Cell of a 3 by 3 grid over the seat view, left to right then down. */
  area: number;
  description: string;
}

export interface StoredReport extends NewReport {
  id: string;
}

export const DAILY_LIMIT = 5;
const DAY_MS = 86_400_000;

let services: { auth: Auth; db: Firestore } | null = null;

function connect() {
  if (services) return services;
  if (!firebaseConfig) throw new Error('Firebase is not configured');
  const app = getApps()[0] ?? initializeApp(firebaseConfig);
  const auth = initializeAuth(app, { persistence: browserLocalPersistence, popupRedirectResolver: browserPopupRedirectResolver });
  const db = getFirestore(app);
  if (process.env.NEXT_PUBLIC_FIREBASE_EMULATOR === '1') {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }
  services = { auth, db };
  return services;
}

export function watchUser(listener: (user: User | null) => void): () => void {
  return onAuthStateChanged(connect().auth, listener);
}

export async function signIn(): Promise<void> {
  await signInWithPopup(connect().auth, new GoogleAuthProvider());
}

export async function loadAggregates(venueId: string): Promise<Record<string, Aggregate>> {
  const found = await getDocs(query(collection(connect().db, 'block_aggregates'), where('venueId', '==', venueId)));
  return Object.fromEntries(found.docs.map((d) => [d.get('blockId') as string, { ...NO_REPORTS, ...(d.data() as Aggregate) }]));
}

export class DailyLimitError extends Error {}

/**
 * The document id carries the person, the day and a slot from 0 to 4. The
 * rules check it, which is what holds the limit without a server.
 */
export async function submitReport(report: NewReport): Promise<void> {
  const { auth, db } = connect();
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Not signed in');
  const day = Math.floor(Date.now() / DAY_MS);
  const reports = collection(db, 'obstruction_reports');
  const mine = await getDocs(query(reports, where('submittedBy', '==', uid), where('day', '==', day)));
  const used = new Set(mine.docs.map((d) => d.id));
  const slot = Array.from({ length: DAILY_LIMIT }, (_, i) => `${uid}_${day}_${i}`).find((id) => !used.has(id));
  if (!slot) throw new DailyLimitError();
  await setDoc(doc(reports, slot), {
    ...report, day, submittedBy: uid, moderationStatus: 'pending', submittedAt: serverTimestamp(),
  });
}

export async function isModerator(uid: string): Promise<boolean> {
  return (await getDoc(doc(connect().db, 'moderators', uid))).exists();
}

export async function loadPending(): Promise<StoredReport[]> {
  const found = await getDocs(query(
    collection(connect().db, 'obstruction_reports'),
    where('moderationStatus', '==', 'pending'), orderBy('submittedAt'), limit(50)
  ));
  return found.docs.map((d) => ({ ...(d.data() as NewReport), id: d.id }));
}

/**
 * Records the decision and the block's new public total together, or neither.
 * Reading the total inside the transaction is what makes two moderators safe:
 * if another approval lands first, this one starts again and counts it.
 */
export async function moderate(report: StoredReport, decision: 'approved' | 'rejected'): Promise<void> {
  const { db } = connect();
  const reports = collection(db, 'obstruction_reports');
  const total = doc(db, 'block_aggregates', `${report.venueId}_${report.blockId}`);
  await runTransaction(db, async (tx) => {
    const current = await tx.get(doc(reports, report.id));
    await tx.get(total);
    if (current.get('moderationStatus') !== 'pending') throw new Error('Already decided');
    if (decision === 'approved') {
      const approved = await getDocs(query(
        reports, where('venueId', '==', report.venueId), where('blockId', '==', report.blockId), where('moderationStatus', '==', 'approved')
      ));
      tx.set(total, {
        venueId: report.venueId, blockId: report.blockId, updatedAt: serverTimestamp(),
        ...aggregate(onePerPerson([...approved.docs, current].map((d) => ({
          person: d.get('submittedBy') as string, type: d.get('obstructionType') as ObstructionType,
        })))),
      });
    }
    tx.update(current.ref, { moderationStatus: decision });
  });
}
