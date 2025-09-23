import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy, doc, updateDoc, where, getDocs } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { Search, FileText, Activity, TrendingUp, Eye, Download, Grid, List, Edit, Save, X, Filter, Calendar, User } from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';

interface ProntuarioData {
  id: string;
  paciente_id: string;
  paciente_nome: string;
  data_consulta: string;
  tipo_consulta: string;
  observacoes: string;
  diagnostico: string;
  tratamento: string;
  evolucao: string;
  created?: any;
  created_datetime?: any;
  [key: string]: any;
}

interface PatientData {
  id: string;
  nome: string;
  sobrenome: string;
  prontu_x00c1_rio: string;
}

const ProntuarioPage: React.FC = () => {
  const { user } = useAuth();
  const [prontuarios, setProntuarios] = useState<ProntuarioData[]>([]);
  const [patients, setPatients] = useState<PatientData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProntuario, setSelectedProntuario] = useState<ProntuarioData | null>(null);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [editingProntuario, setEditingProntuario] = useState<ProntuarioData | null>(null);
  const [editForm, setEditForm] = useState<Partial<ProntuarioData>>({});
  const [filterPatient, setFilterPatient] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('');

  // Função para formatar data
  const formatDate = (dateValue: any, includeTime: boolean = false): string => {
    if (!dateValue) return 'N/A';
    
    try {
      let date: Date;
      
      if (dateValue.toDate && typeof dateValue.toDate === 'function') {
        date = dateValue.toDate();
      } else if (dateValue instanceof Date) {
        date = dateValue;
      } else if (typeof dateValue === 'string') {
        date = new Date(dateValue);
      } else {
        return 'N/A';
      }
      
      if (includeTime) {
        return date.toLocaleString('pt-BR');
      } else {
        return date.toLocaleDateString('pt-BR');
      }
    } catch (error) {
      return 'N/A';
    }
  };

  // Função para extrair texto do HTML
  const extractTextFromHTML = (htmlString: string): string => {
    if (!htmlString || typeof htmlString !== 'string') {
      return 'Não informado';
    }
    
    try {
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = htmlString;
      const textContent = tempDiv.textContent || tempDiv.innerText || '';
      return textContent.trim() || 'Não informado';
    } catch (error) {
      console.error('Erro ao extrair texto do HTML:', error);
      return 'Não informado';
    }
  };

  // Carregar prontuários do Firebase
  useEffect(() => {
    const loadProntuarios = () => {
      try {
        const prontuariosQuery = query(
          collection(db, 'prontuario'),
          orderBy('data_consulta', 'desc')
        );

        const unsubscribe = onSnapshot(prontuariosQuery, (snapshot) => {
          const prontuariosData: ProntuarioData[] = [];
          
          snapshot.forEach((doc) => {
            prontuariosData.push({
              id: doc.id,
              ...doc.data()
            } as ProntuarioData);
          });

          setProntuarios(prontuariosData);
          setLoading(false);
        }, (error) => {
          console.error('Erro ao carregar prontuários:', error);
          toast.error('Erro ao carregar prontuários');
          setLoading(false);
        });

        return unsubscribe;
      } catch (error) {
        console.error('Erro ao configurar listener:', error);
        toast.error('Erro ao conectar com o banco de dados');
        setLoading(false);
      }
    };

    const unsubscribe = loadProntuarios();
    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, []);

  // Carregar lista de pacientes para filtros
  useEffect(() => {
    const loadPatients = async () => {
      try {
        const patientsQuery = query(collection(db, 'cadastro_de_pacientes'));
        const snapshot = await getDocs(patientsQuery);
        
        const patientsData: PatientData[] = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as PatientData[];
        
        setPatients(patientsData);
      } catch (error) {
        console.error('Erro ao carregar pacientes:', error);
      }
    };

    loadPatients();
  }, []);

  // Filtrar prontuários
  const filteredProntuarios = prontuarios.filter(prontuario => {
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = (
      prontuario.paciente_nome?.toLowerCase().includes(searchLower) ||
      prontuario.diagnostico?.toLowerCase().includes(searchLower) ||
      prontuario.observacoes?.toLowerCase().includes(searchLower)
    );

    const matchesPatient = filterPatient === 'all' || prontuario.paciente_id === filterPatient;
    const matchesType = filterType === 'all' || prontuario.tipo_consulta === filterType;
    
    let matchesDate = true;
    if (dateFilter) {
      const prontuarioDate = new Date(prontuario.data_consulta).toISOString().split('T')[0];
      matchesDate = prontuarioDate === dateFilter;
    }

    return matchesSearch && matchesPatient && matchesType && matchesDate;
  });

  // Função para iniciar edição
  const startEdit = (prontuario: ProntuarioData) => {
    setEditingProntuario(prontuario);
    setEditForm({
      data_consulta: prontuario.data_consulta,
      tipo_consulta: prontuario.tipo_consulta,
      observacoes: extractTextFromHTML(prontuario.observacoes || ''),
      diagnostico: extractTextFromHTML(prontuario.diagnostico || ''),
      tratamento: extractTextFromHTML(prontuario.tratamento || ''),
      evolucao: extractTextFromHTML(prontuario.evolucao || '')
    });
  };

  // Função para cancelar edição
  const cancelEdit = () => {
    setEditingProntuario(null);
    setEditForm({});
  };

  // Função para salvar edição
  const saveEdit = async () => {
    if (!editingProntuario || !editForm) return;

    try {
      const prontuarioRef = doc(db, 'prontuario', editingProntuario.id);
      
      const updateData: any = {};
      
      if (editForm.data_consulta !== undefined) updateData.data_consulta = editForm.data_consulta;
      if (editForm.tipo_consulta !== undefined) updateData.tipo_consulta = editForm.tipo_consulta;
      if (editForm.observacoes !== undefined) updateData.observacoes = editForm.observacoes;
      if (editForm.diagnostico !== undefined) updateData.diagnostico = editForm.diagnostico;
      if (editForm.tratamento !== undefined) updateData.tratamento = editForm.tratamento;
      if (editForm.evolucao !== undefined) updateData.evolucao = editForm.evolucao;

      await updateDoc(prontuarioRef, updateData);
      
      toast.success('Prontuário atualizado com sucesso!');
      setEditingProntuario(null);
      setEditForm({});
    } catch (error) {
      console.error('Erro ao atualizar prontuário:', error);
      toast.error('Erro ao atualizar prontuário');
    }
  };

  // Função para atualizar campo do formulário
  const updateEditForm = (field: string, value: any) => {
    setEditForm(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Calcular estatísticas
  const stats = {
    total: prontuarios.length,
    thisMonth: prontuarios.filter(p => {
      const prontuarioDate = new Date(p.data_consulta);
      const now = new Date();
      return prontuarioDate.getMonth() === now.getMonth() && 
             prontuarioDate.getFullYear() === now.getFullYear();
    }).length,
    uniquePatients: new Set(prontuarios.map(p => p.paciente_id)).size,
    consultationTypes: Array.from(new Set(prontuarios.map(p => p.tipo_consulta).filter(Boolean)))
  };

  // Exportar para CSV
  const exportToCSV = () => {
    const headers = [
      'Data da Consulta',
      'Paciente',
      'Tipo de Consulta',
      'Diagnóstico',
      'Tratamento',
      'Observações',
      'Evolução',
      'Data de Criação'
    ];

    const csvData = filteredProntuarios.map(prontuario => [
      formatDate(prontuario.data_consulta),
      prontuario.paciente_nome || '',
      prontuario.tipo_consulta || '',
      extractTextFromHTML(prontuario.diagnostico || ''),
      extractTextFromHTML(prontuario.tratamento || ''),
      extractTextFromHTML(prontuario.observacoes || ''),
      extractTextFromHTML(prontuario.evolucao || ''),
      formatDate(prontuario.created || prontuario.created_datetime)
    ]);

    const csvContent = [headers, ...csvData]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `prontuarios_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Prontuário dos Pacientes</h1>
          <p className="text-gray-600">Gerencie os prontuários e consultas dos pacientes</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setViewMode(viewMode === 'table' ? 'cards' : 'table')}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors flex items-center gap-2"
          >
            {viewMode === 'table' ? <Grid className="w-4 h-4" /> : <List className="w-4 h-4" />}
            {viewMode === 'table' ? 'Cards' : 'Tabela'}
          </button>
          <button
            onClick={exportToCSV}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Exportar CSV
          </button>
        </div>
      </div>

      {/* Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total de Prontuários</p>
              <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
            </div>
            <FileText className="w-8 h-8 text-blue-600" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Este Mês</p>
              <p className="text-2xl font-bold text-gray-900">{stats.thisMonth}</p>
            </div>
            <Calendar className="w-8 h-8 text-green-600" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Pacientes Únicos</p>
              <p className="text-2xl font-bold text-gray-900">{stats.uniquePatients}</p>
            </div>
            <User className="w-8 h-8 text-purple-600" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Tipos de Consulta</p>
              <p className="text-2xl font-bold text-gray-900">{stats.consultationTypes.length}</p>
            </div>
            <Activity className="w-8 h-8 text-orange-600" />
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Buscar</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Paciente, diagnóstico..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Paciente</label>
            <select
              value={filterPatient}
              onChange={(e) => setFilterPatient(e.target.value)}
              className="w-full py-2 px-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">Todos os pacientes</option>
              {patients.map(patient => (
                <option key={patient.id} value={patient.id}>
                  {patient.nome} {patient.sobrenome}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Consulta</label>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="w-full py-2 px-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">Todos os tipos</option>
              {stats.consultationTypes.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Data</label>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full py-2 px-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={() => {
                setSearchTerm('');
                setFilterPatient('all');
                setFilterType('all');
                setDateFilter('');
              }}
              className="w-full px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
            >
              Limpar Filtros
            </button>
          </div>
        </div>
      </div>

      {/* Lista de Prontuários */}
      {viewMode === 'table' ? (
        <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Data da Consulta
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Paciente
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tipo de Consulta
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Diagnóstico
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Observações
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Data de Criação
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredProntuarios.map((prontuario) => (
                  <tr key={prontuario.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {formatDate(prontuario.data_consulta)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {prontuario.paciente_nome}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {prontuario.tipo_consulta}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 max-w-xs truncate" title={extractTextFromHTML(prontuario.diagnostico || '')}>
                      {extractTextFromHTML(prontuario.diagnostico || '')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 max-w-xs truncate" title={extractTextFromHTML(prontuario.observacoes || '')}>
                      {extractTextFromHTML(prontuario.observacoes || '')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatDate(prontuario.created || prontuario.created_datetime)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => setSelectedProntuario(prontuario)}
                          className="text-blue-600 hover:text-blue-900 flex items-center gap-1"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => startEdit(prontuario)}
                          className="text-green-600 hover:text-green-900 flex items-center gap-1"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProntuarios.map((prontuario) => (
            <div key={prontuario.id} className="bg-white p-6 rounded-lg shadow-sm border hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    {prontuario.paciente_nome}
                  </h3>
                  <p className="text-sm text-gray-600">
                    {formatDate(prontuario.data_consulta)} • {prontuario.tipo_consulta}
                  </p>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => setSelectedProntuario(prontuario)}
                    className="text-blue-600 hover:text-blue-900"
                  >
                    <Eye className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => startEdit(prontuario)}
                    className="text-green-600 hover:text-green-900"
                  >
                    <Edit className="w-5 h-5" />
                  </button>
                </div>
              </div>
              
              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-gray-600">Diagnóstico:</span>
                  <p className="font-medium text-xs mt-1" title={extractTextFromHTML(prontuario.diagnostico || '')}>
                    {extractTextFromHTML(prontuario.diagnostico || '').length > 100 
                      ? extractTextFromHTML(prontuario.diagnostico || '').substring(0, 100) + '...'
                      : extractTextFromHTML(prontuario.diagnostico || '')
                    }
                  </p>
                </div>
                <div>
                  <span className="text-gray-600">Observações:</span>
                  <p className="font-medium text-xs mt-1" title={extractTextFromHTML(prontuario.observacoes || '')}>
                    {extractTextFromHTML(prontuario.observacoes || '').length > 100 
                      ? extractTextFromHTML(prontuario.observacoes || '').substring(0, 100) + '...'
                      : extractTextFromHTML(prontuario.observacoes || '')
                    }
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal de Detalhes */}
      {selectedProntuario && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">
                    Prontuário - {selectedProntuario.paciente_nome}
                  </h2>
                  <p className="text-gray-600">
                    {formatDate(selectedProntuario.data_consulta)} • {selectedProntuario.tipo_consulta}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedProntuario(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Diagnóstico</h3>
                    <div className="bg-gray-50 rounded-lg p-4 text-sm text-gray-700">
                      {extractTextFromHTML(selectedProntuario.diagnostico || '')}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Tratamento</h3>
                    <div className="bg-gray-50 rounded-lg p-4 text-sm text-gray-700">
                      {extractTextFromHTML(selectedProntuario.tratamento || '')}
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Observações</h3>
                    <div className="bg-gray-50 rounded-lg p-4 text-sm text-gray-700">
                      {extractTextFromHTML(selectedProntuario.observacoes || '')}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Evolução</h3>
                    <div className="bg-gray-50 rounded-lg p-4 text-sm text-gray-700">
                      {extractTextFromHTML(selectedProntuario.evolucao || '')}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-end space-x-3">
                <button
                  onClick={() => startEdit(selectedProntuario)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
                >
                  <Edit className="w-4 h-4" />
                  Editar
                </button>
                <button
                  onClick={() => setSelectedProntuario(null)}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Edição */}
      {editingProntuario && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">
                  Editar Prontuário - {editingProntuario.paciente_nome}
                </h2>
                <button
                  onClick={cancelEdit}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Data da Consulta
                    </label>
                    <input
                      type="date"
                      value={editForm.data_consulta || ''}
                      onChange={(e) => updateEditForm('data_consulta', e.target.value)}
                      className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tipo de Consulta
                    </label>
                    <input
                      type="text"
                      value={editForm.tipo_consulta || ''}
                      onChange={(e) => updateEditForm('tipo_consulta', e.target.value)}
                      className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Diagnóstico
                    </label>
                    <textarea
                      value={editForm.diagnostico || ''}
                      onChange={(e) => updateEditForm('diagnostico', e.target.value)}
                      rows={4}
                      className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tratamento
                    </label>
                    <textarea
                      value={editForm.tratamento || ''}
                      onChange={(e) => updateEditForm('tratamento', e.target.value)}
                      rows={4}
                      className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Observações
                    </label>
                    <textarea
                      value={editForm.observacoes || ''}
                      onChange={(e) => updateEditForm('observacoes', e.target.value)}
                      rows={6}
                      className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Evolução
                    </label>
                    <textarea
                      value={editForm.evolucao || ''}
                      onChange={(e) => updateEditForm('evolucao', e.target.value)}
                      rows={6}
                      className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-end space-x-3">
                <button
                  onClick={cancelEdit}
                  className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={saveEdit}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  Salvar Alterações
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {filteredProntuarios.length === 0 && !loading && (
        <div className="text-center py-12 bg-white rounded-lg shadow-sm border">
          <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">Nenhum prontuário encontrado</p>
          <p className="text-sm text-gray-500">Ajuste os filtros ou aguarde a sincronização com o SharePoint</p>
        </div>
      )}
    </div>
  );
};

export default ProntuarioPage;