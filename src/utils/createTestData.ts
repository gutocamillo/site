// src/utils/createTestData.ts

import { PatientService } from '../services/PatientService';
import { PersonalData, FinancialProfile } from '../types/unified-financial';

export async function createTestData() {
  console.log('🚀 Criando dados de teste...');
  
  try {
    // Paciente 1 - Com pacote
    const patient1Data: PersonalData = {
      name: 'João Silva',
      email: 'joao@email.com',
      phone: '(11) 99999-1111',
      cpf: '123.456.789-00',
    };
    
    const patient1Id = await PatientService.createPatient(patient1Data);
    
    const patient1Financial: FinancialProfile = {
      active: true,
      hasPackage: true,
      individualSessionPrice: 150,
      packageInfo: {
        packageId: 'pkg_001',
        packageName: 'Pacote Profissional',
        price: 1200,
        sessionsContracted: 12,
        validityDays: 45,
        paymentDate: new Date().toISOString(),
        additionalSessionPrice: 80,
        notes: 'Pacote inicial'
      }
    };
    
    await PatientService.updateFinancialProfile(patient1Id, patient1Financial);
    
    // Paciente 2 - Sem pacote
    const patient2Data: PersonalData = {
      name: 'Maria Santos',
      email: 'maria@email.com',
      phone: '(11) 99999-2222',
      cpf: '987.654.321-00',
    };
    
    const patient2Id = await PatientService.createPatient(patient2Data);
    
    const patient2Financial: FinancialProfile = {
      active: true,
      hasPackage: false,
      individualSessionPrice: 150,
    };
    
    await PatientService.updateFinancialProfile(patient2Id, patient2Financial);
    
    // Paciente 3 - Inativo
    const patient3Data: PersonalData = {
      name: 'Pedro Costa',
      email: 'pedro@email.com',
      phone: '(11) 99999-3333',
      cpf: '456.789.123-00',
    };
    
    const patient3Id = await PatientService.createPatient(patient3Data);
    
    const patient3Financial: FinancialProfile = {
      active: false,
      hasPackage: false,
      individualSessionPrice: 150,
    };
    
    await PatientService.updateFinancialProfile(patient3Id, patient3Financial);
    
    // Adicionar alguns agendamentos para o paciente 1
    await PatientService.addAppointment(patient1Id, {
      date: new Date().toISOString(),
      duration: 60,
      status: 'completed',
      notes: 'Sessão de fisioterapia'
    });
    
    await PatientService.addAppointment(patient1Id, {
      date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // +7 dias
      duration: 60,
      status: 'scheduled',
      notes: 'Próxima sessão'
    });
    
    // Adicionar uma fatura para o paciente 1
    await PatientService.addInvoice(patient1Id, {
      month: new Date().toISOString().substring(0, 7), // YYYY-MM atual
      type: 'package',
      items: [{
        date: new Date().toISOString(),
        description: 'Pacote Profissional - 12 sessões',
        amount: 1200,
        type: 'package'
      }],
      total: 1200,
      status: 'paid',
      dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(), // +15 dias
    });
    
    console.log('✅ Dados de teste criados com sucesso!');
    console.log(`📊 Pacientes criados:`);
    console.log(`- ${patient1Data.name} (ID: ${patient1Id}) - Com pacote`);
    console.log(`- ${patient2Data.name} (ID: ${patient2Id}) - Sem pacote`);
    console.log(`- ${patient3Data.name} (ID: ${patient3Id}) - Inativo`);
    
    return {
      success: true,
      patients: [
        { id: patient1Id, name: patient1Data.name },
        { id: patient2Id, name: patient2Data.name },
        { id: patient3Id, name: patient3Data.name },
      ]
    };
    
  } catch (error) {
    console.error('❌ Erro ao criar dados de teste:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

// Função para executar no console do navegador
export async function runTestDataCreation() {
  const result = await createTestData();
  
  if (result.success) {
    alert('✅ Dados de teste criados! Recarregue a página para ver os dados.');
  } else {
    alert('❌ Erro ao criar dados: ' + result.error);
  }
  
  return result;
}