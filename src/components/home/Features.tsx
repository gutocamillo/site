import { Heart, Activity, Shield, Users, Award, BookOpen } from 'lucide-react';
import { motion } from 'framer-motion';

const Features = () => {
  const features = [
    {
      icon: <Heart className="w-10 h-10 text-primary-600" />,
      title: 'Cuidado Personalizado',
      description: 'Tratamentos adaptados às necessidades individuais de cada paciente.'
    },
    {
      icon: <Activity className="w-10 h-10 text-primary-600" />,
      title: 'Especialistas em Cardiorrespiratória',
      description: 'Equipe especializada em reabilitação cardíaca e respiratória.'
    },
    {
      icon: <Shield className="w-10 h-10 text-primary-600" />,
      title: 'Reabilitação Oncológica',
      description: 'Suporte especializado para pacientes em tratamento oncológico.'
    },
    {
      icon: <Users className="w-10 h-10 text-primary-600" />,
      title: 'Equipe Multidisciplinar',
      description: 'Profissionais de diversas especialidades trabalhando em conjunto.'
    },
    {
      icon: <Award className="w-10 h-10 text-primary-600" />,
      title: 'Excelência Reconhecida',
      description: 'Comprometimento com os mais altos padrões de qualidade e segurança.'
    },
    {
      icon: <BookOpen className="w-10 h-10 text-primary-600" />,
      title: 'Educação Continuada',
      description: 'Recursos educacionais para pacientes e familiares sobre saúde e reabilitação.'
    }
  ];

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
    <section className="py-20 bg-neutral-50">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-display font-bold text-neutral-900 mb-4">
            Por que escolher a Revalidatie?
          </h2>
          <p className="text-lg text-neutral-600 max-w-2xl mx-auto">
            Oferecemos serviços de fisioterapia de alta qualidade com foco na recuperação e bem-estar dos nossos pacientes.
          </p>
        </div>

        <motion.div 
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.1 }}
        >
          {features.map((feature, index) => (
            <motion.div 
              key={index}
              className="bg-white p-8 rounded-lg shadow-sm border border-neutral-200 transition-transform hover:shadow-md hover:-translate-y-1"
              variants={itemVariants}
            >
              <div className="mb-4">
                {feature.icon}
              </div>
              <h3 className="text-xl font-display font-semibold text-neutral-900 mb-3">
                {feature.title}
              </h3>
              <p className="text-neutral-600">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
};

export default Features;