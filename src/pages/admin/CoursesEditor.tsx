import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { collection, addDoc, Timestamp, doc, getDoc, getDocs, deleteDoc, query, orderBy, updateDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Trash2, PlusCircle, Edit2, Image as ImageIcon, X, GraduationCap, Clock, Users, Award, Calendar, CreditCard, Plus, Minus } from 'lucide-react';
import { uploadCourseImage } from '../../utils/storage';

interface CourseForm {
  title: string;
  subtitle: string;
  description: string;
  duration: string;
  format: string;
  level: string;
  price: string;
  highlights: string;
  category: string;
  maxStudents: number;
  prerequisites: string;
  startDate: string;
  endDate: string;
  schedule: string;
  location: string;
  paymentMethods: string[];
  installments: {
    quantity: number;
    value: string;
  }[];
}

interface Course {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  duration: string;
  format: string;
  level: string;
  price: string;
  image: string;
  highlights: string[];
  category: string;
  maxStudents: number;
  prerequisites: string;
  startDate?: Timestamp;
  endDate?: Timestamp;
  schedule?: string;
  location?: string;
  paymentMethods?: string[];
  installments?: {
    quantity: number;
    value: string;
  }[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
  status: string;
  enrolledStudents: number;
}

const CoursesEditor = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const [coursesList, setCoursesList] = useState<Course[]>([]);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [installments, setInstallments] = useState<{quantity: number, value: string}[]>([
    { quantity: 1, value: '' }
  ]);
  const { user } = useAuth();
  const navigate = useNavigate();
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<CourseForm>();

  const paymentMethodOptions = [
    'PIX',
    'Cartão de Crédito',
    'Cartão de Débito',
    'Boleto Bancário',
    'Transferência Bancária'
  ];

