// src/services/ReportService.ts

import { UnifiedPatient } from '../types/unified-financial';

export interface ReportItem {
  date: string;
  description: string;
  amount: number;
  type: 'session' | 'package' | 'extra';
}

export interface AttendanceReport {
  reportId: string;
  patientId: string;
  patientName: string;
  reportType: 'new_package' | 'package_renewal' | 'individual_sessions';
  period: {
    startDate: string;
    endDate: string;
  };
  items: ReportItem[];
  summary: {
    totalSessions: number;
    totalAmount: number;
    packageInfo?: {
      name: string;
      sessionsIncluded: number;
      extraSessions: number;
      weeklyFrequency: number;
      validityDays: number;
    };
  };
  generatedAt: string;
}

export class ReportService {

  /**
   * Gera relatório para novo pacote
   */
  static generateNewPackageReport(patient: UnifiedPatient): AttendanceReport {
    if (!patient.financialProfile.hasPackage || !patient.financialProfile.packageInfo) {
      throw new Error('Paciente não possui pacote ativo');
    }

    const packageInfo = patient.financialProfile.packageInfo;
    const today = new Date();
    const startDate = new Date(packageInfo.paymentDate);
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + packageInfo.validityDays);

    // Calcular frequência semanal sugerida
    const totalWeeks = Math.ceil(packageInfo.validityDays / 7);
    const weeklyFrequency = Math.ceil(packageInfo.sessionsContracted / totalWeeks);

    const items: ReportItem[] = [
      {
        date: packageInfo.paymentDate,
        description: `${packageInfo.packageName} - ${packageInfo.sessionsContracted} sessões`,
        amount: packageInfo.price,
        type: 'package'
      }
    ];

