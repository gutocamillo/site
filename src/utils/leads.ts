import { collection, addDoc, getDocs, query, orderBy, where, Timestamp, deleteDoc, doc } from 'firebase/firestore';
import { updateDoc, getDoc, increment } from 'firebase/firestore';
import { db } from '../config/firebase';

export interface CourseLeadData {
  // Dados pessoais
  name: string;
  email: string;
  phone: string;
  profession: string;
  experience: string;
  
  // Dados do interesse
  selectedCourse?: string;
  selectedCourseTitle?: string;
  interests: string[];
  message?: string;
  
  // Dados de controle
  source: 'website' | 'whatsapp' | 'email' | 'phone';
  status: 'new' | 'contacted' | 'interested' | 'enrolled' | 'not_interested' | 'resolved';
  createdAt: Timestamp;
  updatedAt: Timestamp;
  
  // Dados de acompanhamento
  contactAttempts?: number;
  lastContactDate?: Timestamp;
  notes?: string;
  
  // Dados de conversão
  convertedToCourse?: boolean;
  enrolledCourseId?: string;
  enrollmentDate?: Timestamp;
}

export const createCourseLead = async (leadData: Omit<CourseLeadData, 'createdAt' | 'updatedAt' | 'status' | 'source'>): Promise<string> => {
  try {
    const leadsRef = collection(db, 'courseLeads');
    
    const fullLeadData: CourseLeadData = {
      ...leadData,
      source: 'website',
      status: 'new',
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
      contactAttempts: 0
    };

    const docRef = await addDoc(leadsRef, fullLeadData);
    console.log('Lead criado com ID:', docRef.id);
    return docRef.id;
  } catch (error) {
    console.error('Erro ao criar lead:', error);
    throw error;
  }
};

export const deleteLead = async (leadId: string): Promise<void> => {
  try {
    const leadRef = doc(db, 'courseLeads', leadId);
    await deleteDoc(leadRef);
    console.log('Lead excluído com ID:', leadId);
  } catch (error) {
    console.error('Erro ao excluir lead:', error);
    throw error;
  }
};

export const updateLeadStatus = async (
  leadId: string, 
  status: CourseLeadData['status'],
  notes?: string
): Promise<void> => {
  try {
    const leadRef = doc(db, 'courseLeads', leadId);
    const updateData: any = {
      status,
      updatedAt: Timestamp.now()
    };

    if (notes) {
      updateData.notes = notes;
    }

    // Incrementar tentativas de contato se status for 'contacted'
    if (status === 'contacted') {
      updateData.contactAttempts = increment(1);
      updateData.lastContactDate = Timestamp.now();
    }

    // Marcar como convertido se status for 'enrolled'
    if (status === 'enrolled') {
      updateData.convertedToCourse = true;
      updateData.enrollmentDate = Timestamp.now();
    }

    await updateDoc(leadRef, updateData);
    console.log('Status do lead atualizado:', leadId, status);
  } catch (error) {
    console.error('Erro ao atualizar status do lead:', error);
    throw error;
  }
};

export const updateMultipleLeadsStatus = async (
  leadIds: string[],
  status: CourseLeadData['status'],
  notes?: string
): Promise<void> => {
  try {
    const promises = leadIds.map(leadId => updateLeadStatus(leadId, status, notes));
    await Promise.all(promises);
    console.log(`${leadIds.length} leads atualizados para status: ${status}`);
  } catch (error) {
    console.error('Erro ao atualizar múltiplos leads:', error);
    throw error;
  }
};
export const addLeadNote = async (leadId: string, note: string): Promise<void> => {
  try {
    const leadRef = doc(db, 'courseLeads', leadId);
    const leadDoc = await getDoc(leadRef);
    
    if (!leadDoc.exists()) {
      throw new Error('Lead não encontrado');
    }

    const currentNotes = leadDoc.data().notes || '';
    const timestamp = new Date().toLocaleString('pt-BR');
    const newNote = `[${timestamp}] ${note}`;
    const updatedNotes = currentNotes ? `${currentNotes}\n${newNote}` : newNote;

    await updateDoc(leadRef, {
      notes: updatedNotes,
      updatedAt: Timestamp.now()
    });
  } catch (error) {
    console.error('Erro ao adicionar nota:', error);
    throw error;
  }
};

