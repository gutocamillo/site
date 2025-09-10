import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { User, Star } from 'lucide-react';

interface Testimonial {
  id: string;
  name: string;
  profession: string;
  content: string;
  formattedContent?: string;
  rating: number;
  publishDate: {
    toDate: () => Date;
  };
}

const TestimonialsSection = () => {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchTestimonials = async () => {
      try {
        const testimonialsRef = collection(db, 'testimonials');
        const q = query(testimonialsRef, orderBy('publishDate', 'desc'), limit(5));
        const snapshot = await getDocs(q);
        
        if (!snapshot.empty) {
          const testimonialsData = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          })) as Testimonial[];
          
          setTestimonials(testimonialsData);
        }
      } catch (error) {
        console.error('Error fetching testimonials:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchTestimonials();
  }, []);

  const renderStars = (rating: number) => {
    return Array(5).fill(0).map((_, i) => (
      <Star 
        key={i} 
        className={`w-4 h-4 ${i < rating ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300'}`} 
      />
    ));
  };

  return (
    <section className="py-20 bg-white overflow-hidden">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-display font-bold text-neutral-900 mb-4">
            O que nossos pacientes dizem
          </h2>
          <p className="text-lg text-neutral-600 max-w-2xl mx-auto">
            Histórias reais de pacientes que transformaram suas vidas com nossos tratamentos.
          </p>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          </div>
        ) : testimonials.length > 0 ? (
          <div className="relative max-w-5xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {testimonials.map((testimonial, index) => (
                <motion.div
                  key={testimonial.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className="bg-neutral-50 p-6 rounded-xl shadow-sm"
                >
                  <div className="flex items-center mb-4">
                    {renderStars(testimonial.rating)}
                  </div>
                  {testimonial.formattedContent ? (
                    <div 
                      className="text-neutral-600 mb-6 italic"
                      dangerouslySetInnerHTML={{ __html: testimonial.formattedContent }}
                    />
                  ) : (
                    <p className="text-neutral-600 mb-6 italic">
                      "{testimonial.content}"
                    </p>
                  )}
                  <div className="flex items-center">
                    <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center mr-3">
                      <User className="h-5 w-5 text-primary-600" />
                    </div>
                    <div>
                      <p className="font-medium text-neutral-900">{testimonial.name}</p>
                      <p className="text-sm text-neutral-500">{testimonial.profession}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        ) : (
          <div className="relative max-w-4xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="bg-neutral-50 p-8 md:p-12 rounded-xl shadow-sm text-center"
            >
              <p className="text-neutral-600">
                Depoimentos serão adicionados em breve.
              </p>
            </motion.div>
          </div>
        )}
      </div>
    </section>
  );
};

export default TestimonialsSection;