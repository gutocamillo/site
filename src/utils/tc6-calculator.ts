// Função para calcular a distância predita no TC6 baseada em idade, sexo, altura e peso
export const calculateTC6Predicted = (
  age: number,
  sex: 'Masculino' | 'Feminino',
  height: number, // em cm
  weight: number // em kg
): number => {
  // Equação de Enright & Sherrill (1998)
  if (sex === 'Masculino') {
    // Homens: 6MWD = (7.57 × altura cm) - (5.02 × idade) - (1.76 × peso kg) - 309
    return (7.57 * height) - (5.02 * age) - (1.76 * weight) - 309;
  } else {
    // Mulheres: 6MWD = (2.11 × altura cm) - (2.29 × peso kg) - (5.78 × idade) + 667
    return (2.11 * height) - (2.29 * weight) - (5.78 * age) + 667;
  }
};

// Função para calcular a porcentagem do predito
export const calculateTC6PercentPredicted = (
  actualDistance: number,
  predictedDistance: number
): number => {
  if (predictedDistance === 0) return 0;
  return (actualDistance / predictedDistance) * 100;
};

// Função para interpretar o resultado do TC6
export const interpretTC6Result = (
  percentPredicted: number
): {
  classification: string;
  color: string;
  description: string;
} => {
  if (percentPredicted >= 90) {
    return {
      classification: 'Normal',
      color: 'text-green-600',
      description: 'Capacidade funcional preservada'
    };
  } else if (percentPredicted >= 75) {
    return {
      classification: 'Redução Leve',
      color: 'text-yellow-600',
      description: 'Redução leve da capacidade funcional'
    };
  } else if (percentPredicted >= 50) {
    return {
      classification: 'Redução Moderada',
      color: 'text-orange-600',
      description: 'Redução moderada da capacidade funcional'
    };
  } else {
    return {
      classification: 'Redução Grave',
      color: 'text-red-600',
      description: 'Redução grave da capacidade funcional'
    };
  }
};

// Função para calcular a velocidade média em m/min
export const calculateTC6Speed = (
  distance: number,
  timeInMinutes: number = 6
): number => {
  return distance / timeInMinutes;
};

// Função para calcular o trabalho no TC6 (distância x peso)
export const calculateTC6Work = (
  distance: number,
  weight: number
): number => {
  return distance * weight;
};

// Função para calcular o gasto energético estimado no TC6 (em kcal)
export const calculateTC6EnergyExpenditure = (
  distance: number,
  weight: number
): number => {
  // Estimativa aproximada: 0.05 kcal/kg/min para caminhada moderada
  return (0.05 * weight * 6) * (distance / 600); // Ajustado pela velocidade relativa
};