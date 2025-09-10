// src/services/PatientService.ts - VERSÃO CORRIGIDA

import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  updateDoc, 
  query, 
  where,
  addDoc,
  serverTimestamp 
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { UnifiedPatient, FinancialProfile, Appointment, Invoice } from '../types/unified-financial';

export class PatientService {
  private static readonly COLLECTION_NAME = 'cadastro_de_pacientes';

  /**
   * Busca todos os pacientes da coleção existente
   */
  static async getAllPatients(): Promise<UnifiedPatient[]> {
    try {
      const patientsRef = collection(db, this.COLLECTION_NAME);
      const snapshot = await getDocs(patientsRef);
      
      const patients: UnifiedPatient[] = [];
      
      snapshot.forEach(doc => {
        const data = doc.data();
        
        // Converter dados existentes para formato unificado
        const patient: UnifiedPatient = {
          id: doc.id,
          personalData: {
            name: `${data.nome || ''} ${data.sobrenome || ''}`.trim() || 'Nome não informado',
            email: data.email || data.emailAddress || '',
            phone: data.telefone || data.phone || data.celular || '',
            cpf: data.cpf || data.documento || '',
            birthDate: data.dataNascimento || data.birthDate || ''
          },
          financialProfile: {
            active: data.financeiro?.ativo ?? true,
            hasPackage: data.financeiro?.temPacote ?? false,
            individualSessionPrice: data.financeiro?.precoSessaoIndividual ?? 150,
            ...(data.financeiro?.pacote && {
              packageInfo: {
                packageId: data.financeiro.pacote.id || `pkg_${Date.now()}`,
                packageName: data.financeiro.pacote.nome || '',
                price: data.financeiro.pacote.preco || 0,
                sessionsContracted: data.financeiro.pacote.sessoes || 8,
                validityDays: data.financeiro.pacote.validade || 30,
                paymentDate: data.financeiro.pacote.dataPagamento || new Date().toISOString(),
                renewalDate: data.financeiro.pacote.dataRenovacao || '',
                additionalSessionPrice: data.financeiro.pacote.precoSessaoAdicional || 0,
                notes: data.financeiro.pacote.observacoes || ''
              }
            })
          },
          appointments: data.financeiro?.agendamentos || [],
          invoices: data.financeiro?.faturas || [],
          createdAt: data.createdAt || new Date().toISOString(),
          updatedAt: data.updatedAt || new Date().toISOString()
        };
        
        patients.push(patient);
      });
      
      return patients;
    } catch (error) {
      console.error('Erro ao buscar pacientes:', error);
      throw new Error(`Erro ao buscar pacientes: ${error.message}`);
    }
  }

  /**
   * Busca um paciente específico
   */
  static async getPatientById(patientId: string): Promise<UnifiedPatient | null> {
    try {
      const patientRef = doc(db, this.COLLECTION_NAME, patientId);
      const snapshot = await getDoc(patientRef);
      
      if (!snapshot.exists()) {
        return null;
      }
      
      const data = snapshot.data();
      
      return {
        id: snapshot.id,
        personalData: {
          name: `${data.nome || data.name || 'Nome não informado'} ${data.sobrenome || ''}`.trim(),
          email: data.email || data.emailAddress || '',
          phone: data.telefone || data.phone || data.celular || '',
          cpf: data.cpf || data.documento || '',
          birthDate: data.dataNascimento || data.birthDate || ''
        },
        financialProfile: {
          active: data.financeiro?.ativo ?? true,
          hasPackage: data.financeiro?.temPacote ?? false,
          individualSessionPrice: data.financeiro?.precoSessaoIndividual ?? 150,
          ...(data.financeiro?.pacote && {
            packageInfo: {
              packageId: data.financeiro.pacote.id || `pkg_${Date.now()}`,
              packageName: data.financeiro.pacote.nome || '',
              price: data.financeiro.pacote.preco || 0,
              sessionsContracted: data.financeiro.pacote.sessoes || 8,
              validityDays: data.financeiro.pacote.validade || 30,
              paymentDate: data.financeiro.pacote.dataPagamento || new Date().toISOString(),
              renewalDate: data.financeiro.pacote.dataRenovacao || '',
              additionalSessionPrice: data.financeiro.pacote.precoSessaoAdicional || 0,
              notes: data.financeiro.pacote.observacoes || ''
            }
          })
        },
        appointments: data.financeiro?.agendamentos || [],
        invoices: data.financeiro?.faturas || [],
        createdAt: data.createdAt || new Date().toISOString(),
        updatedAt: data.updatedAt || new Date().toISOString()
      };
    } catch (error) {
      console.error('Erro ao buscar paciente:', error);
      throw new Error(`Erro ao buscar paciente: ${error.message}`);
    }
  }

