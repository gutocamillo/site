export interface PatientRegistration {
  id: string;
  personalInfo: {
    fullName: string;
    dateOfBirth: string;
    gender: 'Masculino' | 'Feminino' | 'Outro';
    cpf: string;
    rg: string;
    maritalStatus: string;
    profession: string;
    education: string;
  };
  contactInfo: {
    phone: string;
    email: string;
    emergencyContact: {
      name: string;
      phone: string;
      relationship: string;
    };
  };
  address: {
    street: string;
    number: string;
    complement?: string;
    neighborhood: string;
    city: string;
    state: string;
    zipCode: string;
  };
  medicalInfo: {
    healthPlan?: string;
    healthPlanNumber?: string;
    allergies: string[];
    medications: string[];
    previousSurgeries: string[];
    familyHistory: string[];
  };
  createdAt: string;
  updatedAt: string;
  status: 'active' | 'inactive' | 'suspended';
}

export interface MedicalRecord {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  sessionDate: string;
  sessionNumber: number;
  sessionType: 'evaluation' | 'treatment' | 'follow_up' | 'discharge';
  
  // Dados da sessão
  vitalSigns: {
    bloodPressure: {
      systolic: number;
      diastolic: number;
    };
    heartRate: number;
    respiratoryRate: number;
    oxygenSaturation: number;
    temperature: number;
    weight: number;
    height: number;
  };
  
  // Avaliação subjetiva
  subjectiveAssessment: {
    chiefComplaint: string;
    painScale: number; // 0-10
    symptomsDescription: string;
    functionalLimitations: string[];
    sleepQuality: 'excellent' | 'good' | 'fair' | 'poor';
    fatigueLevel: number; // 0-10
  };
  
  // Avaliação objetiva
  objectiveAssessment: {
    posturalAssessment: string;
    respiratoryPattern: string;
    muscleStrength: Record<string, number>; // Grupo muscular: força (0-5)
    rangeOfMotion: Record<string, number>; // Articulação: graus
    functionalTests: Record<string, any>;
  };
  
  // Plano de tratamento
  treatmentPlan: {
    goals: string[];
    interventions: string[];
    exercises: {
      name: string;
      sets: number;
      repetitions: number;
      duration: string;
      intensity: string;
    }[];
    recommendations: string[];
    nextSessionDate?: string;
  };
  
  // Evolução
  progress: {
    improvementAreas: string[];
    concernAreas: string[];
    patientCompliance: 'excellent' | 'good' | 'fair' | 'poor';
    overallProgress: 'significant' | 'moderate' | 'minimal' | 'none';
  };
  
  createdAt: string;
  updatedAt: string;
}

export interface PatientEvaluation {
  id: string;
  patientId: string;
  patientName: string;
  evaluatorId: string;
  evaluatorName: string;
  evaluationDate: string;
  evaluationType: 'initial' | 'progress' | 'discharge' | 'follow_up';
  
  // Dados demográficos
  demographics: {
    age: number;
    gender: 'Masculino' | 'Feminino';
    weight: number;
    height: number;
    bmi: number;
  };
  
  // Avaliação Cardiorrespiratória
  cardiorespiratory: {
    // Teste de Caminhada de 6 minutos
    sixMinuteWalkTest: {
      distance: number; // metros
      predictedDistance: number;
      percentPredicted: number;
      heartRateRest: number;
      heartRateMax: number;
      heartRateRecovery1min: number;
      oxygenSaturationRest: number;
      oxygenSaturationMin: number;
      borgScaleRest: number;
      borgScaleMax: number;
      borgScaleRecovery: number;
      bloodPressureRest: {
        systolic: number;
        diastolic: number;
      };
      bloodPressurePost: {
        systolic: number;
        diastolic: number;
      };
      symptoms: string[];
      testDate: string;
    };
    
    // Espirometria
    spirometry: {
      fvc: number; // Capacidade Vital Forçada
      fev1: number; // Volume Expiratório Forçado no 1º segundo
      fev1_fvc_ratio: number;
      pef: number; // Pico de Fluxo Expiratório
      fef25_75: number;
      predictedValues: {
        fvc: number;
        fev1: number;
        pef: number;
      };
      percentPredicted: {
        fvc: number;
        fev1: number;
        pef: number;
      };
      interpretation: 'normal' | 'obstrutivo' | 'restritivo' | 'misto';
      testDate: string;
    };
    
    // Força Muscular Respiratória
    respiratoryMuscleStrength: {
      piMax: number; // Pressão Inspiratória Máxima
      peMax: number; // Pressão Expiratória Máxima
      predictedPiMax: number;
      predictedPeMax: number;
      percentPredictedPiMax: number;
      percentPredictedPeMax: number;
      testDate: string;
    };
  };
  
