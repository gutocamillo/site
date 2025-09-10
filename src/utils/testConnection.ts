import { collection, addDoc, getDocs, deleteDoc, Timestamp, getDoc, doc } from 'firebase/firestore';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { db, auth } from '../config/firebase';

export const testFirebaseConnection = async () => {
  const testCollection = collection(db, 'connection_test');
  let testDocId = '';

  try {
    // Test authentication
    console.log('🔑 Testing authentication...');
    const credentials = await signInWithEmailAndPassword(auth, 'admin@reva.com', 'admin123');
    const user = credentials.user;
    console.log('✅ Authentication successful');
    console.log('User ID:', user.uid);

    // Test user document read
    console.log('\n📄 Testing user document read...');
    const userDoc = await getDoc(doc(db, 'users', user.uid));
    if (userDoc.exists()) {
      console.log('✅ User document found');
      console.log('User data:', userDoc.data());
    } else {
      console.log('❌ User document not found');
    }

    // Test write
    console.log('\n✍️ Testing write operation...');
    const testData = {
      message: 'Test connection',
      timestamp: Timestamp.now()
    };
    
    const docRef = await addDoc(testCollection, testData);
    testDocId = docRef.id;
    console.log('✅ Write test successful');

    // Test read
    console.log('\n📖 Testing read operation...');
    const querySnapshot = await getDocs(testCollection);
    if (!querySnapshot.empty) {
      console.log('✅ Read test successful');
    }

    // Cleanup - remove test document
    if (testDocId) {
      await deleteDoc(docRef);
      console.log('✅ Delete test successful');
    }

    return {
      success: true,
      message: 'Firebase connection is working correctly'
    };
  } catch (error) {
    console.error('❌ Firebase connection test failed:', error);
    return {
      success: false,
      message: `Firebase connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
};