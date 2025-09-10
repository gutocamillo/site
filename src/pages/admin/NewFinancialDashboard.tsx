// src/pages/admin/NewFinancialDashboard.tsx - VERSÃO FINAL COMPLETA

import React, { useEffect, useState, useMemo } from 'react';
import { 
  DollarSign, 
  Users, 
  TrendingUp, 
  AlertCircle, 
  Calendar,
  FileText,
  Package,
  Clock,
  CheckCircle,
  XCircle,
  Eye,
  Send,
  Plus,
  Settings,
  AlertTriangle,
  BarChart3,
  Download
} from 'lucide-react';
import { PatientService } from '../../services/PatientService';
import { AlertService, PackageAlert } from '../../services/AlertService';
import { ReportService } from '../../services/ReportService';
import { InvoiceService } from '../../services/InvoiceService';
import { UnifiedPatient, FinancialMetrics } from '../../types/unified-financial';
import PatientFinancialModal from '../../components/finance/PatientFinancialModal';
import AlertsPanel from '../../components/finance/AlertsPanel';
import ReportsPanel from '../../components/finance/ReportsPanel';
import InvoicesPanel from '../../components/finance/InvoicesPanel';

interface DashboardState {
  patients: UnifiedPatient[];
  metrics: FinancialMetrics | null;
  selectedPatient: UnifiedPatient | null;
  loading: boolean;
  error: string | null;
}

