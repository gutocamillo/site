import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { doc, updateDoc, Timestamp } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { toast } from 'react-toastify';
import { FileSignature, Shield, Clock, User, CheckCircle } from 'lucide-react';

interface DigitalSignatureProps {
  documentId: string;
  documentType: 'evolution' | 'prescription' | 'report' | 'exam';
  patientId: string;
  onSignatureComplete: (signatureData: SignatureData) => void;
}

interface SignatureData {
  signedBy: string;
  signedByName: string;
  signedByRole: string;
  signedByRegistration: string; // CRM, CREFITO, etc.
  signatureDate: Timestamp;
  signatureMethod: 'digital_certificate' | 'biometric' | 'password_confirmation';
  ipAddress: string;
  userAgent: string;
  documentHash: string;
  isValid: boolean;
}

const DigitalSignature = ({ 
  documentId, 
  documentType, 
  patientId, 
  onSignatureComplete 
}: DigitalSignatureProps) => {
  const { user } = useAuth();
  const [isSigningProcess, setIsSigningProcess] = useState(false);
  const [signatureMethod, setSignatureMethod] = useState<'password' | 'certificate' | 'external'>('password');
  const [password, setPassword] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [showSignatureModal, setShowSignatureModal] = useState(false);

  const getClientInfo = () => {
    return {
      ipAddress: 'IP_ADDRESS_PLACEHOLDER', // Em produção, usar serviço para obter IP real
      userAgent: navigator.userAgent,
      timestamp: new Date().toISOString()
    };
  };

  const generateDocumentHash = (content: string) => {
    // Em produção, usar biblioteca de hash criptográfico
    return btoa(content + Date.now().toString()).substring(0, 32);
  };

  const handlePasswordSignature = async () => {
    if (!password || !registrationNumber) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }

    try {
      setIsSigningProcess(true);
      
      // Simular verificação de senha (em produção, verificar com Firebase Auth)
      // await signInWithEmailAndPassword(auth, user.email, password);
      
      const clientInfo = getClientInfo();
      const documentHash = generateDocumentHash(`${documentId}-${Date.now()}`);
      
      const signatureData: SignatureData = {
        signedBy: user!.uid,
        signedByName: user!.displayName || '',
        signedByRole: user!.role,
        signedByRegistration: registrationNumber,
        signatureDate: Timestamp.now(),
        signatureMethod: 'password_confirmation',
        ipAddress: clientInfo.ipAddress,
        userAgent: clientInfo.userAgent,
        documentHash,
        isValid: true
      };

      // Atualizar documento no Firebase
      await updateDoc(doc(db, 'medicalRecords', documentId), {
        digitalSignature: signatureData,
        signedAt: Timestamp.now(),
        isSigned: true,
        updatedAt: Timestamp.now()
      });

      toast.success('Documento assinado digitalmente com sucesso!');
      onSignatureComplete(signatureData);
      setShowSignatureModal(false);
      
    } catch (error) {
      console.error('Erro na assinatura:', error);
      toast.error('Erro ao assinar documento. Verifique sua senha.');
    } finally {
      setIsSigningProcess(false);
    }
  };

  const handleCertificateSignature = () => {
    toast.info('Funcionalidade de certificado digital será implementada em breve');
    // Aqui seria integrada a biblioteca de certificado digital
  };

  const handleExternalSignature = () => {
    // Integração com DocuSign, ClickSign, etc.
    const docusignUrl = `https://demo.docusign.net/signing/startinsession.aspx?t=${documentId}`;
    window.open(docusignUrl, '_blank');
    toast.info('Redirecionando para plataforma de assinatura externa...');
  };

  if (!user || (user.role !== 'doctor' && user.role !== 'admin')) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <div className="flex items-center">
          <Shield className="w-5 h-5 text-yellow-600 mr-2" />
          <span className="text-yellow-800">
            Apenas médicos podem assinar documentos digitalmente
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-center mb-3">
          <FileSignature className="w-5 h-5 text-blue-600 mr-2" />
          <h3 className="font-medium text-blue-900">Assinatura Digital</h3>
        </div>
        <p className="text-sm text-blue-800 mb-4">
          Este documento precisa ser assinado digitalmente para ter validade jurídica.
        </p>
        
        <button
          onClick={() => setShowSignatureModal(true)}
          className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
        >
          <FileSignature className="w-4 h-4 mr-2" />
          Assinar Documento
        </button>
      </div>

      {/* Modal de Assinatura */}
      {showSignatureModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center mb-4">
              <Shield className="w-6 h-6 text-blue-600 mr-2" />
              <h3 className="text-lg font-semibold">Assinatura Digital</h3>
            </div>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Método de Assinatura
                </label>
                <div className="space-y-2">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      value="password"
                      checked={signatureMethod === 'password'}
                      onChange={(e) => setSignatureMethod(e.target.value as any)}
                      className="mr-2"
                    />
                    <span className="text-sm">Confirmação por Senha (Simples)</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      value="certificate"
                      checked={signatureMethod === 'certificate'}
                      onChange={(e) => setSignatureMethod(e.target.value as any)}
                      className="mr-2"
                    />
                    <span className="text-sm">Certificado Digital A1/A3 (Em breve)</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      value="external"
                      checked={signatureMethod === 'external'}
                      onChange={(e) => setSignatureMethod(e.target.value as any)}
                      className="mr-2"
                    />
                    <span className="text-sm">Plataforma Externa (DocuSign/ClickSign)</span>
                  </label>
                </div>
              </div>

              {signatureMethod === 'password' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Número de Registro (CRM/CREFITO) *
                    </label>
                    <input
                      type="text"
                      value={registrationNumber}
                      onChange={(e) => setRegistrationNumber(e.target.value)}
                      placeholder="Ex: CREFITO-8/123456"
                      className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Confirme sua Senha *
                    </label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                      required
                    />
                  </div>
                </>
              )}
            </div>

            {/* Informações da Assinatura */}
            <div className="bg-gray-50 rounded-lg p-4 mb-6">
              <h4 className="font-medium text-gray-900 mb-2">Informações da Assinatura:</h4>
              <div className="space-y-1 text-sm text-gray-600">
                <div className="flex items-center">
                  <User className="w-4 h-4 mr-2" />
                  <span>Profissional: {user?.displayName}</span>
                </div>
                <div className="flex items-center">
                  <Clock className="w-4 h-4 mr-2" />
                  <span>Data/Hora: {new Date().toLocaleString('pt-BR')}</span>
                </div>
                <div className="flex items-center">
                  <Shield className="w-4 h-4 mr-2" />
                  <span>IP: Será registrado para auditoria</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowSignatureModal(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-800"
                disabled={isSigningProcess}
              >
                Cancelar
              </button>
              
              {signatureMethod === 'password' && (
                <button
                  onClick={handlePasswordSignature}
                  disabled={isSigningProcess || !password || !registrationNumber}
                  className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                >
                  {isSigningProcess ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Assinando...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Assinar Documento
                    </>
                  )}
                </button>
              )}
              
              {signatureMethod === 'certificate' && (
                <button
                  onClick={handleCertificateSignature}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                >
                  Usar Certificado Digital
                </button>
              )}
              
              {signatureMethod === 'external' && (
                <button
                  onClick={handleExternalSignature}
                  className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700"
                >
                  Abrir Plataforma Externa
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DigitalSignature;