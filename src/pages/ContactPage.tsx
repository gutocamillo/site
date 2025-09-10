import React, { useState } from 'react';
import { MapPin, Phone, Mail, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

const ContactPage = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  
  const address = "Av. Tiradentes, 501, Torre 2, Sala 201, Jd Shangri-lá, Londrina - PR";
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
  const email = "revalidatie_londrina@outlook.com";
  const whatsappNumber = "554333989011";
  const whatsappMessage = encodeURIComponent("Olá! Gostaria de mais informações sobre os serviços da Revalidatie.");
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${whatsappMessage}`;

  const handleWhatsAppClick = () => {
    window.open(whatsappUrl, '_blank');
    setTimeout(() => {
      navigate('/');
    }, 1000);
  };

  const handleEmailClick = () => {
    window.location.href = `mailto:${email}?subject=${encodeURIComponent('Contato - Revalidatie')}&body=${whatsappMessage}`;
    setTimeout(() => {
      navigate('/');
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Entre em Contato</h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Estamos aqui para ajudar. Entre em contato conosco através de qualquer um dos meios abaixo.
          </p>
        </div>

        {/* Contact Information Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-16">
          <a 
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow group"
          >
            <MapPin className="w-8 h-8 text-blue-600 mb-4 group-hover:text-blue-700" />
            <h3 className="text-lg font-semibold mb-2">Endereço</h3>
            <p className="text-gray-600">Av. Tiradentes, 501, Torre 2, Sala 201</p>
            <p className="text-gray-600">Londrina, PR</p>
            <span className="text-sm text-blue-600 group-hover:text-blue-700 mt-2 inline-block">
              Ver no Google Maps
            </span>
          </a>

          <a 
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow group"
          >
            <Phone className="w-8 h-8 text-blue-600 mb-4 group-hover:text-blue-700" />
            <h3 className="text-lg font-semibold mb-2">Telefone (WhatsApp)</h3>
            <p className="text-gray-600">(43) 3398-9011</p>
            <span className="text-sm text-blue-600 group-hover:text-blue-700 mt-2 inline-block">
              Enviar mensagem
            </span>
          </a>

          <a 
            href={`mailto:${email}`}
            className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow group"
          >
            <Mail className="w-8 h-8 text-blue-600 mb-4 group-hover:text-blue-700" />
            <h3 className="text-lg font-semibold mb-2">Email</h3>
            <p className="text-gray-600">{email}</p>
            <span className="text-sm text-blue-600 group-hover:text-blue-700 mt-2 inline-block">
              Enviar email
            </span>
          </a>

          <div className="bg-white p-6 rounded-lg shadow-sm">
            <Clock className="w-8 h-8 text-blue-600 mb-4" />
            <h3 className="text-lg font-semibold mb-2">Horário</h3>
            <p className="text-gray-600">Seg-Sex: 7:30h às 18:30h</p>
            <p className="text-gray-600">Sáb: 7:30h às 13:30h</p>
          </div>
        </div>

        {/* Contact Buttons */}
        <div className="bg-white rounded-lg shadow-sm p-8 max-w-2xl mx-auto">
          <h2 className="text-2xl font-semibold mb-6 text-center">Como prefere falar conosco?</h2>
          
          <div className="space-y-4">
            <button
              onClick={handleWhatsAppClick}
              disabled={isSubmitting}
              className="w-full bg-green-600 text-white py-3 px-4 rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-colors flex items-center justify-center"
            >
              <Phone className="w-5 h-5 mr-2" />
              Enviar Mensagem via WhatsApp
            </button>

            <button
              onClick={handleEmailClick}
              disabled={isSubmitting}
              className="w-full bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors flex items-center justify-center"
            >
              <Mail className="w-5 h-5 mr-2" />
              Enviar Email
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactPage;