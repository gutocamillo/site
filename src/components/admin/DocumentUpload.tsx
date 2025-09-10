import { useState, useEffect } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import FileUpload from '../common/FileUpload';
import { createMedicalRecord } from '../../utils/firebase';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-toastify';
import { db } from '../../config/firebase';
import { FirebaseUser } from '../../types/firebase';

interface DocumentUploadProps {
  onUploadComplete?: () => void;
}

const DocumentUpload = ({ onUploadComplete }: DocumentUploadProps) => {
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [patients, setPatients] = useState<FirebaseUser[]>([]);
  const [doctors, setDoctors] = useState<FirebaseUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    patientId: '',
    doctorId: '',
    patientName: '',
    doctorName: '',
    type: 'exam'
  });

  useEffect(() => {
    const fetchUsers = async () => {
      if (!user) {
        toast.error('Você precisa estar autenticado');
        setIsLoading(false);
        return;
      }

      try {
        // First verify if the current user has admin role
        const userDoc = await getDocs(collection(db, 'users'));
        const currentUserData = userDoc.docs
          .find(doc => doc.id === user.uid)
          ?.data() as FirebaseUser;

        if (currentUserData?.role !== 'admin') {
          toast.error('Acesso não autorizado');
          setIsLoading(false);
          return;
        }

        const usersRef = collection(db, 'users');
        const snapshot = await getDocs(usersRef);
        const users = snapshot.docs.map(doc => ({ ...doc.data(), uid: doc.id } as FirebaseUser));
        
        setPatients(users.filter(user => user.role === 'patient'));
        setDoctors(users.filter(user => user.role === 'doctor'));
      } catch (error) {
        console.error('Error fetching users:', error);
        toast.error('Erro ao carregar usuários. Verifique suas permissões.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchUsers();
  }, [user]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => {
      const newData = { ...prev, [name]: value };
      
      // Update patient name when patient is selected
      if (name === 'patientId') {
        const selectedPatient = patients.find(p => p.uid === value);
        newData.patientName = selectedPatient?.displayName || '';
      }
      
      // Update doctor name when doctor is selected
      if (name === 'doctorId') {
        const selectedDoctor = doctors.find(d => d.uid === value);
        newData.doctorName = selectedDoctor?.displayName || '';
      }
      
      return newData;
    });
  };

  const handleFileUpload = async (fileUrl: string, fileName: string, metadata: any) => {
    if (!user) return;

    try {
      setIsSubmitting(true);

      await createMedicalRecord({
        ...formData,
        date: new Date(),
        attachments: [{
          name: fileName,
          url: fileUrl,
          type: fileName.split('.').pop() || ''
        }]
      });

      setFormData({
        title: '',
        description: '',
        patientId: '',
        doctorId: '',
        patientName: '',
        doctorName: '',
        type: 'exam'
      });
      
      toast.success('Documento adicionado com sucesso!');
      onUploadComplete?.();
    } catch (error) {
      console.error('Error creating medical record:', error);
      toast.error('Erro ao adicionar documento');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="title" className="block text-sm font-medium text-neutral-700 mb-1">
          Título do documento
        </label>
        <input
          type="text"
          id="title"
          name="title"
          value={formData.title}
          onChange={handleChange}
          className="w-full rounded-md border-neutral-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
          required
        />
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-neutral-700 mb-1">
          Descrição
        </label>
        <textarea
          id="description"
          name="description"
          value={formData.description}
          onChange={handleChange}
          rows={3}
          className="w-full rounded-md border-neutral-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
        />
      </div>

      <div>
        <label htmlFor="patientId" className="block text-sm font-medium text-neutral-700 mb-1">
          Paciente
        </label>
        <select
          id="patientId"
          name="patientId"
          value={formData.patientId}
          onChange={handleChange}
          className="w-full rounded-md border-neutral-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
          required
        >
          <option value="">Selecione um paciente</option>
          {patients.map(patient => (
            <option key={patient.uid} value={patient.uid}>
              {patient.displayName} ({patient.email})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="doctorId" className="block text-sm font-medium text-neutral-700 mb-1">
          Médico
        </label>
        <select
          id="doctorId"
          name="doctorId"
          value={formData.doctorId}
          onChange={handleChange}
          className="w-full rounded-md border-neutral-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
          required
        >
          <option value="">Selecione um médico</option>
          {doctors.map(doctor => (
            <option key={doctor.uid} value={doctor.uid}>
              {doctor.displayName} ({doctor.email})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="type" className="block text-sm font-medium text-neutral-700 mb-1">
          Tipo de Documento
        </label>
        <select
          id="type"
          name="type"
          value={formData.type}
          onChange={handleChange}
          className="w-full rounded-md border-neutral-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
        >
          <option value="exam">Exame</option>
          <option value="prescription">Prescrição</option>
          <option value="report">Relatório</option>
        </select>
      </div>

      <FileUpload
        onUploadComplete={handleFileUpload}
        folder="medical-records"
        acceptedTypes=".pdf,.jpg,.jpeg,.png"
        maxSizeMB={10}
        metadata={{
          patientId: formData.patientId,
          doctorId: formData.doctorId,
          patientName: formData.patientName,
          doctorName: formData.doctorName,
          uploadedBy: user?.uid,
          uploadedByRole: user?.role,
          uploadedByName: user?.displayName || ''
        }}
      />
    </div>
  );
};

export default DocumentUpload;