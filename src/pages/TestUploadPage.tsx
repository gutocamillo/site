import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import FileUpload from '../components/common/FileUpload';
import FirebaseDebugTest from '../components/common/FirebaseDebugTest';

const TestUploadPage = () => {
  const [uploadedFiles, setUploadedFiles] = useState<Array<{url: string, name: string, metadata: any}>>([]);
  const { user, isAuthenticated, isLoading } = useAuth();

  const handleUploadComplete = (fileUrl: string, fileName: string, metadata: any) => {
    setUploadedFiles(prev => [...prev, { url: fileUrl, name: fileName, metadata }]);
    console.log('Upload completed:', { fileUrl, fileName, metadata });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow-lg">
          <h1 className="text-2xl font-bold text-center mb-4">Carregando...</h1>
          <p className="text-gray-600 text-center">Verificando autenticação...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow-lg">
          <h1 className="text-2xl font-bold text-center mb-4">Acesso Negado</h1>
          <p className="text-gray-600 text-center">Você precisa estar logado para acessar esta página.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <h1 className="text-3xl font-bold text-center mb-8">Teste de Upload de Arquivos</h1>
        
        {/* User Info */}
        <div className="bg-white p-6 rounded-lg shadow-lg mb-8">
          <h2 className="text-xl font-bold mb-4">Informações do Usuário</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <strong>Email:</strong> {user?.email}
            </div>
            <div>
              <strong>UID:</strong> {user?.uid}
            </div>
            <div>
              <strong>Nome:</strong> {user?.displayName}
            </div>
            <div>
              <strong>Role:</strong> {user?.role}
            </div>
          </div>
        </div>

        {/* Debug Tests */}
        <div className="mb-8">
          <FirebaseDebugTest />
        </div>

        {/* File Upload */}
        <div className="bg-white p-6 rounded-lg shadow-lg mb-8">
          <h2 className="text-xl font-bold mb-4">Upload de Arquivo para Medical Records</h2>
          <FileUpload
            onUploadComplete={handleUploadComplete}
            acceptedTypes=".pdf,.doc,.docx,.jpg,.jpeg,.png,.txt"
            maxSizeMB={10}
            folder="medical-records"
            metadata={{
              patientId: user?.uid,
              doctorId: user?.uid,
              uploadType: 'test'
            }}
          />
        </div>

        {/* Uploaded Files */}
        {uploadedFiles.length > 0 && (
          <div className="bg-white p-6 rounded-lg shadow-lg">
            <h2 className="text-xl font-bold mb-4">Arquivos Enviados</h2>
            <div className="space-y-4">
              {uploadedFiles.map((file, index) => (
                <div key={index} className="border p-4 rounded-lg">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-semibold">{file.name}</h3>
                      <p className="text-sm text-gray-600 break-all">{file.url}</p>
                    </div>
                    <a
                      href={file.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700"
                    >
                      Abrir
                    </a>
                  </div>
                  <details className="mt-2">
                    <summary className="cursor-pointer text-sm text-gray-600">Ver metadados</summary>
                    <pre className="text-xs bg-gray-100 p-2 rounded mt-2 overflow-auto">
                      {JSON.stringify(file.metadata, null, 2)}
                    </pre>
                  </details>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TestUploadPage;
