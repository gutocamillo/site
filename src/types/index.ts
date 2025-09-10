export interface User {
  id: string;
  name: string;
  email: string;
  role: 'patient' | 'doctor' | 'admin';
  profileImage?: string;
}

export interface MedicalRecord {
  id: string;
  patientId: string;
  doctorId: string;
  date: string;
  notes: string;
  attachments: Attachment[];
}

export interface Attachment {
  id: string;
  filename: string;
  fileType: string;
  url: string;
  uploadDate: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  doctorId: string;
  date: string;
  time: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  type: string;
  notes?: string;
}

export interface NewsItem {
  id: string;
  title: string;
  content: string;
  image?: string;
  publishDate: string;
  author: string;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  price: number;
  image: string;
  duration: string;
  instructor: string;
  category: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  date: string;
  status: 'new' | 'read' | 'responded';
}