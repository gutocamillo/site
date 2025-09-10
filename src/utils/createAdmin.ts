import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { doc, setDoc, Timestamp } from 'firebase/firestore';
import { auth, db } from '../config/firebase';

export const createAdminUser = async (email: string, password: string, name: string) => {
  try {
    // Create user in Firebase Auth
    const { user } = await createUserWithEmailAndPassword(auth, email, password);
    
    // Update profile with display name
    await updateProfile(user, { displayName: name });
    
    // Create user document in Firestore with exact same structure as old database
    await setDoc(doc(db, 'users', user.uid), {
      uid: user.uid,
      email: user.email,
      displayName: name,
      phoneNumber: "(43) 99153-8121",
      role: 'admin',
      createdAt: new Date().toISOString(),
      createdBy: user.uid,
      requiresPasswordChange: false,
      twoFactorEnabled: true
    });

    return user;
  } catch (error: any) {
    console.error('Error creating admin:', error);
    throw error;
  }
};