import { Timestamp } from 'firebase/firestore';

export interface FirebaseUser {
  uid: string;
  email: string;
  displayName: string;
  role: 'patient' | 'doctor' | 'admin';
  phoneNumber?: string;
  photoURL?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Patient {
  uid: string;
  personalInfo: {
    fullName: string;
    dateOfBirth: Timestamp;
    gender: string;
    cpf: string;
    address: {
      street: string;
      number: string;
      complement?: string;
      neighborhood: string;
      city: string;
      state: string;
      zipCode: string;
    };
    emergencyContact: {
      name: string;
      phone: string;
      relationship: string;
    };
  };
  medicalInfo: {
    bloodType?: string;
    allergies: string[];
    medications: string[];
    conditions: string[];
  };
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Doctor {
  uid: string;
  professionalInfo: {
    fullName: string;
    specialties: string[];
    registrationNumber: string; // CRM/CREFITO
    biography: string;
  };
  availability: {
    workDays: string[];
    workHours: {
      start: string;
      end: string;
    };
  };
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Appointment {
  id: string;
  patientId: string;
  doctorId: string;
  datetime: Timestamp;
  type: string;
  status: 'scheduled' | 'confirmed' | 'completed' | 'cancelled';
  notes?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface MedicalRecord {
  id: string;
  patientId: string;
  doctorId: string;
  type: 'evaluation' | 'progress' | 'exam';
  date: Timestamp;
  title: string;
  description: string;
  attachments?: {
    name: string;
    url: string;
    type: string;
  }[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Treatment {
  id: string;
  patientId: string;
  doctorId: string;
  title: string;
  description: string;
  startDate: Timestamp;
  endDate?: Timestamp;
  status: 'active' | 'completed' | 'cancelled';
  sessions: {
    frequency: string;
    duration: number;
    exercises: {
      name: string;
      description: string;
      repetitions: number;
      sets: number;
    }[];
  };
  progress: {
    date: Timestamp;
    notes: string;
    metrics?: Record<string, number>;
  }[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}