import { collection, addDoc, getDocs, query, where, orderBy, Timestamp } from 'firebase/firestore';
import { db } from '../config/firebase';
import { WhatsAppMessage, Patient, Invoice } from '../types/financial';
import { format } from 'date-fns';

export class WhatsAppService {
  private static readonly WHATSAPP_API_URL = 'https://graph.facebook.com/v18.0';
  private static readonly PHONE_NUMBER_ID = import.meta.env.VITE_WHATSAPP_PHONE_NUMBER_ID;
  private static readonly ACCESS_TOKEN = import.meta.env.VITE_WHATSAPP_ACCESS_TOKEN;

  // Templates de mensagens
  static readonly MESSAGE_TEMPLATES = {
    welcome: (name: string) => 
      `Olá ${name}! 👋\n\nSeja bem-vindo(a) à Revalidatie! Estamos muito felizes em tê-lo(a) conosco.\n\nSua primeira consulta está agendada. Em caso de dúvidas, estamos à disposição.\n\nEquipe Revalidatie 💙`,
    
    reminder: (name: string, amount: number, dueDate: string) =>
      `Olá ${name}! 😊\n\n🔔 *Lembrete de Pagamento*\n\nSua mensalidade no valor de *R$ ${amount.toFixed(2)}* vence em ${dueDate}.\n\nFormas de pagamento:\n💳 PIX: [chave-pix]\n💳 Cartão: Link do pagamento\n💰 Presencial: Na recepção\n\nObrigado! 🙏\nEquipe Revalidatie`,
    
    overdue: (name: string, amount: number, daysPastDue: number) =>
      `Olá ${name}! ⚠️\n\n📋 *Cobrança em Atraso*\n\nSua mensalidade de *R$ ${amount.toFixed(2)}* está em atraso há ${daysPastDue} dias.\n\nPor favor, regularize sua situação para manter seus atendimentos em dia.\n\n💬 Responda esta mensagem se precisar de ajuda ou negociar.\n\nEquipe Revalidatie`,
    
    paymentConfirmation: (name: string, amount: number) =>
      `Olá ${name}! ✅\n\n🎉 *Pagamento Confirmado*\n\nRecebemos seu pagamento de *R$ ${amount.toFixed(2)}*.\n\nObrigado pela confiança! Seus atendimentos continuam normalmente.\n\nEquipe Revalidatie 💙`,
    
    appointmentReminder: (name: string, date: string, time: string) =>
      `Olá ${name}! 📅\n\n⏰ *Lembrete de Consulta*\n\nVocê tem consulta agendada para:\n📅 ${date}\n🕐 ${time}\n\nLocal: Revalidatie - Av. Tiradentes, 501\n\nAté breve! 👋\nEquipe Revalidatie`
  };

  // Enviar mensagem via WhatsApp Business API
  static async sendMessage(
    phone: string, 
    message: string, 
    patientId: string,
    patientName: string,
    type: WhatsAppMessage['type'] = 'custom',
    sentBy: string
  ): Promise<WhatsAppMessage> {
    try {
      // Limpar número de telefone (remover caracteres especiais)
      const cleanPhone = phone.replace(/\D/g, '');
      const formattedPhone = cleanPhone.startsWith('55') ? cleanPhone : `55${cleanPhone}`;

      // Para desenvolvimento, simular envio via WhatsApp Web
      const whatsappWebUrl = `https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`;
      
      // Em produção, usar WhatsApp Business API:
      /*
      const response = await fetch(`${this.WHATSAPP_API_URL}/${this.PHONE_NUMBER_ID}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.ACCESS_TOKEN}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: formattedPhone,
          type: 'text',
          text: { body: message }
        })
      });
      */

      // Salvar mensagem no banco
      const messageData: Omit<WhatsAppMessage, 'id'> = {
        patientId,
        patientName,
        phone: formattedPhone,
        message,
        type,
        status: 'sent', // Em produção, verificar resposta da API
        sentAt: new Date().toISOString(),
        sentBy
      };

      const messagesRef = collection(db, 'whatsapp_messages');
      const docRef = await addDoc(messagesRef, {
        ...messageData,
        createdAt: Timestamp.now()
      });

      // Abrir WhatsApp Web (para desenvolvimento)
      window.open(whatsappWebUrl, '_blank');

      return {
        id: docRef.id,
        ...messageData
      };
    } catch (error) {
      console.error('Error sending WhatsApp message:', error);
      throw error;
    }
  }

