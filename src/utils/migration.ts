// migration-script.ts - Script para migrar dados do sistema antigo para o novo

import { 
  collection, 
  getDocs, 
  doc, 
  getDoc, 
  setDoc, 
  query, 
  where,
  orderBy 
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { PatientService } from './PatientService';
import { UnifiedPatient, PersonalData, FinancialProfile, Appointment, Invoice } from './types';

interface OldPatientData {
  id: string;
  nome?: string;
  name?: string;
  full_name?: string;
  nomeCompleto?: string;
  email?: string;
  telefone?: string;
  phone?: string;
  cpf?: string;
  createdAt?: any;
}

interface OldFinancialProfile {
  id: string;
  patientId: string;
  active: boolean;
  hasPackage: boolean;
  packagePrice?: number;
  individualSessionPrice?: number;
  additionalSessionPrice?: number;
  sessionsContracted?: number;
  validityDays?: number;
  paymentDate?: string;
  renewalDate?: string;
  notes?: string;
}

interface OldInvoice {
  id: string;
  patientId: string;
  month: string;
  type: string;
  total?: number;
  amount?: number;
  status: string;
  createdAt: string;
  dueDate?: string;
  paidAt?: string;
}

export class MigrationService {
  
  /**
   * Executa a migração completa dos dados
   */
  static async runFullMigration(): Promise<{
    success: boolean;
    migratedPatients: number;
    errors: string[];
  }> {
    console.log('🚀 Iniciando migração de dados...');
    
    const errors: string[] = [];
    let migratedPatients = 0;

    try {
      // 1. Migrar pacientes do cadastro
      console.log('📋 Migrando dados de pacientes...');
      const oldPatients = await this.getOldPatients();
      console.log(`Encontrados ${oldPatients.length} pacientes para migrar`);

      for (const oldPatient of oldPatients) {
        try {
          await this.migratePatient(oldPatient);
          migratedPatients++;
          console.log(`✅ Paciente migrado: ${oldPatient.nome || oldPatient.name} (${migratedPatients}/${oldPatients.length})`);
        } catch (error) {
          const errorMsg = `Erro ao migrar paciente ${oldPatient.id}: ${error.message}`;
          errors.push(errorMsg);
          console.error(`❌ ${errorMsg}`);
        }
      }

      // 2. Migrar perfis financeiros
      console.log('💰 Migrando perfis financeiros...');
      await this.migrateFinancialProfiles();

      // 3. Migrar faturas
      console.log('📄 Migrando faturas...');
      await this.migrateInvoices();

      // 4. Migrar agendamentos
      console.log('📅 Migrando agendamentos...');
      await this.migrateAppointments();

      console.log('🎉 Migração concluída!');
      console.log(`✅ Pacientes migrados: ${migratedPatients}`);
      console.log(`❌ Erros: ${errors.length}`);

      return {
        success: errors.length === 0,
        migratedPatients,
        errors,
      };

    } catch (error) {
      console.error('💥 Erro crítico na migração:', error);
      return {
        success: false,
        migratedPatients,
        errors: [...errors, `Erro crítico: ${error.message}`],
      };
    }
  }

  /**
   * Busca pacientes do sistema antigo
   */
  private static async getOldPatients(): Promise<OldPatientData[]> {
    const patients: OldPatientData[] = [];

    // Buscar na coleção cadastro_de_pacientes
    try {
      const cadastroRef = collection(db, 'cadastro_de_pacientes');
      const cadastroSnap = await getDocs(cadastroRef);
      
      cadastroSnap.docs.forEach(doc => {
        const data = doc.data();
        patients.push({
          id: doc.id,
          ...data,
        } as OldPatientData);
      });
    } catch (error) {
      console.warn('Coleção cadastro_de_pacientes não encontrada');
    }

    // Buscar na coleção users (role: patient)
    try {
      const usersRef = collection(db, 'users');
      const usersQuery = query(usersRef, where('role', '==', 'patient'));
      const usersSnap = await getDocs(usersQuery);
      
      usersSnap.docs.forEach(doc => {
        const data = doc.data();
        // Evitar duplicatas
        if (!patients.find(p => p.id === doc.id)) {
          patients.push({
            id: doc.id,
            ...data,
          } as OldPatientData);
        }
      });
    } catch (error) {
      console.warn('Erro ao buscar usuários pacientes');
    }

    return patients;
  }

  /**
   * Migra um paciente individual
   */
  private static async migratePatient(oldPatient: OldPatientData): Promise<string> {
    // Normalizar nome
    const name = this.getPatientDisplayName(oldPatient);
    if (!name) {
      throw new Error('Nome do paciente não encontrado');
    }

    // Criar dados pessoais
    const personalData: PersonalData = {
      name,
      email: oldPatient.email || '',
      phone: oldPatient.telefone || oldPatient.phone || '',
      cpf: oldPatient.cpf || '',
    };

    // Criar perfil financeiro básico
    const financialProfile: FinancialProfile = {
      active: true,
      hasPackage: false,
    };

    // Criar paciente unificado
    const now = new Date().toISOString();
    const unifiedPatient: Omit<UnifiedPatient, 'id'> = {
      personalData,
      financialProfile,
      appointments: [],
      invoices: [],
      createdAt: oldPatient.createdAt?.toDate?.()?.toISOString() || now,
      updatedAt: now,
    };

    // Salvar no novo formato usando o mesmo ID
    const docRef = doc(db, PatientService['PATIENTS_COLLECTION'], oldPatient.id);
    await setDoc(docRef, unifiedPatient);

    return oldPatient.id;
  }

  /**
   * Migra perfis financeiros
   */
  private static async migrateFinancialProfiles(): Promise<void> {
    try {
      // Buscar perfis financeiros antigos
      const profilesRef = collection(db, 'financial_patients');
      const profilesSnap = await getDocs(profilesRef);

      for (const profileDoc of profilesSnap.docs) {
        const oldProfile = profileDoc.data() as any;
        const patientId = oldProfile.patientId;

        if (!patientId) continue;

        // Buscar paciente unificado
        const patientRef = doc(db, PatientService['PATIENTS_COLLECTION'], patientId);
        const patientSnap = await getDoc(patientRef);

        if (!patientSnap.exists()) {
          console.warn(`Paciente ${patientId} não encontrado para perfil financeiro`);
          continue;
        }

        const patient = patientSnap.data() as UnifiedPatient;

        // Atualizar perfil financeiro
        const updatedFinancialProfile: FinancialProfile = {
          active: oldProfile.active ?? true,
          hasPackage: oldProfile.hasPackage ?? false,
          individualSessionPrice: oldProfile.individualSessionPrice,
        };

        // Adicionar informações do pacote se existir
        if (oldProfile.hasPackage) {
          updatedFinancialProfile.packageInfo = {
            packageId: `pkg_${Date.now()}`,
            packageName: 'Pacote Migrado',
            price: oldProfile.packagePrice || 0,
            sessionsContracted: oldProfile.sessionsContracted || 12,
            validityDays: oldProfile.validityDays || 45,
            paymentDate: oldProfile.paymentDate || new Date().toISOString(),
            renewalDate: oldProfile.renewalDate,
            additionalSessionPrice: oldProfile.additionalSessionPrice,
            notes: oldProfile.notes,
          };
        }

        // Atualizar paciente
        await PatientService.updateFinancialProfile(patientId, updatedFinancialProfile);
      }
    } catch (error) {
      console.warn('Erro ao migrar perfis financeiros:', error);
    }
  }

  /**
   * Migra faturas
   */
  private static async migrateInvoices(): Promise<void> {
    try {
      const invoicesRef = collection(db, 'invoices');
      const invoicesSnap = await getDocs(invoicesRef);

      for (const invoiceDoc of invoicesSnap.docs) {
        const oldInvoice = invoiceDoc.data() as OldInvoice;
        const patientId = oldInvoice.patientId;

        if (!patientId) continue;

        // Verificar se paciente existe
        const patient = await PatientService.getPatientById(patientId);
        if (!patient) {
          console.warn(`Paciente ${patientId} não encontrado para fatura`);
          continue;
        }

        // Converter fatura para novo formato
        const newInvoice: Omit<Invoice, 'invoiceId' | 'createdAt'> = {
          month: oldInvoice.month,
          type: this.mapInvoiceType(oldInvoice.type),
          items: [{
            date: oldInvoice.createdAt,
            description: 'Item migrado',
            amount: oldInvoice.total || oldInvoice.amount || 0,
            type: 'other',
          }],
          total: oldInvoice.total || oldInvoice.amount || 0,
          status: this.mapInvoiceStatus(oldInvoice.status),
          dueDate: oldInvoice.dueDate,
          paidAt: oldInvoice.paidAt,
        };

        // Adicionar fatura ao paciente
        await PatientService.addInvoice(patientId, newInvoice);
      }
    } catch (error) {
      console.warn('Erro ao migrar faturas:', error);
    }
  }

  /**
   * Migra agendamentos do calendário
   */
  private static async migrateAppointments(): Promise<void> {
    try {
      const eventsRef = collection(db, 'outlook_calendar_events');
      const eventsQuery = query(eventsRef, orderBy('start', 'asc'));
      const eventsSnap = await getDocs(eventsQuery);

      const patients = await PatientService.getAllPatients();
      const patientsByName = new Map<string, UnifiedPatient>();
      
      // Criar mapa de pacientes por nome normalizado
      patients.forEach(patient => {
        const normalizedName = this.normalizeName(patient.personalData.name);
        patientsByName.set(normalizedName, patient);
      });

      for (const eventDoc of eventsSnap.docs) {
        const event = eventDoc.data();
        let patientId = event.patientId;

        // Se não tem patientId, tentar encontrar por nome
        if (!patientId && event.subject) {
          const normalizedSubject = this.normalizeName(event.subject);
          const patient = patientsByName.get(normalizedSubject);
          if (patient) {
            patientId = patient.id;
          }
        }

        if (!patientId) continue;

        // Criar agendamento
        const appointment: Omit<Appointment, 'appointmentId' | 'createdAt'> = {
          date: event.start,
          duration: event.duration || 60,
          status: this.mapAppointmentStatus(event.status),
          notes: event.subject || event.title || '',
        };

        try {
          await PatientService.addAppointment(patientId, appointment);
        } catch (error) {
          console.warn(`Erro ao migrar agendamento para paciente ${patientId}:`, error);
        }
      }
    } catch (error) {
      console.warn('Erro ao migrar agendamentos:', error);
    }
  }

  /**
   * Utilitários de conversão
   */
  private static getPatientDisplayName(data: any): string {
    return (
      data?.nome?.toString?.() ||
      data?.full_name?.toString?.() ||
      data?.nomeCompleto?.toString?.() ||
      data?.name?.toString?.() ||
      ''
    ).trim();
  }

  private static normalizeName(name: string): string {
    return name
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase()
      .trim();
  }

  private static mapInvoiceType(oldType: string): Invoice['type'] {
    switch (oldType?.toLowerCase()) {
      case 'package':
      case 'pacote':
        return 'package';
      case 'renewal':
      case 'renovacao':
        return 'renewal';
      default:
        return 'individual';
    }
  }

  private static mapInvoiceStatus(oldStatus: string): Invoice['status'] {
    switch (oldStatus?.toLowerCase()) {
      case 'paid':
      case 'pago':
        return 'paid';
      case 'overdue':
      case 'vencido':
        return 'overdue';
      case 'pending':
      case 'pendente':
        return 'pending';
      default:
        return 'open';
    }
  }

  private static mapAppointmentStatus(oldStatus?: string): Appointment['status'] {
    switch (oldStatus?.toLowerCase()) {
      case 'completed':
      case 'concluido':
        return 'completed';
      case 'cancelled':
      case 'cancelado':
        return 'cancelled';
      case 'no_show':
      case 'faltou':
        return 'no_show';
      default:
        return 'scheduled';
    }
  }

  /**
   * Valida a migração
   */
  static async validateMigration(): Promise<{
    valid: boolean;
    issues: string[];
  }> {
    const issues: string[] = [];

    try {
      const patients = await PatientService.getAllPatients();
      
      for (const patient of patients) {
        // Validar dados obrigatórios
        if (!patient.personalData.name) {
          issues.push(`Paciente ${patient.id} sem nome`);
        }

        // Validar pacotes
        if (patient.financialProfile.hasPackage && !patient.financialProfile.packageInfo) {
          issues.push(`Paciente ${patient.personalData.name} marcado com pacote mas sem informações do pacote`);
        }

        // Validar consistência de faturas
        const totalInvoices = patient.invoices.length;
        const paidInvoices = patient.invoices.filter(inv => inv.status === 'paid').length;
        
        if (totalInvoices > 0 && paidInvoices === 0) {
          issues.push(`Paciente ${patient.personalData.name} tem faturas mas nenhuma paga`);
        }
      }

      return {
        valid: issues.length === 0,
        issues,
      };
    } catch (error) {
      return {
        valid: false,
        issues: [`Erro na validação: ${error.message}`],
      };
    }
  }

  /**
   * Rollback da migração (use com cuidado!)
   */
  static async rollbackMigration(): Promise<void> {
    console.warn('⚠️  ATENÇÃO: Executando rollback da migração!');
    
    // Esta função removeria todos os dados da nova coleção
    // Implementar apenas se necessário e com muito cuidado
    
    throw new Error('Rollback não implementado por segurança. Implemente manualmente se necessário.');
  }
}

// Função para executar a migração
export async function runMigration() {
  console.log('🔄 Iniciando processo de migração...');
  
  const result = await MigrationService.runFullMigration();
  
  if (result.success) {
    console.log('✅ Migração concluída com sucesso!');
    
    // Validar migração
    const validation = await MigrationService.validateMigration();
    if (validation.valid) {
      console.log('✅ Validação passou - dados migrados corretamente');
    } else {
      console.warn('⚠️  Validação encontrou problemas:');
      validation.issues.forEach(issue => console.warn(`  - ${issue}`));
    }
  } else {
    console.error('❌ Migração falhou:');
    result.errors.forEach(error => console.error(`  - ${error}`));
  }
  
  return result;
}

// Para executar a migração, descomente a linha abaixo:
// runMigration();

