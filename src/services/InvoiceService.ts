// src/services/InvoiceService.ts

import { UnifiedPatient, Invoice } from '../types/unified-financial';
import { PatientService } from './PatientService';

export interface InvoiceFilter {
  patientId?: string;
  month?: string;
  status?: 'open' | 'paid' | 'overdue' | 'cancelled';
  year?: number;
}

export interface InvoiceSummary {
  totalInvoices: number;
  totalAmount: number;
  openAmount: number;
  paidAmount: number;
  overdueAmount: number;
  byStatus: {
    open: number;
    paid: number;
    overdue: number;
    cancelled: number;
  };
}

export interface BankingInfo {
  bankName: string;
  accountType: string;
  agency: string;
  account: string;
  pixKey: string;
  beneficiary: string;
}

export class InvoiceService {
  
  // Dados bancários da clínica (configurável)
  private static bankingInfo: BankingInfo = {
    bankName: 'Banco do Brasil',
    accountType: 'Conta Corrente',
    agency: '1234-5',
    account: '12345-6',
    pixKey: 'clinica@email.com',
    beneficiary: 'Clínica de Fisioterapia Ltda'
  };

  /**
   * Busca todas as faturas com filtros
   */
  static async getAllInvoices(filter?: InvoiceFilter): Promise<Array<Invoice & { patientName: string; patientId: string }>> {
    try {
      const patients = await PatientService.getAllPatients();
      const allInvoices: Array<Invoice & { patientName: string; patientId: string }> = [];

      for (const patient of patients) {
        for (const invoice of patient.invoices) {
          // Aplicar filtros
          if (filter?.patientId && patient.id !== filter.patientId) continue;
          if (filter?.month && invoice.month !== filter.month) continue;
          if (filter?.status && invoice.status !== filter.status) continue;
          if (filter?.year) {
            const invoiceYear = parseInt(invoice.month.split('-')[0]);
            if (invoiceYear !== filter.year) continue;
          }

          allInvoices.push({
            ...invoice,
            patientName: patient.personalData.name,
            patientId: patient.id
          });
        }
      }

      // Ordenar por data (mais recentes primeiro)
      return allInvoices.sort((a, b) => b.month.localeCompare(a.month));
    } catch (error) {
      console.error('Erro ao buscar faturas:', error);
      throw new Error(`Erro ao buscar faturas: ${error.message}`);
    }
  }

  /**
   * Calcula resumo das faturas
   */
  static async getInvoicesSummary(filter?: InvoiceFilter): Promise<InvoiceSummary> {
    try {
      const invoices = await this.getAllInvoices(filter);
      
      const summary: InvoiceSummary = {
        totalInvoices: invoices.length,
        totalAmount: 0,
        openAmount: 0,
        paidAmount: 0,
        overdueAmount: 0,
        byStatus: {
          open: 0,
          paid: 0,
          overdue: 0,
          cancelled: 0
        }
      };

      for (const invoice of invoices) {
        summary.totalAmount += invoice.total;
        summary.byStatus[invoice.status]++;

        switch (invoice.status) {
          case 'open':
          case 'pending':
            summary.openAmount += invoice.total;
            break;
          case 'paid':
            summary.paidAmount += invoice.total;
            break;
          case 'overdue':
            summary.overdueAmount += invoice.total;
            break;
        }
      }

      return summary;
    } catch (error) {
      console.error('Erro ao calcular resumo:', error);
      throw new Error(`Erro ao calcular resumo: ${error.message}`);
    }
  }

  /**
   * Atualiza status de uma fatura
   */
  static async updateInvoiceStatus(patientId: string, invoiceId: string, newStatus: Invoice['status']): Promise<void> {
    try {
      const patient = await PatientService.getPatientById(patientId);
      if (!patient) {
        throw new Error('Paciente não encontrado');
      }

      const invoiceIndex = patient.invoices.findIndex(inv => inv.invoiceId === invoiceId);
      if (invoiceIndex === -1) {
        throw new Error('Fatura não encontrada');
      }

      // Atualizar status
      patient.invoices[invoiceIndex].status = newStatus;
      
      // Salvar no Firebase (implementar conforme necessário)
      // await PatientService.updatePatientInvoices(patientId, patient.invoices);
      
    } catch (error) {
      console.error('Erro ao atualizar status da fatura:', error);
      throw new Error(`Erro ao atualizar status: ${error.message}`);
    }
  }

