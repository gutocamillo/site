import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage, db } from '../../config/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { toast } from 'react-toastify';

const FirebaseDebugTest = () => {
  const [testResults, setTestResults] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { user } = useAuth();

  const addResult = (message: string) => {
    setTestResults(prev => [...prev, message]);
    console.log(message);
  };

  const runDebugTests = async () => {
    setIsLoading(true);
    setTestResults([]);

    try {
      // Test 1: Check user authentication
      addResult('=== TESTE 1: AUTENTICAÇÃO ===');
      if (!user) {
        addResult('❌ Usuário não autenticado');
        return;
      }
      addResult(`✅ Usuário autenticado: ${user.email}`);
      addResult(`✅ UID: ${user.uid}`);
      addResult(`✅ Role: ${user.role}`);
      addResult(`✅ Display Name: ${user.displayName}`);

      // Test 2: Check Firestore user document
      addResult('\n=== TESTE 2: DOCUMENTO DO USUÁRIO NO FIRESTORE ===');
      try {
        const userDocRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);
        
        if (userDoc.exists()) {
          const userData = userDoc.data();
          addResult('✅ Documento do usuário encontrado no Firestore');
          addResult(`✅ Role no Firestore: ${userData.role}`);
          addResult(`✅ Email no Firestore: ${userData.email}`);
          addResult(`✅ Display Name no Firestore: ${userData.displayName}`);
        } else {
          addResult('❌ Documento do usuário não encontrado no Firestore');
        }
      } catch (error: any) {
        addResult(`❌ Erro ao acessar documento do usuário: ${error.message}`);
      }

      // Test 3: Test Firebase Storage upload with minimal metadata
      addResult('\n=== TESTE 3: UPLOAD SIMPLES NO STORAGE ===');
      try {
        // Create a simple test file
        const testContent = 'Este é um arquivo de teste para verificar permissões do Firebase Storage';
        const testFile = new Blob([testContent], { type: 'text/plain' });
        const fileName = `debug-test-${Date.now()}.txt`;
        
        // Try upload to medical-records folder
        const storageRef = ref(storage, `medical-records/${fileName}`);
        
        addResult(`📤 Tentando upload para: medical-records/${fileName}`);
        
        const uploadResult = await uploadBytes(storageRef, testFile, {
          customMetadata: {
            uploadedBy: user.uid,
            uploadedByRole: user.role,
            uploadedByName: user.displayName || '',
            originalName: fileName
          }
        });
        
        addResult('✅ Upload realizado com sucesso!');
        
        // Get download URL
        const downloadURL = await getDownloadURL(uploadResult.ref);
        addResult(`✅ URL de download obtida: ${downloadURL.substring(0, 50)}...`);
        
      } catch (error: any) {
        addResult(`❌ Erro no upload: ${error.code} - ${error.message}`);
      }

      // Test 4: Test with different metadata combinations
      addResult('\n=== TESTE 4: UPLOAD COM METADADOS DIFERENTES ===');
      try {
        const testContent2 = 'Teste com metadados mínimos';
        const testFile2 = new Blob([testContent2], { type: 'text/plain' });
        const fileName2 = `debug-minimal-${Date.now()}.txt`;
        
        const storageRef2 = ref(storage, `medical-records/${fileName2}`);
        
        addResult(`📤 Tentando upload com metadados mínimos: medical-records/${fileName2}`);
        
        const uploadResult2 = await uploadBytes(storageRef2, testFile2);
        
        addResult('✅ Upload com metadados mínimos realizado com sucesso!');
        
      } catch (error: any) {
        addResult(`❌ Erro no upload com metadados mínimos: ${error.code} - ${error.message}`);
      }

    } catch (error: any) {
      addResult(`❌ Erro geral nos testes: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-lg">
      <h2 className="text-2xl font-bold mb-4">Firebase Debug Test</h2>
      
      <button
        onClick={runDebugTests}
        disabled={isLoading}
        className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50 mb-4"
      >
        {isLoading ? 'Executando testes...' : 'Executar Testes de Debug'}
      </button>

      {testResults.length > 0 && (
        <div className="bg-gray-100 p-4 rounded-lg">
          <h3 className="font-bold mb-2">Resultados dos Testes:</h3>
          <pre className="text-sm whitespace-pre-wrap font-mono">
            {testResults.join('\n')}
          </pre>
        </div>
      )}
    </div>
  );
};

export default FirebaseDebugTest;