export default function NewFinancialDashboard() {
  const [state, setState] = useState<DashboardState>({
    patients: [],
    metrics: null,
    selectedPatient: null,
    loading: true,
    error: null,
  });

  const [activeTab, setActiveTab] = useState<'overview' | 'patients' | 'invoices' | 'reports'>('overview');
  const [showFinancialModal, setShowFinancialModal] = useState(false);
  const [alerts, setAlerts] = useState<PackageAlert[]>([]);

  // Carrega dados iniciais
  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));

      const patients = await PatientService.getAllPatients();
      const currentMonth = new Date().toISOString().substring(0, 7); // YYYY-MM
      const metrics = await PatientService.calculateMonthlyMetrics(currentMonth);
      
      // Calcular alertas
      const packageAlerts = AlertService.calculatePackageAlerts(patients);
      setAlerts(packageAlerts);

      setState(prev => ({
        ...prev,
        patients,
        metrics,
        loading: false,
      }));
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error.message,
        loading: false,
      }));
    }
  };

  const createTestData = async () => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));

      // Paciente 1 - Com pacote próximo do vencimento
      const patient1Data = {
        name: 'João Silva',
        email: 'joao@email.com',
        phone: '(11) 99999-1111',
        cpf: '123.456.789-00',
      };
      
      const patient1Id = await PatientService.createPatient(patient1Data);
      
      // Pacote que vence em 5 dias (crítico)
      const fiveDaysFromNow = new Date();
      fiveDaysFromNow.setDate(fiveDaysFromNow.getDate() - 25); // Pago há 25 dias, validade 30 = resta 5 dias
      
      const patient1Financial = {
        active: true,
        hasPackage: true,
        individualSessionPrice: 150,
        packageInfo: {
          packageId: 'pkg_001',
          packageName: 'Pacote Profissional',
          price: 1200,
          sessionsContracted: 12,
          validityDays: 30,
          paymentDate: fiveDaysFromNow.toISOString(),
          additionalSessionPrice: 80,
          notes: 'Pacote próximo do vencimento'
        }
      };
      
      await PatientService.updateFinancialProfile(patient1Id, patient1Financial);
      
      // Adicionar algumas sessões realizadas
      await PatientService.addAppointment(patient1Id, {
        date: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
        duration: 60,
        status: 'completed',
        notes: 'Sessão 1'
      });
      
      await PatientService.addAppointment(patient1Id, {
        date: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
        duration: 60,
        status: 'completed',
        notes: 'Sessão 2'
      });

      // Adicionar fatura de teste
      const invoice1 = await InvoiceService.generateInvoiceForPatient(patient1Id, new Date().toISOString().substring(0, 7));
      await PatientService.addInvoice(patient1Id, invoice1);

      // Paciente 2 - Com pacote vencido
      const patient2Data = {
        name: 'Maria Santos',
        email: 'maria@email.com',
        phone: '(11) 99999-2222',
        cpf: '987.654.321-00',
      };
      
      const patient2Id = await PatientService.createPatient(patient2Data);
      
      // Pacote vencido há 3 dias
      const expiredDate = new Date();
      expiredDate.setDate(expiredDate.getDate() - 33); // Pago há 33 dias, validade 30 = vencido há 3 dias
      
      const patient2Financial = {
        active: true,
        hasPackage: true,
        individualSessionPrice: 150,
        packageInfo: {
          packageId: 'pkg_002',
          packageName: 'Pacote Básico',
          price: 800,
          sessionsContracted: 8,
          validityDays: 30,
          paymentDate: expiredDate.toISOString(),
          additionalSessionPrice: 100,
          notes: 'Pacote vencido - renovar'
        }
      };
      
      await PatientService.updateFinancialProfile(patient2Id, patient2Financial);

      // Paciente 3 - Sem pacote (não gera alerta)
      const patient3Data = {
        name: 'Pedro Costa',
        email: 'pedro@email.com',
        phone: '(11) 99999-3333',
        cpf: '456.789.123-00',
      };
      
      const patient3Id = await PatientService.createPatient(patient3Data);
      
      const patient3Financial = {
        active: true,
        hasPackage: false,
        individualSessionPrice: 150,
      };
      
      await PatientService.updateFinancialProfile(patient3Id, patient3Financial);

      // Recarregar dados
      await loadDashboardData();
      
      alert('✅ Dados de teste criados com sucesso!\n\nForam criados:\n- 1 paciente com pacote crítico (5 dias)\n- 1 paciente com pacote vencido\n- 1 paciente sem pacote\n\nVeja os alertas na Visão Geral!');
      
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: `Erro ao criar dados de teste: ${error.message}`,
        loading: false,
      }));
    }
  };

  const migrateRealData = async () => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));

      console.log('🚀 Iniciando migração de dados reais...');
      
      // Recarregar dados (agora usando a coleção existente)
      await loadDashboardData();

      const message = `✅ Migração concluída!\n\n` +
                     `📊 Pacientes carregados: ${state.patients.length}\n\n` +
                     `Agora o sistema usa diretamente a coleção 'cadastro_de_pacientes'.\n` +
                     `Configure os dados financeiros clicando em 'Configurar' em cada paciente.`;

      alert(message);

    } catch (error) {
      setState(prev => ({
        ...prev,
        error: `Erro na migração: ${error.message}`,
        loading: false,
      }));
      
      alert(`❌ Erro na migração: ${error.message}`);
    }
  };

  // Dados computados
  const computedData = useMemo(() => {
    const activePatients = state.patients.filter(p => p.financialProfile.active);
    const inactivePatients = state.patients.filter(p => !p.financialProfile.active);
    const patientsWithPackage = activePatients.filter(p => p.financialProfile.hasPackage);
    
    const openInvoices = state.patients.flatMap(p => 
      p.invoices.filter(inv => inv.status === 'open' || inv.status === 'pending')
    );
    
    const overdueInvoices = state.patients.flatMap(p => 
      p.invoices.filter(inv => inv.status === 'overdue')
    );

    // Calcular receita estimada do mês atual
    const currentMonth = new Date().toISOString().substring(0, 7);
    let estimatedRevenue = 0;
    let pendingRevenue = 0;
    let overdueRevenue = 0;

    activePatients.forEach(patient => {
      if (patient.financialProfile.hasPackage && patient.financialProfile.packageInfo) {
        estimatedRevenue += patient.financialProfile.packageInfo.price;
      } else {
        // Estimar baseado em sessões médias (4 por mês)
        estimatedRevenue += patient.financialProfile.individualSessionPrice * 4;
      }
    });

    openInvoices.forEach(inv => {
      pendingRevenue += inv.total;
    });

    overdueInvoices.forEach(inv => {
      overdueRevenue += inv.total;
    });

    return {
      activePatients,
      inactivePatients,
      patientsWithPackage,
      openInvoices,
      overdueInvoices,
      estimatedRevenue,
      pendingRevenue,
      overdueRevenue,
    };
  }, [state.patients]);

  const handlePatientSelect = (patient: UnifiedPatient) => {
    setState(prev => ({ ...prev, selectedPatient: patient }));
  };

  const openFinancialModal = (patient: UnifiedPatient) => {
    handlePatientSelect(patient);
    setShowFinancialModal(true);
  };

  const handleAlertClick = (patientId: string) => {
    const patient = state.patients.find(p => p.id === patientId);
    if (patient) {
      openFinancialModal(patient);
    }
  };

  if (state.loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Carregando dashboard...</div>
      </div>
    );
  }

  if (state.error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <div className="text-red-800">Erro: {state.error}</div>
        <button 
          onClick={loadDashboardData}
          className="mt-2 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard Financeiro</h1>
          <p className="text-gray-600 mt-1">Sistema completo de gestão financeira integrado</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={createTestData}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Dados de Teste
          </button>
          <button 
            onClick={migrateRealData}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2"
          >
            <Users className="w-4 h-4" />
            Carregar Dados
          </button>
          <button 
            onClick={loadDashboardData}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
          >
            <TrendingUp className="w-4 h-4" />
            Atualizar
          </button>
        </div>
      </div>

      {/* Status do Sistema */}
      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <div className="flex items-center gap-2">
          <CheckCircle className="w-5 h-5 text-green-600" />
          <span className="text-green-800 font-medium">
            ✅ Sistema Financeiro Completo - Integrado com cadastro_de_pacientes
          </span>
        </div>
        <div className="text-sm text-green-700 mt-1">
          Todas as funcionalidades implementadas: Pacientes, Alertas, Relatórios, Faturas, WhatsApp
        </div>
      </div>

      {/* Alertas de Vencimento */}
      {alerts.length > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-orange-600" />
            <span className="text-orange-800 font-medium">
              ⚠️ {alerts.length} alerta{alerts.length !== 1 ? 's' : ''} de vencimento de pacote{alerts.length !== 1 ? 's' : ''}!
            </span>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'overview', label: 'Visão Geral', icon: BarChart3 },
            { id: 'patients', label: 'Pacientes', icon: Users },
            { id: 'invoices', label: 'Faturas', icon: FileText },
            { id: 'reports', label: 'Relatórios', icon: Download },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
              {tab.id === 'overview' && alerts.length > 0 && (
                <span className="bg-orange-500 text-white text-xs rounded-full px-2 py-0.5 ml-1">
                  {alerts.length}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* Visão Geral */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Cards de Métricas Principais */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-xl border shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Pacientes Ativos</p>
                  <p className="text-2xl font-bold text-green-600">{computedData.activePatients.length}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {state.patients.length} total
                  </p>
                </div>
                <Users className="w-8 h-8 text-green-600" />
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl border shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Receita Estimada</p>
                  <p className="text-2xl font-bold text-blue-600">
                    R$ {computedData.estimatedRevenue.toFixed(0)}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Este mês</p>
                </div>
                <DollarSign className="w-8 h-8 text-blue-600" />
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl border shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Receita Pendente</p>
                  <p className="text-2xl font-bold text-yellow-600">
                    R$ {computedData.pendingRevenue.toFixed(0)}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {computedData.openInvoices.length} faturas
                  </p>
                </div>
                <Clock className="w-8 h-8 text-yellow-600" />
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl border shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Em Atraso</p>
                  <p className="text-2xl font-bold text-red-600">
                    R$ {computedData.overdueRevenue.toFixed(0)}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {computedData.overdueInvoices.length} vencidas
                  </p>
                </div>
                <AlertTriangle className="w-8 h-8 text-red-600" />
              </div>
            </div>
          </div>

          {/* Alertas de Vencimento */}
          <AlertsPanel 
            alerts={alerts} 
            onPatientClick={handleAlertClick}
          />

          {/* Métricas Detalhadas */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-xl border shadow-sm">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Package className="w-5 h-5" />
                Distribuição de Pacientes
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Com Pacote:</span>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{computedData.patientsWithPackage.length}</span>
                    <div className="w-16 bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-purple-600 h-2 rounded-full" 
                        style={{ 
                          width: `${(computedData.patientsWithPackage.length / Math.max(computedData.activePatients.length, 1)) * 100}%` 
                        }}
                      ></div>
                    </div>
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Sessões Avulsas:</span>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">
                      {computedData.activePatients.length - computedData.patientsWithPackage.length}
                    </span>
                    <div className="w-16 bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-blue-600 h-2 rounded-full" 
                        style={{ 
                          width: `${((computedData.activePatients.length - computedData.patientsWithPackage.length) / Math.max(computedData.activePatients.length, 1)) * 100}%` 
                        }}
                      ></div>
                    </div>
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Inativos:</span>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{computedData.inactivePatients.length}</span>
                    <div className="w-16 bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-gray-600 h-2 rounded-full" 
                        style={{ 
                          width: `${(computedData.inactivePatients.length / Math.max(state.patients.length, 1)) * 100}%` 
                        }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl border shadow-sm">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                Status dos Alertas
              </h3>
              <div className="space-y-3">
                {alerts.length === 0 ? (
                  <div className="text-center py-4 text-gray-500">
                    <CheckCircle className="w-8 h-8 mx-auto mb-2 text-green-500" />
                    <p>Nenhum alerta ativo</p>
                    <p className="text-sm">Todos os pacotes estão em dia</p>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Críticos (≤3 dias):</span>
                      <span className="font-medium text-red-600">
                        {alerts.filter(a => a.urgency === 'critical').length}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Atenção (≤7 dias):</span>
                      <span className="font-medium text-orange-600">
                        {alerts.filter(a => a.urgency === 'warning').length}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Vencidos:</span>
                      <span className="font-medium text-red-800">
                        {alerts.filter(a => a.urgency === 'expired').length}
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Aba Pacientes */}
      {activeTab === 'patients' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Lista de Pacientes */}
            <div className="lg:col-span-2">
              <div className="bg-white rounded-xl border shadow-sm">
                <div className="p-4 border-b">
                  <h3 className="text-lg font-semibold">Pacientes ({state.patients.length})</h3>
                </div>
                <div className="divide-y max-h-96 overflow-y-auto">
                  {state.patients.map(patient => (
                    <div 
                      key={patient.id}
                      className={`p-4 hover:bg-gray-50 ${
                        state.selectedPatient?.id === patient.id ? 'bg-blue-50' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div 
                          className="cursor-pointer flex-1"
                          onClick={() => handlePatientSelect(patient)}
                        >
                          <div className="font-medium">{patient.personalData.name}</div>
                          <div className="text-sm text-gray-500">
                            {patient.personalData.phone} • {patient.personalData.email}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {patient.financialProfile.active ? (
                            <CheckCircle className="w-4 h-4 text-green-500" />
                          ) : (
                            <XCircle className="w-4 h-4 text-red-500" />
                          )}
                          {patient.financialProfile.hasPackage && (
                            <Package className="w-4 h-4 text-purple-500" />
                          )}
                          {/* Indicador de alerta */}
                          {alerts.some(alert => alert.patientId === patient.id) && (
                            <AlertTriangle className="w-4 h-4 text-orange-500" />
                          )}
                          <button
                            onClick={() => openFinancialModal(patient)}
                            className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 flex items-center gap-1"
                          >
                            <Settings className="w-3 h-3" />
                            Configurar
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Detalhes do Paciente Selecionado */}
            <div>
              {state.selectedPatient ? (
                <div className="bg-white rounded-xl border shadow-sm">
                  <div className="p-4 border-b">
                    <h3 className="text-lg font-semibold">{state.selectedPatient.personalData.name}</h3>
                  </div>
                  <div className="p-4 space-y-4">
                    {/* Status */}
                    <div>
                      <div className="text-sm font-medium text-gray-600 mb-1">Status</div>
                      <div className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                        state.selectedPatient.financialProfile.active 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {state.selectedPatient.financialProfile.active ? 'Ativo' : 'Inativo'}
                      </div>
                    </div>

                    {/* Alerta */}
                    {alerts.some(alert => alert.patientId === state.selectedPatient.id) && (
                      <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-orange-600" />
                          <span className="text-sm font-medium text-orange-800">
                            Pacote próximo do vencimento
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Pacote */}
                    {state.selectedPatient.financialProfile.hasPackage && state.selectedPatient.financialProfile.packageInfo && (
                      <div>
                        <div className="text-sm font-medium text-gray-600 mb-1">Pacote Atual</div>
                        <div className="text-sm">
                          <div>{state.selectedPatient.financialProfile.packageInfo.packageName}</div>
                          <div className="text-gray-500">
                            {state.selectedPatient.financialProfile.packageInfo.sessionsContracted} sessões • 
                            R$ {state.selectedPatient.financialProfile.packageInfo.price.toFixed(2)}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Agendamentos */}
                    <div>
                      <div className="text-sm font-medium text-gray-600 mb-1">Agendamentos</div>
                      <div className="text-sm text-gray-500">
                        {state.selectedPatient.appointments.length} agendamentos registrados
                      </div>
                    </div>

                    {/* Faturas */}
                    <div>
                      <div className="text-sm font-medium text-gray-600 mb-1">Faturas</div>
                      <div className="text-sm text-gray-500">
                        {state.selectedPatient.invoices.length} faturas registradas
                      </div>
                    </div>

                    {/* Botão Configurar */}
                    <button
                      onClick={() => openFinancialModal(state.selectedPatient)}
                      className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2"
                    >
                      <Settings className="w-4 h-4" />
                      Configurar Financeiro
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-xl border shadow-sm p-8 text-center text-gray-500">
                  <Eye className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  Selecione um paciente para ver os detalhes
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Aba Faturas */}
      {activeTab === 'invoices' && (
        <InvoicesPanel patients={state.patients} />
      )}

      {/* Aba Relatórios */}
      {activeTab === 'reports' && (
        <ReportsPanel 
          patients={state.patients}
          selectedPatient={state.selectedPatient}
          onPatientSelect={handlePatientSelect}
        />
      )}

      {/* Modal Financeiro */}
      {showFinancialModal && state.selectedPatient && (
        <PatientFinancialModal
          patient={state.selectedPatient}
          isOpen={showFinancialModal}
          onClose={() => setShowFinancialModal(false)}
          onUpdate={loadDashboardData}
        />
      )}
    </div>
  );
}