  /**
   * Atualiza o perfil financeiro de um paciente existente
   */
  static async updateFinancialProfile(patientId: string, financialProfile: Partial<FinancialProfile>): Promise<void> {
    try {
      const patientRef = doc(db, this.COLLECTION_NAME, patientId);
      
      // Preparar dados financeiros para salvar
      const financialData: any = {
        ativo: financialProfile.active,
        temPacote: financialProfile.hasPackage,
        precoSessaoIndividual: financialProfile.individualSessionPrice
      };

      // Se tem pacote, adicionar informações do pacote
      if (financialProfile.hasPackage && financialProfile.packageInfo) {
        financialData.pacote = {
          id: financialProfile.packageInfo.packageId,
          nome: financialProfile.packageInfo.packageName,
          preco: financialProfile.packageInfo.price,
          sessoes: financialProfile.packageInfo.sessionsContracted,
          validade: financialProfile.packageInfo.validityDays,
          dataPagamento: financialProfile.packageInfo.paymentDate,
          dataRenovacao: financialProfile.packageInfo.renewalDate,
          precoSessaoAdicional: financialProfile.packageInfo.additionalSessionPrice,
          observacoes: financialProfile.packageInfo.notes
        };
      }

      // Atualizar documento
      await updateDoc(patientRef, {
        financeiro: financialData,
        updatedAt: serverTimestamp()
      });

    } catch (error) {
      console.error('Erro ao atualizar perfil financeiro:', error);
      throw new Error(`Erro ao atualizar perfil financeiro: ${error.message}`);
    }
  }

  /**
   * Adiciona um agendamento ao paciente
   */
  static async addAppointment(patientId: string, appointment: Omit<Appointment, 'id'>): Promise<void> {
    try {
      const patient = await this.getPatientById(patientId);
      if (!patient) {
        throw new Error('Paciente não encontrado');
      }

      const newAppointment: Appointment = {
        id: `apt_${Date.now()}`,
        ...appointment
      };

      const updatedAppointments = [...patient.appointments, newAppointment];

      const patientRef = doc(db, this.COLLECTION_NAME, patientId);
      await updateDoc(patientRef, {
        'financeiro.agendamentos': updatedAppointments,
        updatedAt: serverTimestamp()
      });

    } catch (error) {
      console.error('Erro ao adicionar agendamento:', error);
      throw new Error(`Erro ao adicionar agendamento: ${error.message}`);
    }
  }

  /**
   * Adiciona uma fatura ao paciente
   */
  static async addInvoice(patientId: string, invoice: Omit<Invoice, 'invoiceId'>): Promise<void> {
    try {
      const patient = await this.getPatientById(patientId);
      if (!patient) {
        throw new Error('Paciente não encontrado');
      }

      const newInvoice: Invoice = {
        invoiceId: `inv_${Date.now()}`,
        ...invoice
      };

      const updatedInvoices = [...patient.invoices, newInvoice];

      const patientRef = doc(db, this.COLLECTION_NAME, patientId);
      await updateDoc(patientRef, {
        'financeiro.faturas': updatedInvoices,
        updatedAt: serverTimestamp()
      });

    } catch (error) {
      console.error('Erro ao adicionar fatura:', error);
      throw new Error(`Erro ao adicionar fatura: ${error.message}`);
    }
  }

  /**
   * Calcula métricas mensais
   */
  static async calculateMonthlyMetrics(month: string) {
    try {
      const patients = await this.getAllPatients();
      
      const activePatients = patients.filter(p => p.financialProfile.active);
      const patientsWithPackage = activePatients.filter(p => p.financialProfile.hasPackage);
      
      let packageRevenue = 0;
      let individualRevenue = 0;
      let pending = 0;
      let overdue = 0;

      // Calcular receitas
      for (const patient of activePatients) {
        if (patient.financialProfile.hasPackage && patient.financialProfile.packageInfo) {
          packageRevenue += patient.financialProfile.packageInfo.price;
        }
        
        // Calcular sessões individuais do mês
        const monthlyAppointments = patient.appointments.filter(apt => 
          apt.status === 'completed' && 
          apt.date.startsWith(month)
        );
        
        if (!patient.financialProfile.hasPackage) {
          individualRevenue += monthlyAppointments.length * patient.financialProfile.individualSessionPrice;
        }

        // Calcular pendências
        for (const invoice of patient.invoices) {
          if (invoice.status === 'pending') {
            pending += invoice.total;
          } else if (invoice.status === 'overdue') {
            overdue += invoice.total;
          }
        }
      }

      return {
        activePatients: activePatients.length,
        patientsWithPackage: patientsWithPackage.length,
        estimatedRevenue: {
          packages: packageRevenue,
          individuals: individualRevenue,
          total: packageRevenue + individualRevenue
        },
        pending,
        overdue
      };

    } catch (error) {
      console.error('Erro ao calcular métricas:', error);
      throw new Error(`Erro ao calcular métricas: ${error.message}`);
    }
  }

  /**
   * MÉTODO TEMPORÁRIO: Criar paciente (apenas para testes)
   * Em produção, os pacientes já existem na coleção
   */
  static async createPatient(personalData: any): Promise<string> {
    try {
      const patientRef = await addDoc(collection(db, this.COLLECTION_NAME), {
        nome: personalData.name,
        email: personalData.email,
        telefone: personalData.phone,
        cpf: personalData.cpf,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        // Inicializar campos financeiros vazios
        financeiro: {
          ativo: true,
          temPacote: false,
          precoSessaoIndividual: 150,
          agendamentos: [],
          faturas: []
        }
      });
      
      return patientRef.id;
    } catch (error) {
      console.error('Erro ao criar paciente:', error);
      throw new Error(`Erro ao criar paciente: ${error.message}`);
    }
  }
}