export const getAllLeads = async (): Promise<(CourseLeadData & { id: string })[]> => {
  try {
    const leadsRef = collection(db, 'courseLeads');
    const q = query(leadsRef, orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data() as CourseLeadData
    }));
  } catch (error) {
    console.error('Erro ao buscar leads:', error);
    throw error;
  }
};

export const getLeadsByStatus = async (status: CourseLeadData['status']): Promise<(CourseLeadData & { id: string })[]> => {
  try {
    const leadsRef = collection(db, 'courseLeads');
    const q = query(
      leadsRef, 
      where('status', '==', status),
      orderBy('createdAt', 'desc')
    );
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data() as CourseLeadData
    }));
  } catch (error) {
    console.error('Erro ao buscar leads por status:', error);
    throw error;
  }
};

export const getLeadsByCourse = async (courseId: string): Promise<(CourseLeadData & { id: string })[]> => {
  try {
    const leadsRef = collection(db, 'courseLeads');
    const q = query(
      leadsRef, 
      where('selectedCourse', '==', courseId),
      orderBy('createdAt', 'desc')
    );
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data() as CourseLeadData
    }));
  } catch (error) {
    console.error('Erro ao buscar leads por curso:', error);
    throw error;
  }
};

export const getLeadsStats = async () => {
  try {
    const leadsRef = collection(db, 'courseLeads');
    const querySnapshot = await getDocs(leadsRef);
    
    const leads = querySnapshot.docs.map(doc => doc.data() as CourseLeadData);
    
    const stats = {
      total: leads.length,
      new: leads.filter(lead => lead.status === 'new').length,
      contacted: leads.filter(lead => lead.status === 'contacted').length,
      interested: leads.filter(lead => lead.status === 'interested').length,
      enrolled: leads.filter(lead => lead.status === 'enrolled').length,
      notInterested: leads.filter(lead => lead.status === 'not_interested').length,
      resolved: leads.filter(lead => lead.status === 'resolved').length,
      
      // Stats por curso
      courseStats: leads.reduce((acc, lead) => {
        if (lead.selectedCourse) {
          acc[lead.selectedCourse] = (acc[lead.selectedCourse] || 0) + 1;
        }
        return acc;
      }, {} as Record<string, number>),
      
      // Stats por profissão
      professionStats: leads.reduce((acc, lead) => {
        acc[lead.profession] = (acc[lead.profession] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
      
      // Conversão
      conversionRate: leads.length > 0 ? (leads.filter(lead => lead.convertedToCourse).length / leads.length) * 100 : 0
    };
    
    return stats;
  } catch (error) {
    console.error('Erro ao calcular estatísticas:', error);
    throw error;
  }
};

// Função para exportar dados para CSV (útil para análises)
export const exportLeadsToCSV = (leads: (CourseLeadData & { id: string })[]): string => {
  const headers = [
    'ID',
    'Nome',
    'Email',
    'Telefone',
    'Profissão',
    'Experiência',
    'Curso Selecionado',
    'Áreas de Interesse',
    'Status',
    'Data de Criação',
    'Última Atualização',
    'Tentativas de Contato',
    'Convertido',
    'Mensagem'
  ];
  
  const csvContent = [
    headers.join(','),
    ...leads.map(lead => [
      lead.id,
      `"${lead.name}"`,
      lead.email,
      lead.phone,
      `"${lead.profession}"`,
      `"${lead.experience}"`,
      `"${lead.selectedCourseTitle || lead.selectedCourse || ''}"`,
      `"${lead.interests.join('; ')}"`,
      lead.status,
      lead.createdAt.toDate().toLocaleDateString('pt-BR'),
      lead.updatedAt.toDate().toLocaleDateString('pt-BR'),
      lead.contactAttempts || 0,
      lead.convertedToCourse ? 'Sim' : 'Não',
      `"${lead.message || ''}"`
    ].join(','))
  ].join('\n');
  
  return csvContent;
};