    return {
      reportId: `report_${Date.now()}`,
      patientId: patient.id,
      patientName: patient.personalData.name,
      reportType: 'new_package',
      period: {
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0]
      },
      items,
      summary: {
        totalSessions: 0, // Ainda não realizadas
        totalAmount: packageInfo.price,
        packageInfo: {
          name: packageInfo.packageName,
          sessionsIncluded: packageInfo.sessionsContracted,
          extraSessions: 0,
          weeklyFrequency,
          validityDays: packageInfo.validityDays
        }
      },
      generatedAt: new Date().toISOString()
    };
  }

  /**
   * Gera relatório para renovação de pacote
   */
  static generatePackageRenewalReport(patient: UnifiedPatient, periodStart: string, periodEnd: string): AttendanceReport {
    if (!patient.financialProfile.hasPackage || !patient.financialProfile.packageInfo) {
      throw new Error('Paciente não possui pacote ativo');
    }

    const packageInfo = patient.financialProfile.packageInfo;
    const startDate = new Date(periodStart);
    const endDate = new Date(periodEnd);

    // Filtrar agendamentos do período
    const periodAppointments = patient.appointments.filter(apt => {
      const aptDate = new Date(apt.date);
      return apt.status === 'completed' && 
             aptDate >= startDate && 
             aptDate <= endDate;
    });

    const items: ReportItem[] = [];

    // Adicionar item do pacote
    items.push({
      date: packageInfo.paymentDate,
      description: `${packageInfo.packageName} - ${packageInfo.sessionsContracted} sessões`,
      amount: packageInfo.price,
      type: 'package'
    });

    // Adicionar sessões realizadas
    periodAppointments.forEach(apt => {
      items.push({
        date: apt.date.split('T')[0],
        description: `Sessão de fisioterapia${apt.notes ? ` - ${apt.notes}` : ''}`,
        amount: 0, // Incluída no pacote
        type: 'session'
      });
    });

    // Calcular sessões excedentes
    const totalSessions = periodAppointments.length;
    const extraSessions = Math.max(0, totalSessions - packageInfo.sessionsContracted);
    const extraAmount = extraSessions * packageInfo.additionalSessionPrice;

    // Adicionar sessões extras se houver
    if (extraSessions > 0) {
      items.push({
        date: endDate.toISOString().split('T')[0],
        description: `${extraSessions} sessões adicionais`,
        amount: extraAmount,
        type: 'extra'
      });
    }

    return {
      reportId: `report_${Date.now()}`,
      patientId: patient.id,
      patientName: patient.personalData.name,
      reportType: 'package_renewal',
      period: {
        startDate: periodStart,
        endDate: periodEnd
      },
      items,
      summary: {
        totalSessions,
        totalAmount: packageInfo.price + extraAmount,
        packageInfo: {
          name: packageInfo.packageName,
          sessionsIncluded: packageInfo.sessionsContracted,
          extraSessions,
          weeklyFrequency: Math.ceil(totalSessions / Math.ceil((endDate.getTime() - startDate.getTime()) / (7 * 24 * 60 * 60 * 1000))),
          validityDays: packageInfo.validityDays
        }
      },
      generatedAt: new Date().toISOString()
    };
  }

  /**
   * Gera relatório para sessões individuais
   */
  static generateIndividualSessionsReport(patient: UnifiedPatient, periodStart: string, periodEnd: string): AttendanceReport {
    const startDate = new Date(periodStart);
    const endDate = new Date(periodEnd);

    // Filtrar agendamentos do período
    const periodAppointments = patient.appointments.filter(apt => {
      const aptDate = new Date(apt.date);
      return apt.status === 'completed' && 
             aptDate >= startDate && 
             aptDate <= endDate;
    });

    const sessionPrice = patient.financialProfile.individualSessionPrice;
    const items: ReportItem[] = [];

    // Adicionar cada sessão
    periodAppointments.forEach(apt => {
      items.push({
        date: apt.date.split('T')[0],
        description: `Sessão individual de fisioterapia${apt.notes ? ` - ${apt.notes}` : ''}`,
        amount: sessionPrice,
        type: 'session'
      });
    });

    const totalAmount = periodAppointments.length * sessionPrice;

    return {
      reportId: `report_${Date.now()}`,
      patientId: patient.id,
      patientName: patient.personalData.name,
      reportType: 'individual_sessions',
      period: {
        startDate: periodStart,
        endDate: periodEnd
      },
      items,
      summary: {
        totalSessions: periodAppointments.length,
        totalAmount
      },
      generatedAt: new Date().toISOString()
    };
  }

  /**
   * Formata relatório para impressão/envio
   */
  static formatReportForPrint(report: AttendanceReport): string {
    const formatDate = (dateStr: string) => {
      return new Date(dateStr).toLocaleDateString('pt-BR');
    };

    const formatCurrency = (amount: number) => {
      return amount.toLocaleString('pt-BR', { 
        style: 'currency', 
        currency: 'BRL' 
      });
    };

    let content = '';

    // Cabeçalho
    content += `RELATÓRIO DE ATENDIMENTOS\n`;
    content += `=====================================\n\n`;
    content += `Paciente: ${report.patientName}\n`;
    content += `Período: ${formatDate(report.period.startDate)} a ${formatDate(report.period.endDate)}\n`;
    content += `Gerado em: ${formatDate(report.generatedAt)}\n\n`;

    // Tipo específico do relatório
    if (report.reportType === 'new_package') {
      content += `NOVO PACOTE CONTRATADO\n`;
      content += `-------------------------------------\n`;
      content += `Pacote: ${report.summary.packageInfo?.name}\n`;
      content += `Sessões incluídas: ${report.summary.packageInfo?.sessionsIncluded}\n`;
      content += `Frequência sugerida: ${report.summary.packageInfo?.weeklyFrequency}x por semana\n`;
      content += `Validade: ${report.summary.packageInfo?.validityDays} dias\n`;
      content += `Valor: ${formatCurrency(report.summary.totalAmount)}\n\n`;
      
    } else if (report.reportType === 'package_renewal') {
      content += `RENOVAÇÃO DE PACOTE\n`;
      content += `-------------------------------------\n`;
      content += `Pacote anterior: ${report.summary.packageInfo?.name}\n`;
      content += `Sessões incluídas: ${report.summary.packageInfo?.sessionsIncluded}\n`;
      content += `Sessões realizadas: ${report.summary.totalSessions}\n`;
      content += `Sessões excedentes: ${report.summary.packageInfo?.extraSessions}\n\n`;
      
    } else {
      content += `SESSÕES AVULSAS\n`;
      content += `-------------------------------------\n`;
    }

    // Detalhamento dos itens
    content += `DETALHAMENTO:\n`;
    content += `-------------------------------------\n`;
    
    report.items.forEach(item => {
      const itemDate = formatDate(item.date);
      const itemAmount = item.amount > 0 ? formatCurrency(item.amount) : 'Incluído';
      content += `${itemDate} - ${item.description} - ${itemAmount}\n`;
    });

    // Total
    content += `\n-------------------------------------\n`;
    content += `TOTAL A PAGAR: ${formatCurrency(report.summary.totalAmount)}\n`;
    content += `=====================================\n`;

    return content;
  }

  /**
   * Gera relatório automaticamente baseado no tipo de paciente
   */
  static generateAutoReport(patient: UnifiedPatient, periodStart?: string, periodEnd?: string): AttendanceReport {
    if (patient.financialProfile.hasPackage) {
      // Se tem pacote, verificar se é novo ou renovação
      const packageInfo = patient.financialProfile.packageInfo!;
      const paymentDate = new Date(packageInfo.paymentDate);
      const today = new Date();
      
      // Se o pagamento foi há menos de 7 dias, considerar como novo pacote
      const daysSincePayment = Math.ceil((today.getTime() - paymentDate.getTime()) / (1000 * 3600 * 24));
      
      if (daysSincePayment <= 7) {
        return this.generateNewPackageReport(patient);
      } else {
        // Renovação - usar período fornecido ou último mês
        const endDate = periodEnd || today.toISOString().split('T')[0];
        const startDate = periodStart || new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        return this.generatePackageRenewalReport(patient, startDate, endDate);
      }
    } else {
      // Sessões individuais - usar período fornecido ou último mês
      const today = new Date();
      const endDate = periodEnd || today.toISOString().split('T')[0];
      const startDate = periodStart || new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      return this.generateIndividualSessionsReport(patient, startDate, endDate);
    }
  }
}