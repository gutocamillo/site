// src/components/finance/ReportsPanel.tsx

import React, { useState } from 'react';
import { 
  FileText, 
  Download, 
  Send,
  Calendar,
  Package,
  User,
  DollarSign,
  Clock,
  CheckCircle
} from 'lucide-react';
import { UnifiedPatient } from '../../types/unified-financial';
import { ReportService, AttendanceReport } from '../../services/ReportService';

interface ReportsPanelProps {
  patients: UnifiedPatient[];
  selectedPatient: UnifiedPatient | null;
  onPatientSelect: (patient: UnifiedPatient) => void;
}

export default function ReportsPanel({ patients, selectedPatient, onPatientSelect }: ReportsPanelProps) {
  const [generatedReport, setGeneratedReport] = useState<AttendanceReport | null>(null);
  const [reportType, setReportType] = useState<'auto' | 'new_package' | 'renewal' | 'individual'>('auto');
  const [customPeriod, setCustomPeriod] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  });
  const [loading, setLoading] = useState(false);

  const generateReport = async () => {
    if (!selectedPatient) {
      alert('Selecione um paciente primeiro');
      return;
    }

    try {
      setLoading(true);
      let report: AttendanceReport;

      switch (reportType) {
        case 'new_package':
          report = ReportService.generateNewPackageReport(selectedPatient);
          break;
        case 'renewal':
          report = ReportService.generatePackageRenewalReport(
            selectedPatient, 
            customPeriod.startDate, 
            customPeriod.endDate
          );
          break;
        case 'individual':
          report = ReportService.generateIndividualSessionsReport(
            selectedPatient, 
            customPeriod.startDate, 
            customPeriod.endDate
          );
          break;
        default:
          report = ReportService.generateAutoReport(
            selectedPatient, 
            customPeriod.startDate, 
            customPeriod.endDate
          );
      }

      setGeneratedReport(report);
    } catch (error) {
      alert(`Erro ao gerar relatório: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const downloadReport = () => {
    if (!generatedReport) return;

    const content = ReportService.formatReportForPrint(generatedReport);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `relatorio_${generatedReport.patientName.replace(/\s+/g, '_')}_${generatedReport.reportId}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const sendReportWhatsApp = () => {
    if (!generatedReport || !selectedPatient) return;

    const content = ReportService.formatReportForPrint(generatedReport);
    const message = encodeURIComponent(content);
    const phone = selectedPatient.personalData.phone.replace(/\D/g, '');
    
    const whatsappUrl = `https://wa.me/55${phone}?text=${message}`;
    window.open(whatsappUrl, '_blank');
  };

  const getReportTypeLabel = (type: string) => {
    switch (type) {
      case 'new_package': return 'Novo Pacote';
      case 'package_renewal': return 'Renovação';
      case 'individual_sessions': return 'Sessões Avulsas';
      default: return 'Automático';
    }
  };

  const getReportTypeColor = (type: string) => {
    switch (type) {
      case 'new_package': return 'bg-green-100 text-green-800';
      case 'package_renewal': return 'bg-blue-100 text-blue-800';
      case 'individual_sessions': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Seleção de Paciente */}
      <div className="bg-white rounded-xl border shadow-sm">
        <div className="p-4 border-b">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Gerador de Relatórios
          </h3>
        </div>
        <div className="p-4">
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Selecionar Paciente
            </label>
            <select
              value={selectedPatient?.id || ''}
              onChange={(e) => {
                const patient = patients.find(p => p.id === e.target.value);
                if (patient) onPatientSelect(patient);
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Selecione um paciente...</option>
              {patients.map(patient => (
                <option key={patient.id} value={patient.id}>
                  {patient.personalData.name}
                  {patient.financialProfile.hasPackage ? ' (Com Pacote)' : ' (Sessões Avulsas)'}
                </option>
              ))}
            </select>
          </div>

          {selectedPatient && (
            <div className="space-y-4">
              {/* Tipo de Relatório */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tipo de Relatório
                </label>
                <select
                  value={reportType}
                  onChange={(e) => setReportType(e.target.value as any)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="auto">Automático (baseado no paciente)</option>
                  <option value="new_package">Novo Pacote</option>
                  <option value="renewal">Renovação de Pacote</option>
                  <option value="individual">Sessões Individuais</option>
                </select>
              </div>

              {/* Período Personalizado */}
              {reportType !== 'new_package' && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Data Início
                    </label>
                    <input
                      type="date"
                      value={customPeriod.startDate}
                      onChange={(e) => setCustomPeriod(prev => ({ ...prev, startDate: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Data Fim
                    </label>
                    <input
                      type="date"
                      value={customPeriod.endDate}
                      onChange={(e) => setCustomPeriod(prev => ({ ...prev, endDate: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              )}

              {/* Botão Gerar */}
              <button
                onClick={generateReport}
                disabled={loading}
                className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <FileText className="w-4 h-4" />
                {loading ? 'Gerando...' : 'Gerar Relatório'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Relatório Gerado */}
      {generatedReport && (
        <div className="bg-white rounded-xl border shadow-sm">
          <div className="p-4 border-b">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Relatório Gerado</h3>
              <span className={`px-2 py-1 text-xs font-medium rounded-full ${getReportTypeColor(generatedReport.reportType)}`}>
                {getReportTypeLabel(generatedReport.reportType)}
              </span>
            </div>
          </div>
          
          <div className="p-4 space-y-4">
            {/* Informações do Paciente */}
            <div className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
              <User className="w-5 h-5 text-gray-600" />
              <div>
                <div className="font-medium">{generatedReport.patientName}</div>
                <div className="text-sm text-gray-500">
                  {new Date(generatedReport.period.startDate).toLocaleDateString('pt-BR')} - {' '}
                  {new Date(generatedReport.period.endDate).toLocaleDateString('pt-BR')}
                </div>
              </div>
            </div>

            {/* Resumo */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center p-3 bg-blue-50 rounded-lg">
                <Clock className="w-6 h-6 text-blue-600 mx-auto mb-1" />
                <div className="text-sm text-gray-600">Sessões</div>
                <div className="text-lg font-semibold text-blue-600">
                  {generatedReport.summary.totalSessions}
                </div>
              </div>
              
              <div className="text-center p-3 bg-green-50 rounded-lg">
                <DollarSign className="w-6 h-6 text-green-600 mx-auto mb-1" />
                <div className="text-sm text-gray-600">Total</div>
                <div className="text-lg font-semibold text-green-600">
                  R$ {generatedReport.summary.totalAmount.toFixed(2)}
                </div>
              </div>

              {generatedReport.summary.packageInfo && (
                <div className="text-center p-3 bg-purple-50 rounded-lg">
                  <Package className="w-6 h-6 text-purple-600 mx-auto mb-1" />
                  <div className="text-sm text-gray-600">Extras</div>
                  <div className="text-lg font-semibold text-purple-600">
                    {generatedReport.summary.packageInfo.extraSessions}
                  </div>
                </div>
              )}
            </div>

            {/* Itens do Relatório */}
            <div>
              <h4 className="font-medium mb-3">Detalhamento</h4>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {generatedReport.items.map((item, index) => (
                  <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <div>
                      <div className="text-sm font-medium">{item.description}</div>
                      <div className="text-xs text-gray-500">
                        {new Date(item.date).toLocaleDateString('pt-BR')}
                      </div>
                    </div>
                    <div className="text-sm font-medium">
                      {item.amount > 0 ? `R$ ${item.amount.toFixed(2)}` : 'Incluído'}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Ações */}
            <div className="flex gap-3 pt-4 border-t">
              <button
                onClick={downloadReport}
                className="flex-1 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                Download
              </button>
              <button
                onClick={sendReportWhatsApp}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                WhatsApp
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}