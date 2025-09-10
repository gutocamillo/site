import { useState, useEffect } from 'react';
import { FileText, Calendar, Users, Search, Download } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useAuth } from '../../context/AuthContext';
import { getMedicalRecords } from '../../utils/firebase';
import { toast } from 'react-toastify';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../config/firebase';

interface MedicalRecord {
  id: string;
  name: string;
  url: string;
  uploadDate: Date;
  patientName: string;
  doctorName: string;
  patientId: string;
  doctorId: string;
  metadata: any;
}

const DoctorDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [userData, setUserData] = useState(user);

  useEffect(() => {
    if (!user?.uid) return;

    // Set up real-time listener for user document
    const unsubscribe = onSnapshot(
      doc(db, 'users', user.uid),
      (doc) => {
        if (doc.exists()) {
          setUserData({
            ...user,
            ...doc.data()
          });
        }
      },
      (error) => {
        console.error('Error listening to user updates:', error);
        toast.error('Erro ao atualizar dados do usuário');
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  useEffect(() => {
    const loadRecords = async () => {
      if (!user) return;
      
      try {
        setIsLoading(true);
        const fetchedRecords = await getMedicalRecords(user.uid, user.role);
        setRecords(fetchedRecords);
      } catch (error) {
        console.error('Error loading records:', error);
        toast.error('Erro ao carregar documentos');
      } finally {
        setIsLoading(false);
      }
    };

    loadRecords();
  }, [user]);

  const filteredRecords = records.filter(record => 
    record.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    record.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDownload = (url: string, fileName: string) => {
    window.open(url, '_blank');
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center mb-4">
                <Calendar className="w-6 h-6 text-primary-600 mr-2" />
                <h2 className="text-xl font-semibold text-gray-800">Documentos Recentes</h2>
              </div>
              <p className="text-gray-600">{records.length} documentos no total</p>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center mb-4">
                <Users className="w-6 h-6 text-primary-600 mr-2" />
                <h2 className="text-xl font-semibold text-gray-800">Pacientes</h2>
              </div>
              <p className="text-gray-600">
                {new Set(records.map(r => r.patientId)).size} pacientes ativos
              </p>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center mb-4">
                <FileText className="w-6 h-6 text-primary-600 mr-2" />
                <h2 className="text-xl font-semibold text-gray-800">Últimos Uploads</h2>
              </div>
              <p className="text-gray-600">
                {records.filter(r => {
                  const today = new Date();
                  const recordDate = new Date(r.uploadDate);
                  return recordDate.getMonth() === today.getMonth();
                }).length} uploads este mês
              </p>
            </div>
          </div>
        );
      case 'exams':
        return (
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    placeholder="Buscar por paciente ou tipo de documento..."
                    className="pl-10 w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {isLoading ? (
              <div className="flex justify-center items-center p-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Documento
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Paciente
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Data
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Ações
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredRecords.map((record) => (
                      <tr key={record.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <FileText className="w-5 h-5 text-gray-400 mr-2" />
                            <div>
                              <div className="text-sm font-medium text-gray-900">
                                {record.name}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{record.patientName}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {format(record.uploadDate, "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <button
                            onClick={() => handleDownload(record.url, record.name)}
                            className="text-primary-600 hover:text-primary-900 inline-flex items-center"
                          >
                            <Download className="w-4 h-4 mr-1" />
                            Baixar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="bg-primary-600 py-10">
        <div className="container mx-auto px-4">
          <div className="max-w-5xl mx-auto">
            <h1 className="text-2xl md:text-3xl font-display font-bold text-white mb-2">
              Olá, Dr(a). {userData?.displayName}
            </h1>
            <p className="text-primary-100">
              Bem-vindo(a) ao seu painel médico. Aqui você pode gerenciar seus pacientes e documentos.
            </p>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="mb-6 border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('overview')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'overview'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Visão Geral
            </button>
            <button
              onClick={() => setActiveTab('exams')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'exams'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Documentos
            </button>
          </nav>
        </div>

        {renderTabContent()}
      </div>
    </div>
  );
};

export default DoctorDashboard;