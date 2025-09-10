import { PatientEvaluation, EvaluationAnalytics } from '../types/evaluations';

// Calculadora para Teste de Caminhada de 6 minutos
export const calculateTC6Predicted = (
  age: number,
  gender: 'Masculino' | 'Feminino',
  height: number, // cm
  weight: number  // kg
): number => {
  // Equação de Enright & Sherrill (1998)
  if (gender === 'Masculino') {
    return (7.57 * height) - (5.02 * age) - (1.76 * weight) - 309;
  } else {
    return (2.11 * height) - (2.29 * weight) - (5.78 * age) + 667;
  }
};

export const calculateTC6PercentPredicted = (
  actualDistance: number,
  predictedDistance: number
): number => {
  if (predictedDistance === 0) return 0;
  return (actualDistance / predictedDistance) * 100;
};

export const interpretTC6Result = (percentPredicted: number) => {
  if (percentPredicted >= 90) {
    return {
      classification: 'Normal',
      color: '#10b981', // green-500
      description: 'Capacidade funcional preservada'
    };
  } else if (percentPredicted >= 75) {
    return {
      classification: 'Redução Leve',
      color: '#f59e0b', // amber-500
      description: 'Redução leve da capacidade funcional'
    };
  } else if (percentPredicted >= 50) {
    return {
      classification: 'Redução Moderada',
      color: '#f97316', // orange-500
      description: 'Redução moderada da capacidade funcional'
    };
  } else {
    return {
      classification: 'Redução Grave',
      color: '#ef4444', // red-500
      description: 'Redução grave da capacidade funcional'
    };
  }
};

// Calculadora para Espirometria
export const calculateSpirometryPredicted = (
  age: number,
  gender: 'Masculino' | 'Feminino',
  height: number // cm
) => {
  // Equações de Pereira et al. (2007) - População brasileira
  const heightM = height / 100;
  
  if (gender === 'Masculino') {
    return {
      fvc: (5.4 * heightM) - (0.022 * age) - 3.6,
      fev1: (4.3 * heightM) - (0.029 * age) - 2.49,
      pef: (7.99 * heightM) - (0.041 * age) + 0.44
    };
  } else {
    return {
      fvc: (3.95 * heightM) - (0.025 * age) - 1.09,
      fev1: (3.35 * heightM) - (0.025 * age) - 1.178,
      pef: (5.5 * heightM) - (0.030 * age) + 1.11
    };
  }
};

export const interpretSpirometry = (
  fev1PercentPredicted: number,
  fvcPercentPredicted: number,
  fev1FvcRatio: number
) => {
  const fev1Normal = fev1PercentPredicted >= 80;
  const fvcNormal = fvcPercentPredicted >= 80;
  const ratioNormal = fev1FvcRatio >= 0.7;

  if (fev1Normal && fvcNormal && ratioNormal) {
    return {
      pattern: 'Normal',
      severity: 'Normal',
      color: '#10b981'
    };
  } else if (!ratioNormal) {
    // Padrão obstrutivo
    let severity = 'Leve';
    if (fev1PercentPredicted < 50) severity = 'Grave';
    else if (fev1PercentPredicted < 65) severity = 'Moderado';
    
    return {
      pattern: 'Obstrutivo',
      severity,
      color: fev1PercentPredicted < 50 ? '#ef4444' : fev1PercentPredicted < 65 ? '#f97316' : '#f59e0b'
    };
  } else if (!fvcNormal && ratioNormal) {
    // Padrão restritivo
    let severity = 'Leve';
    if (fvcPercentPredicted < 50) severity = 'Grave';
    else if (fvcPercentPredicted < 65) severity = 'Moderado';
    
    return {
      pattern: 'Restritivo',
      severity,
      color: fvcPercentPredicted < 50 ? '#ef4444' : fvcPercentPredicted < 65 ? '#f97316' : '#f59e0b'
    };
  } else {
    return {
      pattern: 'Misto',
      severity: 'Variável',
      color: '#8b5cf6'
    };
  }
};

// Calculadora para Força Muscular Respiratória
export const calculateRespiratorMuscleStrengthPredicted = (
  age: number,
  gender: 'Masculino' | 'Feminino'
) => {
  // Equações de Neder et al. (1999)
  if (gender === 'Masculino') {
    return {
      piMax: 155.3 - (0.80 * age),
      peMax: 165.3 - (0.81 * age)
    };
  } else {
    return {
      piMax: 110.4 - (0.49 * age),
      peMax: 115.6 - (0.61 * age)
    };
  }
};

// Calculadora de IMC
export const calculateBMI = (weight: number, height: number): number => {
  const heightM = height / 100;
  return weight / (heightM * heightM);
};

