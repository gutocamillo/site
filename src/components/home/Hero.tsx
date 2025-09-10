import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const Hero = () => {
  return (
    <section className="relative h-screen flex items-center">
      {/* Background Image */}
      <div 
        className="absolute inset-0 z-0 bg-cover bg-center"
        style={{ 
          backgroundImage: "url('https://images.pexels.com/photos/7579831/pexels-photo-7579831.jpeg?auto=compress&cs=tinysrgb&w=1600')",
          backgroundPosition: "center",
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-primary-950/80 to-primary-900/50"></div>
      </div>

      <div className="container mx-auto px-4 z-10">
        <div className="max-w-2xl">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-4xl md:text-5xl lg:text-6xl font-display font-bold text-white leading-tight mb-6"
          >
            Cuidado especializado para sua reabilitação
          </motion.h1>
          
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-lg md:text-xl text-neutral-100 mb-8"
          >
            Revalidatie oferece serviços especializados em fisioterapia e reabilitação cardiorrespiratória e oncológica, com foco na qualidade de vida e recuperação dos pacientes.
          </motion.p>
          
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="flex flex-col sm:flex-row gap-4"
          >
            <Link 
              to="/agendar" 
              className="bg-primary-600 hover:bg-primary-700 text-white py-3 px-6 rounded-md font-medium transition-colors text-center"
            >
              Agendar Consulta
            </Link>
            <Link 
              to="/servicos" 
              className="bg-white hover:bg-neutral-100 text-primary-700 py-3 px-6 rounded-md font-medium transition-colors text-center"
            >
              Nossos Serviços
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default Hero;