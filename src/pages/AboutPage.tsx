import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Pagination } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getStorageImageURL } from '../utils/storage';

const TEAM_MEMBERS = [
  {
    name: "Dr. Carlos Augusto Camillo",
    role: "Fisioterapeuta",
    photoPath: "team/dr-carlos-new.JPG",
    credentials: [
      "Pós-Doutorado em Ciências da Reabilitação pela Universidade Estadual de Londrina (UEL).",
      "Doutorado em Rehabilitation Sciences and Physiotherapy pela Katholieke Universiteit Leuven (KU Leuven), Bélgica.",
      "Mestrado em Fisioterapia pela Universidade Estadual Paulista (UNESP).",
      "Residência em Fisioterapia Pulmonar pela Universidade Estadual de Londrina (UEL).",
      "Graduação em Fisioterapia pela Universidade Estadual de Londrina (UEL)."
    ]
  },
  {
    name: "Dra. Fernanda Kazmierski Morakami",
    role: "Fisioterapeuta",
    photoPath: "team/dr-fernanda-new.jpeg",
    credentials: [
      "Doutorado em Ciências da Saúde pela Universidade Estadual de Londrina (UEL).",
      "Mestrado em Ciências da Reabilitação pela Universidade Estadual de Londrina (UEL).",
      "Especialização em Fisioterapia em Terapia Intensiva (ASSOBRAFIR)",
      "Especialização em Fisioterapia na Emergência pela Universidade Federal de São Paulo (UNIFESP).",
      "Graduação em Fisioterapia pela Universidade Estadual de Londrina (UEL)"
    ]
  },
  {
    name: "Dr. Humberto Silva",
    role: "Fisioterapeuta",
    photoPath: "team/dr-humberto-new.jpeg",
    credentials: [
      "Doutorado em andamento em Ciências da Saúde pela Universidade Estadual de Londrina (UEL).",
      "Mestrado em Ciências da Reabilitação pela Universidade Estadual de Londrina (UEL).",
      "Residência em Fisioterapia Pulmonar pela Universidade Estadual de Londrina (UEL).",
      "Graduação em Fisioterapia pelo Centro Universitário Filadelfia (UNIFIL)"
    ]
  },
  
];

// Function to generate fallback URL using the correct domain
const fallbackPhotoUrl = (path: string) =>
  `https://firebasestorage.googleapis.com/v0/b/revalidatie-website.firebasestorage.app/o/${encodeURIComponent(path)}?alt=media`;

const AboutPage = () => {
  const [teamWithPhotos, setTeamWithPhotos] = useState(
    TEAM_MEMBERS.map(member => ({ ...member, photo: fallbackPhotoUrl(member.photoPath) }))
  );

  useEffect(() => {
    TEAM_MEMBERS.forEach((member, idx) => {
      getStorageImageURL(member.photoPath)
        .then(url => {
          setTeamWithPhotos(old =>
            old.map((m, i) => (i === idx ? { ...m, photo: url } : m))
          );
        })
        .catch(() => {
          // Silent fail, keep fallback
        });
    });
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-4xl font-bold text-gray-900 mb-8">Sobre Nós</h1>
          <div className="prose prose-lg mb-16">
            <p className="text-gray-600 mb-6">
              Bem-vindo à Revalidiate, onde a fisioterapia é praticada com um atendimento humanizado. 
              Nossa missão é oferecer cuidados de saúde excepcionais, com foco no bem-estar completo 
              de nossos pacientes.
            </p>
            <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
              <h2 className="text-2xl font-semibold text-gray-800 mb-4">Nossa Missão</h2>
              <p className="text-gray-600">
                Oferecer atendimento de excelência, combinando a assistência baseada em evidências científicas com o
                cuidado personalizado, garantindo o melhor resultado possível para cada paciente.
              </p>
            </div>
            <div className="grid md:grid-cols-2 gap-8 mb-8">
              <div className="bg-white rounded-lg shadow-lg p-6">
                <h3 className="text-xl font-semibold text-gray-800 mb-3">Valores</h3>
                <ul className="space-y-2 text-gray-600">
                  <li>• Excelência no atendimento</li>
                  <li>• Ética profissional</li>
                  <li>• Compromisso com resultados</li>
                  <li>• Inovação constante</li>
                </ul>
              </div>
              <div className="bg-white rounded-lg shadow-lg p-6">
                <h3 className="text-xl font-semibold text-gray-800 mb-3">Diferenciais</h3>
                <ul className="space-y-2 text-gray-600">
                  <li>• Equipe altamente qualificada (todos os profissionais possuem Doutorado ou PhD)</li>
                  <li>• Tecnologia (todas avaliações e atendimentos seguem as diretrizes nacionais e internacionais mais atuais na área)</li>
                  <li>• Atendimento humanizado</li>
                  <li>• Instalações modernas</li>
                </ul>
              </div>
            </div>
            <div className="bg-gray-50 rounded-lg p-8">
              <h2 className="text-2xl font-semibold text-gray-800 mb-4">Nossa História</h2>
              <p className="text-gray-600 mb-4">
                Com 20 anos de experiência no setor de saúde, nossos profissionais tem se destacado pela 
                busca constante pela excelência e inovação. Nosso compromisso com a qualidade 
                e o bem-estar dos pacientes nos tornou referência em atendimento na Fisioterapia Cardiorrespiratória e Oncológica.
              </p>
              <p className="text-gray-600">
                Investimos continuamente em tecnologia e capacitação profissional para oferecer 
                o que há de mais atual em tratamentos na área de Fisioterapia Cardiorrespiratória e Oncológica.
              </p>
            </div>
          </div>
          <section className="mb-16 relative">
            <h2 className="text-3xl font-bold text-gray-900 mb-8">Nossa Equipe</h2>
            <div className="relative">
              <Swiper
                modules={[Navigation, Pagination]}
                spaceBetween={24}
                slidesPerView={3}
                navigation={{
                  prevEl: '.swiper-button-prev',
                  nextEl: '.swiper-button-next',
                }}
                pagination={{ clickable: true }}
                breakpoints={{
                  320: { slidesPerView: 1, spaceBetween: 16 },
                  640: { slidesPerView: 2, spaceBetween: 20 },
                  1024: { slidesPerView: 3, spaceBetween: 24 },
                  1280: { slidesPerView: 4, spaceBetween: 24 }
                }}
                className="pb-12"
              >
                {teamWithPhotos.map((member, index) => (
                  <SwiperSlide key={member.name}>
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5, delay: index * 0.2 }}
                      viewport={{ once: true }}
                      className="bg-white rounded-lg shadow-lg overflow-hidden h-full"
                    >
                      <div className="aspect-w-3 aspect-h-4 relative">
                        <img
                          src={member.photo}
                          alt={member.name}
                          className="absolute w-full h-full object-cover object-top"
                        />
                      </div>
                      <div className="p-4">
                        <h3 className="text-lg font-semibold text-gray-900 mb-1">{member.name}</h3>
                        <p className="text-primary-600 font-medium mb-2 text-sm">{member.role}</p>
                        <div className="space-y-2">
                          <ul className="space-y-1 text-sm">
                            {member.credentials.map((credential, idx) => (
                              <li key={idx} className="text-gray-600 flex items-start">
                                <span className="text-primary-600 mr-1.5">•</span>
                                {credential}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </motion.div>
                  </SwiperSlide>
                ))}
              </Swiper>
              <button className="swiper-button-prev absolute left-0 top-1/2 transform -translate-y-1/2 z-10 bg-white rounded-full p-1.5 shadow-md">
                <ChevronLeft className="w-5 h-5 text-primary-600" />
              </button>
              <button className="swiper-button-next absolute right-0 top-1/2 transform -translate-y-1/2 z-10 bg-white rounded-full p-1.5 shadow-md">
                <ChevronRight className="w-5 h-5 text-primary-600" />
              </button>
            </div>
          </section>
          <div className="bg-primary-600 rounded-lg p-8 text-center">
            <h2 className="text-2xl font-bold text-white mb-4">
              Agende sua Consulta
            </h2>
            <p className="text-primary-100 mb-6">
              Entre em contato conosco e conheça nossos serviços especializados.
            </p>
            <a
              href="/agendar"
              className="inline-block bg-white text-primary-600 px-6 py-3 rounded-md font-medium hover:bg-primary-50 transition-colors"
            >
              Agendar Agora
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AboutPage;