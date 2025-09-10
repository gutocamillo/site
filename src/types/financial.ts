// src/types/financial.ts

// --- Básicos de pacote/sessões ---
export type SessionsContracted = 8 | 12 | 20;
export type ValidityDays = 30 | 45 | 60;

// --- Faturas ---
export type InvoiceStatus = 'open' | 'closed' | 'overdue' | 'pending';
export type InvoiceType = 'package' | 'renewal' | 'individual';

// --- Paciente (tipos leves e completos, conforme uso no código) ---
export interface PatientLite {
  id: string;
  name: string;
  phone?: string;
}

export interface Patient {
  name: string;
  phone?: string;
  // adicione outros campos conforme seu cadastro (email, cpf etc.)
}

// --- Perfil financeiro do paciente ---
export interface PatientFinancialProfile {
  patientId: string;
  active: boolean;
  hasPackage: boolean;

  // Sessões/valores
  individualSessionPrice?: number;      // quando NÃO fechou pacote
  packagePrice?: number;                // valor do pacote (pago antecipadamente)
  additionalSessionPrice?: number;      // sessão adicional (excedente)
  sessionsContracted?: SessionsContracted; // 8, 12, 20
  validityDays?: ValidityDays;             // 30, 45, 60

  // Datas
  paymentDate?: string;      // ISO - data do pagamento do pacote
  renewalDate?: string;      // ISO - data de renovação (quando houver)
  packageStartDate?: string; // ISO - início do ciclo atual (se quiser fixar)
  notes?: string;

  // Progresso derivado (opcional persistir)
  currentCycle?: {
    startDate: string;   // ISO
    endDate: string;     // ISO
    sessionsUsed: number;
    sessionsPlanned: number;
  };
}

// --- Itens e faturas ---
export interface InvoiceItem {
  date: string;       // ISO date
  description: string;
  amount: number;     // BRL
}

/**
 * Observação importante:
 * - `total` é o campo preferido para o valor total.
 * - `amount` fica disponível por compatibilidade, pois seu WhatsAppService usa `invoice.amount`.
 *   Você pode manter ambos e preenche-los com o mesmo valor ao criar a fatura.
 */
export interface Invoice {
  id?: string;
  patientId: string;
  month: string;              // YYYY-MM
  type: InvoiceType;
  items: InvoiceItem[];

  total?: number;             // valor total (preferido)
  amount?: number;            // alias para compat com código existente

  status: InvoiceStatus;
  createdAt: string;          // ISO
  dueDate?: string;           // ISO
  paidAt?: string;            // ISO
  notes?: string;
  cycle?: {
    startDate?: string;
    endDate?: string;
    contracted?: SessionsContracted;
    used?: number;
    extra?: number;
  };
}

// --- Snapshot de receita (visão geral) ---
export interface RevenueSnapshot {
  month: string;               // YYYY-MM
  estimatedPackages: number;   // soma de pacotes (pagos/renovados no mês)
  estimatedIndividuals: number; // soma de sessões avulsas no mês
  total: number;
  pending: number;             // derivado de faturas abertas
  overdue: number;             // derivado de faturas em atraso
}

// --- WhatsApp ---
export type WhatsAppMessageType =
  | 'custom'
  | 'reminder'
  | 'overdue'
  | 'payment_confirmation'
  | 'appointment_reminder'
  | 'attendance_report'; // novo tipo p/ relatório de atendimentos

export interface WhatsAppMessage {
  id: string;
  patientId: string;
  patientName: string;
  phone: string;
  message: string;
  type: WhatsAppMessageType;
  status: 'sent' | 'failed' | 'queued';
  sentAt: string; // ISO
  sentBy: string;
}
