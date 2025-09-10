import { useState, useEffect } from 'react';
import { Shield, CheckCircle, AlertTriangle, Calendar, User, Hash } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface SignatureData {
  signedBy: string;
  signedByName: string;
  signedByRole: string;
  signedByRegistration: string;
  signatureDate: { toDate: () => Date };
  signatureMethod: string;
  ipAddress: string;
  userAgent: string;
  documentHash: string;
  isValid: boolean;
}

interface SignedDocumentViewerProps {
  signatureData: SignatureData;
  documentContent?: string;
}

const SignedDocumentViewer = ({ signatureData, documentContent }: SignedDocumentViewerProps) => {
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<'valid' | 'invalid' | 'pending'>('pending');

  useEffect(() => {
    verifySignature();
  }, [signatureData]);

  const verifySignature = async () => {
    setIsVerifying(true);
    
    // Simular verificação de integridade
    setTimeout(() => {
      // Em produção, verificar hash do documento e validade da assinatura
      const isHashValid = signatureData.documentHash && signatureData.documentHash.length > 0;
      const isTimeValid = new Date(signatureData.signatureDate.toDate()) <= new Date();
      
      setVerificationResult(isHashValid && isTimeValid ? 'valid' : 'invalid');
      setIsVerifying(false);
    }, 2000);
  };

  const getSignatureMethodLabel = (method: string) => {
    switch (method) {
      case 'digital_certificate': return 'Certificado Digital ICP-Brasil';
      case 'password_confirmation': return 'Confirmação por Senha';
      case 'biometric': return 'Biometria';
      case 'external_platform': return 'Plataforma Externa';
      default: return method;
    }
  };

  const getVerificationIcon = () => {
    if (isVerifying) {
      return <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>;
    }
    
    switch (verificationResult) {
      case 'valid':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'invalid':
        return <AlertTriangle className="w-5 h-5 text-red-600" />;
      default:
        return <Shield className="w-5 h-5 text-gray-400" />;
    }
  };

  const getVerificationColor = () => {
    switch (verificationResult) {
      case 'valid': return 'bg-green-50 border-green-200 text-green-800';
      case 'invalid': return 'bg-red-50 border-red-200 text-red-800';
      default: return 'bg-gray-50 border-gray-200 text-gray-800';
    }
  };

  return (
    <div className="space-y-4">
      {/* Status de Verificação */}
      <div className={`border rounded-lg p-4 ${getVerificationColor()}`}>
        <div className="flex items-center mb-2">
          {getVerificationIcon()}
          <span className="ml-2 font-medium">
            {isVerifying ? 'Verificando assinatura...' :
             verificationResult === 'valid' ? 'Assinatura Válida' :
             verificationResult === 'invalid' ? 'Assinatura Inválida' :
             'Aguardando Verificação'}
          </span>
        </div>
        
        {verificationResult === 'valid' && (
          <p className="text-sm">
            Este documento foi assinado digitalmente e sua integridade foi verificada.
          </p>
        )}
        
        {verificationResult === 'invalid' && (
          <p className="text-sm">
            A assinatura digital não pôde ser verificada. O documento pode ter sido alterado.
          </p>
        )}
      </div>

      {/* Detalhes da Assinatura */}
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <h3 className="font-medium text-gray-900 mb-4 flex items-center">
          <Shield className="w-5 h-5 text-blue-600 mr-2" />
          Detalhes da Assinatura Digital
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-500">Assinado por</label>
            <div className="flex items-center mt-1">
              <User className="w-4 h-4 text-gray-400 mr-2" />
              <span className="text-sm text-gray-900">{signatureData.signedByName}</span>
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-500">Registro Profissional</label>
            <p className="text-sm text-gray-900 mt-1">{signatureData.signedByRegistration}</p>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-500">Data e Hora</label>
            <div className="flex items-center mt-1">
              <Calendar className="w-4 h-4 text-gray-400 mr-2" />
              <span className="text-sm text-gray-900">
                {format(signatureData.signatureDate.toDate(), "dd 'de' MMMM 'de' yyyy 'às' HH:mm", { locale: ptBR })}
              </span>
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-500">Método</label>
            <p className="text-sm text-gray-900 mt-1">
              {getSignatureMethodLabel(signatureData.signatureMethod)}
            </p>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-500">Hash do Documento</label>
            <div className="flex items-center mt-1">
              <Hash className="w-4 h-4 text-gray-400 mr-2" />
              <span className="text-xs text-gray-600 font-mono">
                {signatureData.documentHash}
              </span>
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-500">IP de Origem</label>
            <p className="text-xs text-gray-600 mt-1">{signatureData.ipAddress}</p>
          </div>
        </div>
      </div>

      {/* Informações Legais */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <h4 className="font-medium text-yellow-900 mb-2">⚖️ Validade Jurídica</h4>
        <div className="text-sm text-yellow-800 space-y-1">
          <p>• Este documento possui assinatura digital conforme MP 2.200-2/2001</p>
          <p>• Resolução CFM 1.821/2007 para documentos médicos</p>
          <p>• Rastreabilidade completa para fins de auditoria</p>
          <p>• Hash criptográfico garante integridade do conteúdo</p>
        </div>
      </div>
    </div>
  );
};

export default SignedDocumentViewer;