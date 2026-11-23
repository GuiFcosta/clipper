import { useCallback, useEffect, useState } from 'react';
import { B2BPartnerSection } from '../components/landing/B2BPartnerSection';
import { Footer } from '../components/landing/Footer';
import { HeroSection } from '../components/landing/HeroSection';
import { IntegrationSection } from '../components/landing/IntegrationSection';
import { LiveAvailabilitySection } from '../components/landing/LiveAvailabilitySection';
import { Navbar } from '../components/landing/Navbar';
import { SchedulingEngineSection } from '../components/landing/SchedulingEngineSection';
import type { StyleCategory } from '../data/mockLandingData';
import { fetchLandingData } from '../lib/landingApi';
import type { LandingBarbershop } from '../types/barbershop';

export function LandingPage() {
  const [activeCategory, setActiveCategory] = useState<StyleCategory>('todos');
  const [locationQuery, setLocationQuery] = useState('');
  const [serviceQuery, setServiceQuery] = useState('');

  const [shops, setShops] = useState<LandingBarbershop[]>([]);
  const [totalShopsCount, setTotalShopsCount] = useState(0);
  const [totalSlotsToday, setTotalSlotsToday] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadShops = useCallback(async (loc: string, svc: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchLandingData({
        locationQuery: loc,
        serviceQuery: svc,
      });
      setShops(data.shops);
      setTotalShopsCount(data.totalShopsCount);
      setTotalSlotsToday(data.totalSlotsToday);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar as barbearias no momento.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    fetchLandingData({ locationQuery: '', serviceQuery: '' })
      .then((data) => {
        if (cancelled) return;
        setShops(data.shops);
        setTotalShopsCount(data.totalShopsCount);
        setTotalSlotsToday(data.totalSlotsToday);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        const message =
          err instanceof Error
            ? err.message
            : 'Não foi possível carregar as barbearias no momento.';
        setError(message);
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  function handleSearch() {
    void loadShops(locationQuery, serviceQuery);
    const target = document.getElementById('barbearias');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  }

  function handleClearFilters() {
    setActiveCategory('todos');
    setLocationQuery('');
    setServiceQuery('');
    void loadShops('', '');
  }

  const hasActiveFilters =
    activeCategory !== 'todos' ||
    locationQuery.trim().length > 0 ||
    serviceQuery.trim().length > 0;

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      <Navbar />

      <main className="w-full pt-16 flex-1">
        <HeroSection
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
          locationQuery={locationQuery}
          onLocationChange={setLocationQuery}
          serviceQuery={serviceQuery}
          onServiceChange={setServiceQuery}
          onSearch={handleSearch}
          shops={shops}
          totalShopsCount={totalShopsCount}
          totalSlotsToday={totalSlotsToday}
          isLoading={isLoading}
        />
        <LiveAvailabilitySection
          activeCategory={activeCategory}
          shops={shops}
          isLoading={isLoading}
          error={error}
          hasActiveFilters={hasActiveFilters}
          onClearFilters={handleClearFilters}
          onRetry={() => void loadShops(locationQuery, serviceQuery)}
        />
        <IntegrationSection />
        <SchedulingEngineSection />
        <B2BPartnerSection />
      </main>

      <Footer />
    </div>
  );
}
