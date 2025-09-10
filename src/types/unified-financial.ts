// src/types/unified-financial.ts

export type SessionsContracted = 8 | 12 | 20;
export type ValidityDays = 30 | 45 | 60;
export type InvoiceStatus = 'open' | 'closed' | 'overdue' | 'pending' | 'paid';
export type InvoiceType = 'package' | 'renewal' | 'individual';
export type AppointmentStatus = 'scheduled' | 'completed' | 'cancelled' | 'no_show';

export interface PersonalData {
  name: string;
  email?: string;
  phone?: string;
  cpf?: string;
  birthDate?: string;
}

export interface PackageInfo {
  packageId: string;
  packageName: string;
  price: number;
  sessionsContracted: SessionsContracted;
  validityDays: ValidityDays;
  paymentDate: string;
  renewalDate?: string;
  additionalSessionPrice?: number;
  notes?: string;
}

export interface FinancialProfile {
  active: boolean;
  hasPackage: boolean;
  individualSessionPrice?: number;
  packageInfo?: PackageInfo;
  currentCycle?: {
    startDate: string;
    endDate: string;
    sessionsUsed: number;
    sessionsPlanned: number;
    sessionsRemaining: number;
  };
}

export interface Appointment {
  appointmentId: string;
  date: string;
  duration?: number;
  status: AppointmentStatus;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface InvoiceItem {
  date: string;
  description: string;
  amount: number;
  type: 'session' | 'package' | 'additional' | 'other';
}

export interface Invoice {
  invoiceId: string;
  month: string;
  type: InvoiceType;
  items: InvoiceItem[];
  total: number;
  status: InvoiceStatus;
  createdAt: string;
  dueDate?: string;
  paidAt?: string;
  notes?: string;
}

export interface UnifiedPatient {
  id: string;
  personalData: PersonalData;
  financialProfile: FinancialProfile;
  appointments: Appointment[];
  invoices: Invoice[];
  createdAt: string;
  updatedAt: string;
}

export interface FinancialMetrics {
  month: string;
  totalPatients: number;
  activePatients: number;
  patientsWithPackage: number;
  estimatedRevenue: {
    packages: number;
    individuals: number;
    total: number;
  };
  actualRevenue: {
    packages: number;
    individuals: number;
    total: number;
  };
  pending: number;
  overdue: number;
  lastUpdated: string;
}