  /**
   * Gera fatura automaticamente para um paciente
   */
  static async generateInvoiceForPatient(patientId: string, month: string): Promise<Invoice> {
    try {
      const patient = await PatientService.getPatientById(patientId);
      if (!patient) {
        throw new Error('Paciente não encontrado');
      }

      const startDate = new Date(`${month}-01`);
      const endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0);

      // Filtrar agendamentos do mês
      const monthlyAppointments = patient.appointments.filter(apt => {
        const aptDate = new Date(apt.date);
        return apt.status === 'completed' && 
               aptDate >= startDate && 
               aptDate <= endDate;
      });

      let invoiceType: Invoice['type'] = 'individual';
      let total = 0;
      const items: Invoice['items'] = [];

      if (patient.financialProfile.hasPackage && patient.financialProfile.packageInfo) {
        // Paciente com pacote
        const packageInfo = patient.financialProfile.packageInfo;
        invoiceType = 'package';
        total = packageInfo.price;

        items.push({
          date: packageInfo.paymentDate,
          description: `${packageInfo.packageName} - ${packageInfo.sessionsContracted} sessões`,
          amount: packageInfo.price,
          type: 'package'
        });

        // Verificar sessões extras
        const extraSessions = Math.max(0, monthlyAppointments.length - packageInfo.sessionsContracted);
        if (extraSessions > 0) {
          const extraAmount = extraSessions * packageInfo.additionalSessionPrice;
          total += extraAmount;

          items.push({
            date: endDate.toISOString(),
            description: `${extraSessions} sessões adicionais`,
            amount: extraAmount,
            type: 'extra'
          });
        }
      } else {
        // Sessões individuais
        total = monthlyAppointments.length * patient.financialProfile.individualSessionPrice;

        monthlyAppointments.forEach(apt => {
          items.push({
            date: apt.date,
            description: `Sessão de fisioterapia${apt.notes ? ` - ${apt.notes}` : ''}`,
            amount: patient.financialProfile.individualSessionPrice,
            type: 'session'
          });
        });
      }

      const invoice: Invoice = {
        invoiceId: `inv_${Date.now()}`,
        month,
        type: invoiceType,
        items,
        total,
        status: 'open',
        dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(), // 15 dias
        generatedAt: new Date().toISOString()
      };

      return invoice;
    } catch (error) {
      console.error('Erro ao gerar fatura:', error);
      throw new Error(`Erro ao gerar fatura: ${error.message}`);
    }
  }

  /**
   * Formata fatura para envio por WhatsApp
   */
  static formatInvoiceForWhatsApp(invoice: Invoice & { patientName: string }, includePaymentInfo: boolean = true): string {
    const formatDate = (dateStr: string) => {
      return new Date(dateStr).toLocaleDateString('pt-BR');
    };

    const formatCurrency = (amount: number) => {
      return amount.toLocaleString('pt-BR', { 
        style: 'currency', 
        currency: 'BRL' 
      });
    };

    let message = '';

    // Cabeçalho
    message += `🏥 *CLÍNICA DE FISIOTERAPIA*\n`;
    message += `📋 *FATURA DE ATENDIMENTOS*\n\n`;
    
    message += `👤 *Paciente:* ${invoice.patientName}\n`;
    message += `📅 *Período:* ${invoice.month}\n`;
    message += `🆔 *Fatura:* ${invoice.invoiceId}\n\n`;

    // Tipo de fatura
    if (invoice.type === 'package') {
      message += `📦 *PACOTE CONTRATADO*\n`;
    } else if (invoice.type === 'renewal') {
      message += `🔄 *RENOVAÇÃO DE PACOTE*\n`;
    } else {
      message += `💼 *SESSÕES AVULSAS*\n`;
    }
    
    message += `━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;

    // Detalhamento
    message += `📝 *DETALHAMENTO:*\n\n`;
    
    invoice.items.forEach((item, index) => {
      const itemDate = formatDate(item.date);
      const itemAmount = formatCurrency(item.amount);
      message += `${index + 1}. ${itemDate}\n`;
      message += `   ${item.description}\n`;
      message += `   ${itemAmount}\n\n`;
    });

    // Total
    message += `━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
    message += `💰 *TOTAL A PAGAR: ${formatCurrency(invoice.total)}*\n`;
    message += `📅 *Vencimento:* ${formatDate(invoice.dueDate)}\n\n`;

    // Dados bancários
    if (includePaymentInfo) {
      message += `🏦 *DADOS PARA PAGAMENTO:*\n\n`;
      message += `🏛️ *Banco:* ${this.bankingInfo.bankName}\n`;
      message += `🏢 *Beneficiário:* ${this.bankingInfo.beneficiary}\n`;
      message += `🔢 *Agência:* ${this.bankingInfo.agency}\n`;
      message += `💳 *Conta:* ${this.bankingInfo.account}\n`;
      message += `📱 *PIX:* ${this.bankingInfo.pixKey}\n\n`;
    }

    // Rodapé
    message += `━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
    message += `📞 Entre em contato para dúvidas\n`;
    message += `🙏 Obrigado pela confiança!`;

    return message;
  }

  /**
   * Configura dados bancários
   */
  static setBankingInfo(bankingInfo: BankingInfo): void {
    this.bankingInfo = bankingInfo;
  }

  /**
   * Obtém dados bancários atuais
   */
  static getBankingInfo(): BankingInfo {
    return { ...this.bankingInfo };
  }

  /**
   * Busca faturas por paciente
   */
  static async getPatientInvoices(patientId: string): Promise<Invoice[]> {
    try {
      const patient = await PatientService.getPatientById(patientId);
      if (!patient) {
        throw new Error('Paciente não encontrado');
      }

      return patient.invoices.sort((a, b) => b.month.localeCompare(a.month));
    } catch (error) {
      console.error('Erro ao buscar faturas do paciente:', error);
      throw new Error(`Erro ao buscar faturas: ${error.message}`);
    }
  }

  /**
   * Busca faturas vencidas
   */
  static async getOverdueInvoices(): Promise<Array<Invoice & { patientName: string; patientId: string }>> {
    try {
      const today = new Date();
      const allInvoices = await this.getAllInvoices();
      
      return allInvoices.filter(invoice => {
        const dueDate = new Date(invoice.dueDate);
        return (invoice.status === 'open' || invoice.status === 'pending') && dueDate < today;
      });
    } catch (error) {
      console.error('Erro ao buscar faturas vencidas:', error);
      throw new Error(`Erro ao buscar faturas vencidas: ${error.message}`);
    }
  }
}

