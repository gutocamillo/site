import { useState, useEffect } from 'react';
import { FileText, Calendar, Users, Search, Download, Trash2, UserPlus, Users as UsersIcon, Edit, Newspaper, PlusCircle, GraduationCap, BookOpen, Stethoscope, MessageSquare, BarChart3 } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import DocumentUpload from '../../components/admin/DocumentUpload';
import ConnectionTest from '../../components/common/ConnectionTest';
import CreateUserPage from './CreateUserPage';
import EditUserModal from '../../components/admin/EditUserModal';
import NewsEditor from './NewsEditor';
import EventEditor from './EventEditor';
import LeadsManager from './LeadsManager';
import CoursesEditor from './CoursesEditor';
import { useAuth } from '../../context/AuthContext';
import { getMedicalRecords, deleteMedicalRecord, getAllUsers } from '../../utils/firebase';
import { toast } from 'react-toastify';
import { FirebaseUser } from '../../types/firebase';
import { Timestamp } from 'firebase/firestore';
import TestUpload from '../../components/common/TestUpload';
import { DollarSign, Calendar as CalendarIcon } from 'lucide-react';
import TestimonialsEditor from './TestimonialsEditor';
import AgendaPage from './AgendaPage';
import AgendaReports from './AgendaReports';
<<<<<<< HEAD
import EvaluationsPage from './EvaluationsPage';
import { ClipboardList } from 'lucide-react';
import NewAssessmentsPage from './NewAssessmentsPage';
import NewFinancialDashboard from './NewFinancialDashboard';
=======
import ProntuarioPage from './ProntuarioPage';
import { ClipboardList } from 'lucide-react';
import NewAssessmentsPage from './NewAssessmentsPage';
import NewFinancialDashboard from './NewFinancialDashboard';
import PatientRegistrationPage from './PatientRegistrationPage';

>>>>>>> 78271026 (chore: update com aba pacientes redesenhadat)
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

const AdminDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [activeSection, setActiveSection] = useState<'dashboard' | 'content' | 'patients' | 'business' | 'system'>('dashboard');
  const [searchTerm, setSearchTerm] = useState('');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [users, setUsers] = useState<FirebaseUser[]>([]);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [showUsersList, setShowUsersList] = useState(false);
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [selectedUser, setSelectedUser] = useState<FirebaseUser | null>(null);
  const [showEventEditor, setShowEventEditor] = useState(false);
  const [showAgendaReports, setShowAgendaReports] = useState(false);

  // Estrutura das seções e abas
  const sections = {
    dashboard: {
      label: 'Dashboard',
      icon: BarChart3,
      tabs: [
        { id: 'overview', label: 'Visão Geral', icon: BarChart3 }
      ]
    },
    content: {
      label: 'Conteúdo',
      icon: Newspaper,
      tabs: [
        { id: 'news', label: 'Notícias', icon: Newspaper },
        { id: 'courses', label: 'Cursos', icon: GraduationCap },
        { id: 'events', label: 'Eventos', icon: Calendar },
        { id: 'testimonials', label: 'Depoimentos', icon: MessageSquare }
      ]
    },
    patients: {
      label: 'Pacientes',
      icon: Stethoscope,
      tabs: [
<<<<<<< HEAD
        { id: 'evaluations', label: 'Avaliações', icon: Stethoscope },
        { id: 'documents', label: 'Documentos', icon: FileText },
        { id: 'agenda', label: 'Agenda', icon: CalendarIcon },
        { id: 'agenda-reports', label: 'Relatórios', icon: BarChart3 },
        { id: 'assessments-new', label: 'Avaliações (novo)', icon: ClipboardList },
=======
        { id: 'patient-registration', label: 'Cadastro de Pacientes', icon: UserPlus },
        { id: 'prontuario', label: 'Prontuário', icon: FileText },
        { id: 'documents', label: 'Documentos', icon: FileText },
        { id: 'agenda', label: 'Agenda', icon: CalendarIcon },
        { id: 'agenda-reports', label: 'Relatórios', icon: BarChart3 },
        { id: 'assessments-new', label: 'Avaliações Clínicas', icon: ClipboardList },
>>>>>>> 78271026 (chore: update com aba pacientes redesenhadat)

      ]
    },
    business: {
      label: 'Negócios',
      icon: DollarSign,
      tabs: [
        { id: 'leads', label: 'Leads', icon: Users },
        { id: 'financial-new', label: 'Financeiro (Novo)', icon: BarChart3 }
      ]
    },
    
    system: {
      label: 'Sistema',
      icon: UsersIcon,
      tabs: [
        { id: 'users', label: 'Usuários', icon: UsersIcon }
      ]
    }
  };

  const handleTabChange = (sectionKey: string, tabId: string) => {
    setActiveSection(sectionKey as any);
    setActiveTab(tabId);
  };

  useEffect(() => {
    const loadData = async () => {
      if (!user) return;
      
      try {
        setIsLoading(true);
        const [fetchedRecords, fetchedUsers] = await Promise.all([
          getMedicalRecords(user.uid, user.role),
          getAllUsers()
        ]);
        setRecords(fetchedRecords);
        setUsers(fetchedUsers);
      } catch (error) {
        console.error('Error loading data:', error);
        toast.error('Erro ao carregar dados');
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [user]);

  const handleEditUser = (user: FirebaseUser) => {
    setSelectedUser(user);
  };

  const handleUserUpdate = async () => {
    try {
      const updatedUsers = await getAllUsers();
      setUsers(updatedUsers);
    } catch (error) {
      console.error('Error refreshing users:', error);
      toast.error('Erro ao atualizar lista de usuários');
    }
  };

  const filteredRecords = records.filter(record => 
    record.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    record.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    record.doctorName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleUploadComplete = async () => {
    setShowUploadModal(false);
    
    // Refresh records
    if (user) {
      const updatedRecords = await getMedicalRecords(user.uid, user.role);
      setRecords(updatedRecords);
    }
  };

  const handleDownload = (url: string, fileName: string) => {
    window.open(url, '_blank');
  };

  const handleDelete = async (documentId: string) => {
    try {
      await deleteMedicalRecord(documentId);
      setRecords(records.filter(record => record.id !== documentId));
      toast.success('Documento excluído com sucesso');
    } catch (error) {
      console.error('Error deleting document:', error);
      toast.error('Erro ao excluir documento');
    } finally {
      setShowDeleteConfirm(null);
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'admin':
        return 'Administrador';
      case 'doctor':
        return 'Médico';
      case 'patient':
        return 'Paciente';
      default:
        return role;
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin':
        return 'bg-purple-100 text-purple-800';
      case 'doctor':
        return 'bg-blue-100 text-blue-800';
      case 'patient':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateValue: string | Date | Timestamp | null | undefined): string => {
    if (!dateValue) return 'Data não disponível';
    
    let date: Date;
    
    if (dateValue instanceof Timestamp) {
      date = dateValue.toDate();
    } else if (dateValue instanceof Date) {
      date = dateValue;
    } else if (typeof dateValue === 'string') {
      date = new Date(dateValue);
    } else {
      return 'Data inválida';
    }
    
    if (isNaN(date.getTime())) return 'Data inválida';
    
    return format(date, "dd 'de' MMMM 'de' yyyy", { locale: ptBR });
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <div className="space-y-6">
            {/* Cards de Resumo */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white rounded-lg shadow-sm p-6 border-l-4 border-blue-500">
                <div className="flex items-center">
                  <UsersIcon className="w-8 h-8 text-blue-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500">Total de Usuários</p>
                    <p className="text-2xl font-semibold text-gray-900">{users.length}</p>
                  </div>
                </div>
              </div>
              
              <div className="bg-white rounded-lg shadow-sm p-6 border-l-4 border-green-500">
                <div className="flex items-center">
                  <FileText className="w-8 h-8 text-green-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500">Documentos</p>
                    <p className="text-2xl font-semibold text-gray-900">{records.length}</p>
                  </div>
                </div>
              </div>
              
              <div className="bg-white rounded-lg shadow-sm p-6 border-l-4 border-purple-500">
                <div className="flex items-center">
                  <GraduationCap className="w-8 h-8 text-purple-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500">Leads Ativos</p>
                    <p className="text-2xl font-semibold text-gray-900">-</p>
                  </div>
                </div>
              </div>
              
              <div className="bg-white rounded-lg shadow-sm p-6 border-l-4 border-orange-500">
                <div className="flex items-center">
                  <Calendar className="w-8 h-8 text-orange-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500">Eventos</p>
                    <p className="text-2xl font-semibold text-gray-900">-</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Ações Rápidas por Seção */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Object.entries(sections).map(([sectionKey, section]) => {
                if (sectionKey === 'dashboard') return null;
                const SectionIcon = section.icon;
                
                return (
                  <div key={sectionKey} className="bg-white rounded-lg shadow-sm p-6 border">
                    <div className="flex items-center mb-4">
                      <SectionIcon className="w-6 h-6 text-primary-600 mr-3" />
                      <h3 className="text-lg font-semibold text-gray-900">{section.label}</h3>
                    </div>
                    <div className="space-y-2">
                      {section.tabs.map(tab => {
                        const TabIcon = tab.icon;
                        return (
                          <button
                            key={tab.id}
                            onClick={() => handleTabChange(sectionKey, tab.id)}
                            className="w-full text-left p-2 rounded-md hover:bg-gray-50 transition-colors flex items-center"
                          >
                            <TabIcon className="w-4 h-4 text-gray-500 mr-2" />
                            <span className="text-sm text-gray-700">{tab.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Testes do Sistema */}
            <div className="bg-white rounded-lg shadow-sm p-6 border">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Testes do Sistema</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <ConnectionTest />
                <TestUpload />
              </div>
            </div>
          </div>
        );
      case 'users':
        return (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-semibold text-gray-800">Usuários</h2>
              <button
                onClick={() => setShowCreateUser(true)}
                className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700"
              >
                <UserPlus className="w-4 h-4 mr-2" />
                Novo Usuário
              </button>
            </div>

            {showCreateUser ? (
              <CreateUserPage />
            ) : (
              <div className="bg-white rounded-lg shadow overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200">
                  <div className="flex items-center">
                    <Search className="w-5 h-5 text-gray-400 mr-2" />
                    <input
                      type="text"
                      placeholder="Buscar usuários..."
                      className="flex-1 border-none focus:ring-0"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Nome
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Email
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Função
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Data de Cadastro
                        </th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Ações
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {users.map((user) => (
                        <tr key={user.uid} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-medium text-gray-900">
                              {user.displayName}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm text-gray-500">{user.email}</div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getRoleColor(user.role)}`}>
                              {getRoleLabel(user.role)}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {formatDate(user.createdAt)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            <button
                              onClick={() => handleEditUser(user)}
                              className="text-primary-600 hover:text-primary-900"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        );
      case 'documents':
        return (
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    placeholder="Buscar documentos..."
                    className="pl-10 w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <button
                  onClick={() => setShowUploadModal(true)}
                  className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                >
                  <PlusCircle className="w-4 h-4 mr-2" />
                  Novo Documento
                </button>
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
                        Médico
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
                              <div className="text-sm font-medium text-gray-900">{record.name}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{record.patientName}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{record.doctorName}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {formatDate(record.uploadDate)}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex justify-end space-x-2">
                            <button
                              onClick={() => handleDownload(record.url, record.name)}
                              className="text-primary-600 hover:text-primary-900"
                              title="Baixar"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setShowDeleteConfirm(record.id)}
                              className="text-red-600 hover:text-red-900"
                              title="Excluir"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {filteredRecords.length === 0 && (
                  <div className="text-center py-8">
                    <p className="text-gray-500">Nenhum documento encontrado</p>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      case 'leads':
        return <LeadsManager />;
      case 'courses':
        return <CoursesEditor />;
      case 'events':
        return (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-semibold text-gray-800">Eventos</h2>
              <button
                onClick={() => setShowEventEditor(true)}
                className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700"
              >
                <PlusCircle className="w-4 h-4 mr-2" />
                Novo Evento
              </button>
            </div>

            {showEventEditor ? (
              <EventEditor onClose={() => setShowEventEditor(false)} />
            ) : (
              <div className="bg-white rounded-lg shadow overflow-hidden">
                <div className="p-6">
                  <p className="text-gray-600">Lista de eventos será implementada aqui.</p>
                </div>
              </div>
            )}
          </div>
        );
      case 'news':
        return <NewsEditor />;
      case 'testimonials':
        return <TestimonialsEditor />;
      case 'financial-new':
        return <NewFinancialDashboard />;
      case 'agenda':
        return <AgendaPage />;
      case 'agenda-reports':
        return <AgendaReports />;
<<<<<<< HEAD
      case 'evaluations':
        return <EvaluationsPage />;
=======
      case 'patient-registration':
        return <PatientRegistrationPage />;
      case 'prontuario':
        return <ProntuarioPage />;
>>>>>>> 78271026 (chore: update com aba pacientes redesenhadat)
      case 'assessments-new':
        return <NewAssessmentsPage />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="bg-primary-600 py-8">
        <div className="container mx-auto px-4">
          <h1 className="text-2xl font-bold text-white">Painel Administrativo</h1>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Navegação por Seções */}
        <div className="mb-8">
          {/* Seções Principais */}
          <div className="bg-white rounded-lg shadow-sm border mb-4">
            <div className="flex overflow-x-auto">
              {Object.entries(sections).map(([sectionKey, section]) => {
                const SectionIcon = section.icon;
                return (
                  <button
                    key={sectionKey}
                    onClick={() => {
                      setActiveSection(sectionKey as any);
                      setActiveTab(section.tabs[0].id);
                    }}
                    className={`flex items-center px-6 py-4 border-b-2 font-medium text-sm whitespace-nowrap transition-colors ${
                      activeSection === sectionKey
                        ? 'border-primary-500 text-primary-600 bg-primary-50'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <SectionIcon className="w-4 h-4 mr-2" />
                    {section.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Abas da Seção Ativa */}
          {sections[activeSection].tabs.length > 1 && (
            <div className="bg-gray-50 rounded-lg p-2">
              <div className="flex space-x-1 overflow-x-auto">
                {sections[activeSection].tabs.map(tab => {
                  const TabIcon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center px-4 py-2 rounded-md font-medium text-sm whitespace-nowrap transition-colors ${
                        activeTab === tab.id
                          ? 'bg-white text-primary-600 shadow-sm'
                          : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
                      }`}
                    >
                      <TabIcon className="w-4 h-4 mr-2" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {renderTabContent()}
      </div>

      {/* Modal de Upload */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-lg w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">Adicionar Documento</h3>
            <DocumentUpload onUploadComplete={handleUploadComplete} />
            <button
              onClick={() => setShowUploadModal(false)}
              className="mt-4 text-sm text-neutral-600 hover:text-neutral-800"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Modal de Confirmação de Exclusão */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">Confirmar Exclusão</h3>
            <p className="text-neutral-600 mb-6">
              Tem certeza que deseja excluir este documento? Esta ação não pode ser desfeita.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className="px-4 py-2 text-sm font-medium text-neutral-700 hover:text-neutral-800"
              >
                Cancelar
              </button>
              <button
                onClick={() => handleDelete(showDeleteConfirm)}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700"
              >
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {selectedUser && (
        <EditUserModal
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
          onUpdate={handleUserUpdate}
        />
      )}
    </div>
  );
};

export default AdminDashboard;