// src/components/finance/PatientFinancialModal.tsx

import React, { useState, useEffect } from 'react';
import { 
  X, 
  DollarSign, 
  Package, 
  Calendar, 
  Save,
  ToggleLeft,
  ToggleRight,
  Plus,
  Trash2
} from 'lucide-react';
import { UnifiedPatient, PackageInfo } from '../../types/unified-financial';
import { PatientService } from '../../services/PatientService';

interface PatientFinancialModalProps {
  patient: UnifiedPatient;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: () => void;
}

export default function PatientFinancialModal({ 
  patient, 
  isOpen, 
  onClose, 
  onUpdate 
}: PatientFinancialModalProps) {
  const [formData, setFormData] = useState({
    active: patient.financialProfile.active,
    hasPackage: patient.financialProfile.hasPackage,
    individualSessionPrice: patient.financialProfile.individualSessionPrice,
    packageInfo: patient.financialProfile.packageInfo || {
      packageId: '',
      packageName: '',
      price: 0,
      sessionsContracted: 8 as const,
      validityDays: 30 as const,
      paymentDate: new Date().toISOString().split('T')[0],
      renewalDate: '',
      additionalSessionPrice: 0,
      notes: ''
    }
  });

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setFormData({
        active: patient.financialProfile.active,
        hasPackage: patient.financialProfile.hasPackage,
        individualSessionPrice: patient.financialProfile.individualSessionPrice,
        packageInfo: patient.financialProfile.packageInfo || {
          packageId: `pkg_${Date.now()}`,
          packageName: '',
          price: 0,
          sessionsContracted: 8,
          validityDays: 30,
          paymentDate: new Date().toISOString().split('T')[0],
          renewalDate: '',
          additionalSessionPrice: 0,
          notes: ''
        }
      });
    }
  }, [patient, isOpen]);

  const handleSave = async () => {
    try {
      setLoading(true);

      const updatedProfile = {
        active: formData.active,
        hasPackage: formData.hasPackage,
        individualSessionPrice: formData.individualSessionPrice,
        ...(formData.hasPackage && { packageInfo: formData.packageInfo })
      };

      await PatientService.updateFinancialProfile(patient.id, updatedProfile);
      
      onUpdate();
      onClose();
      
    } catch (error) {
      alert(`Erro ao salvar: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const calculateRenewalDate = () => {
    if (formData.packageInfo.paymentDate && formData.packageInfo.validityDays) {
      const paymentDate = new Date(formData.packageInfo.paymentDate);
      const renewalDate = new Date(paymentDate);
      renewalDate.setDate(renewalDate.getDate() + formData.packageInfo.validityDays);
      return renewalDate.toISOString().split('T')[0];
    }
    return '';
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-semibold">
            Configuração Financeira - {patient.personalData.name}
          </h2>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Status Ativo/Inativo */}
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div>
              <h3 className="font-medium">Status do Paciente</h3>
              <p className="text-sm text-gray-600">
                {formData.active ? 'Paciente ativo no sistema' : 'Paciente inativo'}
              </p>
            </div>
            <button
              onClick={() => setFormData(prev => ({ ...prev, active: !prev.active }))}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium ${
                formData.active 
                  ? 'bg-green-100 text-green-800 hover:bg-green-200' 
                  : 'bg-red-100 text-red-800 hover:bg-red-200'
              }`}
            >
              {formData.active ? (
                <>
                  <ToggleRight className="w-5 h-5" />
                  Ativo
                </>
              ) : (
                <>
                  <ToggleLeft className="w-5 h-5" />
                  Inativo
                </>
              )}
            </button>
          </div>

          {/* Preço Sessão Individual */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Valor da Sessão Individual (R$)
            </label>
            <input
              type="number"
              value={formData.individualSessionPrice}
              onChange={(e) => setFormData(prev => ({ 
                ...prev, 
                individualSessionPrice: parseFloat(e.target.value) || 0 
              }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="150.00"
            />
          </div>

          {/* Tem Pacote */}
          <div className="flex items-center justify-between p-4 bg-purple-50 rounded-lg">
            <div>
              <h3 className="font-medium">Pacote Contratado</h3>
              <p className="text-sm text-gray-600">
                {formData.hasPackage ? 'Paciente possui pacote ativo' : 'Sessões avulsas'}
              </p>
            </div>
            <button
              onClick={() => setFormData(prev => ({ ...prev, hasPackage: !prev.hasPackage }))}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium ${
                formData.hasPackage 
                  ? 'bg-purple-100 text-purple-800 hover:bg-purple-200' 
                  : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
              }`}
            >
              <Package className="w-5 h-5" />
              {formData.hasPackage ? 'Com Pacote' : 'Sem Pacote'}
            </button>
          </div>

          {/* Configurações do Pacote */}
          {formData.hasPackage && (
            <div className="space-y-4 p-4 border border-purple-200 rounded-lg">
              <h3 className="font-medium text-purple-800 flex items-center gap-2">
                <Package className="w-5 h-5" />
                Detalhes do Pacote
              </h3>

              {/* Nome do Pacote */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nome do Pacote
                </label>
                <input
                  type="text"
                  value={formData.packageInfo.packageName}
                  onChange={(e) => setFormData(prev => ({ 
                    ...prev, 
                    packageInfo: { ...prev.packageInfo, packageName: e.target.value }
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  placeholder="Ex: Pacote Profissional"
                />
              </div>

              {/* Preço do Pacote */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Valor do Pacote (R$)
                </label>
                <input
                  type="number"
                  value={formData.packageInfo.price}
                  onChange={(e) => setFormData(prev => ({ 
                    ...prev, 
                    packageInfo: { ...prev.packageInfo, price: parseFloat(e.target.value) || 0 }
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  placeholder="1200.00"
                />
              </div>

              {/* Sessões Contratadas */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Número de Sessões
                </label>
                <select
                  value={formData.packageInfo.sessionsContracted}
                  onChange={(e) => setFormData(prev => ({ 
                    ...prev, 
                    packageInfo: { ...prev.packageInfo, sessionsContracted: parseInt(e.target.value) as 8 | 12 | 20 }
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                >
                  <option value={8}>8 sessões</option>
                  <option value={12}>12 sessões</option>
                  <option value={20}>20 sessões</option>
                </select>
              </div>

              {/* Validade */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Validade do Pacote
                </label>
                <select
                  value={formData.packageInfo.validityDays}
                  onChange={(e) => setFormData(prev => ({ 
                    ...prev, 
                    packageInfo: { ...prev.packageInfo, validityDays: parseInt(e.target.value) as 30 | 45 | 60 }
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                >
                  <option value={30}>30 dias</option>
                  <option value={45}>45 dias</option>
                  <option value={60}>60 dias</option>
                </select>
              </div>

              {/* Data de Pagamento */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Data do Pagamento
                </label>
                <input
                  type="date"
                  value={formData.packageInfo.paymentDate}
                  onChange={(e) => setFormData(prev => ({ 
                    ...prev, 
                    packageInfo: { ...prev.packageInfo, paymentDate: e.target.value }
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                />
              </div>

              {/* Data de Renovação (calculada) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Data de Renovação (calculada)
                </label>
                <input
                  type="date"
                  value={calculateRenewalDate()}
                  readOnly
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50"
                />
              </div>

              {/* Preço Sessão Adicional */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Valor da Sessão Adicional (R$)
                </label>
                <input
                  type="number"
                  value={formData.packageInfo.additionalSessionPrice}
                  onChange={(e) => setFormData(prev => ({ 
                    ...prev, 
                    packageInfo: { ...prev.packageInfo, additionalSessionPrice: parseFloat(e.target.value) || 0 }
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  placeholder="80.00"
                />
              </div>

              {/* Observações */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Observações
                </label>
                <textarea
                  value={formData.packageInfo.notes}
                  onChange={(e) => setFormData(prev => ({ 
                    ...prev, 
                    packageInfo: { ...prev.packageInfo, notes: e.target.value }
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  rows={3}
                  placeholder="Observações sobre o pacote..."
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t bg-gray-50">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            {loading ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </div>
    </div>
  );
}