  useEffect(() => {
    const checkAdminStatus = async () => {
      if (!user) {
        navigate('/login');
        return;
      }

      try {
        const userDocRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);
        
        if (!userDoc.exists()) {
          toast.error('Erro: Usuário não encontrado');
          navigate('/');
          return;
        }

        const userData = userDoc.data();
        if (userData?.role !== 'admin') {
          toast.error('Acesso não autorizado');
          navigate('/');
          return;
        }

        setIsAdmin(true);
        fetchCourses();
      } catch (error) {
        toast.error('Erro ao verificar permissões');
        navigate('/');
      }
    };

    checkAdminStatus();
  }, [user, navigate]);

  const fetchCourses = async () => {
    try {
      const coursesRef = collection(db, 'courses');
      const q = query(coursesRef, orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const courses = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Course[];
      setCoursesList(courses);
    } catch (error) {
      toast.error('Erro ao carregar cursos');
    }
  };

  const handleEdit = (course: Course) => {
    setEditingCourse(course);
    setShowEditor(true);
    setValue('title', course.title);
    setValue('subtitle', course.subtitle);
    setValue('description', course.description);
    setValue('duration', course.duration);
    setValue('format', course.format);
    setValue('level', course.level);
    setValue('price', course.price);
    setValue('highlights', course.highlights.join('\n'));
    setValue('category', course.category);
    setValue('maxStudents', course.maxStudents);
    setValue('prerequisites', course.prerequisites);
    setValue('startDate', course.startDate ? course.startDate.toDate().toISOString().split('T')[0] : '');
    setValue('endDate', course.endDate ? course.endDate.toDate().toISOString().split('T')[0] : '');
    setValue('schedule', course.schedule || '');
    setValue('location', course.location || '');
    setValue('paymentMethods', course.paymentMethods || []);
    setInstallments(course.installments || [{ quantity: 1, value: '' }]);
    setImagePreview(course.image);
  };

  const handleImageChange = async (file: File) => {
    try {
      setSelectedFile(file);
      const previewUrl = URL.createObjectURL(file);
      setImagePreview(previewUrl);
    } catch (error) {
      console.error('Error handling image:', error);
      toast.error('Erro ao processar imagem');
      setImagePreview(null);
      setSelectedFile(null);
    }
  };

  const addInstallment = () => {
    setInstallments([...installments, { quantity: installments.length + 1, value: '' }]);
  };

  const removeInstallment = (index: number) => {
    if (installments.length > 1) {
      setInstallments(installments.filter((_, i) => i !== index));
    }
  };

  const updateInstallment = (index: number, field: 'quantity' | 'value', value: string | number) => {
    const updated = [...installments];
    updated[index] = { ...updated[index], [field]: value };
    setInstallments(updated);
  };

  const onSubmit = async (data: CourseForm) => {
    if (!user || !isAdmin) {
      toast.error('Você não tem permissão para gerenciar cursos');
      return;
    }

    if (!selectedFile && !imagePreview) {
      toast.error('Adicione uma imagem para o curso');
      return;
    }

    setIsLoading(true);
    try {
      let imageUrl = imagePreview;
      
      // Only upload new image if a file is selected
      if (selectedFile) {
        imageUrl = await uploadCourseImage(selectedFile);
      }

      if (!imageUrl) {
        throw new Error('Erro ao processar imagem');
      }

      const now = Timestamp.now();
      const courseData = {
        title: data.title.trim(),
        subtitle: data.subtitle.trim(),
        description: data.description.trim(),
        duration: data.duration.trim(),
        format: data.format,
        level: data.level,
        price: data.price.trim(),
        image: imageUrl,
        highlights: data.highlights.split('\n').map(h => h.trim()).filter(h => h.length > 0),
        category: data.category,
        maxStudents: data.maxStudents,
        prerequisites: data.prerequisites.trim(),
        startDate: data.startDate ? Timestamp.fromDate(new Date(data.startDate)) : null,
        endDate: data.endDate ? Timestamp.fromDate(new Date(data.endDate)) : null,
        schedule: data.schedule?.trim() || '',
        location: data.location?.trim() || '',
        paymentMethods: data.paymentMethods || [],
        installments: installments.filter(inst => inst.value.trim() !== ''),
        author: user.displayName || 'Admin',
        authorId: user.uid,
        createdAt: editingCourse ? editingCourse.createdAt : now,
        updatedAt: now,
        status: 'active',
        enrolledStudents: editingCourse ? editingCourse.enrolledStudents : 0
      };

      if (editingCourse) {
        const courseRef = doc(db, 'courses', editingCourse.id);
        await updateDoc(courseRef, courseData);
        toast.success('Curso atualizado com sucesso!');
      } else {
        const coursesRef = collection(db, 'courses');
        await addDoc(coursesRef, courseData);
        toast.success('Curso criado com sucesso!');
      }

      reset();
      setShowEditor(false);
      setEditingCourse(null);
      setImagePreview(null);
      setSelectedFile(null);
      setInstallments([{ quantity: 1, value: '' }]);
      fetchCourses();
    } catch (error) {
      console.error('Error saving course:', error);
      toast.error('Erro ao salvar curso');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (courseId: string) => {
    try {
      await deleteDoc(doc(db, 'courses', courseId));
      toast.success('Curso excluído com sucesso!');
      fetchCourses();
    } catch (error) {
      toast.error('Erro ao excluir curso');
    } finally {
      setShowDeleteConfirm(null);
    }
  };

  const formatPrice = (price: string) => {
    return price.startsWith('R$') ? price : `R$ ${price}`;
  };

  const formatDate = (date: Timestamp | undefined) => {
    if (!date) return 'Não definida';
    return date.toDate().toLocaleDateString('pt-BR');
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-semibold">Gerenciar Cursos</h2>
        {!showEditor && (
          <button
            onClick={() => {
              setEditingCourse(null);
              reset();
              setImagePreview(null);
              setSelectedFile(null);
              setInstallments([{ quantity: 1, value: '' }]);
              setShowEditor(true);
            }}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700"
          >
            <PlusCircle className="w-4 h-4 mr-2" />
            Novo Curso
          </button>
        )}
      </div>

      {showEditor ? (
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-xl font-semibold mb-6">
            {editingCourse ? 'Editar Curso' : 'Novo Curso'}
          </h3>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">Título</label>
                <input
                  type="text"
                  {...register('title', { required: 'Título é obrigatório' })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                />
                {errors.title && (
                  <p className="mt-1 text-sm text-red-600">{errors.title.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Subtítulo</label>
                <input
                  type="text"
                  {...register('subtitle', { required: 'Subtítulo é obrigatório' })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                />
                {errors.subtitle && (
                  <p className="mt-1 text-sm text-red-600">{errors.subtitle.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Duração</label>
                <input
                  type="text"
                  placeholder="Ex: 40 horas"
                  {...register('duration', { required: 'Duração é obrigatória' })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                />
                {errors.duration && (
                  <p className="mt-1 text-sm text-red-600">{errors.duration.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Formato</label>
                <select
                  {...register('format', { required: 'Formato é obrigatório' })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                >
                  <option value="">Selecione o formato</option>
                  <option value="Presencial">Presencial</option>
                  <option value="Online">Online</option>
                  <option value="Presencial + Online">Presencial + Online</option>
                  <option value="Híbrido">Híbrido</option>
                </select>
                {errors.format && (
                  <p className="mt-1 text-sm text-red-600">{errors.format.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Nível</label>
                <select
                  {...register('level', { required: 'Nível é obrigatório' })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                >
                  <option value="">Selecione o nível</option>
                  <option value="Iniciante">Iniciante</option>
                  <option value="Intermediário">Intermediário</option>
                  <option value="Avançado">Avançado</option>
                  <option value="Intermediário/Avançado">Intermediário/Avançado</option>
                </select>
                {errors.level && (
                  <p className="mt-1 text-sm text-red-600">{errors.level.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Preço</label>
                <input
                  type="text"
                  placeholder="Ex: R$ 1.200 ou 1.200"
                  {...register('price', { required: 'Preço é obrigatório' })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                />
                {errors.price && (
                  <p className="mt-1 text-sm text-red-600">{errors.price.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Data de Início</label>
                <input
                  type="date"
                  {...register('startDate')}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Data de Término</label>
                <input
                  type="date"
                  {...register('endDate')}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Horário</label>
                <input
                  type="text"
                  placeholder="Ex: 08:00 às 17:00"
                  {...register('schedule')}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Local</label>
                <input
                  type="text"
                  placeholder="Ex: Auditório Revalidatie"
                  {...register('location')}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Categoria</label>
                <select
                  {...register('category', { required: 'Categoria é obrigatória' })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                >
                  <option value="">Selecione uma categoria</option>
                  <option value="Reabilitação Pulmonar">Reabilitação Pulmonar</option>
                  <option value="Fisioterapia Respiratória">Fisioterapia Respiratória</option>
                  <option value="Reabilitação Cardíaca">Reabilitação Cardíaca</option>
                  <option value="UTI Respiratória">UTI Respiratória</option>
                  <option value="Avaliação Funcional">Avaliação Funcional</option>
                  <option value="Especialização">Especialização</option>
                </select>
                {errors.category && (
                  <p className="mt-1 text-sm text-red-600">{errors.category.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Máximo de Alunos</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  {...register('maxStudents', { 
                    required: 'Número máximo de alunos é obrigatório',
                    min: { value: 1, message: 'Mínimo de 1 aluno' },
                    max: { value: 100, message: 'Máximo de 100 alunos' }
                  })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                />
                {errors.maxStudents && (
                  <p className="mt-1 text-sm text-red-600">{errors.maxStudents.message}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Descrição</label>
              <textarea
                {...register('description', { required: 'Descrição é obrigatória' })}
                rows={4}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
              />
              {errors.description && (
                <p className="mt-1 text-sm text-red-600">{errors.description.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Destaques do Curso</label>
              <textarea
                {...register('highlights', { required: 'Destaques são obrigatórios' })}
                rows={6}
                placeholder="Digite um destaque por linha, exemplo:&#10;Avaliação funcional respiratória&#10;Prescrição de exercícios específicos&#10;Manejo de pacientes com DPOC"
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
              />
              <p className="mt-1 text-sm text-gray-500">Digite um destaque por linha</p>
              {errors.highlights && (
                <p className="mt-1 text-sm text-red-600">{errors.highlights.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Pré-requisitos</label>
              <textarea
                {...register('prerequisites')}
                rows={3}
                placeholder="Descreva os pré-requisitos necessários para o curso"
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
              />
            </div>

            {/* Formas de Pagamento */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">Formas de Pagamento</label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {paymentMethodOptions.map((method) => (
                  <label key={method} className="flex items-center">
                    <input
                      type="checkbox"
                      value={method}
                      className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                      {...register('paymentMethods')}
                    />
                    <span className="ml-2 text-sm text-gray-700">{method}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Parcelamento */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="block text-sm font-medium text-gray-700">Opções de Parcelamento</label>
                <button
                  type="button"
                  onClick={addInstallment}
                  className="inline-flex items-center px-3 py-1 border border-transparent text-sm font-medium rounded-md text-primary-600 bg-primary-100 hover:bg-primary-200"
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Adicionar
                </button>
              </div>
              <div className="space-y-3">
                {installments.map((installment, index) => (
                  <div key={index} className="flex items-center space-x-3">
                    <div className="flex-1">
                      <input
                        type="number"
                        min="1"
                        placeholder="Parcelas"
                        value={installment.quantity}
                        onChange={(e) => updateInstallment(index, 'quantity', parseInt(e.target.value) || 1)}
                        className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                      />
                    </div>
                    <span className="text-sm text-gray-500">x</span>
                    <div className="flex-2">
                      <input
                        type="text"
                        placeholder="R$ 100,00"
                        value={installment.value}
                        onChange={(e) => updateInstallment(index, 'value', e.target.value)}
                        className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                      />
                    </div>
                    {installments.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeInstallment(index)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Imagem do Curso</label>
              <div className="space-y-4">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      handleImageChange(file);
                    }
                  }}
                  className="block w-full text-sm text-gray-500
                    file:mr-4 file:py-2 file:px-4
                    file:rounded-md file:border-0
                    file:text-sm file:font-medium
                    file:bg-primary-50 file:text-primary-700
                    hover:file:bg-primary-100"
                />
                {imagePreview && (
                  <div className="relative w-full max-w-2xl mx-auto">
                    <div className="aspect-w-16 aspect-h-9 rounded-lg overflow-hidden bg-gray-100">
                      <img 
                        src={imagePreview} 
                        alt="Preview" 
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setImagePreview(null);
                          setSelectedFile(null);
                        }}
                        className="absolute top-2 right-2 p-1 bg-white rounded-full text-gray-500 hover:text-gray-700"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => {
                  setShowEditor(false);
                  setEditingCourse(null);
                  setImagePreview(null);
                  setSelectedFile(null);
                  setInstallments([{ quantity: 1, value: '' }]);
                  reset();
                }}
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-800"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50"
              >
                {isLoading ? 'Salvando...' : editingCourse ? 'Salvar Alterações' : 'Criar Curso'}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                    Curso
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                    Detalhes
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                    Datas
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                    Alunos
                  </th>
                  <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {coursesList.map((course) => (
                  <tr key={course.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        {course.image && (
                          <img
                            src={course.image}
                            alt={course.title}
                            className="h-12 w-12 rounded-md object-cover mr-4"
                          />
                        )}
                        <div>
                          <div className="text-sm font-medium text-gray-900">{course.title}</div>
                          <div className="text-sm text-gray-500">{course.subtitle}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        <div className="flex items-center mb-1">
                          <Clock className="w-4 h-4 text-gray-400 mr-1" />
                          {course.duration}
                        </div>
                        <div className="flex items-center mb-1">
                          <GraduationCap className="w-4 h-4 text-gray-400 mr-1" />
                          {course.level}
                        </div>
                        <div className="text-primary-600 font-medium">{formatPrice(course.price)}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        <div className="flex items-center mb-1">
                          <Calendar className="w-4 h-4 text-gray-400 mr-1" />
                          {formatDate(course.startDate)}
                        </div>
                        {course.endDate && (
                          <div className="text-sm text-gray-500">
                            até {formatDate(course.endDate)}
                          </div>
                        )}
                        {course.schedule && (
                          <div className="text-sm text-gray-500">
                            {course.schedule}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        <div className="flex items-center">
                          <Users className="w-4 h-4 text-gray-400 mr-1" />
                          {course.enrolledStudents || 0}/{course.maxStudents}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end space-x-2">
                        <button
                          onClick={() => handleEdit(course)}
                          className="text-primary-600 hover:text-primary-900"
                          title="Editar"
                        >
                          <Edit2 className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => setShowDeleteConfirm(course.id)}
                          className="text-red-600 hover:text-red-900"
                          title="Excluir"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {coursesList.length === 0 && (
              <div className="text-center py-8">
                <GraduationCap className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">Nenhum curso criado ainda</p>
              </div>
            )}
          </div>
        </div>
      )}

      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">Confirmar Exclusão</h3>
            <p className="text-gray-600 mb-6">
              Tem certeza que deseja excluir este curso? Esta ação não pode ser desfeita.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-800"
              >
                Cancelar
              </button>
              <button
                onClick={() => handleDelete(showDeleteConfirm)}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700"
              >
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CoursesEditor;