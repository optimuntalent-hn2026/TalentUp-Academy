import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  User as FirebaseUser,
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  sendEmailVerification,
  signOut,
} from 'firebase/auth';
import { auth, googleProvider, MASTER_ADMIN_EMAIL } from '../firebase';

interface FirebaseContextValue {
  firebaseUser: FirebaseUser | null;
  authReady: boolean;
  isSigningIn: boolean;
  isVerifiedAdminUser: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<FirebaseUser | null>;
    signInWithEmail: (
    email: string,
    password: string
  ) => Promise<FirebaseUser | null>;
  signOutFirebase: () => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<FirebaseUser | null> => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      return result.user;
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Se cerró la ventana de inicio de sesión con Google.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Tu navegador bloqueó la ventana emergente de Google. Por favor habilita las ventanas emergentes e intenta nuevamente.');
      } else {
        setAuthError(err?.message || 'No se pudo iniciar sesión con Google.');
      }
      return null;
    } finally {
      setIsSigningIn(false);
    }
  }, []);
  const signInWithEmail = useCallback(
    async (
      email: string,
      password: string
    ): Promise<FirebaseUser | null> => {
      setIsSigningIn(true);
      setAuthError(null);

      try {
        const result = await signInWithEmailAndPassword(
  auth,
  email.trim().toLowerCase(),
  password
);

// Actualizar el estado de verificación del usuario
await result.user.reload();

if (!result.user.emailVerified) {
  await sendEmailVerification(result.user);

  await signOut(auth);

  setAuthError(
    'Tu correo todavía no está verificado. Hemos enviado un enlace de verificación a tu correo electrónico.'
  );

  return null;
}

return result.user;

      } catch (error: any) {
        console.error(
          'Error de autenticación:',
          error.code
        );

        setAuthError(
          'No fue posible iniciar sesión. Verifica tus credenciales.'
        );

        return null;

      } finally {
        setIsSigningIn(false);
      }
    },
    []
  );
  const signOutFirebase = useCallback(async (): Promise<void> => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error('Error signing out of Firebase:', err);
    }
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const isVerifiedAdminUser = Boolean(
    firebaseUser &&
      firebaseUser.emailVerified &&
      firebaseUser.email?.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase()
  );

  return (
    <FirebaseContext.Provider
      value={{
        firebaseUser,
        authReady,
        isSigningIn,
        isVerifiedAdminUser,
        authError,
        clearAuthError,
        signInWithGoogle,
        signInWithEmail,
        signOutFirebase,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside a FirebaseProvider');
  }
  return ctx;
}
