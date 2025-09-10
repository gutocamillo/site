import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { collection, addDoc, Timestamp, doc, getDoc, getDocs, deleteDoc, query, orderBy, updateDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Trash2, PlusCircle, Edit2, Image as ImageIcon, X } from 'lucide-react';
import { uploadNewsImage } from '../../utils/storage';

interface NewsForm {
  title: string;
  excerpt: string;
  content: string;
  category: string;
  enableLeadCapture: boolean;
  leadButtonText: string;
  leadType: string;
}

interface NewsItem {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  image: string;
  category: string;
  publishDate: Timestamp;
  status: string;
  enableLeadCapture?: boolean;
  leadButtonText?: string;
}

const NewsEditor = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const [newsList, setNewsList] = useState<NewsItem[]>([]);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [editingNews, setEditingNews] = useState<NewsItem | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { user } = useAuth();
  const navigate = useNavigate();
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<NewsForm>();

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
        fetchNews();
      } catch (error) {
        toast.error('Erro ao verificar permissões');
        navigate('/');
      }
    };

    checkAdminStatus();
  }, [user, navigate]);

  const fetchNews = async () => {
    try {
      const newsRef = collection(db, 'newspage');
      const q = query(newsRef, orderBy('publishDate', 'desc'));
      const snapshot = await getDocs(q);
      const news = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as NewsItem[];
      setNewsList(news);
    } catch (error) {
      toast.error('Erro ao carregar notícias');
    }
  };

  const handleEdit = (news: NewsItem) => {
    setEditingNews(news);
    setShowEditor(true);
    setValue('title', news.title);
    setValue('excerpt', news.excerpt);
    setValue('content', news.content);
    setValue('category', news.category);
    setValue('enableLeadCapture', news.enableLeadCapture || false);
    setValue('leadButtonText', news.leadButtonText || 'Quero saber mais');
    setImagePreview(news.image);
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

  const onSubmit = async (data: NewsForm) => {
    if (!user || !isAdmin) {
      toast.error('Você não tem permissão para publicar notícias');
      return;
    }

    if (!selectedFile && !imagePreview) {
      toast.error('Adicione uma imagem para a notícia');
      return;
    }

    setIsLoading(true);
    try {
      let imageUrl = imagePreview;
      
      // Only upload new image if a file is selected
      if (selectedFile) {
        imageUrl = await uploadNewsImage(selectedFile);
      }

      if (!imageUrl) {
        throw new Error('Erro ao processar imagem');
      }

      const now = Timestamp.now();
      const newsData = {
        title: data.title.trim(),
        excerpt: data.excerpt.trim(),
        content: data.content.trim(),
        image: imageUrl,
        category: data.category,
        author: user.displayName || 'Admin',
        authorId: user.uid,
        publishDate: now,
        enableLeadCapture: data.enableLeadCapture || false,
        leadButtonText: data.enableLeadCapture ? data.leadButtonText : '',
        leadType: data.enableLeadCapture ? data.leadType : '',
        createdAt: now,
        updatedAt: now,
        status: 'published'
      };

      if (editingNews) {
        const newsRef = doc(db, 'newspage', editingNews.id);
        await updateDoc(newsRef, {
          ...newsData,
          updatedAt: now
        });
        toast.success('Notícia atualizada com sucesso!');
      } else {
        const newsRef = collection(db, 'newspage');
        await addDoc(newsRef, newsData);
        toast.success('Notícia publicada com sucesso!');
      }

      reset();
      setShowEditor(false);
      setEditingNews(null);
      setImagePreview(null);
      setSelectedFile(null);
      fetchNews();
    } catch (error) {
      console.error('Error saving news:', error);
      toast.error('Erro ao salvar notícia');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (newsId: string) => {
    try {
      await deleteDoc(doc(db, 'newspage', newsId));
      toast.success('Notícia excluída com sucesso!');
      fetchNews();
    } catch (error) {
      toast.error('Erro ao excluir notícia');
    } finally {
      setShowDeleteConfirm(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-semibold">Gerenciar Notícias</h2>
        {!showEditor && (
          <button
            onClick={() => {
              setEditingNews(null);
              reset();
              setImagePreview(null);
              setSelectedFile(null);
              setShowEditor(true);
            }}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700"
          >
            <PlusCircle className="w-4 h-4 mr-2" />
            Nova Notícia
          </button>
        )}
      </div>

      {showEditor ? (
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-xl font-semibold mb-6">
            {editingNews ? 'Editar Notícia' : 'Nova Notícia'}
          </h3>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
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
              <label className="block text-sm font-medium text-gray-700">Resumo</label>
              <textarea
                {...register('excerpt', { required: 'Resumo é obrigatório' })}
                rows={3}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
              />
              {errors.excerpt && (
                <p className="mt-1 text-sm text-red-600">{errors.excerpt.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Conteúdo</label>
              <textarea
                {...register('content', { required: 'Conteúdo é obrigatório' })}
                rows={10}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
              />
              {errors.content && (
                <p className="mt-1 text-sm text-red-600">{errors.content.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Imagem</label>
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

            <div className="space-y-2">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="enableLeadCapture"
                  {...register('enableLeadCapture')}
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 h-4 w-4"
                />
                <label htmlFor="enableLeadCapture" className="ml-2 block text-sm font-medium text-gray-700">
                  Habilitar captura de leads nesta notícia
                </label>
              </div>
              
              {watch('enableLeadCapture') && (
                <div>
                  <label className="block text-sm font-medium text-gray-700">Texto do botão de lead</label>
                  <input
                    type="text"
                    {...register('leadButtonText', { 
                      required: watch('enableLeadCapture') ? 'Texto do botão é obrigatório quando a captura de leads está habilitada' : false 
                    })}
                    placeholder="Ex: Quero saber mais, Inscreva-se, etc."
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                  />
                  {errors.leadButtonText && (
                    <p className="mt-1 text-sm text-red-600">{errors.leadButtonText.message}</p>
                  )}
                </div>
              )}
              
              {watch('enableLeadCapture') && (
                <div>
                  <label className="block text-sm font-medium text-gray-700">Tipo de lead/interesse</label>
                  <input
                    type="text"
                    {...register('leadType', { 
                      required: watch('enableLeadCapture') ? 'Tipo de lead é obrigatório quando a captura de leads está habilitada' : false 
                    })}
                    placeholder="Ex: Curso de Reabilitação Pulmonar, Workshop de Fisioterapia, etc."
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                  />
                  <p className="mt-1 text-sm text-gray-500">
                    Este texto aparecerá como o tipo de interesse do lead no sistema
                  </p>
                  {errors.leadType && (
                    <p className="mt-1 text-sm text-red-600">{errors.leadType.message}</p>
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Categoria</label>
              <select
                {...register('category', { required: 'Categoria é obrigatória' })}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
              >
                <option value="">Selecione uma categoria</option>
                <option value="fisioterapia">Fisioterapia</option>
                <option value="reabilitacao">Reabilitação</option>
                <option value="saude">Saúde</option>
                <option value="bem-estar">Bem-estar</option>
              </select>
              {errors.category && (
                <p className="mt-1 text-sm text-red-600">{errors.category.message}</p>
              )}
            </div>

            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => {
                  setShowEditor(false);
                  setEditingNews(null);
                  setImagePreview(null);
                  setSelectedFile(null);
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
                {isLoading ? 'Salvando...' : editingNews ? 'Salvar Alterações' : 'Publicar Notícia'}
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
                    Título
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                    Data de Publicação
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                    Categoria
                  </th>
                  <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {newsList.map((news) => (
                  <tr key={news.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        {news.image && (
                          <img
                            src={news.image}
                            alt={news.title}
                            className="h-10 w-10 rounded-md object-cover mr-3"
                          />
                        )}
                        <div className="text-sm font-medium text-gray-900">{news.title}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-500">
                        {news.publishDate.toDate().toLocaleDateString('pt-BR')}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-500">{news.category}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end space-x-2">
                        <button
                          onClick={() => handleEdit(news)}
                          className="text-primary-600 hover:text-primary-900"
                          title="Editar"
                        >
                          <Edit2 className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => setShowDeleteConfirm(news.id)}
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

            {newsList.length === 0 && (
              <div className="text-center py-8">
                <p className="text-gray-500">Nenhuma notícia publicada</p>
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
              Tem certeza que deseja excluir esta notícia? Esta ação não pode ser desfeita.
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

export default NewsEditor;