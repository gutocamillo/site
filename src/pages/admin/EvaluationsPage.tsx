import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { collection, onSnapshot, query, orderBy, doc, updateDoc, writeBatch, getDoc, addDoc, where, limit, Timestamp, getDocs } from 'firebase/firestore';
import { Search, Users, Activity, TrendingUp, Eye, Download, Grid, List, Edit, Save, X, FileText, Calendar, User, PlusCircle, Printer } from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import PatientRegistrationPage from './PatientRegistrationPage';
import { db } from '../../config/firebase';

interface ProntuarioData {
  id: string;
  prontu_x00e1_riolookupid: string;
  data_x0020__x002f__x0020_hora: string;
  outras_x0020_interven_x00e7__x00: string;
  created?: any;
  created_datetime?: any;
  nome_paciente?: string;
  sobrenome_paciente?: string;
  numero_prontuario?: string;
  [key: string]: any;
}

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

const EvaluationsPage: React.FC = () => {
  const { user } = useAuth();
  const [activeSubTab, setActiveSubTab] = useState<'patients' | 'prontuario'>('patients');
  const [prontuarios, setProntuarios] = useState<ProntuarioData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<PatientData | null>(null);
  const [selectedProntuario, setSelectedProntuario] = useState<ProntuarioData | null>(null);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [showNewProntuarioModal, setShowNewProntuarioModal] = useState(false);
  const [availablePatients, setAvailablePatients] = useState<PatientData[]>([]);
  const [newProntuarioForm, setNewProntuarioForm] = useState({
    selectedPatientId: '',
    datetime: new Date().toISOString().slice(0, 16),
    evolution: ''
  });
  const [lastEvolution, setLastEvolution] = useState<string>('');
  const [showLastEvolution, setShowLastEvolution] = useState(false);
  const [isSubmittingProntuario, setIsSubmittingProntuario] = useState(false);

  // Função para imprimir evolução
  const printEvolution = (prontuario: ProntuarioData) => {
    const evolutionText = extractTextFromHTML(prontuario.outras_x0020_interven_x00e7__x00 || '');
    const patientName = `${prontuario.nome_paciente || ''} ${prontuario.sobrenome_paciente || ''}`.trim();
    const attendanceDate = formatDate(prontuario.data_x0020__x002f__x0020_hora, true);
    const creationDate = formatDate(prontuario.created || prontuario.created_datetime, true);
    const doctorName = user?.displayName || 'Profissional Responsável';
    
    // Criar elemento temporário para impressão
    const printContent = `
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Evolução - ${patientName}</title>
        <style>
          @page {
            size: A4;
            margin: 2cm;
          }
          
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          
          body {
            font-family: 'Times New Roman', serif;
            font-size: 12pt;
            line-height: 1.6;
            color: #000;
            background: white;
          }
          
          .header {
            text-align: center;
            border-bottom: 2px solid #2563eb;
            padding-bottom: 20px;
            margin-bottom: 30px;
          }
          
          .clinic-name {
            font-size: 24pt;
            font-weight: bold;
            color: #2563eb;
            margin-bottom: 5px;
          }
          
          .clinic-subtitle {
            font-size: 14pt;
            color: #666;
            margin-bottom: 10px;
          }
          
          .clinic-info {
            font-size: 10pt;
            color: #666;
            line-height: 1.4;
          }
          
          .document-title {
            text-align: center;
            font-size: 18pt;
            font-weight: bold;
            margin: 30px 0;
            text-transform: uppercase;
            letter-spacing: 1px;
          }
          
          .patient-info {
            background: #f8f9fa;
            border: 1px solid #dee2e6;
            border-radius: 5px;
            padding: 15px;
            margin-bottom: 25px;
          }
          
          .patient-info h3 {
            font-size: 14pt;
            font-weight: bold;
            margin-bottom: 10px;
            color: #2563eb;
          }
          
          .info-row {
            display: flex;
            margin-bottom: 8px;
          }
          
          .info-label {
            font-weight: bold;
            width: 180px;
            flex-shrink: 0;
          }
          
          .info-value {
            flex: 1;
          }
          
          .evolution-content {
            margin: 25px 0;
            min-height: 300px;
          }
          
          .evolution-content h3 {
            font-size: 14pt;
            font-weight: bold;
            margin-bottom: 15px;
            color: #2563eb;
            border-bottom: 1px solid #dee2e6;
            padding-bottom: 5px;
          }
          
          .evolution-text {
            text-align: justify;
            white-space: pre-wrap;
            line-height: 1.8;
            font-size: 12pt;
          }
          
          .signature-section {
            margin-top: 50px;
            page-break-inside: avoid;
          }
          
          .signature-line {
            border-top: 1px solid #000;
            width: 300px;
            margin: 40px auto 10px;
            text-align: center;
          }
          
          .signature-info {
            text-align: center;
            font-size: 11pt;
            line-height: 1.4;
          }
          
          .footer {
            margin-top: 50px;
            text-align: center;
            font-size: 9pt;
            color: #666;
            border-top: 1px solid #dee2e6;
            padding-top: 10px;
          }
          
          .print-date {
            text-align: right;
            margin-bottom: 20px;
            font-size: 9pt;
            color: #666;
          }
          
          @media print {
            body {
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
          }
        </style>
      </head>
      <body>
        <div class="print-date">
          Impresso em: ${new Date().toLocaleString('pt-BR')}
        </div>
        
        <div class="header">
          <div class="clinic-name">REVALIDATIE</div>
          <div class="clinic-subtitle">Fisioterapia e Reabilitação Cardiorrespiratória e Oncológica</div>
          <div class="clinic-info">
            Av. Tiradentes, 501, Torre 2, Sala 201 - Jd Shangri-lá<br>
            Londrina - PR | CEP: 86070-545<br>
            Tel: (43) 3398-9011 | Email: revalidatie_londrina@outlook.com
          </div>
        </div>
        
        <div class="document-title">Evolução do Paciente</div>
        
        <div class="patient-info">
          <h3>Dados do Paciente</h3>
          <div class="info-row">
            <span class="info-label">Nome:</span>
            <span class="info-value">${patientName || 'Não informado'}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Prontuário:</span>
            <span class="info-value">${prontuario.numero_prontuario || 'Não informado'}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Data do Atendimento:</span>
            <span class="info-value">${attendanceDate}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Data de Registro:</span>
            <span class="info-value">${creationDate}</span>
          </div>
        </div>
        
        <div class="evolution-content">
          <h3>Evolução Clínica</h3>
          <div class="evolution-text">${evolutionText || 'Nenhuma evolução registrada'}</div>
        </div>
        
        <div class="signature-section">
          <div class="signature-line"></div>
          <div class="signature-info">
            <strong>${doctorName}</strong><br>
            Fisioterapeuta Responsável<br>
            CREFITO-8/XXXXXX
          </div>
        </div>
        
        <div class="footer">
          <div>
            Este documento foi gerado eletronicamente pelo sistema Revalidatie<br>
            Data de impressão: ${new Date().toLocaleString('pt-BR')} | Documento confidencial - uso restrito
          </div>
        </div>
      </body>
      </html>
    `;

    // Criar blob e URL para o documento
    const blob = new Blob([printContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    
    // Tentar abrir em nova aba primeiro
    const printWindow = window.open(url, '_blank');
    
    if (printWindow) {
      // Se conseguiu abrir, configurar impressão
      printWindow.onload = () => {
        setTimeout(() => {
          printWindow.print();
          printWindow.onafterprint = () => {
            printWindow.close();
            URL.revokeObjectURL(url);
          };
        }, 500);
      };
    } else {
      // Fallback: criar elemento iframe oculto para impressão
      const iframe = document.createElement('iframe');
      iframe.style.position = 'absolute';
      iframe.style.top = '-9999px';
      iframe.style.left = '-9999px';
      iframe.style.width = '0px';
      iframe.style.height = '0px';
      
      document.body.appendChild(iframe);
      
      const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
      if (iframeDoc) {
        iframeDoc.open();
        iframeDoc.write(printContent);
        iframeDoc.close();
        
        setTimeout(() => {
          iframe.contentWindow?.print();
          setTimeout(() => {
            document.body.removeChild(iframe);
            URL.revokeObjectURL(url);
          }, 1000);
        }, 500);
        
        toast.success('Documento enviado para impressão!');
      } else {
        // Último recurso: download do arquivo
        const link = document.createElement('a');
        link.href = url;
        link.download = `evolucao_${patientName.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.html`;
        link.click();
        URL.revokeObjectURL(url);
        toast.info('Arquivo HTML baixado. Abra-o no navegador para imprimir.');
      }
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

  // Carregar pacientes disponíveis para o dropdown
  const loadAvailablePatients = () => {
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

        setAvailablePatients(patientsData);
      });

      return unsubscribe;
    } catch (error) {
      console.error('Erro ao carregar pacientes:', error);
      toast.error('Erro ao carregar lista de pacientes');
      return () => {}; // Return no-op function for cleanup
    }
  };

  // Buscar última evolução do paciente
  const fetchLastEvolution = async (patientId: string) => {
    try {
      // Query without orderBy to avoid composite index requirement
      const prontuariosQuery = query(
        collection(db, 'prontuario'),
        where('prontu_x00e1_riolookupid', '==', patientId)
      );

      const snapshot = await getDocs(prontuariosQuery);
      
      if (!snapshot.empty) {
        // Sort by date in JavaScript and get the most recent
        const sortedDocs = snapshot.docs.sort((a, b) => {
          const dateA = new Date(a.data().data_x0020__x002f__x0020_hora);
          const dateB = new Date(b.data().data_x0020__x002f__x0020_hora);
          return dateB.getTime() - dateA.getTime(); // Descending order
        });
        
        const lastDoc = sortedDocs[0];
        const lastEvolutionText = lastDoc.data().outras_x0020_interven_x00e7__x00 || '';
        const cleanText = extractTextFromHTML(lastEvolutionText);
        
        if (cleanText && cleanText !== 'Não informado') {
          setLastEvolution(cleanText);
          setShowLastEvolution(true);
        } else {
          setShowLastEvolution(false);
        }
      } else {
        setShowLastEvolution(false);
      }
    } catch (error) {
      console.error('Erro ao buscar última evolução:', error);
      setShowLastEvolution(false);
    }
  };

  // Lidar com seleção de paciente
  const handlePatientSelection = (patientId: string) => {
    setNewProntuarioForm(prev => ({
      ...prev,
      selectedPatientId: patientId
    }));

    if (patientId) {
      fetchLastEvolution(patientId);
    } else {
      setShowLastEvolution(false);
      setLastEvolution('');
    }
  };

  // Copiar última evolução
  const copyLastEvolution = () => {
    setNewProntuarioForm(prev => ({
      ...prev,
      evolution: lastEvolution
    }));
    toast.success('Última evolução copiada!');
  };

  // Salvar novo prontuário
  const saveNewProntuario = async () => {
    if (!newProntuarioForm.selectedPatientId || !newProntuarioForm.datetime || !newProntuarioForm.evolution.trim()) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }

    try {
      setIsSubmittingProntuario(true);

      // Buscar dados do paciente selecionado
      const selectedPatient = availablePatients.find(p => p.id === newProntuarioForm.selectedPatientId);
      
      if (!selectedPatient) {
        toast.error('Paciente selecionado não encontrado');
        return;
      }

      // Preparar dados do novo prontuário
      const newProntuarioData = {
        prontu_x00e1_riolookupid: newProntuarioForm.selectedPatientId,
        data_x0020__x002f__x0020_hora: newProntuarioForm.datetime,
        outras_x0020_interven_x00e7__x00: newProntuarioForm.evolution,
        
        // Campos otimizados salvos automaticamente
        nome_paciente: selectedPatient.nome,
        sobrenome_paciente: selectedPatient.sobrenome,
        numero_prontuario: selectedPatient.prontu_x00c1_rio,
        
        // Metadados
        created_by: user?.uid,
        created_by_name: user?.displayName || 'Admin',
        created_at: Timestamp.now(),
        updated_at: Timestamp.now()
      };

      // Salvar no Firebase
      await addDoc(collection(db, 'prontuario'), newProntuarioData);

      toast.success('Prontuário criado com sucesso!');
      
      // Reset form e fechar modal
      setNewProntuarioForm({
        selectedPatientId: '',
        datetime: new Date().toISOString().slice(0, 16),
        evolution: ''
      });
      setShowLastEvolution(false);
      setLastEvolution('');
      setShowNewProntuarioModal(false);

    } catch (error) {
      console.error('Erro ao salvar prontuário:', error);
      toast.error('Erro ao salvar prontuário');
    } finally {
      setIsSubmittingProntuario(false);
    }
  };

  // Carregar prontuários do Firebase
  useEffect(() => {
    const loadProntuarios = () => {
      try {
        const prontuariosQuery = query(
          collection(db, 'prontuario'),
          orderBy('data_x0020__x002f__x0020_hora', 'desc')
        );

        const unsubscribe = onSnapshot(prontuariosQuery, async (snapshot) => {
          const prontuariosData: ProntuarioData[] = [];
          const documentsToUpdate: { id: string; data: any }[] = [];
          
          for (const docSnapshot of snapshot.docs) {
            const data = docSnapshot.data() as ProntuarioData;
            const prontuarioWithId = { id: docSnapshot.id, ...data };
            
            // Verificar se já tem os dados otimizados
            if (!data.nome_paciente || !data.sobrenome_paciente || !data.numero_prontuario) {
              // Buscar dados do paciente se tiver lookup ID
              if (data.prontu_x00e1_riolookupid) {
                try {
                  const patientDoc = await getDoc(doc(db, 'cadastro_de_pacientes', data.prontu_x00e1_riolookupid));
                  
                  if (patientDoc.exists()) {
                    const patientData = patientDoc.data();
                    
                    // Adicionar dados otimizados ao objeto
                    prontuarioWithId.nome_paciente = patientData.nome;
                    prontuarioWithId.sobrenome_paciente = patientData.sobrenome;
                    prontuarioWithId.numero_prontuario = patientData.prontu_x00c1_rio;
                    
                    // Preparar para salvar no documento
                    documentsToUpdate.push({
                      id: docSnapshot.id,
                      data: {
                        nome_paciente: patientData.nome,
                        sobrenome_paciente: patientData.sobrenome,
                        numero_prontuario: patientData.prontu_x00c1_rio,
                        updated_at: Timestamp.now()
                      }
                    });
                  }
                } catch (error) {
                  console.error(`Erro ao buscar paciente ${data.prontu_x00e1_riolookupid}:`, error);
                }
              }
            }
            
            prontuariosData.push(prontuarioWithId);
          }
          
          // Salvar otimizações em batch se houver
          if (documentsToUpdate.length > 0) {
            try {
              const batch = writeBatch(db);
              
              documentsToUpdate.forEach(({ id, data }) => {
                const docRef = doc(db, 'prontuario', id);
                batch.update(docRef, data);
              });
              
              await batch.commit();
              console.log(`✅ ${documentsToUpdate.length} documentos otimizados com dados do paciente`);
              toast.success(`${documentsToUpdate.length} prontuários otimizados com dados do paciente`);
            } catch (error) {
              console.error('Erro ao salvar otimizações:', error);
            }
          }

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

  // Carregar pacientes disponíveis
  useEffect(() => {
    const unsubscribe = loadAvailablePatients();
    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, []);

  // Filtrar prontuários
  const filteredProntuarios = prontuarios.filter(prontuario => {
    const searchLower = searchTerm.toLowerCase();
    const patientName = `${prontuario.nome_paciente || ''} ${prontuario.sobrenome_paciente || ''}`.toLowerCase();
    const prontuarioNumber = (prontuario.numero_prontuario || '').toLowerCase();
    
    return patientName.includes(searchLower) || prontuarioNumber.includes(searchLower);
  });

  // Calcular estatísticas
  const stats = {
    total: prontuarios.length,
    thisMonth: prontuarios.filter(p => {
      const date = new Date(p.data_x0020__x002f__x0020_hora);
      const now = new Date();
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    }).length,
    uniquePatients: new Set(prontuarios.map(p => p.prontu_x00e1_riolookupid)).size,
    recentEntries: prontuarios.filter(p => {
      const date = new Date(p.data_x0020__x002f__x0020_hora);
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      return date >= weekAgo;
    }).length
  };

  // Exportar para CSV
  const exportToCSV = () => {
    const headers = [
      'Número do Prontuário',
      'Nome do Paciente',
      'Data/Hora do Atendimento',
      'Evolução',
      'Data de Criação'
    ];

    const csvData = filteredProntuarios.map(prontuario => [
      prontuario.numero_prontuario || 'N/A',
      `${prontuario.nome_paciente || ''} ${prontuario.sobrenome_paciente || ''}`.trim() || 'Paciente não encontrado',
      formatDate(prontuario.data_x0020__x002f__x0020_hora, true),
      extractTextFromHTML(prontuario.outras_x0020_interven_x00e7__x00 || ''),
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
          <h1 className="text-2xl font-bold text-gray-900">Módulos de Avaliação</h1>
          <p className="text-gray-600">Gerencie cadastros de pacientes e prontuários</p>
        </div>
      </div>

      {/* Sub Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveSubTab('patients')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeSubTab === 'patients'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <Users className="w-4 h-4 inline mr-2" />
            Cadastro de Pacientes
          </button>
          <button
            onClick={() => setActiveSubTab('prontuario')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeSubTab === 'prontuario'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <FileText className="w-4 h-4 inline mr-2" />
            Prontuário
          </button>
        </nav>
      </div>

      {/* Content */}
      {activeSubTab === 'patients' ? (
        <PatientRegistrationPage />
      ) : (
        <div className="space-y-6">
          {/* Header da subaba Prontuário */}
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-xl font-bold text-gray-900">Prontuários</h2>
              <p className="text-gray-600">Gerencie os prontuários e evoluções dos pacientes</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setShowNewProntuarioModal(true)}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors flex items-center gap-2"
              >
                <PlusCircle className="w-4 h-4" />
                Novo Prontuário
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
                <Users className="w-8 h-8 text-orange-600" />
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-sm border">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Últimos 7 Dias</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.recentEntries}</p>
                </div>
                <Activity className="w-8 h-8 text-purple-600" />
              </div>
            </div>
          </div>

          {/* Busca */}
          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Buscar por nome do paciente ou número do prontuário..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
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
                        Número do Prontuário
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Nome do Paciente
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Data/Hora do Atendimento
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Evolução (Preview)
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
                    {filteredProntuarios.map((prontuario) => {
                      const evolutionText = extractTextFromHTML(prontuario.outras_x0020_interven_x00e7__x00 || '');
                      const evolutionPreview = evolutionText.length > 100 
                        ? evolutionText.substring(0, 100) + '...' 
                        : evolutionText;
                      
                      return (
                        <tr key={prontuario.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {prontuario.numero_prontuario || 'N/A'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {prontuario.nome_paciente && prontuario.sobrenome_paciente 
                              ? `${prontuario.nome_paciente} ${prontuario.sobrenome_paciente}`
                              : 'Paciente não encontrado'
                            }
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {formatDate(prontuario.data_x0020__x002f__x0020_hora, true)}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900 max-w-xs">
                            <div className="truncate" title={evolutionText}>
                              {evolutionPreview}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {formatDate(prontuario.created || prontuario.created_datetime)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <button
                              onClick={() => {
                                // Criar objeto de paciente para o modal
                                const patientForModal: PatientData = {
                                  id: prontuario.prontu_x00e1_riolookupid || '',
                                  prontu_x00c1_rio: prontuario.numero_prontuario || 'N/A',
                                  nome: prontuario.nome_paciente || 'Paciente',
                                  sobrenome: prontuario.sobrenome_paciente || 'não encontrado',
                                  data_x0020_de_x0020_nascimento: '',
                                  altura_x0020__x0028_cm_x0029_: 0,
                                  peso: 0
                                };
                                setSelectedPatient(patientForModal);
                                setSelectedProntuario(prontuario);
                              }}
                              className="text-blue-600 hover:text-blue-900 flex items-center gap-1 mr-3"
                            >
                              <Eye className="w-4 h-4" />
                              Ver
                            </button>
                            <button
                              onClick={() => printEvolution(prontuario)}
                              className="text-green-600 hover:text-green-900 flex items-center gap-1"
                              title="Imprimir evolução"
                            >
                              <Printer className="w-4 h-4" />
                              Imprimir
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
              {filteredProntuarios.map((prontuario) => {
                const evolutionText = extractTextFromHTML(prontuario.outras_x0020_interven_x00e7__x00 || '');
                const evolutionPreview = evolutionText.length > 150 
                  ? evolutionText.substring(0, 150) + '...' 
                  : evolutionText;
                
                return (
                  <div key={prontuario.id} className="bg-white p-6 rounded-lg shadow-sm border hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          {prontuario.nome_paciente && prontuario.sobrenome_paciente 
                            ? `${prontuario.nome_paciente} ${prontuario.sobrenome_paciente}`
                            : 'Paciente não encontrado'
                          }
                        </h3>
                        <p className="text-sm text-gray-600">
                          Prontuário: {prontuario.numero_prontuario || 'N/A'}
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          const patientForModal: PatientData = {
                            id: prontuario.prontu_x00e1_riolookupid || '',
                            prontu_x00c1_rio: prontuario.numero_prontuario || 'N/A',
                            nome: prontuario.nome_paciente || 'Paciente',
                            sobrenome: prontuario.sobrenome_paciente || 'não encontrado',
                            data_x0020_de_x0020_nascimento: '',
                            altura_x0020__x0028_cm_x0029_: 0,
                            peso: 0
                          };
                          setSelectedPatient(patientForModal);
                          setSelectedProntuario(prontuario);
                        }}
                        className="text-blue-600 hover:text-blue-900 mr-2"
                      >
                        <Eye className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => printEvolution(prontuario)}
                        className="text-green-600 hover:text-green-900"
                        title="Imprimir evolução"
                      >
                        <Printer className="w-5 h-5" />
                      </button>
                    </div>
                    
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Data/Hora:</span>
                        <span className="font-medium">{formatDate(prontuario.data_x0020__x002f__x0020_hora, true)}</span>
                      </div>
                      <div>
                        <span className="text-gray-600">Evolução:</span>
                        <p className="text-xs text-gray-700 mt-1 bg-gray-50 p-2 rounded" title={evolutionText}>
                          {evolutionPreview}
                        </p>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Criado em:</span>
                        <span className="font-medium">{formatDate(prontuario.created || prontuario.created_datetime)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Modal de Detalhes */}
          {selectedPatient && selectedProntuario && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                <div className="p-6">
                  <div className="flex justify-between items-start mb-6">
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900">
                        Detalhes do Paciente e Prontuário
                      </h2>
                      <p className="text-gray-600">
                        {selectedPatient.nome} {selectedPatient.sobrenome} - Prontuário: {selectedPatient.prontu_x00c1_rio}
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedPatient(null);
                        setSelectedProntuario(null);
                      }}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-6 h-6" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Dados do Paciente */}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
                        <User className="w-5 h-5 mr-2 text-blue-600" />
                        Dados do Paciente
                      </h3>
                      <div className="space-y-2 text-sm bg-blue-50 p-4 rounded-lg">
                        <div>
                          <span className="text-gray-600">Nome Completo:</span>
                          <span className="ml-2 font-medium">{selectedPatient.nome} {selectedPatient.sobrenome}</span>
                        </div>
                        <div>
                          <span className="text-gray-600">Número do Prontuário:</span>
                          <span className="ml-2 font-medium">{selectedPatient.prontu_x00c1_rio}</span>
                        </div>
                      </div>
                    </div>

                    {/* Dados do Prontuário */}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
                        <FileText className="w-5 h-5 mr-2 text-green-600" />
                        Dados do Atendimento
                      </h3>
                      <div className="space-y-2 text-sm bg-green-50 p-4 rounded-lg">
                        <div>
                          <span className="text-gray-600">Data/Hora do Atendimento:</span>
                          <span className="ml-2 font-medium">{formatDate(selectedProntuario.data_x0020__x002f__x0020_hora, true)}</span>
                        </div>
                        <div>
                          <span className="text-gray-600">Criado em:</span>
                          <span className="ml-2 font-medium">{formatDate(selectedProntuario.created || selectedProntuario.created_datetime, true)}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Evolução Completa */}
                  <div className="mt-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
                      <FileText className="w-5 h-5 mr-2 text-blue-600" />
                      Evolução do Paciente
                    </h3>
                    <div className="bg-white border border-blue-200 rounded-lg p-4 max-h-60 overflow-y-auto">
                      <div className="text-sm text-gray-700 whitespace-pre-wrap">
                        {extractTextFromHTML(selectedProntuario.outras_x0020_interven_x00e7__x00 || '') || 'Nenhuma evolução registrada'}
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 flex justify-end">
                    <button
                      onClick={() => selectedProntuario && printEvolution(selectedProntuario)}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors mr-3 flex items-center gap-2"
                    >
                      <Printer className="w-4 h-4" />
                      Imprimir
                    </button>
                    <button
                      onClick={() => {
                        setSelectedPatient(null);
                        setSelectedProntuario(null);
                      }}
                      className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                    >
                      Fechar
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Modal de Novo Prontuário */}
          {showNewProntuarioModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                <div className="p-6">
                  <div className="flex justify-between items-start mb-6">
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900">Novo Prontuário</h2>
                      <p className="text-gray-600">Criar nova entrada de prontuário para paciente</p>
                    </div>
                    <button
                      onClick={() => {
                        setShowNewProntuarioModal(false);
                        setNewProntuarioForm({
                          selectedPatientId: '',
                          datetime: new Date().toISOString().slice(0, 16),
                          evolution: ''
                        });
                        setShowLastEvolution(false);
                        setLastEvolution('');
                      }}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-6 h-6" />
                    </button>
                  </div>

                  <div className="space-y-6">
                    {/* Seleção de Paciente */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Paciente (Número do Prontuário) *
                      </label>
                      <select
                        value={newProntuarioForm.selectedPatientId}
                        onChange={(e) => handlePatientSelection(e.target.value)}
                        className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                        required
                      >
                        <option value="">Selecione um paciente...</option>
                        {availablePatients.map((patient) => (
                          <option key={patient.id} value={patient.id}>
                            {patient.prontu_x00c1_rio} - {patient.nome} {patient.sobrenome}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Data e Hora */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Data e Hora do Atendimento *
                      </label>
                      <input
                        type="datetime-local"
                        value={newProntuarioForm.datetime}
                        onChange={(e) => setNewProntuarioForm(prev => ({
                          ...prev,
                          datetime: e.target.value
                        }))}
                        className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                        required
                      />
                    </div>

                    {/* Última Evolução (se disponível) */}
                    {showLastEvolution && lastEvolution && (
                      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="font-medium text-yellow-800">Última Evolução Registrada</h4>
                          <button
                            onClick={copyLastEvolution}
                            className="px-3 py-1 bg-yellow-600 text-white text-sm rounded hover:bg-yellow-700 transition-colors"
                          >
                            Copiar
                          </button>
                        </div>
                        <div className="bg-white border border-yellow-300 rounded p-3 max-h-32 overflow-y-auto">
                          <p className="text-sm text-gray-700">
                            {lastEvolution.length > 200 ? lastEvolution.substring(0, 200) + '...' : lastEvolution}
                          </p>
                        </div>
                        <p className="text-xs text-yellow-700 mt-2">
                          ✅ Deseja copiar a última evolução registrada?
                        </p>
                      </div>
                    )}

                    {/* Evolução */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Evolução *
                      </label>
                      <textarea
                        value={newProntuarioForm.evolution}
                        onChange={(e) => setNewProntuarioForm(prev => ({
                          ...prev,
                          evolution: e.target.value
                        }))}
                        rows={8}
                        className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                        placeholder="Digite a evolução do paciente..."
                        required
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        {newProntuarioForm.evolution.length} caracteres
                      </p>
                    </div>
                  </div>

                  {/* Botões */}
                  <div className="mt-6 flex justify-end space-x-3">
                    <button
                      onClick={() => {
                        setShowNewProntuarioModal(false);
                        setNewProntuarioForm({
                          selectedPatientId: '',
                          datetime: new Date().toISOString().slice(0, 16),
                          evolution: ''
                        });
                        setShowLastEvolution(false);
                        setLastEvolution('');
                      }}
                      className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                      disabled={isSubmittingProntuario}
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={saveNewProntuario}
                      disabled={
                        isSubmittingProntuario || 
                        !newProntuarioForm.selectedPatientId || 
                        !newProntuarioForm.datetime || 
                        !newProntuarioForm.evolution.trim()
                      }
                      className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      {isSubmittingProntuario ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                          Salvando...
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4" />
                          Salvar Prontuário
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default EvaluationsPage;