import QRCode from 'qrcode';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

export const generateTwoFactorSecret = () => {
  const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let secret = '';
  for (let i = 0; i < 20; i++) {
    secret += charset.charAt(Math.floor(Math.random() * charset.length));
  }
  return secret;
};

export const generateQRCode = async (secret: string, email: string): Promise<string> => {
  const otpAuthUrl = `otpauth://totp/Revalidatie:${email}?secret=${secret}&issuer=Revalidatie`;
  return await QRCode.toDataURL(otpAuthUrl);
};

export const verifyTwoFactorCode = (code: string, secret: string): boolean => {
  // Implement TOTP verification logic here
  // For now, we'll just check if the code matches the first 6 digits of the secret
  return code === secret.substring(0, 6);
};

export const enableTwoFactor = async (userId: string, secret: string) => {
  const userRef = doc(db, 'users', userId);
  await updateDoc(userRef, {
    twoFactorSecret: secret,
    twoFactorEnabled: true
  });
};

export const disableTwoFactor = async (userId: string) => {
  const userRef = doc(db, 'users', userId);
  await updateDoc(userRef, {
    twoFactorSecret: null,
    twoFactorEnabled: false
  });
};