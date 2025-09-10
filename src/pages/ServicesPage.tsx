import React from 'react';
import { Stethoscope, Dumbbell, Heart, Activity, Home, Microscope } from 'lucide-react';

const ServicesPage = () => {
  const services = [
    {
      icon: Stethoscope,
      title: "Fisioterapia Respiratória",
      description: "Atendimento especializado para todas as doenças respiratórias."
    },
    {
      icon: Dumbbell,
      title: "Reabilitação pulmonar",
      description: "Programa de reabilitaçõa física com foco na melhora da condição física, redução de sintomas e mlhora da qualidade de vida de portadores de doenças respiratórias."
    },
    {
      icon: Heart,
      title: "Reabilitação Cardíaca",
      description: "Programa de Reabilitação física individual ou em grupo para portadores de doenças cardíacas. Atendimentos com monitorização cardiovascular avançada para promover maior segurança ao paciente."
    },
    {
      icon: Activity,
      title: "Exames Diagnósticos",
      description: "Ampla gama de testes e avaliações incluindo testes de função pulmonar, testes de campo, avaliação da morfologia e estrutura musculoesquelética,  aptidão cardiorrespiratória, entre outros."
    },
    {
      icon: Home,
      title: "Atendimento domiciliar",
      description: "Atendimento em domicílio para pacientes com dificuldade de locomoção ou que preferem o conforto do lar para sua reabilitação."
    },
    {
      icon: Microscope,
      title: "Avaliações físico-funcionais",
      description: "Avaliações clínicas com testes de função pulmonar, testes de campo, avaliação de estrutura musculoesquelética, avaliação da aptidão cardiorrespiratória, entre outros."
    }
  ];

  return (
    <div className="py-16 px-4 sm:px-6 lg:px-8 bg-gray-50">
      <div className="max-w-7xl mx-auto">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Nossos Serviços</h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Oferecemos uma ampla gama de serviços especializados com profissionais altamente qualificados.
          </p>
        </div>

        <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((service, index) => {
            const IconComponent = service.icon;
            return (
              <div
                key={index}
                className="bg-white rounded-lg shadow-lg p-8 transition-transform hover:scale-105"
              >
                <div className="flex items-center justify-center h-12 w-12 rounded-md bg-blue-500 text-white mx-auto">
                  <IconComponent className="h-6 w-6" />
                </div>
                <h3 className="mt-6 text-xl font-semibold text-gray-900 text-center">
                  {service.title}
                </h3>
                <p className="mt-4 text-gray-600 text-center">
                  {service.description}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-16 text-center">
          <p className="text-lg text-gray-600 mb-8">
            Precisa de atendimento especializado? Entre em contato conosco para agendar sua consulta.
          </p>
          <a
            href="/agendar"
            className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
          >
            Agendar Consulta
          </a>
        </div>
      </div>
    </div>
  );
};

export default ServicesPage;