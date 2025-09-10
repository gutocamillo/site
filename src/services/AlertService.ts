// src/services/AlertService.ts

import { UnifiedPatient } from '../types/unified-financial';

export interface PackageAlert {
  patientId: string;
  patientName: string;
  packageName: string;
  daysUntilExpiry: number;
  sessionsRemaining: number;
  totalSessions: number;
  expiryDate: string;
  alertType: 'warning' | 'critical' | 'expired';
}

export class AlertService {
  
  /**
   * Calcula alertas de vencimento para todos os pacientes
   */
  static calculatePackageAlerts(patients: UnifiedPatient[]): PackageAlert[] {
    const alerts: PackageAlert[] = [];
    const today = new Date();

    for (const patient of patients) {
      // Só processar pacientes ativos com pacote
      if (!patient.financialProfile.active || !patient.financialProfile.hasPackage || !patient.financialProfile.packageInfo) {
        continue;
      }

      const packageInfo = patient.financialProfile.packageInfo;
      
      // Calcular data de expiração
      const paymentDate = new Date(packageInfo.paymentDate);
      const expiryDate = new Date(paymentDate);
      expiryDate.setDate(expiryDate.getDate() + packageInfo.validityDays);

      // Calcular dias até expiração
      const timeDiff = expiryDate.getTime() - today.getTime();
      const daysUntilExpiry = Math.ceil(timeDiff / (1000 * 3600 * 24));

      // Contar sessões realizadas
      const completedSessions = patient.appointments.filter(
        apt => apt.status === 'completed' && 
               new Date(apt.date) >= paymentDate &&
               new Date(apt.date) <= expiryDate
      ).length;

      const sessionsRemaining = packageInfo.sessionsContracted - completedSessions;

      // Determinar tipo de alerta
      let alertType: 'warning' | 'critical' | 'expired' = 'warning';
      
      if (daysUntilExpiry < 0) {
        alertType = 'expired';
      } else if (daysUntilExpiry <= 3) {
        alertType = 'critical';
      } else if (daysUntilExpiry <= 7) {
        alertType = 'warning';
      } else {
        // Não criar alerta se ainda tem mais de 7 dias
        continue;
      }

      alerts.push({
        patientId: patient.id,
        patientName: patient.personalData.name,
        packageName: packageInfo.packageName,
        daysUntilExpiry,
        sessionsRemaining,
        totalSessions: packageInfo.sessionsContracted,
        expiryDate: expiryDate.toISOString().split('T')[0],
        alertType
      });
    }

    // Ordenar por urgência (expirados primeiro, depois críticos, depois warnings)
    return alerts.sort((a, b) => {
      const typeOrder = { expired: 0, critical: 1, warning: 2 };
      if (typeOrder[a.alertType] !== typeOrder[b.alertType]) {
        return typeOrder[a.alertType] - typeOrder[b.alertType];
      }
      return a.daysUntilExpiry - b.daysUntilExpiry;
    });
  }

  /**
   * Filtra alertas por tipo
   */
  static filterAlertsByType(alerts: PackageAlert[], type: 'warning' | 'critical' | 'expired'): PackageAlert[] {
    return alerts.filter(alert => alert.alertType === type);
  }

  /**
   * Conta alertas por tipo
   */
  static countAlertsByType(alerts: PackageAlert[]): { warning: number; critical: number; expired: number } {
    return {
      warning: alerts.filter(a => a.alertType === 'warning').length,
      critical: alerts.filter(a => a.alertType === 'critical').length,
      expired: alerts.filter(a => a.alertType === 'expired').length
    };
  }

  /**
   * Gera mensagem de alerta formatada
   */
  static formatAlertMessage(alert: PackageAlert): string {
    if (alert.alertType === 'expired') {
      return `Pacote de ${alert.patientName} EXPIROU há ${Math.abs(alert.daysUntilExpiry)} dias`;
    } else if (alert.alertType === 'critical') {
      return `Pacote de ${alert.patientName} expira em ${alert.daysUntilExpiry} dias`;
    } else {
      return `Pacote de ${alert.patientName} expira em ${alert.daysUntilExpiry} dias`;
    }
  }
}

