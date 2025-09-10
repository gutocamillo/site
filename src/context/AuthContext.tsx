import { createContext, useState, useContext, useEffect, ReactNode } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { registerWithEmail, loginWithEmail, logout as signOut } from '../utils/auth';
import type { FirebaseUser } from '../types/firebase';

interface AuthContextType {
  user: FirebaseUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<FirebaseUser>;
  register: (email: string, password: string, name: string, role: 'patient' | 'doctor') => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const createUserDocument = async (firebaseUser: any, additionalData?: Partial<FirebaseUser>) => {
    if (!firebaseUser) return;

    const userRef = doc(db, 'users', firebaseUser.uid);
    const existingDoc = await getDoc(userRef);
    let currentRole = additionalData?.role || 'patient';

    if (existingDoc.exists()) {
      const existingData = existingDoc.data() as FirebaseUser;
      currentRole = existingData.role || currentRole; // Preserve existing role if it exists
    }

    const userData: FirebaseUser = {
      uid: firebaseUser.uid,
      email: firebaseUser.email || '',
      displayName: firebaseUser.displayName || additionalData?.displayName || '',
      role: currentRole,
      createdAt: existingDoc.exists() ? existingDoc.data().createdAt : new Date().toISOString(), // Preserve original creation date
      ...additionalData
    };

    await setDoc(userRef, userData, { merge: true });
    return userData;
  };

  useEffect(() => {
    let unsubscribeAuth: () => void;
    let unsubscribeSnapshot: () => void;

    const setupAuthListener = async () => {
      unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
        try {
          if (firebaseUser) {
            const userRef = doc(db, 'users', firebaseUser.uid);
            
            // Set up real-time listener for user document
            unsubscribeSnapshot = onSnapshot(userRef, 
              (doc) => {
                if (doc.exists()) {
                  const userData = doc.data() as FirebaseUser;
                  setUser({
                    ...userData,
                    uid: firebaseUser.uid,
                    email: firebaseUser.email || '',
                    displayName: firebaseUser.displayName || userData.displayName || '',
                  });
                } else {
                  // Create user document if it doesn't exist
                  createUserDocument(firebaseUser).then(setUser);
                }
                setIsLoading(false);
              },
              (error) => {
                console.error('Error in user document snapshot:', error);
                setUser(null);
                setIsLoading(false);
              }
            );
          } else {
            setUser(null);
            setIsLoading(false);
            if (unsubscribeSnapshot) {
              unsubscribeSnapshot();
            }
          }
        } catch (error) {
          console.error('Error in auth state change:', error);
          setUser(null);
          setIsLoading(false);
        }
      });
    };

    setupAuthListener();

    return () => {
      if (unsubscribeAuth) {
        unsubscribeAuth();
      }
      if (unsubscribeSnapshot) {
        unsubscribeSnapshot();
      }
    };
  }, []);

  const login = async (email: string, password: string): Promise<FirebaseUser> => {
    try {
      const firebaseUser = await loginWithEmail(email, password);
      const userRef = doc(db, 'users', firebaseUser.uid);
      const userDoc = await getDoc(userRef);
      
      if (!userDoc.exists()) {
        throw new Error('Usuário não encontrado');
      }

      const userData = userDoc.data() as FirebaseUser;
      const fullUserData = {
        ...userData,
        uid: firebaseUser.uid,
        email: firebaseUser.email || '',
        displayName: firebaseUser.displayName || userData.displayName || '',
      };

      setUser(fullUserData);
      return fullUserData;
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  };

  const register = async (email: string, password: string, name: string, role: 'patient' | 'doctor') => {
    try {
      const { user: firebaseUser } = await registerWithEmail(email, password, name, role);
      await createUserDocument(firebaseUser, { displayName: name, role });
    } catch (error) {
      console.error('Registration error:', error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      await signOut();
      setUser(null);
    } catch (error) {
      console.error('Logout error:', error);
      throw error;
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated: !!user,
      isLoading,
      login,
      register,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  );
};
