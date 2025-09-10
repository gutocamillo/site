import { Facebook, Instagram, Twitter, Youtube, Mail, Phone, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import Logo from '../common/Logo';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-neutral-900 text-white pt-16 pb-8">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
          {/* Column 1 - About */}
          <div>
            <div className="mb-4">
              <Logo variant="light" />
            </div>
            <p className="text-neutral-300 mb-6">
              Especialistas em fisioterapia e reabilitação cardiorrespiratória e oncológica, 
              oferecendo tratamentos personalizados e atendimento humanizado.
            </p>
            <div className="flex space-x-4">
              <a 
                href="https://instagram.com/revalidatie_londrina" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-neutral-300 hover:text-primary-400 transition-colors"
              >
                <Instagram size={20} />
              </a>
              <a 
                href="https://www.youtube.com/@revacast" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-neutral-300 hover:text-primary-400 transition-colors"
              >
                <Youtube size={20} />
              </a>
            </div>
          </div>

          {/* Column 2 - Links */}
          <div>
            <h3 className="font-display text-lg font-semibold mb-4">Links Rápidos</h3>
            <ul className="space-y-3">
              <li>
                <Link to="/" className="text-neutral-300 hover:text-primary-400 transition-colors">
                  Início
                </Link>
              </li>
              <li>
                <Link to="/sobre" className="text-neutral-300 hover:text-primary-400 transition-colors">
                  Sobre Nós
                </Link>
              </li>
              <li>
                <Link to="/servicos" className="text-neutral-300 hover:text-primary-400 transition-colors">
                  Serviços
                </Link>
              </li>
              <li>
                <Link to="/noticias" className="text-neutral-300 hover:text-primary-400 transition-colors">
                  Notícias
                </Link>
              </li>
              <li>
                <Link to="/cursos" className="text-neutral-300 hover:text-primary-400 transition-colors">
                  Cursos
                </Link>
              </li>
              <li>
                <Link to="/contato" className="text-neutral-300 hover:text-primary-400 transition-colors">
                  Contato
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3 - Contact */}
          <div>
            <h3 className="font-display text-lg font-semibold mb-4">Contato</h3>
            <ul className="space-y-4">
              <li className="flex items-start">
                <MapPin size={20} className="text-primary-400 mr-3 mt-1 flex-shrink-0" />
                <span className="text-neutral-300">
                  Av. Tiradentes, 501, Torre 2, Sala 201<br />
                  Jd Shangri-lá, Londrina - PR<br />
                  CEP: 86070-545
                </span>
              </li>
              <li className="flex items-center">
                <Phone size={20} className="text-primary-400 mr-3 flex-shrink-0" />
                <a href="tel:+551199999999" className="text-neutral-300 hover:text-primary-400 transition-colors">
                  (43) 3398-9011
                </a>
              </li>
              <li className="flex items-center">
                <Mail size={20} className="text-primary-400 mr-3 flex-shrink-0" />
                <a href="mailto:contato@revalidatie.com.br" className="text-neutral-300 hover:text-primary-400 transition-colors">
                  revalidatie_londrina@outlook.com
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4 - Hours */}
          <div>
            <h3 className="font-display text-lg font-semibold mb-4">Horário de Atendimento</h3>
            <ul className="space-y-2">
              <li className="flex justify-between">
                <span className="text-neutral-300">Segunda - Sexta:</span>
                <span className="text-neutral-300">07:30h - 18:30h</span>
              </li>
              <li className="flex justify-between">
                <span className="text-neutral-300">Sábado:</span>
                <span className="text-neutral-300">07:30h - 13:30h</span>
              </li>
              <li className="flex justify-between">
                <span className="text-neutral-300">Domingo:</span>
                <span className="text-neutral-300">Fechado</span>
              </li>
            </ul>
            <div className="mt-6">
              <Link 
                to="/agendar" 
                className="bg-primary-600 hover:bg-primary-700 text-white py-2 px-4 rounded-md transition-colors inline-block"
              >
                Agendar Consulta
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="pt-8 border-t border-neutral-800 text-center">
          <p className="text-neutral-400">
            &copy; {currentYear} Revalidatie - Fisioterapia e Reabilitação. Todos os direitos reservados.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;