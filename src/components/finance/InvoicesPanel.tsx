// src/components/finance/InvoicesPanel.tsx

import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Send, 
  Eye,
  Filter,
  Calendar,
  DollarSign,
  User,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  Settings,
  Download
} from 'lucide-react';
import { UnifiedPatient, Invoice } from '../../types/unified-financial';
import { InvoiceService, InvoiceFilter, InvoiceSummary } from '../../services/InvoiceService';

interface InvoicesPanelProps {
  patients: UnifiedPatient[];
}

export default function InvoicesPanel({ patients }: InvoicesPanelProps) {
  const [invoices, setInvoices] = useState<Array<Invoice & { patientName: string; patientId: string }>>([]);
  const [summary, setSummary] = useState<InvoiceSummary | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<(Invoice & { patientName: string; patientId: string }) | null>(null);
  const [filter, setFilter] = useState<InvoiceFilter>({});
  const [loading, setLoading] = useState(true);
  const [showBankingConfig, setShowBankingConfig] = useState(false);

  // Carrega faturas
  useEffect(() => {
    loadInvoices();
  }, [filter]);

  const loadInvoices = async () => {
    try {
      setLoading(true);
      const [invoicesData, summaryData] = await Promise.all([
        InvoiceService.getAllInvoices(filter),
        InvoiceService.getInvoicesSummary(filter)
      ]);
      
      setInvoices(invoicesData);
      setSummary(summaryData);
    } catch (error) {
      console.error('Erro ao carregar faturas:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateInvoiceStatus = async (patientId: string, invoiceId: string, newStatus: Invoice['status']) => {
    try {
      await InvoiceService.updateInvoiceStatus(patientId, invoiceId, newStatus);
      await loadInvoices(); // Recarregar
    } catch (error) {
      alert(`Erro ao atualizar status: ${error.message}`);
    }
  };

  const sendInvoiceWhatsApp = (invoice: Invoice & { patientName: string; patientId: string }) => {
    const patient = patients.find(p => p.id === invoice.patientId);
    if (!patient) {
      alert('Paciente não encontrado');
      return;
    }

    const message = InvoiceService.formatInvoiceForWhatsApp(invoice, true);
    const encodedMessage = encodeURIComponent(message);
    const phone = patient.personalData.phone.replace(/\D/g, '');
    
    const whatsappUrl = `https://wa.me/55${phone}?text=${encodedMessage}`;
    window.open(whatsappUrl, '_blank');
  };

  const getStatusIcon = (status: Invoice['status']) => {
    switch (status) {
      case 'paid':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'overdue':
        return <AlertTriangle className="w-4 h-4 text-red-500" />;
      case 'cancelled':
        return <XCircle className="w-4 h-4 text-gray-500" />;
      default:
        return <Clock className="w-4 h-4 text-yellow-500" />;
    }
  };

  const getStatusLabel = (status: Invoice['status']) => {
    switch (status) {
      case 'paid': return 'Pago';
      case 'overdue': return 'Vencido';
      case 'cancelled': return 'Cancelado';
      case 'open': return 'Aberto';
      default: return 'Pendente';
    }
  };

  const getStatusColor = (status: Invoice['status']) => {
    switch (status) {
      case 'paid': return 'bg-green-100 text-green-800';
      case 'overdue': return 'bg-red-100 text-red-800';
      case 'cancelled': return 'bg-gray-100 text-gray-800';
      default: return 'bg-yellow-100 text-yellow-800';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Carregando faturas...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Resumo */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl border shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total de Faturas</p>
                <p className="text-2xl font-bold text-gray-900">{summary.totalInvoices}</p>
              </div>
              <FileText className="w-8 h-8 text-blue-600" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Valor Pago</p>
                <p className="text-2xl font-bold text-green-600">
                  R$ {summary.paidAmount.toFixed(2)}
                </p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Em Aberto</p>
                <p className="text-2xl font-bold text-yellow-600">
                  R$ {summary.openAmount.toFixed(2)}
                </p>
              </div>
              <Clock className="w-8 h-8 text-yellow-600" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Em Atraso</p>
                <p className="text-2xl font-bold text-red-600">
                  R$ {summary.overdueAmount.toFixed(2)}
                </p>
              </div>
              <AlertTriangle className="w-8 h-8 text-red-600" />
            </div>
          </div>
        </div>
      )}

      {/* Filtros */}
      <div className="bg-white rounded-xl border shadow-sm">
        <div className="p-4 border-b">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Filtros
          </h3>
        </div>
        <div className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Paciente
              </label>
              <select
                value={filter.patientId || ''}
                onChange={(e) => setFilter(prev => ({ ...prev, patientId: e.target.value || undefined }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Todos os pacientes</option>
                {patients.map(patient => (
                  <option key={patient.id} value={patient.id}>
                    {patient.personalData.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Mês
              </label>
              <input
                type="month"
                value={filter.month || ''}
                onChange={(e) => setFilter(prev => ({ ...prev, month: e.target.value || undefined }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                value={filter.status || ''}
                onChange={(e) => setFilter(prev => ({ ...prev, status: e.target.value as any || undefined }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Todos os status</option>
                <option value="open">Aberto</option>
                <option value="paid">Pago</option>
                <option value="overdue">Vencido</option>
                <option value="cancelled">Cancelado</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                onClick={() => setFilter({})}
                className="w-full px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
              >
                Limpar Filtros
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Lista de Faturas */}
      <div className="bg-white rounded-xl border shadow-sm">
        <div className="p-4 border-b">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Faturas ({invoices.length})</h3>
            <button
              onClick={() => setShowBankingConfig(!showBankingConfig)}
              className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 flex items-center gap-1"
            >
              <Settings className="w-3 h-3" />
              Dados Bancários
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Paciente
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Mês
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tipo
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Valor
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {invoices.map(invoice => (
                <tr key={`${invoice.patientId}-${invoice.invoiceId}`} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <User className="w-4 h-4 text-gray-400 mr-2" />
                      <div className="text-sm font-medium text-gray-900">
                        {invoice.patientName}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(`${invoice.month}-01`).toLocaleDateString('pt-BR', { 
                      year: 'numeric', 
                      month: 'long' 
                    })}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {invoice.type === 'package' ? 'Pacote' : 
                     invoice.type === 'renewal' ? 'Renovação' : 'Individual'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    R$ {invoice.total.toFixed(2)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(invoice.status)}`}>
                      {getStatusIcon(invoice.status)}
                      {getStatusLabel(invoice.status)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setSelectedInvoice(invoice)}
                        className="text-blue-600 hover:text-blue-900"
                        title="Ver detalhes"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => sendInvoiceWhatsApp(invoice)}
                        className="text-green-600 hover:text-green-900"
                        title="Enviar por WhatsApp"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                      {invoice.status !== 'paid' && (
                        <button
                          onClick={() => updateInvoiceStatus(invoice.patientId, invoice.invoiceId, 'paid')}
                          className="text-green-600 hover:text-green-900"
                          title="Marcar como pago"
                        >
                          <CheckCircle className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {invoices.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>Nenhuma fatura encontrada</p>
              <p className="text-sm">Ajuste os filtros ou gere novas faturas</p>
            </div>
          )}
        </div>
      </div>

      {/* Modal de Detalhes da Fatura */}
      {selectedInvoice && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">Detalhes da Fatura</h2>
                <button 
                  onClick={() => setSelectedInvoice(null)}
                  className="p-2 hover:bg-gray-100 rounded-lg"
                >
                  ×
                </button>
              </div>
            </div>
            
            <div className="p-6 space-y-4">
              {/* Informações básicas */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-600">Paciente</label>
                  <div className="text-lg font-semibold">{selectedInvoice.patientName}</div>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Período</label>
                  <div className="text-lg font-semibold">{selectedInvoice.month}</div>
                </div>
              </div>

              {/* Itens */}
              <div>
                <label className="text-sm font-medium text-gray-600 mb-2 block">Itens</label>
                <div className="space-y-2">
                  {selectedInvoice.items.map((item, index) => (
                    <div key={index} className="flex justify-between p-3 bg-gray-50 rounded">
                      <div>
                        <div className="font-medium">{item.description}</div>
                        <div className="text-sm text-gray-500">
                          {new Date(item.date).toLocaleDateString('pt-BR')}
                        </div>
                      </div>
                      <div className="font-medium">
                        R$ {item.amount.toFixed(2)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Total */}
              <div className="border-t pt-4">
                <div className="flex justify-between text-lg font-semibold">
                  <span>Total:</span>
                  <span>R$ {selectedInvoice.total.toFixed(2)}</span>
                </div>
              </div>

              {/* Ações */}
              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => sendInvoiceWhatsApp(selectedInvoice)}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  Enviar WhatsApp
                </button>
                {selectedInvoice.status !== 'paid' && (
                  <button
                    onClick={() => {
                      updateInvoiceStatus(selectedInvoice.patientId, selectedInvoice.invoiceId, 'paid');
                      setSelectedInvoice(null);
                    }}
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Marcar como Pago
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

