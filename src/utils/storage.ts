import { ref, getDownloadURL, uploadBytes } from 'firebase/storage';
import { storage } from '../config/firebase';

export const getStorageImageURL = async (path: string): Promise<string> => {
  try {
    const storageRef = ref(storage, path);
    const url = await getDownloadURL(storageRef);
    return url;
  } catch (error) {
    console.error('Error getting image URL:', error);
    throw error;
  }
};

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const uploadWithRetry = async (
  storageRef: any, 
  file: File, 
  options: any, 
  maxRetries = 3,
  baseDelay = 1000
): Promise<any> => {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await uploadBytes(storageRef, file, options);
    } catch (error) {
      if (attempt === maxRetries - 1) throw error;
      
      // Calculate exponential backoff delay
      const delay = baseDelay * Math.pow(2, attempt);
      console.log(`Upload attempt ${attempt + 1} failed, retrying in ${delay}ms...`);
      await sleep(delay);
    }
  }
};

export const uploadNewsImage = async (file: File): Promise<string> => {
  try {
    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024; // 5MB in bytes
    if (file.size > maxSize) {
      throw new Error('O arquivo é muito grande. O tamanho máximo permitido é 5MB.');
    }

    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      throw new Error('Tipo de arquivo inválido. Use apenas JPG, PNG ou WebP.');
    }

    // Create a unique filename using timestamp and original filename
    const timestamp = Date.now();
    const fileName = `${timestamp}-${file.name}`;
    
    // Create a reference to the file location in Firebase Storage
    const storageRef = ref(storage, `news/${fileName}`);
    
    // Upload the file with retry mechanism
    const snapshot = await uploadWithRetry(
      storageRef,
      file,
      {
        contentType: file.type,
        customMetadata: {
          originalName: file.name
        }
      }
    );
    
    // Get the download URL
    const url = await getDownloadURL(snapshot.ref);
    return url;
  } catch (error) {
    console.error('Error uploading image:', error);
    throw error;
  }
};

export const uploadCourseImage = async (file: File): Promise<string> => {
  try {
    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024; // 5MB in bytes
    if (file.size > maxSize) {
      throw new Error('O arquivo é muito grande. O tamanho máximo permitido é 5MB.');
    }

    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      throw new Error('Tipo de arquivo inválido. Use apenas JPG, PNG ou WebP.');
    }

    // Create a unique filename using timestamp and original filename
    const timestamp = Date.now();
    const fileName = `${timestamp}-${file.name}`;
    
    // Create a reference to the file location in Firebase Storage - courses folder
    const storageRef = ref(storage, `courses/${fileName}`);
    
    // Upload the file with retry mechanism
    const snapshot = await uploadWithRetry(
      storageRef,
      file,
      {
        contentType: file.type,
        customMetadata: {
          originalName: file.name
        }
      }
    );
    
    // Get the download URL
    const url = await getDownloadURL(snapshot.ref);
    return url;
  } catch (error) {
    console.error('Error uploading course image:', error);
    throw error;
  }
};