import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const CTASection = () => {
  return (
    <section className="py-20 bg-primary-700 relative overflow-hidden">
      {/* Decorative elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute -top-24 -left-24 w-64 h-64 rounded-full bg-primary-600/20"></div>
        <div className="absolute top-full -right-24 -translate-y-1/2 w-80 h-80 rounded-full bg-primary-800/30"></div>
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-3xl mx-auto text-center">
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="text-3xl md:text-4xl font-display font-bold text-white mb-6"
          >
            Comece sua jornada de recuperação hoje mesmo
          </motion.h2>
          
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            viewport={{ once: true }}
            className="text-lg text-neutral-100 mb-8"
          >
            Nossa equipe especializada está pronta para criar um plano de tratamento personalizado 
            para suas necessidades específicas. Dê o primeiro passo em direção à sua reabilitação.
          </motion.p>
          
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            viewport={{ once: true }}
            className="flex flex-col sm:flex-row gap-4 justify-center"
          >
            <Link 
              to="/agendar" 
              className="bg-white hover:bg-neutral-100 text-primary-700 font-medium py-3 px-8 rounded-md transition-colors"
            >
              Agendar Consulta
            </Link>
            <Link 
              to="/contato" 
              className="border border-white hover:bg-white/10 text-white font-medium py-3 px-8 rounded-md transition-colors"
            >
              Fale Conosco
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default CTASection;