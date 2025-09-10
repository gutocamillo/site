// PatientService.ts - Serviço unificado para gerenciamento de pacientes

import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  addDoc,
  query,
  where,
  orderBy,
  Timestamp,
  writeBatch,
  onSnapshot,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import {
  UnifiedPatient,
  PersonalData,
  FinancialProfile,
  Appointment,
  Invoice,
  FinancialMetrics,
  ExpirationNotification,
  AttendanceReport,
  SystemConfig,
} from './types';

export class PatientService {
  private static readonly PATIENTS_COLLECTION = 'unified_patients';
  private static readonly METRICS_COLLECTION = 'financial_metrics';
  private static readonly CONFIG_COLLECTION = 'system_config';

  // ===== CRUD BÁSICO DE PACIENTES =====

  /**
   * Cria um novo paciente no sistema
   */
  static async createPatient(personalData: PersonalData): Promise<string> {
    const now = new Date().toISOString();
    
    const newPatient: Omit<UnifiedPatient, 'id'> = {
      personalData,
      financialProfile: {
        active: true,
        hasPackage: false,
      },
      appointments: [],
      invoices: [],
      createdAt: now,
      updatedAt: now,
    };

    const docRef = await addDoc(collection(db, this.PATIENTS_COLLECTION), newPatient);
    return docRef.id;
  }

