import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { motion } from 'framer-motion';
import { FileText, Calendar, User as UserIcon, Download, Search } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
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

const PatientDashboard = () => {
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
    record.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    record.doctorName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDownload = (url: string, fileName: string) => {
    window.open(url, '_blank');
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-lg shadow-sm p-6 border border-neutral-200">
              <div className="flex items-center mb-4">
                <UserIcon className="w-5 h-5 text-primary-600 mr-2" />
                <h3 className="font-display font-semibold text-lg">Informações Pessoais</h3>
              </div>
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-neutral-500">Nome</p>
                  <p className="font-medium">{userData?.displayName}</p>
                </div>
                <div>
                  <p className="text-sm text-neutral-500">Email</p>
                  <p className="font-medium">{userData?.email}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow-sm p-6 border border-neutral-200">
              <div className="flex items-center mb-4">
                <FileText className="w-5 h-5 text-primary-600 mr-2" />
                <h3 className="font-display font-semibold text-lg">Documentos</h3>
              </div>
              <div>
                <p className="text-neutral-600">{records.length} documentos no total</p>
                <p className="text-neutral-600">
                  {records.filter(r => {
                    const today = new Date();
                    const recordDate = new Date(r.uploadDate);
                    return recordDate.getMonth() === today.getMonth();
                  }).length} documentos este mês
                </p>
              </div>
            </div>
          </div>
        );
      case 'records':
        return (
          <div className="bg-white rounded-lg shadow-sm p-6 border border-neutral-200">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-display font-semibold text-xl">Meus Documentos</h3>
            </div>

            <div className="mb-6">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Buscar documentos..."
                  className="pl-10 w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            
            {isLoading ? (
              <div className="flex justify-center items-center p-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredRecords.map((record) => (
                  <div key={record.id} className="border border-neutral-200 rounded-lg p-4 hover:bg-neutral-50 transition-colors">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center">
                        <FileText className="w-5 h-5 text-neutral-400 mr-2" />
                        <div>
                          <div className="text-sm font-medium text-neutral-900">
                            {record.name}
                          </div>
                          <div className="text-sm text-neutral-500">
                            Médico: {record.doctorName}
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => handleDownload(record.url, record.name)}
                        className="text-primary-600 hover:text-primary-900 inline-flex items-center text-sm"
                      >
                        <Download className="w-4 h-4 mr-1" />
                        Baixar
                      </button>
                    </div>
                    <div className="text-sm text-neutral-500">
                      {format(record.uploadDate, "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
                    </div>
                  </div>
                ))}

                {filteredRecords.length === 0 && (
                  <div className="text-center py-8 bg-neutral-50 rounded-lg">
                    <p className="text-neutral-600">Nenhum documento encontrado</p>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-neutral-100 pt-16 pb-20">
      <div className="bg-primary-600 py-10 mb-6">
        <div className="container mx-auto px-4">
          <div className="max-w-5xl mx-auto">
            <h1 className="text-2xl md:text-3xl font-display font-bold text-white mb-2">
              Olá, {userData?.displayName}
            </h1>
            <p className="text-primary-100">
              Bem-vindo à sua área de paciente. Aqui você pode acompanhar seus documentos e exames.
            </p>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4">
        <div className="max-w-5xl mx-auto">
          {/* Tabs */}
          <div className="flex flex-wrap border-b border-neutral-200 mb-6">
            <button
              onClick={() => setActiveTab('overview')}
              className={`px-4 py-2 font-medium text-sm ${
                activeTab === 'overview'
                  ? 'text-primary-600 border-b-2 border-primary-600'
                  : 'text-neutral-600 hover:text-primary-600'
              }`}
            >
              Visão Geral
            </button>
            <button
              onClick={() => setActiveTab('records')}
              className={`px-4 py-2 font-medium text-sm ${
                activeTab === 'records'
                  ? 'text-primary-600 border-b-2 border-primary-600'
                  : 'text-neutral-600 hover:text-primary-600'
              }`}
            >
              Documentos
            </button>
          </div>

          {/* Tab Content */}
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            {renderTabContent()}
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default PatientDashboard;