// PatientConfigModal.tsx - Modal de configuração financeira do paciente melhorado

import React, { useState, useEffect } from 'react';
import { X, Save, Package, DollarSign, Calendar, User, Phone, Mail } from 'lucide-react';
import { PatientService } from './PatientService';
import { ImprovedFinancialService } from './ImprovedFinancialService';
import { UnifiedPatient, PersonalData, FinancialProfile, PackageInfo } from './types';

interface PatientConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  patientId?: string;
  onSave?: (patient: UnifiedPatient) => void;
}

interface FormData {
  personalData: PersonalData;
  financialProfile: FinancialProfile;
}

export default function PatientConfigModal({ 
  isOpen, 
  onClose, 
  patientId, 
  onSave 
}: PatientConfigModalProps) {
  const [formData, setFormData] = useState<FormData>({
    personalData: {
      name: '',
      email: '',
      phone: '',
      cpf: '',
    },
    financialProfile: {
      active: true,
      hasPackage: false,
    },
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'personal' | 'financial' | 'package'>('personal');

  // Carrega dados do paciente se estiver editando
  useEffect(() => {
    if (isOpen && patientId) {
      loadPatientData();
    } else if (isOpen && !patientId) {
      // Reset form for new patient
      setFormData({
        personalData: {
          name: '',
          email: '',
          phone: '',
          cpf: '',
        },
        financialProfile: {
          active: true,
          hasPackage: false,
        },
      });
    }
  }, [isOpen, patientId]);

  const loadPatientData = async () => {
    if (!patientId) return;

    try {
      setLoading(true);
      const patient = await PatientService.getPatientById(patientId);
      if (patient) {
        setFormData({
          personalData: patient.personalData,
          financialProfile: patient.financialProfile,
        });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePersonalDataChange = (field: keyof PersonalData, value: string) => {
    setFormData(prev => ({
      ...prev,
      personalData: {
        ...prev.personalData,
        [field]: value,
      },
    }));
  };

  const handleFinancialProfileChange = (field: keyof FinancialProfile, value: any) => {
    setFormData(prev => ({
      ...prev,
      financialProfile: {
        ...prev.financialProfile,
        [field]: value,
      },
    }));
  };

  const handlePackageInfoChange = (field: keyof PackageInfo, value: any) => {
    setFormData(prev => ({
      ...prev,
      financialProfile: {
        ...prev.financialProfile,
        packageInfo: {
          ...prev.financialProfile.packageInfo,
          [field]: value,
        } as PackageInfo,
      },
    }));
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      setError(null);

      // Validações básicas
      if (!formData.personalData.name.trim()) {
        throw new Error('Nome é obrigatório');
      }

      if (formData.financialProfile.hasPackage && !formData.financialProfile.packageInfo?.price) {
        throw new Error('Preço do pacote é obrigatório quando o paciente tem pacote');
      }

      let savedPatient: UnifiedPatient;

      if (patientId) {
        // Atualizar paciente existente
        await PatientService.updatePersonalData(patientId, formData.personalData);
        await PatientService.updateFinancialProfile(patientId, formData.financialProfile);
        savedPatient = await PatientService.getPatientById(patientId);
      } else {
        // Criar novo paciente
        const newPatientId = await PatientService.createPatient(formData.personalData);
        await PatientService.updateFinancialProfile(newPatientId, formData.financialProfile);
        savedPatient = await PatientService.getPatientById(newPatientId);
      }

      if (savedPatient && onSave) {
        onSave(savedPatient);
      }

      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-xl font-semibold">
            {patientId ? 'Editar Paciente' : 'Novo Paciente'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200">
          <nav className="flex px-6">
            {[
              { id: 'personal', label: 'Dados Pessoais', icon: User },
              { id: 'financial', label: 'Financeiro', icon: DollarSign },
              { id: 'package', label: 'Pacote', icon: Package },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-3 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="px-6 py-6 max-h-[60vh] overflow-y-auto">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}

          {/* Dados Pessoais */}
          {activeTab === 'personal' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nome Completo *
                  </label>
                  <input
                    type="text"
                    value={formData.personalData.name}
                    onChange={(e) => handlePersonalDataChange('name', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Nome completo do paciente"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    CPF
                  </label>
                  <input
                    type="text"
                    value={formData.personalData.cpf || ''}
                    onChange={(e) => handlePersonalDataChange('cpf', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="000.000.000-00"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <Phone className="w-4 h-4 inline mr-1" />
                    Telefone
                  </label>
                  <input
                    type="tel"
                    value={formData.personalData.phone || ''}
                    onChange={(e) => handlePersonalDataChange('phone', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="(11) 99999-9999"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <Mail className="w-4 h-4 inline mr-1" />
                    E-mail
                  </label>
                  <input
                    type="email"
                    value={formData.personalData.email || ''}
                    onChange={(e) => handlePersonalDataChange('email', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="paciente@email.com"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Configurações Financeiras */}
          {activeTab === 'financial' && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="active"
                  checked={formData.financialProfile.active}
                  onChange={(e) => handleFinancialProfileChange('active', e.target.checked)}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label htmlFor="active" className="text-sm font-medium text-gray-700">
                  Paciente ativo
                </label>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="hasPackage"
                  checked={formData.financialProfile.hasPackage}
                  onChange={(e) => handleFinancialProfileChange('hasPackage', e.target.checked)}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label htmlFor="hasPackage" className="text-sm font-medium text-gray-700">
                  Possui pacote
                </label>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Preço da Sessão Individual (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.financialProfile.individualSessionPrice || ''}
                  onChange={(e) => handleFinancialProfileChange('individualSessionPrice', parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="150.00"
                />
              </div>
            </div>
          )}

          {/* Configurações do Pacote */}
          {activeTab === 'package' && (
            <div className="space-y-4">
              {!formData.financialProfile.hasPackage ? (
                <div className="text-center py-8 text-gray-500">
                  <Package className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>Marque "Possui pacote" na aba Financeiro para configurar o pacote</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nome do Pacote
                    </label>
                    <input
                      type="text"
                      value={formData.financialProfile.packageInfo?.packageName || ''}
                      onChange={(e) => handlePackageInfoChange('packageName', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Pacote Profissional"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Preço do Pacote (R$) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.financialProfile.packageInfo?.price || ''}
                      onChange={(e) => handlePackageInfoChange('price', parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="1200.00"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Sessões Contratadas
                    </label>
                    <select
                      value={formData.financialProfile.packageInfo?.sessionsContracted || ''}
                      onChange={(e) => handlePackageInfoChange('sessionsContracted', parseInt(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Selecione</option>
                      <option value={8}>8 sessões</option>
                      <option value={12}>12 sessões</option>
                      <option value={20}>20 sessões</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Validade (dias)
                    </label>
                    <select
                      value={formData.financialProfile.packageInfo?.validityDays || ''}
                      onChange={(e) => handlePackageInfoChange('validityDays', parseInt(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Selecione</option>
                      <option value={30}>30 dias</option>
                      <option value={45}>45 dias</option>
                      <option value={60}>60 dias</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      <Calendar className="w-4 h-4 inline mr-1" />
                      Data de Pagamento
                    </label>
                    <input
                      type="date"
                      value={formData.financialProfile.packageInfo?.paymentDate?.split('T')[0] || ''}
                      onChange={(e) => handlePackageInfoChange('paymentDate', e.target.value ? new Date(e.target.value).toISOString() : '')}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Preço Sessão Adicional (R$)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.financialProfile.packageInfo?.additionalSessionPrice || ''}
                      onChange={(e) => handlePackageInfoChange('additionalSessionPrice', parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="80.00"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Observações
                    </label>
                    <textarea
                      value={formData.financialProfile.packageInfo?.notes || ''}
                      onChange={(e) => handlePackageInfoChange('notes', e.target.value)}
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Observações sobre o pacote..."
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t bg-gray-50">
          <button
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Salvando...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Salvar
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

