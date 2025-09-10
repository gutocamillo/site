import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { db } from '../config/firebase';

interface NewsItem {
  id: string;
  title: string;
  excerpt: string;
  image: string;
  publishDate: { seconds: number; nanoseconds: number };
}

const NewsPage = () => {
  const [newsList, setNewsList] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNews = async () => {
      try {
        const newsRef = collection(db, 'newspage');
        const q = query(newsRef, orderBy('publishDate', 'desc'));
        const snapshot = await getDocs(q);

        const newsData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...(doc.data() as Omit<NewsItem, 'id'>)
        }));
        setNewsList(newsData);
      } catch (err) {
        console.error('Erro ao buscar notícias:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchNews();
  }, []);

  if (loading) {
    return <p className="text-center py-8">Carregando notícias...</p>;
  }

  if (newsList.length === 0) {
    return <p className="text-center py-8">Nenhuma notícia publicada ainda.</p>;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="container mx-auto px-4">
        <Link to="/" className="inline-flex items-center text-sm text-gray-600 hover:text-primary-600 mb-8">
          <ArrowLeft size={16} className="mr-1" />
          Voltar para o início
        </Link>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {newsList.map(news => (
            <Link
              key={news.id}
              to={`/noticias/${news.id}`}
              className="block bg-white rounded-lg shadow-sm overflow-hidden hover:shadow-md transition-shadow"
            >
              <div className="aspect-w-16 aspect-h-9 overflow-hidden">
                <img
                  src={news.image}
                  alt={news.title}
                  className="w-full h-full object-cover object-center transition-transform hover:scale-105"
                />
              </div>
              <div className="p-4">
                <h2 className="text-xl font-semibold mb-2 line-clamp-2">{news.title}</h2>
                <p className="text-gray-600 text-sm mb-4 line-clamp-3">{news.excerpt}</p>
                <p className="text-gray-500 text-xs">
                  {new Date(news.publishDate.seconds * 1000).toLocaleDateString('pt-BR')}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

export default NewsPage;