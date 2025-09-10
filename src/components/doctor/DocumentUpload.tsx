import { useState, useEffect } from 'react';
import { collection, getDocs, query, where, doc, getDoc } from 'firebase/firestore';
import FileUpload from '../common/FileUpload';
import { createMedicalRecord } from '../../utils/firebase';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-toastify';
import { db } from '../../config/firebase';
import { FirebaseUser } from '../../types/firebase';

interface DocumentUploadProps {
  patientId: string;
  onUploadComplete?: () => void;
}

const DocumentUpload = ({ patientId, onUploadComplete }: DocumentUploadProps) => {
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [patientName, setPatientName] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    type: 'exam'
  });

  useEffect(() => {
    const fetchNames = async () => {
      try {
        // Get patient name
        const patientDoc = await getDoc(doc(db, 'users', patientId));
        if (patientDoc.exists()) {
          setPatientName(patientDoc.data().displayName || '');
        }

        // Get doctor name (current user)
        if (user) {
          const doctorDoc = await getDoc(doc(db, 'users', user.uid));
          if (doctorDoc.exists()) {
            setDoctorName(doctorDoc.data().displayName || '');
          }
        }
      } catch (error) {
        console.error('Error fetching names:', error);
        toast.error('Erro ao carregar informações');
      } finally {
        setIsLoading(false);
      }
    };

    fetchNames();
  }, [patientId, user]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleFileUpload = async (fileUrl: string, fileName: string, metadata: any) => {
    if (!user) return;

    try {
      setIsSubmitting(true);

      await createMedicalRecord({
        patientId,
        doctorId: user.uid,
        patientName,
        doctorName,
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
      <div className="flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm text-neutral-600 mb-4">
          Adicionando documento para: <span className="font-medium text-neutral-900">{patientName}</span>
        </p>
      </div>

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
// ... (outros campos do form)
console.log("=== UPLOAD DEBUG INFO ===");
console.log("Usuário logado (admin):", user);
console.log("patientId:", patientId);
console.log("doctorId (user?.uid):", user?.uid);
console.log("Metadata enviado:", {
  patientId,
  doctorId: user?.uid,
  patientName,
  doctorName
});
      <FileUpload
        onUploadComplete={handleFileUpload}
        folder={`medical-records`}
        acceptedTypes=".pdf,.jpg,.jpeg,.png"
        maxSizeMB={10}
        metadata={{
          patientId,
          doctorId: user?.uid,
          patientName,
          doctorName
        }}
      />
    </div>
  );
};

export default DocumentUpload;