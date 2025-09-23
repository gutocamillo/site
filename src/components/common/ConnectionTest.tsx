import { useState } from 'react';
<<<<<<< HEAD
import { testFirebaseConnection } from '../../utils/testConnection';

const ConnectionTest = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  const handleTest = async () => {
    setIsLoading(true);
    try {
      const testResult = await testFirebaseConnection();
      setResult(testResult);
    } catch (error) {
      setResult({
        success: false,
        message: 'Erro ao testar conexão'
      });
=======
import { collection, addDoc, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { toast } from 'react-toastify';
import { Wifi, WifiOff } from 'lucide-react';

const ConnectionTest = () => {
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const testConnection = async () => {
    setIsLoading(true);
    try {
      // Teste de escrita: Adicionar um documento temporário
      const testCollection = collection(db, 'connection_test');
      const docRef = await addDoc(testCollection, {
        timestamp: new Date().toISOString(),
        testMessage: 'Firebase connection test'
      });

      // Teste de leitura: Tentar buscar documentos
      await getDocs(testCollection);

      // Teste de exclusão: Remover o documento temporário
      await deleteDoc(doc(db, 'connection_test', docRef.id));

      setIsConnected(true);
      toast.success('Conexão Firebase estabelecida com sucesso!');
    } catch (error) {
      console.error('Erro ao testar conexão Firebase:', error);
      setIsConnected(false);
      toast.error('Falha na conexão Firebase. Verifique suas configurações.');
>>>>>>> 78271026 (chore: update com aba pacientes redesenhadat)
    } finally {
      setIsLoading(false);
    }
  };

  return (
<<<<<<< HEAD
    <div className="p-4 border rounded-lg bg-white shadow-sm">
      <h2 className="text-lg font-semibold mb-4">Teste de Conexão Firebase</h2>
      
      <button
        onClick={handleTest}
        disabled={isLoading}
        className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isLoading ? 'Testando...' : 'Testar Conexão'}
      </button>

      {result && (
        <div className={`mt-4 p-3 rounded-md ${
          result.success ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
        }`}>
          <p className="font-medium">{result.success ? 'Sucesso!' : 'Erro'}</p>
          <p className="text-sm mt-1">{result.message}</p>
        </div>
      )}
=======
    <div className="bg-white rounded-lg shadow-sm p-6 border">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Status da Conexão Firebase</h3>
      <div className="flex items-center justify-between">
        {isLoading ? (
          <div className="flex items-center text-blue-600">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600 mr-2"></div>
            <span>Testando conexão...</span>
          </div>
        ) : isConnected === true ? (
          <div className="flex items-center text-green-600">
            <Wifi className="w-5 h-5 mr-2" />
            <span>Conectado</span>
          </div>
        ) : isConnected === false ? (
          <div className="flex items-center text-red-600">
            <WifiOff className="w-5 h-5 mr-2" />
            <span>Desconectado</span>
          </div>
        ) : (
          <div className="flex items-center text-gray-500">
            <Wifi className="w-5 h-5 mr-2" />
            <span>Status desconhecido</span>
          </div>
        )}
        <button
          onClick={testConnection}
          disabled={isLoading}
          className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50"
        >
          {isLoading ? 'Testando...' : 'Testar Conexão'}
        </button>
      </div>
>>>>>>> 78271026 (chore: update com aba pacientes redesenhadat)
    </div>
  );
};

<<<<<<< HEAD
export default ConnectionTest;
=======
export default ConnectionTest;
>>>>>>> 78271026 (chore: update com aba pacientes redesenhadat)
