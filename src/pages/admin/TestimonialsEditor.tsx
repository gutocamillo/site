import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { collection, addDoc, Timestamp, doc, getDoc, getDocs, deleteDoc, query, orderBy, updateDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Trash2, PlusCircle, Edit2, User, X, Star } from 'lucide-react';

interface TestimonialForm {
  name: string;
  profession: string;
  content: string;
  formattedContent?: string;
  rating: number;
}

interface Testimonial {
  id: string;
  name: string;
  profession: string;
  content: string;
  formattedContent?: string;
  rating: number;
  publishDate: Timestamp;
  status: string;
}

const TestimonialsEditor = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [editorContent, setEditorContent] = useState('');
  const [showEditor, setShowEditor] = useState(false);
  const [testimonialsList, setTestimonialsList] = useState<Testimonial[]>([]);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [editingTestimonial, setEditingTestimonial] = useState<Testimonial | null>(null);
  const { user } = useAuth();
  const navigate = useNavigate();
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<TestimonialForm>();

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
        fetchTestimonials();
      } catch (error) {
        toast.error('Erro ao verificar permissões');
        navigate('/');
      }
    };

    checkAdminStatus();
  }, [user, navigate]);

  const fetchTestimonials = async () => {
    try {
      const testimonialsRef = collection(db, 'testimonials');
      const q = query(testimonialsRef, orderBy('publishDate', 'desc'));
      const snapshot = await getDocs(q);
      const testimonials = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Testimonial[];
      setTestimonialsList(testimonials);
    } catch (error) {
      toast.error('Erro ao carregar depoimentos');
    }
  };

  const handleEdit = (testimonial: Testimonial) => {
    setEditingTestimonial(testimonial);
    setShowEditor(true);
    setValue('name', testimonial.name);
    setValue('profession', testimonial.profession);
    setValue('content', testimonial.content);
    setEditorContent(testimonial.formattedContent || '');
    setValue('rating', testimonial.rating);
  };

  const onSubmit = async (data: TestimonialForm) => {
    if (!user || !isAdmin) {
      toast.error('Você não tem permissão para gerenciar depoimentos');
      return;
    }

    setIsLoading(true);
    try {
      const now = Timestamp.now();
      const testimonialData = {
        name: data.name.trim(),
        profession: data.profession.trim(),
        content: data.content.trim(),
        formattedContent: editorContent,
        rating: data.rating,
        author: user.displayName || 'Admin',
        authorId: user.uid,
        publishDate: now,
        createdAt: now,
        updatedAt: now,
        status: 'published'
      };

      if (editingTestimonial) {
        const testimonialRef = doc(db, 'testimonials', editingTestimonial.id);
        await updateDoc(testimonialRef, {
          ...testimonialData,
          updatedAt: now
        });
        toast.success('Depoimento atualizado com sucesso!');
      } else {
        const testimonialsRef = collection(db, 'testimonials');
        await addDoc(testimonialsRef, testimonialData);
        toast.success('Depoimento publicado com sucesso!');
      }

      reset();
      setShowEditor(false);
      setEditingTestimonial(null);
      fetchTestimonials();
    } catch (error) {
      console.error('Error saving testimonial:', error);
      toast.error('Erro ao salvar depoimento');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (testimonialId: string) => {
    try {
      await deleteDoc(doc(db, 'testimonials', testimonialId));
      toast.success('Depoimento excluído com sucesso!');
      fetchTestimonials();
    } catch (error) {
      toast.error('Erro ao excluir depoimento');
    } finally {
      setShowDeleteConfirm(null);
    }
  };

  const renderStars = (rating: number) => {
    return Array(5).fill(0).map((_, i) => (
      <Star 
        key={i} 
        className={`w-4 h-4 ${i < rating ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300'}`} 
      />
    ));
  };

  const modules = {
    toolbar: [
      [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ 'color': [] }, { 'background': [] }],
      [{ 'font': [] }],
      [{ 'size': ['small', false, 'large', 'huge'] }],
      [{ 'align': [] }],
      ['blockquote', 'code-block'],
      [{ 'list': 'ordered'}, { 'list': 'bullet' }],
      ['link'],
      ['clean']
    ],
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-semibold">Gerenciar Depoimentos</h2>
        {!showEditor && (
          <button
            onClick={() => {
              setEditingTestimonial(null);
              reset();
              setShowEditor(true);
            }}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700"
          >
            <PlusCircle className="w-4 h-4 mr-2" />
            Novo Depoimento
          </button>
        )}
      </div>

      {showEditor ? (
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-xl font-semibold mb-6">
            {editingTestimonial ? 'Editar Depoimento' : 'Novo Depoimento'}
          </h3>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">Nome do Paciente</label>
                <input
                  type="text"
                  {...register('name', { required: 'Nome é obrigatório' })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Profissão/Cidade</label>
                <input
                  type="text"
                  {...register('profession', { required: 'Profissão/Cidade é obrigatória' })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                  placeholder="Ex: Engenheiro, Londrina-PR"
                />
                {errors.profession && (
                  <p className="mt-1 text-sm text-red-600">{errors.profession.message}</p>
                )}
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Depoimento (Texto Simples)</label>
              <textarea
                {...register('content', { required: 'Depoimento é obrigatório' })}
                rows={5}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
              />
              {errors.content && (
                <p className="mt-1 text-sm text-red-600">{errors.content.message}</p>
              )}
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Depoimento (Formatado)</label>
              <div className="border rounded-md">
                <ReactQuill 
                  theme="snow" 
                  value={editorContent} 
                  onChange={setEditorContent}
                  modules={modules}
                  className="h-48 mb-12"
                />
              </div>
              <p className="mt-2 text-sm text-gray-500">
                Use as ferramentas acima para formatar o texto com negrito, itálico, cores, tamanhos, etc.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Avaliação (1-5 estrelas)</label>
              <div className="flex items-center space-x-2">
                {[1, 2, 3, 4, 5].map((value) => (
                  <label key={value} className="cursor-pointer relative">
                    <input
                      type="radio"
                      value={value}
                      {...register('rating', { required: 'Avaliação é obrigatória' })}
                      className="sr-only"
                    />
                    <Star 
                      className={`w-8 h-8 hover:text-yellow-500 ${
                        Number(editingTestimonial?.rating) === value || 
                        Number(watch('rating')) === value ? 
                        'text-yellow-500 fill-yellow-500' : 'text-gray-300'
                      }`}
                      onClick={() => setValue('rating', value, { shouldValidate: true })}
                    />
                  </label>
                ))}
              </div>
              {errors.rating && (
                <p className="mt-1 text-sm text-red-600">{errors.rating.message}</p>
              )}
            </div>

            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => {
                  setShowEditor(false);
                  setEditingTestimonial(null);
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
                {isLoading ? 'Salvando...' : editingTestimonial ? 'Salvar Alterações' : 'Publicar Depoimento'}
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
                    Paciente
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                    Avaliação
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                    Data
                  </th>
                  <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {testimonialsList.map((testimonial) => (
                  <tr key={testimonial.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center">
                          <User className="h-5 w-5 text-primary-600" />
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">{testimonial.name}</div>
                          <div className="text-sm text-gray-500">{testimonial.profession}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center mb-1">
                        {renderStars(testimonial.rating)}
                      </div>
                      <div className="text-sm text-gray-500 line-clamp-2">{testimonial.content}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-500 whitespace-nowrap">
                        {testimonial.publishDate.toDate().toLocaleDateString('pt-BR')}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end space-x-2">
                        <button
                          onClick={() => handleEdit(testimonial)}
                          className="text-primary-600 hover:text-primary-900"
                          title="Editar"
                        >
                          <Edit2 className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => setShowDeleteConfirm(testimonial.id)}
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

            {testimonialsList.length === 0 && (
              <div className="text-center py-8">
                <User className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">Nenhum depoimento publicado</p>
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
              Tem certeza que deseja excluir este depoimento? Esta ação não pode ser desfeita.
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

export default TestimonialsEditor;