  // Avaliação Funcional
  functionalAssessment: {
    // Escala de Dispneia do MRC
    mrcDyspneaScale: {
      score: number; // 0-4
      description: string;
    };
    
    // Questionário de Qualidade de Vida
    qualityOfLife: {
      sf36: {
        physicalFunctioning: number;
        roleLimitationsPhysical: number;
        bodily_pain: number;
        generalHealth: number;
        vitality: number;
        socialFunctioning: number;
        roleLimitationsEmotional: number;
        mentalHealth: number;
        totalScore: number;
      };
      
      // SGRQ (St. George's Respiratory Questionnaire) para pacientes respiratórios
      sgrq?: {
        symptoms: number;
        activity: number;
        impacts: number;
        totalScore: number;
      };
    };
    
    // Testes de Capacidade Funcional
    functionalCapacity: {
      adlScore: number; // Atividades de Vida Diária
      independenceLevel: 'independent' | 'minimal_assistance' | 'moderate_assistance' | 'maximum_assistance' | 'dependent';
      mobilityAids: string[];
      fallRisk: 'low' | 'moderate' | 'high';
    };
  };
  
  // Avaliação Específica por Especialidade
  specialtyAssessment: {
    // Para Reabilitação Pulmonar
    pulmonaryRehab?: {
      diagnosis: string[];
      diseaseStage: string;
      exacerbationsLastYear: number;
      oxygenTherapy: boolean;
      oxygenFlow?: number;
      smokingHistory: {
        status: 'never' | 'former' | 'current';
        packsPerDay?: number;
        yearsSmoked?: number;
        quitDate?: string;
      };
    };
    
    // Para Reabilitação Cardíaca
    cardiacRehab?: {
      diagnosis: string[];
      ejectionFraction?: number;
      nyhaClass: 1 | 2 | 3 | 4;
      medications: string[];
      deviceImplanted?: string;
      riskFactors: string[];
    };
    
    // Para Reabilitação Oncológica
    oncologyRehab?: {
      cancerType: string;
      cancerStage: string;
      treatmentType: string[];
      treatmentStatus: 'active' | 'completed' | 'palliative';
      sideEffects: string[];
      performanceStatus: number; // ECOG 0-4
    };
  };
  
  // Metas e Objetivos
  goals: {
    shortTerm: string[]; // 2-4 semanas
    longTerm: string[]; // 3-6 meses
    patientGoals: string[]; // Objetivos do próprio paciente
  };
  
  // Observações e Recomendações
  clinicalNotes: {
    assessmentSummary: string;
    contraindications: string[];
    precautions: string[];
    prognosisExpectation: 'excellent' | 'good' | 'fair' | 'poor';
    estimatedTreatmentDuration: string;
  };
  
  createdAt: string;
  updatedAt: string;
  status: 'draft' | 'completed' | 'reviewed' | 'archived';
}

// Interfaces para análise e relatórios
export interface EvaluationAnalytics {
  patientId: string;
  evaluationHistory: PatientEvaluation[];
  progressMetrics: {
    sixMinuteWalkImprovement: number;
    spirometryTrends: {
      fev1Trend: number[];
      fvcTrend: number[];
      dates: string[];
    };
    qualityOfLifeImprovement: number;
    functionalCapacityImprovement: number;
  };
  riskFactors: string[];
  treatmentCompliance: number;
  outcomesPrediction: {
    likelihood: 'high' | 'moderate' | 'low';
    expectedImprovement: number;
    timeToGoal: string;
  };
}

export interface ClinicalIndicators {
  // Indicadores de Qualidade
  qualityIndicators: {
    averageTC6Distance: number;
    averageQualityOfLifeScore: number;
    patientSatisfactionRate: number;
    treatmentCompletionRate: number;
    readmissionRate: number;
  };
  
  // Indicadores de Eficiência
  efficiencyIndicators: {
    averageTreatmentDuration: number;
    sessionsPerPatient: number;
    costPerPatient: number;
    resourceUtilization: number;
  };
  
  // Indicadores de Segurança
  safetyIndicators: {
    adverseEventsRate: number;
    fallIncidenceRate: number;
    emergencyStopsRate: number;
  };
}