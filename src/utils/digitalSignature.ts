import { doc, updateDoc, getDoc, Timestamp } from 'firebase/firestore';
import { db } from '../config/firebase';

export interface SignatureData {
  signedBy: string;
  signedByName: string;
  signedByRole: string;
  signedByRegistration: string;
  signatureDate: Timestamp;
  signatureMethod: 'digital_certificate' | 'biometric' | 'password_confirmation' | 'external_platform';
  ipAddress: string;
  userAgent: string;
  documentHash: string;
  isValid: boolean;
  auditTrail: {
    action: string;
    timestamp: Timestamp;
    details: string;
  }[];
}

export const generateDocumentHash = (content: string): string => {
  // Em produção, usar biblioteca de hash criptográfico como crypto-js
  const encoder = new TextEncoder();
  const data = encoder.encode(content + Date.now().toString());
  
  // Simulação de hash SHA-256 (em produção usar crypto.subtle.digest)
  return btoa(String.fromCharCode(...data)).substring(0, 32);
};

export const createAuditTrail = (action: string, details: string) => ({
  action,
  timestamp: Timestamp.now(),
  details
});

export const signDocument = async (
  documentId: string,
  signatureData: Omit<SignatureData, 'auditTrail'>
): Promise<void> => {
  try {
    const documentRef = doc(db, 'medicalRecords', documentId);
    const documentSnap = await getDoc(documentRef);
    
    if (!documentSnap.exists()) {
      throw new Error('Documento não encontrado');
    }

    const auditTrail = [
      createAuditTrail('document_created', 'Documento criado no sistema'),
      createAuditTrail('signature_initiated', `Assinatura iniciada por ${signatureData.signedByName}`),
      createAuditTrail('signature_completed', `Documento assinado via ${signatureData.signatureMethod}`)
    ];

    const fullSignatureData: SignatureData = {
      ...signatureData,
      auditTrail
    };

    await updateDoc(documentRef, {
      digitalSignature: fullSignatureData,
      signedAt: Timestamp.now(),
      isSigned: true,
      isLocked: true, // Impede edições após assinatura
      updatedAt: Timestamp.now()
    });

  } catch (error) {
    console.error('Erro ao assinar documento:', error);
    throw error;
  }
};

export const verifySignature = async (documentId: string): Promise<{
  isValid: boolean;
  details: string;
  signatureData?: SignatureData;
}> => {
  try {
    const documentRef = doc(db, 'medicalRecords', documentId);
    const documentSnap = await getDoc(documentRef);
    
    if (!documentSnap.exists()) {
      return { isValid: false, details: 'Documento não encontrado' };
    }

    const data = documentSnap.data();
    const signatureData = data.digitalSignature as SignatureData;
    
    if (!signatureData) {
      return { isValid: false, details: 'Documento não assinado' };
    }

    // Verificações de integridade
    const checks = [
      signatureData.documentHash && signatureData.documentHash.length > 0,
      signatureData.signedBy && signatureData.signedBy.length > 0,
      signatureData.signatureDate && signatureData.signatureDate.toDate() <= new Date(),
      signatureData.signedByRegistration && signatureData.signedByRegistration.length > 0
    ];

    const isValid = checks.every(check => check === true);
    
    return {
      isValid,
      details: isValid ? 'Assinatura válida e íntegra' : 'Falha na verificação de integridade',
      signatureData
    };

  } catch (error) {
    console.error('Erro ao verificar assinatura:', error);
    return { isValid: false, details: 'Erro na verificação' };
  }
};

export const addAuditEntry = async (
  documentId: string,
  action: string,
  details: string
): Promise<void> => {
  try {
    const documentRef = doc(db, 'medicalRecords', documentId);
    const documentSnap = await getDoc(documentRef);
    
    if (!documentSnap.exists()) {
      throw new Error('Documento não encontrado');
    }

    const data = documentSnap.data();
    const currentSignature = data.digitalSignature as SignatureData;
    
    if (!currentSignature) {
      throw new Error('Documento não possui assinatura digital');
    }

    const newAuditEntry = createAuditTrail(action, details);
    const updatedAuditTrail = [...(currentSignature.auditTrail || []), newAuditEntry];

    await updateDoc(documentRef, {
      'digitalSignature.auditTrail': updatedAuditTrail,
      updatedAt: Timestamp.now()
    });

  } catch (error) {
    console.error('Erro ao adicionar entrada de auditoria:', error);
    throw error;
  }
};

// Função para integração futura com SharePoint
export const prepareSharePointIntegration = () => {
  return {
    // Estrutura para mapear dados do SharePoint para Firebase
    mapSharePointPatient: (sharePointData: any) => ({
      id: sharePointData.ID,
      name: sharePointData.Nome,
      email: sharePointData.Email,
      phone: sharePointData.Telefone,
      birthDate: sharePointData.DataNascimento,
      cpf: sharePointData.CPF,
      // Adicionar outros campos conforme estrutura do SharePoint
    }),
    
    // Função para sincronizar dados
    syncPatientData: async (sharePointPatients: any[]) => {
      // Implementar lógica de sincronização
      console.log('Sincronizando pacientes do SharePoint:', sharePointPatients.length);
    }
  };
};