  // Buscar histórico de mensagens
  static async getMessageHistory(patientId?: string): Promise<(WhatsAppMessage & { id: string })[]> {
    try {
      const messagesRef = collection(db, 'whatsapp_messages');
      let q;
      
      if (patientId) {
        q = query(
          messagesRef,
          where('patientId', '==', patientId),
          orderBy('sentAt', 'desc')
        );
      } else {
        q = query(messagesRef, orderBy('sentAt', 'desc'));
      }
      
      const snapshot = await getDocs(q);
      
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as (WhatsAppMessage & { id: string })[];
    } catch (error) {
      console.error('Error fetching message history:', error);
      throw error;
    }
  }

  // Enviar lembretes automáticos
  static async sendPaymentReminders(daysBeforeDue: number = 3): Promise<number> {
    try {
      const invoicesRef = collection(db, 'invoices');
      const pendingQuery = query(
        invoicesRef,
        where('status', '==', 'pending')
      );
      
      const snapshot = await getDocs(pendingQuery);
      const hoje = new Date();
      let remindersSent = 0;
      
      for (const docSnapshot of snapshot.docs) {
        const invoice = docSnapshot.data() as Invoice;
        const dueDate = new Date(invoice.dueDate);
        const daysDifference = Math.ceil((dueDate.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24));
        
        // Enviar lembrete se estiver no prazo configurado
        if (daysDifference === daysBeforeDue) {
          const patient = await this.getPatientById(invoice.patientId);
          if (patient) {
            const message = this.MESSAGE_TEMPLATES.reminder(
              patient.name,
              invoice.amount,
              format(dueDate, 'dd/MM/yyyy')
            );
            
            await this.sendMessage(
              patient.phone,
              message,
              patient.id,
              patient.name,
              'reminder',
              'Sistema Automático'
            );
            
            remindersSent++;
          }
        }
      }
      
      return remindersSent;
    } catch (error) {
      console.error('Error sending payment reminders:', error);
      throw error;
    }
  }

  // Enviar cobranças para faturas em atraso
  static async sendOverdueNotices(): Promise<number> {
    try {
      const invoicesRef = collection(db, 'invoices');
      const overdueQuery = query(
        invoicesRef,
        where('status', '==', 'overdue')
      );
      
      const snapshot = await getDocs(overdueQuery);
      let noticesSent = 0;
      
      for (const docSnapshot of snapshot.docs) {
        const invoice = docSnapshot.data() as Invoice;
        const dueDate = new Date(invoice.dueDate);
        const hoje = new Date();
        const daysPastDue = Math.ceil((hoje.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
        
        const patient = await this.getPatientById(invoice.patientId);
        if (patient) {
          const message = this.MESSAGE_TEMPLATES.overdue(
            patient.name,
            invoice.amount,
            daysPastDue
          );
          
          await this.sendMessage(
            patient.phone,
            message,
            patient.id,
            patient.name,
            'overdue',
            'Sistema Automático'
          );
          
          noticesSent++;
        }
      }
      
      return noticesSent;
    } catch (error) {
      console.error('Error sending overdue notices:', error);
      throw error;
    }
  }

  // Método auxiliar para buscar paciente
  private static async getPatientById(patientId: string): Promise<(Patient & { id: string }) | null> {
    try {
      const patientsRef = collection(db, 'financial_patients');
      const q = query(patientsRef, where('__name__', '==', patientId));
      const snapshot = await getDocs(q);
      
      if (!snapshot.empty) {
        const doc = snapshot.docs[0];
        return {
          id: doc.id,
          ...doc.data()
        } as (Patient & { id: string });
      }
      
      return null;
    } catch (error) {
      console.error('Error fetching patient:', error);
      return null;
    }
  }

  // Configurar webhook para receber status de entrega (produção)
  static async setupWebhook(webhookUrl: string): Promise<void> {
    // Implementar configuração de webhook para WhatsApp Business API
    console.log('Webhook setup for:', webhookUrl);
  }
}