  /**
   * Busca um paciente por ID
   */
  static async getPatientById(patientId: string): Promise<UnifiedPatient | null> {
    const docRef = doc(db, this.PATIENTS_COLLECTION, patientId);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() } as UnifiedPatient;
    }
    
    return null;
  }

  /**
   * Lista todos os pacientes
   */
  static async getAllPatients(): Promise<UnifiedPatient[]> {
    const querySnapshot = await getDocs(collection(db, this.PATIENTS_COLLECTION));
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as UnifiedPatient[];
  }

  /**
   * Lista pacientes ativos
   */
  static async getActivePatients(): Promise<UnifiedPatient[]> {
    const q = query(
      collection(db, this.PATIENTS_COLLECTION),
      where('financialProfile.active', '==', true)
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as UnifiedPatient[];
  }

  /**
   * Atualiza dados pessoais do paciente
   */
  static async updatePersonalData(patientId: string, personalData: Partial<PersonalData>): Promise<void> {
    const docRef = doc(db, this.PATIENTS_COLLECTION, patientId);
    await updateDoc(docRef, {
      personalData: personalData,
      updatedAt: new Date().toISOString(),
    });
  }

  // ===== GESTÃO FINANCEIRA =====

  /**
   * Atualiza o perfil financeiro do paciente
   */
  static async updateFinancialProfile(patientId: string, financialProfile: Partial<FinancialProfile>): Promise<void> {
    const docRef = doc(db, this.PATIENTS_COLLECTION, patientId);
    await updateDoc(docRef, {
      financialProfile: financialProfile,
      updatedAt: new Date().toISOString(),
    });
  }

  /**
   * Ativa/desativa um paciente
   */
  static async togglePatientStatus(patientId: string, active: boolean): Promise<void> {
    const docRef = doc(db, this.PATIENTS_COLLECTION, patientId);
    await updateDoc(docRef, {
      'financialProfile.active': active,
      updatedAt: new Date().toISOString(),
    });
  }

  /**
   * Calcula o ciclo atual do paciente baseado no pacote
   */
  static calculateCurrentCycle(patient: UnifiedPatient): FinancialProfile['currentCycle'] | null {
    if (!patient.financialProfile.hasPackage || !patient.financialProfile.packageInfo) {
      return null;
    }

    const packageInfo = patient.financialProfile.packageInfo;
    const startDate = new Date(packageInfo.renewalDate || packageInfo.paymentDate);
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + packageInfo.validityDays);

    // Conta sessões usadas no período atual
    const sessionsInPeriod = patient.appointments.filter(apt => {
      const aptDate = new Date(apt.date);
      return aptDate >= startDate && aptDate <= endDate && apt.status === 'completed';
    });

    // Conta sessões agendadas no período atual
    const plannedSessions = patient.appointments.filter(apt => {
      const aptDate = new Date(apt.date);
      return aptDate >= startDate && aptDate <= endDate && apt.status === 'scheduled';
    });

    const sessionsUsed = sessionsInPeriod.length;
    const sessionsPlanned = plannedSessions.length;
    const sessionsRemaining = Math.max(0, packageInfo.sessionsContracted - sessionsUsed);

    return {
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      sessionsUsed,
      sessionsPlanned,
      sessionsRemaining,
    };
  }

  // ===== GESTÃO DE AGENDAMENTOS =====

  /**
   * Adiciona um novo agendamento
   */
  static async addAppointment(patientId: string, appointment: Omit<Appointment, 'appointmentId' | 'createdAt'>): Promise<string> {
    const patient = await this.getPatientById(patientId);
    if (!patient) throw new Error('Paciente não encontrado');

    const appointmentId = `apt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const newAppointment: Appointment = {
      ...appointment,
      appointmentId,
      createdAt: new Date().toISOString(),
    };

    const updatedAppointments = [...patient.appointments, newAppointment];
    
    const docRef = doc(db, this.PATIENTS_COLLECTION, patientId);
    await updateDoc(docRef, {
      appointments: updatedAppointments,
      updatedAt: new Date().toISOString(),
    });

    // Atualiza o ciclo atual se o paciente tem pacote
    if (patient.financialProfile.hasPackage) {
      const updatedPatient = await this.getPatientById(patientId);
      if (updatedPatient) {
        const currentCycle = this.calculateCurrentCycle(updatedPatient);
        await this.updateFinancialProfile(patientId, { currentCycle });
      }
    }

    return appointmentId;
  }

  /**
   * Atualiza status de um agendamento
   */
  static async updateAppointmentStatus(patientId: string, appointmentId: string, status: Appointment['status']): Promise<void> {
    const patient = await this.getPatientById(patientId);
    if (!patient) throw new Error('Paciente não encontrado');

    const updatedAppointments = patient.appointments.map(apt => 
      apt.appointmentId === appointmentId 
        ? { ...apt, status, updatedAt: new Date().toISOString() }
        : apt
    );

    const docRef = doc(db, this.PATIENTS_COLLECTION, patientId);
    await updateDoc(docRef, {
      appointments: updatedAppointments,
      updatedAt: new Date().toISOString(),
    });

    // Atualiza o ciclo atual se o paciente tem pacote
    if (patient.financialProfile.hasPackage) {
      const updatedPatient = await this.getPatientById(patientId);
      if (updatedPatient) {
        const currentCycle = this.calculateCurrentCycle(updatedPatient);
        await this.updateFinancialProfile(patientId, { currentCycle });
      }
    }
  }

  // ===== GESTÃO DE FATURAS =====

  /**
   * Adiciona uma nova fatura
   */
  static async addInvoice(patientId: string, invoice: Omit<Invoice, 'invoiceId' | 'createdAt'>): Promise<string> {
    const patient = await this.getPatientById(patientId);
    if (!patient) throw new Error('Paciente não encontrado');

    const invoiceId = `inv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const newInvoice: Invoice = {
      ...invoice,
      invoiceId,
      createdAt: new Date().toISOString(),
    };

    const updatedInvoices = [...patient.invoices, newInvoice];
    
    const docRef = doc(db, this.PATIENTS_COLLECTION, patientId);
    await updateDoc(docRef, {
      invoices: updatedInvoices,
      updatedAt: new Date().toISOString(),
    });

    return invoiceId;
  }

  /**
   * Atualiza status de uma fatura
   */
  static async updateInvoiceStatus(patientId: string, invoiceId: string, status: Invoice['status'], paidAt?: string): Promise<void> {
    const patient = await this.getPatientById(patientId);
    if (!patient) throw new Error('Paciente não encontrado');

    const updatedInvoices = patient.invoices.map(inv => 
      inv.invoiceId === invoiceId 
        ? { ...inv, status, paidAt: paidAt || inv.paidAt }
        : inv
    );

    const docRef = doc(db, this.PATIENTS_COLLECTION, patientId);
    await updateDoc(docRef, {
      invoices: updatedInvoices,
      updatedAt: new Date().toISOString(),
    });
  }

  // ===== MÉTRICAS E RELATÓRIOS =====

  /**
   * Calcula métricas financeiras do mês
   */
  static async calculateMonthlyMetrics(month: string): Promise<FinancialMetrics> {
    const patients = await this.getAllPatients();
    const activePatients = patients.filter(p => p.financialProfile.active);
    const patientsWithPackage = activePatients.filter(p => p.financialProfile.hasPackage);

    let estimatedPackages = 0;
    let estimatedIndividuals = 0;
    let actualPackages = 0;
    let actualIndividuals = 0;
    let pending = 0;
    let overdue = 0;

    for (const patient of patients) {
      // Receita estimada de pacotes
      if (patient.financialProfile.hasPackage && patient.financialProfile.packageInfo) {
        const packageInfo = patient.financialProfile.packageInfo;
        const paymentMonth = packageInfo.renewalDate || packageInfo.paymentDate;
        if (paymentMonth && paymentMonth.startsWith(month)) {
          estimatedPackages += packageInfo.price;
        }
      }

      // Receita de sessões individuais
      if (patient.financialProfile.individualSessionPrice) {
        const monthSessions = patient.appointments.filter(apt => 
          apt.date.startsWith(month) && apt.status === 'completed'
        );
        estimatedIndividuals += monthSessions.length * patient.financialProfile.individualSessionPrice;
      }

      // Faturas do mês
      const monthInvoices = patient.invoices.filter(inv => inv.month === month);
      for (const invoice of monthInvoices) {
        if (invoice.status === 'paid') {
          if (invoice.type === 'package' || invoice.type === 'renewal') {
            actualPackages += invoice.total;
          } else {
            actualIndividuals += invoice.total;
          }
        } else if (invoice.status === 'pending' || invoice.status === 'open') {
          pending += invoice.total;
        } else if (invoice.status === 'overdue') {
          overdue += invoice.total;
        }
      }
    }

    return {
      month,
      totalPatients: patients.length,
      activePatients: activePatients.length,
      patientsWithPackage: patientsWithPackage.length,
      estimatedRevenue: {
        packages: estimatedPackages,
        individuals: estimatedIndividuals,
        total: estimatedPackages + estimatedIndividuals,
      },
      actualRevenue: {
        packages: actualPackages,
        individuals: actualIndividuals,
        total: actualPackages + actualIndividuals,
      },
      pending,
      overdue,
      lastUpdated: new Date().toISOString(),
    };
  }

  /**
   * Salva métricas calculadas
   */
  static async saveMonthlyMetrics(metrics: FinancialMetrics): Promise<void> {
    const docRef = doc(db, this.METRICS_COLLECTION, metrics.month);
    await setDoc(docRef, metrics);
  }

  /**
   * Busca pacientes com pacotes expirando em X dias
   */
  static async getPatientsWithExpiringPackages(days: number = 7): Promise<ExpirationNotification[]> {
    const patients = await this.getActivePatients();
    const notifications: ExpirationNotification[] = [];
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + days);

    for (const patient of patients) {
      if (!patient.financialProfile.hasPackage || !patient.financialProfile.packageInfo) {
        continue;
      }

      const currentCycle = this.calculateCurrentCycle(patient);
      if (!currentCycle) continue;

      const endDate = new Date(currentCycle.endDate);
      if (endDate <= targetDate && endDate >= new Date()) {
        notifications.push({
          patientId: patient.id,
          patientName: patient.personalData.name,
          packageEndDate: currentCycle.endDate,
          daysRemaining: Math.ceil((endDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)),
          sessionsRemaining: currentCycle.sessionsRemaining,
          notificationSent: false,
        });
      }
    }

    return notifications;
  }

  // ===== MIGRAÇÃO DE DADOS =====

  /**
   * Migra dados do sistema antigo para o novo formato
   */
  static async migrateFromOldSystem(): Promise<void> {
    // Esta função migraria dados das coleções antigas para o novo formato
    // Implementação específica dependeria da estrutura exata dos dados antigos
    console.log('Migração de dados não implementada - requer análise específica dos dados existentes');
  }

  // ===== LISTENERS PARA TEMPO REAL =====

  /**
   * Escuta mudanças em um paciente específico
   */
  static subscribeToPatient(patientId: string, callback: (patient: UnifiedPatient | null) => void): () => void {
    const docRef = doc(db, this.PATIENTS_COLLECTION, patientId);
    return onSnapshot(docRef, (doc) => {
      if (doc.exists()) {
        callback({ id: doc.id, ...doc.data() } as UnifiedPatient);
      } else {
        callback(null);
      }
    });
  }

  /**
   * Escuta mudanças em todos os pacientes
   */
  static subscribeToAllPatients(callback: (patients: UnifiedPatient[]) => void): () => void {
    const collectionRef = collection(db, this.PATIENTS_COLLECTION);
    return onSnapshot(collectionRef, (snapshot) => {
      const patients = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as UnifiedPatient[];
      callback(patients);
    });
  }
}

