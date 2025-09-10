import { useState } from 'react';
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
    } finally {
      setIsLoading(false);
    }
  };

  return (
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
    </div>
  );
};

export default ConnectionTest;