export const interpretBMI = (bmi: number) => {
  if (bmi < 18.5) {
    return { category: 'Baixo peso', color: '#3b82f6', risk: 'Aumentado' };
  } else if (bmi < 25) {
    return { category: 'Peso normal', color: '#10b981', risk: 'Normal' };
  } else if (bmi < 30) {
    return { category: 'Sobrepeso', color: '#f59e0b', risk: 'Aumentado' };
  } else if (bmi < 35) {
    return { category: 'Obesidade Grau I', color: '#f97316', risk: 'Alto' };
  } else if (bmi < 40) {
    return { category: 'Obesidade Grau II', color: '#ef4444', risk: 'Muito Alto' };
  } else {
    return { category: 'Obesidade Grau III', color: '#dc2626', risk: 'Extremamente Alto' };
  }
};

// Análise de Progresso do Paciente
export const analyzePatientProgress = (evaluations: PatientEvaluation[]): EvaluationAnalytics => {
  if (evaluations.length === 0) {
    throw new Error('Nenhuma avaliação encontrada para análise');
  }

  const sortedEvaluations = evaluations.sort(
    (a, b) => new Date(a.evaluationDate).getTime() - new Date(b.evaluationDate).getTime()
  );

  const firstEval = sortedEvaluations[0];
  const lastEval = sortedEvaluations[sortedEvaluations.length - 1];

  // Melhoria no TC6
  const tc6Improvement = lastEval.cardiorespiratory.sixMinuteWalkTest.distance - 
                        firstEval.cardiorespiratory.sixMinuteWalkTest.distance;

  // Tendências da espirometria
  const spirometryTrends = {
    fev1Trend: sortedEvaluations.map(e => e.cardiorespiratory.spirometry.fev1),
    fvcTrend: sortedEvaluations.map(e => e.cardiorespiratory.spirometry.fvc),
    dates: sortedEvaluations.map(e => e.evaluationDate)
  };

  // Melhoria na qualidade de vida
  const qolImprovement = lastEval.functionalAssessment.qualityOfLife.sf36.totalScore - 
                        firstEval.functionalAssessment.qualityOfLife.sf36.totalScore;

  return {
    patientId: firstEval.patientId,
    evaluationHistory: sortedEvaluations,
    progressMetrics: {
      sixMinuteWalkImprovement: tc6Improvement,
      spirometryTrends,
      qualityOfLifeImprovement: qolImprovement,
      functionalCapacityImprovement: 0 // Será calculado baseado em outros testes
    },
    riskFactors: [], // Será preenchido baseado nas avaliações
    treatmentCompliance: 85, // Será calculado baseado na frequência
    outcomesPrediction: {
      likelihood: tc6Improvement > 30 ? 'high' : tc6Improvement > 15 ? 'moderate' : 'low',
      expectedImprovement: Math.max(0, tc6Improvement * 1.2),
      timeToGoal: tc6Improvement > 30 ? '4-6 semanas' : '8-12 semanas'
    }
  };
};

// Gerador de Relatórios
export const generateEvaluationReport = (analytics: EvaluationAnalytics) => {
  const { progressMetrics, outcomesPrediction } = analytics;
  
  return {
    summary: {
      overallProgress: progressMetrics.sixMinuteWalkImprovement > 30 ? 'Excelente' : 
                      progressMetrics.sixMinuteWalkImprovement > 15 ? 'Bom' : 'Moderado',
      keyFindings: [
        `Melhoria de ${progressMetrics.sixMinuteWalkImprovement}m no TC6`,
        `Qualidade de vida: ${progressMetrics.qualityOfLifeImprovement > 0 ? 'Melhorou' : 'Estável'}`,
        `Prognóstico: ${outcomesPrediction.likelihood === 'high' ? 'Favorável' : 'Moderado'}`
      ],
      recommendations: [
        'Continuar programa de reabilitação',
        'Monitorar evolução dos sintomas',
        'Reavaliar em 4 semanas'
      ]
    },
    charts: {
      tc6Progress: {
        data: analytics.evaluationHistory.map(e => ({
          date: e.evaluationDate,
          distance: e.cardiorespiratory.sixMinuteWalkTest.distance,
          predicted: e.cardiorespiratory.sixMinuteWalkTest.predictedDistance
        })),
        title: 'Evolução do Teste de Caminhada de 6 Minutos'
      },
      spirometryTrends: {
        data: progressMetrics.spirometryTrends,
        title: 'Tendências da Espirometria'
      },
      qualityOfLife: {
        data: analytics.evaluationHistory.map(e => ({
          date: e.evaluationDate,
          score: e.functionalAssessment.qualityOfLife.sf36.totalScore
        })),
        title: 'Evolução da Qualidade de Vida'
      }
    }
  };
};