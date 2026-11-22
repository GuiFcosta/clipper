import { useState } from 'react';
import { B2BPartnerSection } from '../components/landing/B2BPartnerSection';
import { Footer } from '../components/landing/Footer';
import { HeroSection } from '../components/landing/HeroSection';
import { IntegrationSection } from '../components/landing/IntegrationSection';
import { LiveAvailabilitySection } from '../components/landing/LiveAvailabilitySection';
import { Navbar } from '../components/landing/Navbar';
import { SchedulingEngineSection } from '../components/landing/SchedulingEngineSection';
import type { StyleCategory } from '../data/mockLandingData';

export function LandingPage() {
  const [activeCategory, setActiveCategory] = useState<StyleCategory>('todos');

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      <Navbar />

      <main className="w-full pt-16 flex-1">
        <HeroSection activeCategory={activeCategory} onCategoryChange={setActiveCategory} />
        <LiveAvailabilitySection activeCategory={activeCategory} />
        <IntegrationSection />
        <SchedulingEngineSection />
        <B2BPartnerSection />
      </main>

      <Footer />
    </div>
  );
}
