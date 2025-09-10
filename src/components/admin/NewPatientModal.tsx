import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { X, User, Mail, Phone, DollarSign, Calendar } from 'lucide-react';
import { FinancialService } from '../../services/FinancialService';
import { WhatsAppService } from '../../services/WhatsAppService';
import { Patient } from '../../types/financial';
import { useAuth } from '../../context/AuthContext';

interface NewPatientModalProps {
  onClose: () => void;
  onPatientCreated: () => void;
}

interface PatientForm {
  name: string;
  email: string;
  phone: string;
  monthlyFee: number;
  dueDate: number;
  paymentMethod: 'pix' | 'credit_card' | 'bank_slip' | 'cash';
  sendWelcomeMessage: boolean;
}

const NewPatientModal = ({ onClose, onPatientCreated }: NewPatientModalProps) => {
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { register, handleSubmit, watch, formState: { errors } } = useForm<PatientForm>({
    defaultValues: {
      dueDate: 10,
      paymentMethod: 'pix',
      sendWelcomeMessage: true
    }
  });

  const watchSendWelcome = watch('sendWelcomeMessage');

  const onSubmit = async (data: PatientForm) => {
    try {
      setIsSubmitting(true);

      // Criar paciente
      const patientData: Omit<Patient, 'id'> = {
        name: data.name,
        email: data.email,
        phone: data.phone,
        status: 'active',
        registrationDate: new Date().toISOString(),
        totalDebt: 0,
        monthlyFee: data.monthlyFee,
        paymentMethod: data.paymentMethod,
        dueDate: data.dueDate
      };

      const patientId = await FinancialService.createPatient(patientData);

      // Enviar mensagem de boas-vindas se solicitado
      if (data.sendWelcomeMessage) {
        try {
          await WhatsAppService.sendMessage(
            data.phone,
            WhatsAppService.MESSAGE_TEMPLATES.welcome(data.name),
            patientId,
            data.name,
            'welcome',
            user?.displayName || 'Admin'
          );
        } catch (error) {
          console.error('Error sending welcome message:', error);
          // Não falhar a criação do paciente se a mensagem falhar
        }
      }

      toast.success('Paciente criado com sucesso!');
      onPatientCreated();
      onClose();
    } catch (error) {
      console.error('Error creating patient:', error);
      toast.error('Erro ao criar paciente');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-lg font-semibold">Novo Paciente Financeiro</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Informações Pessoais */}
            <div className="space-y-4">
              <h4 className="text-md font-medium text-gray-900 flex items-center">
                <User className="w-4 h-4 mr-2" />
                Informações Pessoais
              </h4>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nome Completo *
                </label>
                <input
                  type="text"
                  {...register('name', { required: 'Nome é obrigatório' })}
                  className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email *
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <input
                    type="email"
                    {...register('email', {
                      required: 'Email é obrigatório',
                      pattern: {
                        value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                        message: 'Email inválido'
                      }
                    })}
                    className="pl-10 w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                  />
                </div>
                {errors.email && (
                  <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Telefone/WhatsApp *
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <input
                    type="tel"
                    placeholder="(43) 99999-9999"
                    {...register('phone', { required: 'Telefone é obrigatório' })}
                    className="pl-10 w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                  />
                </div>
                {errors.phone && (
                  <p className="mt-1 text-sm text-red-600">{errors.phone.message}</p>
                )}
              </div>
            </div>

            {/* Informações Financeiras */}
            <div className="space-y-4">
              <h4 className="text-md font-medium text-gray-900 flex items-center">
                <DollarSign className="w-4 h-4 mr-2" />
                Informações Financeiras
              </h4>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Valor da Mensalidade *
                </label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    {...register('monthlyFee', {
                      required: 'Valor da mensalidade é obrigatório',
                      valueAsNumber: true,
                      min: { value: 0, message: 'Valor deve ser positivo' }
                    })}
                    className="pl-10 w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    placeholder="0,00"
                  />
                </div>
                {errors.monthlyFee && (
                  <p className="mt-1 text-sm text-red-600">{errors.monthlyFee.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Dia do Vencimento *
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <select
                    {...register('dueDate', {
                      required: 'Dia do vencimento é obrigatório',
                      valueAsNumber: true
                    })}
                    className="pl-10 w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                  >
                    {Array.from({ length: 28 }, (_, i) => i + 1).map(day => (
                      <option key={day} value={day}>
                        Dia {day}
                      </option>
                    ))}
                  </select>
                </div>
                {errors.dueDate && (
                  <p className="mt-1 text-sm text-red-600">{errors.dueDate.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Forma de Pagamento Preferida
                </label>
                <select
                  {...register('paymentMethod')}
                  className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                >
                  <option value="pix">PIX</option>
                  <option value="credit_card">Cartão de Crédito</option>
                  <option value="bank_slip">Boleto Bancário</option>
                  <option value="cash">Dinheiro</option>
                </select>
              </div>
            </div>
          </div>

          {/* Opções de Comunicação */}
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <h4 className="text-md font-medium text-gray-900 mb-3 flex items-center">
              <MessageSquare className="w-4 h-4 mr-2 text-green-600" />
              Comunicação
            </h4>
            
            <div className="flex items-center">
              <input
                type="checkbox"
                id="sendWelcomeMessage"
                {...register('sendWelcomeMessage')}
                className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 h-4 w-4"
              />
              <label htmlFor="sendWelcomeMessage" className="ml-2 block text-sm text-gray-700">
                Enviar mensagem de boas-vindas via WhatsApp
              </label>
            </div>
            
            {watchSendWelcome && (
              <div className="mt-3 p-3 bg-white rounded border border-green-300">
                <p className="text-sm text-gray-600 font-medium mb-2">Preview da mensagem:</p>
                <p className="text-sm text-gray-700 italic">
                  "Olá [Nome]! 👋 Seja bem-vindo(a) à Revalidatie! Estamos muito felizes em tê-lo(a) conosco..."
                </p>
              </div>
            )}
          </div>

          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-md hover:bg-primary-700 disabled:opacity-50"
            >
              {isSubmitting ? (
                <div className="flex items-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Criando...
                </div>
              ) : (
                'Criar Paciente'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default NewPatientModal;