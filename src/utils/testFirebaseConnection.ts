import { collection, addDoc, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../config/firebase';

export const testFirebaseCoreConnection = async (): Promise<boolean> => {
  try {
    console.log('🔄 Testando conexão com Firebase...');
    
    // Teste 1: Criar documento de teste
    const testData = {
      message: 'Teste de conexão Firebase',
      timestamp: new Date().toISOString(),
      testId: Math.random().toString(36).substr(2, 9)
    };
    
    const testRef = collection(db, 'connection_test');
    const docRef = await addDoc(testRef, testData);
    console.log('✅ Documento de teste criado com ID:', docRef.id);
    
    // Teste 2: Ler documentos
    const querySnapshot = await getDocs(testRef);
    console.log('✅ Documentos lidos:', querySnapshot.size);
    
    // Teste 3: Deletar documento de teste
    await deleteDoc(doc(db, 'connection_test', docRef.id));
    console.log('✅ Documento de teste removido');
    
    console.log('🎉 Conexão Firebase funcionando perfeitamente!');
    return true;
    
  } catch (error) {
    console.error('❌ Erro na conexão Firebase:', error);
    return false;
  }
};

export const testFinancialCollections = async (): Promise<boolean> => {
  try {
    console.log('🔄 Testando coleções financeiras...');
    
    // Testar coleção financial_patients
    const patientsRef = collection(db, 'financial_patients');
    const patientsSnapshot = await getDocs(patientsRef);
    console.log('✅ Coleção financial_patients acessível. Documentos:', patientsSnapshot.size);
    
    // Testar coleção invoices
    const invoicesRef = collection(db, 'invoices');
    const invoicesSnapshot = await getDocs(invoicesRef);
    console.log('✅ Coleção invoices acessível. Documentos:', invoicesSnapshot.size);
    
    // Testar coleção whatsapp_messages
    const messagesRef = collection(db, 'whatsapp_messages');
    const messagesSnapshot = await getDocs(messagesRef);
    console.log('✅ Coleção whatsapp_messages acessível. Documentos:', messagesSnapshot.size);
    
    console.log('🎉 Todas as coleções financeiras estão acessíveis!');
    return true;
    
  } catch (error) {
    console.error('❌ Erro ao acessar coleções financeiras:', error);
    return false;
  }
};

export const testAgendaCollection = async (): Promise<boolean> => {
  try {
    console.log('🔄 Testando coleção da agenda...');
    
    const agendaRef = collection(db, 'agenda');
    const agendaSnapshot = await getDocs(agendaRef);
    console.log('✅ Coleção agenda acessível. Documentos:', agendaSnapshot.size);
    
    console.log('🎉 Coleção da agenda está acessível!');
    return true;
    
  } catch (error) {
    console.error('❌ Erro ao acessar coleção da agenda:', error);
    return false;
  }
};

