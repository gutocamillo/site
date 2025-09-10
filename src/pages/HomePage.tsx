import { useEffect } from 'react';
import Hero from '../components/home/Hero';
import Features from '../components/home/Features';
import TestimonialsSection from '../components/home/TestimonialsSection';
import CTASection from '../components/home/CTASection';
import NewsPreview from '../components/home/NewsPreview';

const HomePage = () => {
  useEffect(() => {
    document.title = 'Revalidatie - Fisioterapia e Reabilitação';
  }, []);

  return (
    <div>
      <Hero />
      <Features />
      <TestimonialsSection />
      <NewsPreview />
      <CTASection />
    </div>
  );
};

export default HomePage;