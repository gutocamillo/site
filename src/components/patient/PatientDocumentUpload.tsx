import { useState } from 'react';
import FileUpload from '../common/FileUpload';
import { createMedicalRecord } from '../../utils/firebase';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-toastify';

const PatientDocumentUpload = ({ onUploadComplete }: { onUploadComplete?: () => void }) => {
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const handleFileUpload = async (fileUrl: string, fileName: string, metadata: any) => {
    if (!user) return;

    try {
      setIsSubmitting(true);

      await createMedicalRecord({
        patientId: user.uid,
        doctorId: '', // Will be assigned by doctor later
        type: 'exam',
        date: new Date(),
        title,
        description,
        attachments: [{
          name: fileName,
          url: fileUrl,
          type: fileName.split('.').pop() || ''
        }]
      });

      setTitle('');
      setDescription('');
      toast.success('Documento enviado com sucesso!');
      onUploadComplete?.();
    } catch (error) {
      console.error('Error uploading document:', error);
      toast.error('Erro ao enviar documento');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="title" className="block text-sm font-medium text-neutral-700 mb-1">
          Título do documento
        </label>
        <input
          type="text"
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded-md border-neutral-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
          placeholder="Ex: Exame de Sangue, Raio-X, etc."
          required
        />
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-neutral-700 mb-1">
          Descrição
        </label>
        <textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          className="w-full rounded-md border-neutral-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
          placeholder="Adicione informações relevantes sobre o documento"
        />
      </div>

      <FileUpload
        onUploadComplete={handleFileUpload}
        folder={`medical-records`}
        acceptedTypes=".pdf,.jpg,.jpeg,.png"
        maxSizeMB={10}
        metadata={{
          patientId: user?.uid,
          doctorId: ''
        }}
      />
    </div>
  );
};

export default PatientDocumentUpload;