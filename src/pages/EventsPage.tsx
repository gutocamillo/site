import { useState } from 'react';
import { Calendar, MapPin, Clock, Users, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { format, isPast } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const events = [
  {
    id: 1,
    title: "Workshop: Exercício Físico no Tratamento do Câncer",
    date: "2024-04-20T09:00:00",
    location: "Auditório Revalidatie",
    address: "Av. Tiradentes, 501, Torre 2, Sala 201",
    description: "Workshop prático sobre a importância e aplicação do exercício físico durante o tratamento oncológico.",
    capacity: 30,
    image: "https://images.pexels.com/photos/4386466/pexels-photo-4386466.jpeg",
    registrationLink: "https://wa.me/554333989011"
  },
  {
    id: 2,
    title: "Palestra: Reabilitação Pulmonar na DPOC",
    date: "2024-05-15T14:00:00",
    location: "Auditório Revalidatie",
    address: "Av. Tiradentes, 501, Torre 2, Sala 201",
    description: "Palestra sobre os benefícios e aplicações da reabilitação pulmonar em pacientes com DPOC.",
    capacity: 30,
    image: "https://images.pexels.com/photos/4386467/pexels-photo-4386467.jpeg",
    registrationLink: "https://wa.me/554333989011"
  },
  {
    id: 3,
    title: "Curso: Avaliação da Capacidade Funcional",
    date: "2024-02-10T08:00:00",
    location: "Auditório Revalidatie",
    address: "Av. Tiradentes, 501, Torre 2, Sala 201",
    description: "Curso teórico-prático sobre métodos de avaliação da capacidade funcional em diferentes populações.",
    capacity: 25,
    image: "https://images.pexels.com/photos/4386468/pexels-photo-4386468.jpeg",
    completed: true
  }
];

const EventsPage = () => {
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');
  
  const filteredEvents = events.filter(event => {
    const eventDate = new Date(event.date);
    return activeTab === 'upcoming' ? !isPast(eventDate) : isPast(eventDate);
  });

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5 }
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="container mx-auto px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">Eventos</h1>
            <p className="text-lg text-gray-600">
              Confira nossa programação de eventos, cursos e workshops
            </p>
          </div>

          <div className="mb-8 border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => setActiveTab('upcoming')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'upcoming'
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Próximos Eventos
              </button>
              <button
                onClick={() => setActiveTab('past')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'past'
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Eventos Passados
              </button>
            </nav>
          </div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid gap-8"
          >
            {filteredEvents.map((event) => (
              <motion.div
                key={event.id}
                variants={itemVariants}
                className="bg-white rounded-lg shadow-sm overflow-hidden"
              >
                <div className="grid md:grid-cols-3 gap-6">
                  <div className="md:col-span-1">
                    <img
                      src={event.image}
                      alt={event.title}
                      className="w-full h-64 md:h-full object-cover"
                    />
                  </div>
                  <div className="md:col-span-2 p-6">
                    <h3 className="text-2xl font-semibold text-gray-900 mb-4">
                      {event.title}
                    </h3>
                    
                    <div className="space-y-3 mb-6">
                      <div className="flex items-center text-gray-600">
                        <Calendar className="w-5 h-5 mr-2 text-primary-600" />
                        {format(new Date(event.date), "dd 'de' MMMM 'de' yyyy 'às' HH:mm'h'", { locale: ptBR })}
                      </div>
                      
                      <div className="flex items-center text-gray-600">
                        <MapPin className="w-5 h-5 mr-2 text-primary-600" />
                        {event.location} - {event.address}
                      </div>
                      
                      <div className="flex items-center text-gray-600">
                        <Users className="w-5 h-5 mr-2 text-primary-600" />
                        Capacidade: {event.capacity} pessoas
                      </div>
                    </div>

                    <p className="text-gray-600 mb-6">
                      {event.description}
                    </p>

                    {!event.completed && event.registrationLink && (
                      <a
                        href={event.registrationLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 transition-colors"
                      >
                        Inscreva-se <ArrowRight className="ml-2 w-4 h-4" />
                      </a>
                    )}

                    {event.completed && (
                      <span className="inline-flex items-center px-4 py-2 rounded-md text-sm font-medium bg-gray-100 text-gray-800">
                        Evento Finalizado
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}

            {filteredEvents.length === 0 && (
              <div className="text-center py-12 bg-white rounded-lg shadow-sm">
                <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">
                  {activeTab === 'upcoming' 
                    ? 'Não há eventos programados no momento'
                    : 'Não há eventos passados para exibir'}
                </p>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default EventsPage;