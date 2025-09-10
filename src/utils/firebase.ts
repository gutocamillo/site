import { 
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  User as FirebaseUser
} from 'firebase/auth';
import { auth, db, storage } from '../config/firebase';
import { 
  doc, 
  setDoc, 
  updateDoc, 
  getDoc, 
  Timestamp, 
  collection, 
  addDoc, 
  query, 
  where, 
  getDocs, 
  deleteDoc,
  writeBatch 
} from 'firebase/firestore';
import { ref, deleteObject } from 'firebase/storage';

export const updateUser = async (userId: string, userData: Partial<FirebaseUser>) => {
  try {
    const userRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userRef);
    
    if (!userDoc.exists()) {
      throw new Error('User not found');
    }

    // Get all medical records for this user
    const medicalRecordsRef = collection(db, 'medicalRecords');
    const q = query(
      medicalRecordsRef,
      where('patientId', '==', userId)
    );
    const medicalRecords = await getDocs(q);

    // Create a new batch
    const batch = writeBatch(db);

    // Update user document
    batch.update(userRef, {
      ...userData,
      updatedAt: Timestamp.now()
    });

    // Update all medical records with new patient name if displayName is being updated
    if (userData.displayName) {
      medicalRecords.docs.forEach(doc => {
        batch.update(doc.ref, {
          patientName: userData.displayName
        });
      });
    }

    // Commit all updates
    await batch.commit();
  } catch (error) {
    console.error('Error updating user:', error);
    throw error;
  }
};

export const getAllUsers = async () => {
  try {
    const usersRef = collection(db, 'users');
    const querySnapshot = await getDocs(usersRef);
    return querySnapshot.docs.map(doc => ({ ...doc.data(), uid: doc.id })) as FirebaseUser[];
  } catch (error) {
    console.error('Error fetching users:', error);
    throw error;
  }
};

interface MedicalRecordAttachment {
  name: string;
  url: string;
  type: string;
}

interface MedicalRecordData {
  patientId: string;
  doctorId: string;
  patientName: string;
  doctorName: string;
  type: 'exam' | 'prescription' | 'report';
  date: Date;
  title: string;
  description: string;
  attachments: MedicalRecordAttachment[];
}

export const deleteMedicalRecord = async (recordId: string): Promise<void> => {
  try {
    const recordRef = doc(db, 'medicalRecords', recordId);
    const recordDoc = await getDoc(recordRef);
    
    if (!recordDoc.exists()) {
      throw new Error('Record not found');
    }

    const data = recordDoc.data();
    
    if (data.attachments && data.attachments.length > 0) {
      for (const attachment of data.attachments) {
        const fileUrl = new URL(attachment.url);
        const filePath = decodeURIComponent(fileUrl.pathname.split('/o/')[1].split('?')[0]);
        const fileRef = ref(storage, filePath);
        
        try {
          await deleteObject(fileRef);
        } catch (error) {
          console.error('Error deleting file from storage:', error);
        }
      }
    }

    await deleteDoc(recordRef);
  } catch (error) {
    console.error('Error deleting medical record:', error);
    throw error;
  }
};

export const getMedicalRecords = async (userId: string, userRole: string) => {
  try {
    const medicalRecordsRef = collection(db, 'medicalRecords');
    let q;

    if (userRole === 'patient') {
      q = query(medicalRecordsRef, where('patientId', '==', userId));
    } else if (userRole === 'doctor') {
      q = query(medicalRecordsRef, where('doctorId', '==', userId));
    } else if (userRole === 'admin') {
      q = query(medicalRecordsRef);
    } else {
      return [];
    }

    const querySnapshot = await getDocs(q);
    const records = querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        name: data.title || 'Untitled Document',
        url: data.attachments?.[0]?.url || '',
        uploadDate: data.createdAt?.toDate() || new Date(),
        patientId: data.patientId,
        doctorId: data.doctorId,
        patientName: data.patientName || 'Unknown Patient',
        doctorName: data.doctorName || 'Unknown Doctor',
        metadata: {
          type: data.type,
          description: data.description
        }
      };
    });

    return records;
  } catch (error) {
    console.error('Error fetching medical records:', error);
    throw error;
  }
};

export const createMedicalRecord = async (medicalRecordData: MedicalRecordData): Promise<void> => {
  try {
    // Get the latest user data to ensure we have the current name
    const userRef = doc(db, 'users', medicalRecordData.patientId);
    const userDoc = await getDoc(userRef);
    
    if (userDoc.exists()) {
      const userData = userDoc.data();
      medicalRecordData.patientName = userData.displayName || medicalRecordData.patientName;
    }

    const medicalRecordsRef = collection(db, 'medicalRecords');
    await addDoc(medicalRecordsRef, {
      ...medicalRecordData,
      date: Timestamp.fromDate(medicalRecordData.date),
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    });
  } catch (error) {
    console.error('Error creating medical record:', error);
    throw error;
  }
};

export const registerWithEmail = async (
  email: string,
  password: string,
  name: string,
  role: 'patient' | 'doctor'
): Promise<FirebaseUser> => {
  try {
    const { user } = await createUserWithEmailAndPassword(auth, email, password);
    
    await updateProfile(user, { displayName: name });
    
    await setDoc(doc(db, 'users', user.uid), {
      uid: user.uid,
      email: user.email,
      displayName: name,
      role,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    });

    return user;
  } catch (error: any) {
    if (error.code === 'auth/email-already-in-use') {
      throw new Error('Este email já está em uso');
    }
    throw error;
  }
};

export const loginWithEmail = async (
  email: string,
  password: string
): Promise<FirebaseUser> => {
  try {
    const { user } = await signInWithEmailAndPassword(auth, email, password);
    return user;
  } catch (error: any) {
    if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
      throw new Error('Email ou senha incorretos');
    }
    throw error;
  }
};

export const logout = async (): Promise<void> => {
  await signOut(auth);
};

export const resetPassword = async (email: string): Promise<void> => {
  try {
    await sendPasswordResetEmail(auth, email);
  } catch (error: any) {
    if (error.code === 'auth/user-not-found') {
      throw new Error('Não existe uma conta com este email');
    }
    throw error;
  }
};

export const updateUserRole = async (userId: string, newRole: 'patient' | 'doctor' | 'admin'): Promise<void> => {
  try {
    const userRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userRef);
    
    if (!userDoc.exists()) {
      throw new Error('Usuário não encontrado');
    }
    
    await updateDoc(userRef, {
      role: newRole,
      updatedAt: Timestamp.now()
    });
  } catch (error) {
    console.error('Error updating user role:', error);
    throw error;
  }
};