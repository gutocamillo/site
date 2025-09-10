import { useState, useRef } from 'react';
import { Upload, X, FileText, Loader2 } from 'lucide-react';
import { storage } from '../../config/firebase';
import { ref, uploadBytes, getDownloadURL, uploadBytesResumable } from 'firebase/storage';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';

interface FileUploadProps {
  onUploadComplete: (fileUrl: string, fileName: string, metadata: any) => void;
  acceptedTypes?: string;
  maxSizeMB?: number;
  folder: string;
  metadata?: Record<string, string>;
}

const FileUpload = ({ 
  onUploadComplete, 
  acceptedTypes = ".pdf,.doc,.docx,.jpg,.jpeg,.png", 
  maxSizeMB = 5,
  folder,
  metadata = {}
}: FileUploadProps) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user } = useAuth();

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files[0];
    if (file) {
      validateAndSetFile(file);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      validateAndSetFile(file);
    }
  };

  const validateAndSetFile = (file: File) => {
    // Validate file type
    const fileType = file.name.split('.').pop()?.toLowerCase();
    const isValidType = acceptedTypes.includes(`.${fileType}`);
    
    if (!isValidType) {
      toast.error('Tipo de arquivo não permitido');
      return;
    }

    // Validate file size
    const fileSizeMB = file.size / (1024 * 1024);
    if (fileSizeMB > maxSizeMB) {
      toast.error(`O arquivo deve ter no máximo ${maxSizeMB}MB`);
      return;
    }

    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile || !user) {
      toast.error('Você precisa estar autenticado para fazer upload');
      return;
    }

    try {
      setIsUploading(true);
      setUploadProgress(0);
      
      // Create a reference to the file location in Firebase Storage
      const timestamp = Date.now();
      const fileName = `${timestamp}-${selectedFile.name}`;
      const fileRef = ref(storage, `${folder}/${fileName}`);
      
      // Create file metadata including custom metadata
      const customMetadata = {
        ...metadata,
        uploadedBy: user.uid,
        uploadedByRole: user.role,
        uploadedByName: user.displayName || '',
        contentType: selectedFile.type,
        originalName: selectedFile.name
      };

      console.log('Upload Debug Info:', {
        user,
        folder,
        fileName,
        metadata: customMetadata
      });

      // Upload the file with metadata
      const uploadTask = uploadBytesResumable(fileRef, selectedFile, {
        customMetadata
      });

      // Monitor upload progress
      uploadTask.on('state_changed',
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setUploadProgress(progress);
          console.log('Upload is ' + progress + '% done');
        },
        (error) => {
          console.error('Upload error:', error);
          toast.error('Erro ao enviar arquivo. Tente novamente.');
          setIsUploading(false);
          setUploadProgress(0);
        },
        async () => {
          // Get the download URL
          const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
          onUploadComplete(downloadUrl, selectedFile.name, customMetadata);
          setSelectedFile(null);
          setIsUploading(false);
          setUploadProgress(0);
          toast.success('Arquivo enviado com sucesso!');
        }
      );
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Erro ao enviar arquivo. Tente novamente.');
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const clearSelection = () => {
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="w-full">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelect}
        accept={acceptedTypes}
        className="hidden"
      />

      {!selectedFile ? (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
            isDragging
              ? 'border-primary-500 bg-primary-50'
              : 'border-neutral-300 hover:border-primary-500 hover:bg-neutral-50'
          }`}
        >
          <Upload className="w-8 h-8 text-neutral-400 mx-auto mb-3" />
          <p className="text-sm text-neutral-600 mb-1">
            Arraste um arquivo ou clique para selecionar
          </p>
          <p className="text-xs text-neutral-500">
            Tipos permitidos: {acceptedTypes} (Max: {maxSizeMB}MB)
          </p>
        </div>
      ) : (
        <div className="border rounded-lg p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center">
              <FileText className="w-5 h-5 text-primary-600 mr-2" />
              <span className="text-sm font-medium text-neutral-900 truncate max-w-xs">
                {selectedFile.name}
              </span>
            </div>
            <button
              onClick={clearSelection}
              className="text-neutral-400 hover:text-neutral-600"
              disabled={isUploading}
            >
              <X size={20} />
            </button>
          </div>

          {isUploading && (
            <div className="mb-4">
              <div className="h-2 bg-gray-200 rounded-full">
                <div
                  className="h-2 bg-primary-600 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <p className="text-sm text-gray-600 mt-1 text-center">
                {Math.round(uploadProgress)}%
              </p>
            </div>
          )}
          
          <button
            onClick={handleUpload}
            disabled={isUploading}
            className="w-full bg-primary-600 text-white py-2 px-4 rounded-md hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {isUploading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                Enviando...
              </>
            ) : (
              'Enviar arquivo'
            )}
          </button>
        </div>
      )}
    </div>
  );
};

export default FileUpload;