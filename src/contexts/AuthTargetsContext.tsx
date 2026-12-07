import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import type { AIModel } from '../types/model';
import {
  buildTargetedModelPayload,
  getMissingRemoteTargetIds,
  LOCAL_TARGETS_STORAGE_KEY,
  sanitizeDisplayName,
  toggleTargetIdList,
} from '../utils/targets';

interface AuthTargetsContextValue {
  user: User | null;
  authReady: boolean;
  isSigningIn: boolean;
  authError: string | null;
  targetIds: number[];
  isTargeted: (modelId: number) => boolean;
  toggleTarget: (model: AIModel) => Promise<void>;
  clearTargets: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthTargetsContext = createContext<AuthTargetsContextValue | null>(null);

function readLocalTargetIds(): number[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_TARGETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((n): n is number => Number.isInteger(n) && n >= 1);
  } catch {
    return [];
  }
}

function writeLocalTargetIds(ids: number[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_TARGETS_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage quota errors
  }
}

interface AuthTargetsProviderProps {
  allModels: AIModel[];
  children: ReactNode;
}

export function AuthTargetsProvider({ allModels, children }: AuthTargetsProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [localTargetIds, setLocalTargetIds] = useState<number[]>(() => readLocalTargetIds());
  const [remoteTargetIds, setRemoteTargetIds] = useState<number[]>([]);
  const [profileReadyUid, setProfileReadyUid] = useState<string | null>(null);
  const [remoteLoadedUid, setRemoteLoadedUid] = useState<string | null>(null);
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  const localIdsRef = useRef(localTargetIds);
  localIdsRef.current = localTargetIds;

  const mergedForUidRef = useRef<string | null>(null);

  const modelById = useMemo(
    () => new Map<number, AIModel>(allModels.map((m) => [m.id, m])),
    [allModels]
  );

  // Surface Firestore permission/runtime errors cleanly inside React ErrorBoundary
  if (asyncError) {
    throw asyncError;
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setProfileReadyUid(null);
        setRemoteLoadedUid(null);
        setRemoteTargetIds([]);
        mergedForUidRef.current = null;
      }
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid ?? null;
  const emailVerified = Boolean(user?.emailVerified);

  // Step 1 on sign-in: ensure parent /users/{uid} gate document exists
  useEffect(() => {
    if (!authReady || !uid || !emailVerified) return;

    let cancelled = false;
    const profilePath = `users/${uid}`;

    async function ensureUserProfile() {
      const userRef = doc(db, 'users', uid as string);
      let snap;
      try {
        snap = await getDoc(userRef);
      } catch (error) {
        if (!cancelled) {
          try {
            handleFirestoreError(error, OperationType.GET, profilePath);
          } catch (wrapped) {
            setAsyncError(wrapped as Error);
          }
        }
        return;
      }

      if (cancelled) return;

      if (!snap.exists()) {
        try {
          await setDoc(userRef, {
            uid,
            displayName: sanitizeDisplayName(user?.displayName, user?.email),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          if (!cancelled) {
            try {
              handleFirestoreError(error, OperationType.CREATE, profilePath);
            } catch (wrapped) {
              setAsyncError(wrapped as Error);
            }
          }
          return;
        }
      }

      if (!cancelled) {
        setProfileReadyUid(uid);
      }
    }

    void ensureUserProfile();

    return () => {
      cancelled = true;
    };
  }, [authReady, uid, emailVerified, user?.displayName, user?.email]);

  // Step 2 on sign-in: subscribe to user's /users/{uid}/targets subcollection
  useEffect(() => {
    if (!authReady || !uid || !emailVerified || profileReadyUid !== uid) return;

    const targetsPath = `users/${uid}/targets`;
    const targetsQuery = query(
      collection(db, 'users', uid, 'targets'),
      where('ownerId', '==', uid),
      limit(200)
    );

    const unsubscribe = onSnapshot(
      targetsQuery,
      (snapshot) => {
        const docs = snapshot.docs
          .map((docSnap) => {
            const data = docSnap.data() as {
              modelId?: number;
              createdAt?: Timestamp | null;
            };
            const millis = data.createdAt?.toMillis ? data.createdAt.toMillis() : 0;
            return {
              modelId: Number(data.modelId ?? docSnap.id),
              millis,
            };
          })
          .filter((item) => Number.isInteger(item.modelId) && item.modelId >= 1)
          .sort((a, b) => b.millis - a.millis || a.modelId - b.modelId);

        setRemoteTargetIds(docs.map((item) => item.modelId));
        setRemoteLoadedUid(uid);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, targetsPath);
        } catch (wrapped) {
          setAsyncError(wrapped as Error);
        }
      }
    );

    return unsubscribe;
  }, [authReady, uid, emailVerified, profileReadyUid]);

  // Step 3: one-time merge of local anonymous targets into newly authenticated user account
  useEffect(() => {
    if (!uid || !emailVerified || profileReadyUid !== uid || remoteLoadedUid !== uid) {
      return;
    }
    if (mergedForUidRef.current === uid) return;
    mergedForUidRef.current = uid;

    const missingIds = getMissingRemoteTargetIds(localIdsRef.current, remoteTargetIds).slice(0, 50);
    if (missingIds.length === 0) return;

    const targetsPath = `users/${uid}/targets`;

    async function syncMissingTargets() {
      const batch = writeBatch(db);
      let count = 0;

      for (const modelId of missingIds) {
        const model = modelById.get(modelId);
        if (!model) continue;
        const payload = buildTargetedModelPayload(uid as string, model);
        const targetRef = doc(db, 'users', uid as string, 'targets', String(model.id));
        batch.set(targetRef, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        count += 1;
      }

      if (count === 0) return;

      try {
        await batch.commit();
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.WRITE, targetsPath);
        } catch (wrapped) {
          setAsyncError(wrapped as Error);
        }
      }
    }

    void syncMissingTargets();
  }, [uid, emailVerified, profileReadyUid, remoteLoadedUid, remoteTargetIds, modelById]);

  const activeCloudMode = Boolean(uid && emailVerified && profileReadyUid === uid);
  const targetIds = activeCloudMode ? remoteTargetIds : localTargetIds;

  const targetIdSet = useMemo(() => new Set(targetIds), [targetIds]);

  const isTargeted = useCallback(
    (modelId: number) => targetIdSet.has(modelId),
    [targetIdSet]
  );

  const toggleTarget = useCallback(
    async (model: AIModel) => {
      if (uid && emailVerified && profileReadyUid === uid) {
        const docPath = `users/${uid}/targets/${model.id}`;
        const targetRef = doc(db, 'users', uid, 'targets', String(model.id));
        const currentlyTargeted = remoteTargetIds.includes(model.id);

        if (currentlyTargeted) {
          try {
            await deleteDoc(targetRef);
          } catch (error) {
            handleFirestoreError(error, OperationType.DELETE, docPath);
          }
        } else {
          const payload = buildTargetedModelPayload(uid, model);
          try {
            await setDoc(targetRef, {
              ...payload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (error) {
            handleFirestoreError(error, OperationType.CREATE, docPath);
          }
        }
        return;
      }

      setLocalTargetIds((prev) => {
        const next = toggleTargetIdList(prev, model.id);
        writeLocalTargetIds(next);
        return next;
      });
    },
    [uid, emailVerified, profileReadyUid, remoteTargetIds]
  );

  const clearTargets = useCallback(async () => {
    if (uid && emailVerified && profileReadyUid === uid) {
      if (remoteTargetIds.length === 0) return;
      const targetsPath = `users/${uid}/targets`;
      const batch = writeBatch(db);
      for (const id of remoteTargetIds) {
        batch.delete(doc(db, 'users', uid, 'targets', String(id)));
      }
      try {
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, targetsPath);
      }
      return;
    }

    setLocalTargetIds([]);
    writeLocalTargetIds([]);
  }, [uid, emailVerified, profileReadyUid, remoteTargetIds]);

  const signInWithGoogle = useCallback(async () => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      if (!credential.user.emailVerified) {
        setAuthError('A verified email address is required to sync your targeted models.');
      }
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Sign-in was cancelled before completing.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Your browser blocked the sign-in popup. Please allow popups for this site.');
      } else {
        setAuthError(
          error instanceof Error ? error.message : 'Unable to sign in with Google right now.'
        );
      }
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const value = useMemo<AuthTargetsContextValue>(
    () => ({
      user,
      authReady,
      isSigningIn,
      authError,
      targetIds,
      isTargeted,
      toggleTarget,
      clearTargets,
      signInWithGoogle,
      signOutUser,
      clearAuthError,
    }),
    [
      user,
      authReady,
      isSigningIn,
      authError,
      targetIds,
      isTargeted,
      toggleTarget,
      clearTargets,
      signInWithGoogle,
      signOutUser,
      clearAuthError,
    ]
  );

  return <AuthTargetsContext.Provider value={value}>{children}</AuthTargetsContext.Provider>;
}

export function useAuthTargets(): AuthTargetsContextValue {
  const ctx = useContext(AuthTargetsContext);
  if (!ctx) {
    throw new Error('useAuthTargets must be used inside AuthTargetsProvider');
  }
  return ctx;
}
