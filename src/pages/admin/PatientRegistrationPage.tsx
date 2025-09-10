import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy, doc, updateDoc, addDoc, Timestamp } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { Search, Users, Activity, TrendingUp, Eye, Download, Grid, List, Edit, Save, X, Plus, UserPlus } from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';

interface PatientData {
  id: string;
  prontu_x00c1_rio: string;
  nome: string;
  sobrenome: string;
  data_x0020_de_x0020_nascimento: string;
  altura_x0020__x0028_cm_x0029_: number;
  peso: number;
  created?: any;
  created_datetime?: any;
  diagn_x00f3_sticos?: string;
  [key: string]: any;
}

interface NewPatientForm {
  nome: string;
  sobrenome: string;
  data_x0020_de_x0020_nascimento: string;
  altura_x0020__x0028_cm_x0029_: number;
  peso: number;
  diagn_x00f3_sticos: string;
}

const PatientRegistrationPage: React.FC = () => {
  const { user } = useAuth();
  const [patients, setPatients] = useState<PatientData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<PatientData | null>(null);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [editingPatient, setEditingPatient] = useState<PatientData | null>(null);
  const [editForm, setEditForm] = useState<Partial<PatientData>>({});
  const [showNewPatientModal, setShowNewPatientModal] = useState(false);
  const [newPatientForm, setNewPatientForm] = useState<NewPatientForm>({
    nome: '',
    sobrenome: '',
    data_x0020_de_x0020_nascimento: '',
    altura_x0020__x0028_cm_x0029_: 0,
    peso: 0,
    diagn_x00f3_sticos: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Função para extrair texto do HTML
  const extractTextFromHTML = (htmlString: string): string => {
    if (!htmlString || typeof htmlString !== 'string') {
      return 'Não informado';
    }
    
    try {
      // Criar um elemento temporário para parsing do HTML
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = htmlString;
      
      // Extrair apenas o texto, removendo todas as tags HTML
      const textContent = tempDiv.textContent || tempDiv.innerText || '';
      
      // Retornar o texto limpo ou "Não informado" se estiver vazio
      return textContent.trim() || 'Não informado';
    } catch (error) {
      console.error('Erro ao extrair texto do HTML:', error);
      return 'Não informado';
    }
  };

  // Função para calcular idade
  const calculateAge = (birthDate: string): number => {
    if (!birthDate) return 0;
    
    try {
      const birth = new Date(birthDate);
      const today = new Date();
      let age = today.getFullYear() - birth.getFullYear();
      const monthDiff = today.getMonth() - birth.getMonth();
      
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
        age--;
      }
      
      return age;
    } catch (error) {
      return 0;
    }
  };

  // Função para calcular IMC
  const calculateIMC = (weight: number, height: number): number => {
    if (!weight || !height || height === 0) return 0;
    
    const heightInMeters = height / 100;
    return weight / (heightInMeters * heightInMeters);
  };

  // Função para classificar IMC
  const getIMCClassification = (imc: number): string => {
    if (imc < 18.5) return 'Abaixo do peso';
    if (imc < 25) return 'Peso normal';
    if (imc < 30) return 'Sobrepeso';
    if (imc < 35) return 'Obesidade grau I';
    if (imc < 40) return 'Obesidade grau II';
    return 'Obesidade grau III';
  };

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

  // Função para formatar data de nascimento (ISO para DD/MM/AAAA)
  const formatBirthDate = (isoDate: string): string => {
    if (!isoDate) return 'N/A';
    
    try {
      const date = new Date(isoDate);
      if (isNaN(date.getTime())) return 'N/A';
      return date.toLocaleDateString('pt-BR');
    } catch (error) {
      return 'N/A';
    }
  };

  // Função para iniciar edição
  const startEdit = (patient: PatientData) => {
    setEditingPatient(patient);
    setEditForm({
      nome: patient.nome,
      sobrenome: patient.sobrenome,
      data_x0020_de_x0020_nascimento: patient.data_x0020_de_x0020_nascimento,
      altura_x0020__x0028_cm_x0029_: patient.altura_x0020__x0028_cm_x0029_,
      peso: patient.peso,
      diagn_x00f3_sticos: extractTextFromHTML(patient.diagn_x00f3_sticos || '')
    });
  };

  // Função para cancelar edição
  const cancelEdit = () => {
    setEditingPatient(null);
    setEditForm({});
  };

  // Função para salvar edição
  const saveEdit = async () => {
    if (!editingPatient || !editForm) return;

    try {
      const patientRef = doc(db, 'cadastro_de_pacientes', editingPatient.id);
      
      // Preparar dados para atualização
      const updateData: any = {};
      
      if (editForm.nome !== undefined) updateData.nome = editForm.nome;
      if (editForm.sobrenome !== undefined) updateData.sobrenome = editForm.sobrenome;
      if (editForm.data_x0020_de_x0020_nascimento !== undefined) {
        updateData.data_x0020_de_x0020_nascimento = editForm.data_x0020_de_x0020_nascimento;
      }
      if (editForm.altura_x0020__x0028_cm_x0029_ !== undefined) {
        updateData.altura_x0020__x0028_cm_x0029_ = Number(editForm.altura_x0020__x0028_cm_x0029_);
      }
      if (editForm.peso !== undefined) {
        updateData.peso = Number(editForm.peso);
      }
      if (editForm.diagn_x00f3_sticos !== undefined) {
        // Manter como texto simples (sem HTML)
        updateData.diagn_x00f3_sticos = editForm.diagn_x00f3_sticos;
      }

      await updateDoc(patientRef, updateData);
      
      toast.success('Paciente atualizado com sucesso!');
      setEditingPatient(null);
      setEditForm({});
    } catch (error) {
      console.error('Erro ao atualizar paciente:', error);
      toast.error('Erro ao atualizar paciente');
    }
  };

  // Função para atualizar campo do formulário
  const updateEditForm = (field: string, value: any) => {
    setEditForm(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Função para criar novo paciente
  const handleCreatePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) {
      toast.error('Usuário não autenticado');
      return;
    }

    // Validações básicas
    if (!newPatientForm.nome.trim() || !newPatientForm.sobrenome.trim()) {
      toast.error('Nome e sobrenome são obrigatórios');
      return;
    }

    if (!newPatientForm.data_x0020_de_x0020_nascimento) {
      toast.error('Data de nascimento é obrigatória');
      return;
    }

    if (newPatientForm.altura_x0020__x0028_cm_x0029_ <= 0 || newPatientForm.peso <= 0) {
      toast.error('Altura e peso devem ser maiores que zero');
      return;
    }

    try {
      setIsSubmitting(true);
      
      // Gerar prontuário único (timestamp + iniciais)
      const timestamp = Date.now().toString().slice(-6);
      const initials = (newPatientForm.nome.charAt(0) + newPatientForm.sobrenome.charAt(0)).toUpperCase();
      const prontuario = `${initials}${timestamp}`;

      const patientData = {
        prontu_x00c1_rio: prontuario,
        nome: newPatientForm.nome.trim(),
        sobrenome: newPatientForm.sobrenome.trim(),
        data_x0020_de_x0020_nascimento: newPatientForm.data_x0020_de_x0020_nascimento,
        altura_x0020__x0028_cm_x0029_: Number(newPatientForm.altura_x0020__x0028_cm_x0029_),
        peso: Number(newPatientForm.peso),
        diagn_x00f3_sticos: newPatientForm.diagn_x00f3_sticos.trim(),
        created: Timestamp.now(),
        created_datetime: Timestamp.now(),
        created_by: user.uid,
        created_by_name: user.displayName || 'Admin'
      };

      await addDoc(collection(db, 'cadastro_de_pacientes'), patientData);
      
      toast.success('Paciente cadastrado com sucesso!');
      setShowNewPatientModal(false);
      setNewPatientForm({
        nome: '',
        sobrenome: '',
        data_x0020_de_x0020_nascimento: '',
        altura_x0020__x0028_cm_x0029_: 0,
        peso: 0,
        diagn_x00f3_sticos: ''
      });
    } catch (error) {
      console.error('Erro ao criar paciente:', error);
      toast.error('Erro ao cadastrar paciente');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Função para atualizar formulário de novo paciente
  const updateNewPatientForm = (field: keyof NewPatientForm, value: string | number) => {
    setNewPatientForm(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Carregar pacientes do Firebase
  useEffect(() => {
    const loadPatients = () => {
      try {
        const patientsQuery = query(
          collection(db, 'cadastro_de_pacientes'),
          orderBy('nome', 'asc')
        );

        const unsubscribe = onSnapshot(patientsQuery, (snapshot) => {
          const patientsData: PatientData[] = [];
          
          snapshot.forEach((doc) => {
            patientsData.push({
              id: doc.id,
              ...doc.data()
            } as PatientData);
          });

          setPatients(patientsData);
          setLoading(false);
        }, (error) => {
          console.error('Erro ao carregar pacientes:', error);
          toast.error('Erro ao carregar pacientes');
          setLoading(false);
        });

        return unsubscribe;
      } catch (error) {
        console.error('Erro ao configurar listener:', error);
        toast.error('Erro ao conectar com o banco de dados');
        setLoading(false);
      }
    };

    const unsubscribe = loadPatients();
    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, []);

  // Filtrar pacientes
  const filteredPatients = patients.filter(patient => {
    const searchLower = searchTerm.toLowerCase();
    return (
      patient.nome?.toLowerCase().includes(searchLower) ||
      patient.sobrenome?.toLowerCase().includes(searchLower) ||
      patient.prontu_x00c1_rio?.toLowerCase().includes(searchLower)
    );
  });

  // Calcular estatísticas
  const stats = {
    total: patients.length,
    averageAge: patients.length > 0 
      ? Math.round(patients.reduce((sum, p) => sum + calculateAge(p.data_x0020_de_x0020_nascimento), 0) / patients.length)
      : 0,
    averageIMC: patients.length > 0
      ? patients.reduce((sum, p) => sum + calculateIMC(Number(p.peso) || 0, Number(p.altura_x0020__x0028_cm_x0029_) || 0), 0) / patients.length
      : 0,
    activePatients: patients.length
  };

  // Exportar para CSV
  const exportToCSV = () => {
    const headers = [
      'Prontuário',
      'Nome',
      'Sobrenome',
      'Data de Nascimento',
      'Idade',
      'Altura (cm)',
      'Peso (kg)',
      'IMC',
      'Classificação IMC',
      'Diagnóstico',
      'Data de Criação'
    ];

    const csvData = filteredPatients.map(patient => [
      patient.prontu_x00c1_rio || '',
      patient.nome || '',
      patient.sobrenome || '',
      formatBirthDate(patient.data_x0020_de_x0020_nascimento),
      calculateAge(patient.data_x0020_de_x0020_nascimento).toString(),
      (Number(patient.altura_x0020__x0028_cm_x0029_) || 0).toString(),
      (Number(patient.peso) || 0).toString(),
      calculateIMC(Number(patient.peso) || 0, Number(patient.altura_x0020__x0028_cm_x0029_) || 0).toFixed(1),
      getIMCClassification(calculateIMC(Number(patient.peso) || 0, Number(patient.altura_x0020__x0028_cm_x0029_) || 0)),
      extractTextFromHTML(patient.diagn_x00f3_sticos || ''),
      formatDate(patient.created || patient.created_datetime)
    ]);

    const csvContent = [headers, ...csvData]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `pacientes_${new Date().toISOString().split('T')[0]}.csv`);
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
          <h1 className="text-2xl font-bold text-gray-900">Cadastro de Pacientes</h1>
          <p className="text-gray-600">Gerencie os pacientes cadastrados no sistema</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowNewPatientModal(true)}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Novo Paciente
          </button>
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
              <p className="text-sm font-medium text-gray-600">Total de Pacientes</p>
              <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
            </div>
            <Users className="w-8 h-8 text-blue-600" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Idade Média</p>
              <p className="text-2xl font-bold text-gray-900">{stats.averageAge} anos</p>
            </div>
            <TrendingUp className="w-8 h-8 text-green-600" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">IMC Médio</p>
              <p className="text-2xl font-bold text-gray-900">{stats.averageIMC.toFixed(1)}</p>
            </div>
            <Activity className="w-8 h-8 text-orange-600" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Pacientes Ativos</p>
              <p className="text-2xl font-bold text-gray-900">{stats.activePatients}</p>
            </div>
            <Users className="w-8 h-8 text-purple-600" />
          </div>
        </div>
      </div>

      {/* Busca */}
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Buscar por nome ou prontuário..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Lista de Pacientes */}
      {viewMode === 'table' ? (
        <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Prontuário
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Nome Completo
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Data de Nascimento
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Idade
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Altura (cm)
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Peso (kg)
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    IMC
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Diagnóstico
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
                {filteredPatients.map((patient) => {
                  const age = calculateAge(patient.data_x0020_de_x0020_nascimento);
                  const imc = calculateIMC(Number(patient.peso) || 0, Number(patient.altura_x0020__x0028_cm_x0029_) || 0);
                  
                  return (
                    <tr key={patient.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {patient.prontu_x00c1_rio}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {patient.nome} {patient.sobrenome}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {patient.data_x0020_de_x0020_nascimento}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {age} anos
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {(Number(patient.altura_x0020__x0028_cm_x0029_) || 0).toFixed(0)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {(Number(patient.peso) || 0).toFixed(1)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {imc.toFixed(1)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 max-w-xs truncate" title={extractTextFromHTML(patient.diagn_x00f3_sticos || '')}>
                        {extractTextFromHTML(patient.diagn_x00f3_sticos || '')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatDate(patient.created || patient.created_datetime)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button
                          onClick={() => setSelectedPatient(patient)}
                          className="text-blue-600 hover:text-blue-900 flex items-center gap-1"
                        >
                          <Eye className="w-4 h-4" />
                          Ver
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPatients.map((patient) => {
            const age = calculateAge(patient.data_x0020_de_x0020_nascimento);
            const imc = calculateIMC(Number(patient.peso) || 0, Number(patient.altura_x0020__x0028_cm_x0029_) || 0);
            
            return (
              <div key={patient.id} className="bg-white p-6 rounded-lg shadow-sm border hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">
                      {patient.nome} {patient.sobrenome}
                    </h3>
                    <p className="text-sm text-gray-600">Prontuário: {patient.prontu_x00c1_rio}</p>
                  </div>
                  <button
                    onClick={() => setSelectedPatient(patient)}
                    className="text-blue-600 hover:text-blue-900"
                  >
                    <Eye className="w-5 h-5" />
                  </button>
                </div>
                
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Idade:</span>
                    <span className="font-medium">{age} anos</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Altura:</span>
                    <span className="font-medium">{(Number(patient.altura_x0020__x0028_cm_x0029_) || 0).toFixed(0)} cm</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Peso:</span>
                    <span className="font-medium">{(Number(patient.peso) || 0).toFixed(1)} kg</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">IMC:</span>
                    <span className="font-medium">{imc.toFixed(1)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Diagnóstico:</span>
                    <span className="font-medium text-xs" title={extractTextFromHTML(patient.diagn_x00f3_sticos || '')}>
                      {extractTextFromHTML(patient.diagn_x00f3_sticos || '').length > 30 
                        ? extractTextFromHTML(patient.diagn_x00f3_sticos || '').substring(0, 30) + '...'
                        : extractTextFromHTML(patient.diagn_x00f3_sticos || '')
                      }
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Cadastrado em:</span>
                    <span className="font-medium">{formatDate(patient.created || patient.created_datetime)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Detalhes */}
      {selectedPatient && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">
                    {selectedPatient.nome} {selectedPatient.sobrenome}
                  </h2>
                  <p className="text-gray-600">Prontuário: {selectedPatient.prontu_x00c1_rio}</p>
                </div>
                <button
                  onClick={() => setSelectedPatient(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Dados Pessoais</h3>
                  <div className="space-y-2 text-sm">
                    <div>
                      <span className="text-gray-600">Data de Nascimento:</span>
                      <span className="ml-2 font-medium">{selectedPatient.data_x0020_de_x0020_nascimento}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Idade:</span>
                      <span className="ml-2 font-medium">{calculateAge(selectedPatient.data_x0020_de_x0020_nascimento)} anos</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Dados Físicos</h3>
                  <div className="space-y-2 text-sm">
                    <div>
                      <span className="text-gray-600">Altura:</span>
                      <span className="ml-2 font-medium">{(Number(selectedPatient.altura_x0020__x0028_cm_x0029_) || 0).toFixed(0)} cm</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Peso:</span>
                      <span className="ml-2 font-medium">{(Number(selectedPatient.peso) || 0).toFixed(1)} kg</span>
                    </div>
                    <div>
                      <span className="text-gray-600">IMC:</span>
                      <span className="ml-2 font-medium">
                        {calculateIMC(Number(selectedPatient.peso) || 0, Number(selectedPatient.altura_x0020__x0028_cm_x0029_) || 0).toFixed(1)}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-600">Classificação:</span>
                      <span className="ml-2 font-medium">
                        {getIMCClassification(calculateIMC(Number(selectedPatient.peso) || 0, Number(selectedPatient.altura_x0020__x0028_cm_x0029_) || 0))}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="md:col-span-2">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Informações do Sistema</h3>
                  <div className="space-y-2 text-sm">
                    <div>
                      <span className="text-gray-600">Diagnóstico:</span>
                      <span className="ml-2 font-medium">{extractTextFromHTML(selectedPatient.diagn_x00f3_sticos || '')}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Data de Criação:</span>
                      <span className="ml-2 font-medium">{formatDate(selectedPatient.created || selectedPatient.created_datetime)}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setSelectedPatient(null)}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Novo Paciente */}
      {showNewPatientModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <div className="flex items-center">
                  <UserPlus className="w-6 h-6 text-primary-600 mr-3" />
                  <h2 className="text-2xl font-bold text-gray-900">Cadastrar Novo Paciente</h2>
                </div>
                <button
                  onClick={() => setShowNewPatientModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleCreatePatient} className="space-y-6">
                {/* Dados Pessoais */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-blue-900 mb-4">Dados Pessoais</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Nome *
                      </label>
                      <input
                        type="text"
                        value={newPatientForm.nome}
                        onChange={(e) => updateNewPatientForm('nome', e.target.value)}
                        className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Sobrenome *
                      </label>
                      <input
                        type="text"
                        value={newPatientForm.sobrenome}
                        onChange={(e) => updateNewPatientForm('sobrenome', e.target.value)}
                        className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                        required
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Data de Nascimento *
                      </label>
                      <input
                        type="date"
                        value={newPatientForm.data_x0020_de_x0020_nascimento}
                        onChange={(e) => updateNewPatientForm('data_x0020_de_x0020_nascimento', e.target.value)}
                        className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Dados Físicos */}
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-green-900 mb-4">Dados Físicos</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Altura (cm) *
                      </label>
                      <input
                        type="number"
                        min="50"
                        max="250"
                        step="0.1"
                        value={newPatientForm.altura_x0020__x0028_cm_x0029_ || ''}
                        onChange={(e) => updateNewPatientForm('altura_x0020__x0028_cm_x0029_', parseFloat(e.target.value) || 0)}
                        className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                        placeholder="Ex: 170"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Peso (kg) *
                      </label>
                      <input
                        type="number"
                        min="20"
                        max="300"
                        step="0.1"
                        value={newPatientForm.peso || ''}
                        onChange={(e) => updateNewPatientForm('peso', parseFloat(e.target.value) || 0)}
                        className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                        placeholder="Ex: 70.5"
                        required
                      />
                    </div>
                  </div>
                  
                  {/* Mostrar IMC calculado */}
                  {newPatientForm.altura_x0020__x0028_cm_x0029_ > 0 && newPatientForm.peso > 0 && (
                    <div className="mt-4 p-3 bg-white border border-green-300 rounded-lg">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-700">IMC Calculado:</span>
                        <div className="text-right">
                          <span className="text-lg font-bold text-green-700">
                            {calculateIMC(newPatientForm.peso, newPatientForm.altura_x0020__x0028_cm_x0029_).toFixed(1)}
                          </span>
                          <div className="text-sm text-gray-600">
                            {getIMCClassification(calculateIMC(newPatientForm.peso, newPatientForm.altura_x0020__x0028_cm_x0029_))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Informações Médicas */}
                <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-orange-900 mb-4">Informações Médicas</h3>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Diagnósticos
                    </label>
                    <textarea
                      value={newPatientForm.diagn_x00f3_sticos}
                      onChange={(e) => updateNewPatientForm('diagn_x00f3_sticos', e.target.value)}
                      rows={4}
                      className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                      placeholder="Descreva os diagnósticos e condições médicas do paciente..."
                    />
                  </div>
                </div>

                {/* Botões */}
                <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => setShowNewPatientModal(false)}
                    className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                    disabled={isSubmitting}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    {isSubmitting ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        Cadastrando...
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-4 h-4" />
                        Cadastrar Paciente
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientRegistrationPage;