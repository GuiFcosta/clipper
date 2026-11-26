import { ArrowRight, MapPin, Scissors, Star } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  HERO_FILTER_PILLS,
  type StyleCategory,
} from '../../data/mockLandingData';
import { resolveFallbackPortugalCoords } from '../../lib/geocoding';
import type { LandingBarbershop } from '../../types/barbershop';
import { BarbershopImage } from '../common/BarbershopImage';
import { ClipperInteractiveMap, type InteractiveMapPin } from '../map/ClipperInteractiveMap';

interface HeroSectionProps {
  activeCategory: StyleCategory;
  onCategoryChange: (cat: StyleCategory) => void;
  locationQuery: string;
  onLocationChange: (value: string) => void;
  serviceQuery: string;
  onServiceChange: (value: string) => void;
  onSearch: () => void;
  shops: LandingBarbershop[];
  totalShopsCount: number;
  totalSlotsToday: number;
  isLoading: boolean;
}

export function HeroSection({
  activeCategory,
  onCategoryChange,
  locationQuery,
  onLocationChange,
  serviceQuery,
  onServiceChange,
  onSearch,
  shops,
  totalShopsCount,
  totalSlotsToday,
  isLoading,
}: HeroSectionProps) {
  const mapPins = shops.slice(0, 8);
  const [activeShopId, setActiveShopId] = useState<number | null>(null);

  const selectedShop = mapPins.find((s) => s.id === activeShopId) ?? mapPins[0] ?? null;

  const interactivePins = useMemo<InteractiveMapPin[]>(
    () =>
      mapPins.map((shop, idx) => {
        const fallback = resolveFallbackPortugalCoords(shop.address, shop.neighborhood, idx);
        const lat = shop.latitude ?? fallback.lat;
        const lng = shop.longitude ?? fallback.lng;
        return {
          id: String(shop.id),
          name: shop.name,
          shortLabel: shop.name.split(' ').slice(0, 2).join(' '),
          address: shop.address,
          neighborhood: shop.neighborhood,
          lat,
          lng,
          nextSlot: shop.slots[0],
        };
      }),
    [mapPins],
  );

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    onSearch();
  }

  return (
    <section className="w-full max-w-7xl mx-auto px-6 lg:px-12 pt-10 pb-16 lg:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        {/* Left Column (50%) */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-6 flex flex-col gap-6"
        >
          {/* Pre-tag pill */}
          <div className="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-surface-paper border border-outline shadow-xs">
            <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
            <span className="text-xs font-medium text-on-surface-variant">
              Agendamento em tempo real
            </span>
          </div>

          {/* Headline & Subtitle */}
          <div className="flex flex-col gap-4">
            <h1 className="font-headline font-semibold text-4xl sm:text-[44px] leading-[1.15] tracking-tight text-primary">
              Encontre a barbearia que combina com você.
            </h1>
            <p className="text-base text-on-surface-variant max-w-xl leading-relaxed">
              Cada espaço tem seu próprio estilo — do clássico tradicional ao street despojado.
              Veja horários livres em tempo real no mapa e reserve em segundos.
            </p>
          </div>

          {/* Horizontal Search Bar */}
          <form
            onSubmit={handleFormSubmit}
            className="w-full bg-surface-paper rounded-2xl p-2 border border-outline shadow-[0_4px_20px_-2px_rgba(25,31,40,0.06)] flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
          >
            <div className="flex-1 flex items-center gap-3 px-3 py-2 rounded-xl bg-surface-container-low/70">
              <MapPin className="w-4 h-4 text-on-surface-variant shrink-0" />
              <div className="flex flex-col w-full min-w-0">
                <label
                  htmlFor="search-location"
                  className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider"
                >
                  Bairro ou barbearia
                </label>
                <input
                  id="search-location"
                  type="text"
                  value={locationQuery}
                  onChange={(e) => onLocationChange(e.target.value)}
                  placeholder="Chiado, Av. da Liberdade, Porto..."
                  className="w-full bg-transparent text-sm text-on-surface placeholder:text-slate-400 focus:outline-none truncate"
                />
              </div>
            </div>

            <div className="flex-1 flex items-center gap-3 px-3 py-2 rounded-xl bg-surface-container-low/70">
              <Scissors className="w-4 h-4 text-on-surface-variant shrink-0" />
              <div className="flex flex-col w-full min-w-0">
                <label
                  htmlFor="search-service"
                  className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider"
                >
                  Serviço
                </label>
                <input
                  id="search-service"
                  type="text"
                  value={serviceQuery}
                  onChange={(e) => onServiceChange(e.target.value)}
                  placeholder="Corte + Barba"
                  className="w-full bg-transparent text-sm text-on-surface placeholder:text-slate-400 focus:outline-none truncate"
                />
              </div>
            </div>

            <button
              type="submit"
              className="px-6 py-3.5 rounded-xl bg-accent text-on-accent text-sm font-medium hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer"
            >
              <span>Buscar</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Filter Pills & Live Count */}
          <div className="flex flex-col gap-2.5 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              {HERO_FILTER_PILLS.map((pill) => {
                const isActive = activeCategory === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => onCategoryChange(pill.id)}
                    className={`relative px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'text-on-primary'
                        : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="hero-filter-pill"
                        transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-primary -z-0"
                      />
                    )}
                    <span className="relative z-10">{pill.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <span className="w-1.5 h-1.5 rounded-full bg-accent inline-block" />
              <span className="text-xs text-on-surface-variant">
                {isLoading
                  ? 'Carregando disponibilidade em tempo real...'
                  : `${totalSlotsToday} ${totalSlotsToday === 1 ? 'horário livre hoje' : 'horários livres hoje'} em ${totalShopsCount} ${totalShopsCount === 1 ? 'barbearia' : 'barbearias'}`}
              </span>
            </div>
          </div>
        </motion.div>

        {/* Right Column (50%) - LIVE INTERACTIVE MAP FRAME */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-6 w-full"
        >
          <div className="relative w-full h-[460px] lg:h-[520px] rounded-2xl bg-surface-paper p-2 border border-outline shadow-[0_12px_36px_-8px_rgba(25,31,40,0.08)] overflow-hidden">
            <div className="relative w-full h-full rounded-xl bg-surface-container overflow-hidden">
              <ClipperInteractiveMap
                pins={interactivePins}
                selectedPinId={selectedShop ? String(selectedShop.id) : null}
                onSelectPin={(pinId) => setActiveShopId(Number(pinId))}
                defaultZoom={14}
              />

              {/* Top-left floating map pill */}
              <Link
                to="/radar"
                className="absolute top-4 left-4 z-[500] inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-surface-paper/95 backdrop-blur-md border border-outline shadow-sm hover:border-primary/40 transition-colors"
              >
                <span className="w-2 h-2 rounded-full bg-accent" />
                <span className="text-xs font-medium text-on-surface">
                  {isLoading
                    ? 'Mapa em Tempo Real • Sincronizando...'
                    : `Mapa Interativo • ${totalShopsCount} ${totalShopsCount === 1 ? 'barbearia em Portugal' : 'barbearias em Portugal'}`}
                </span>
              </Link>

              {/* Bottom-left floating Map Preview Card */}
              <AnimatePresence mode="wait">
                {selectedShop && (
                  <motion.div
                    key={selectedShop.id}
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                    className="absolute bottom-4 left-4 z-[500] w-[280px] sm:w-[320px] bg-surface-paper/95 backdrop-blur-md border border-outline rounded-xl p-3 shadow-lg flex items-center gap-3"
                  >
                    <BarbershopImage
                      src={selectedShop.imageUrl}
                      alt={selectedShop.name}
                      className="w-16 h-16 rounded-lg object-cover shrink-0 border border-outline/60"
                      iconClassName="w-6 h-6 text-on-surface-variant"
                    />
                    <div className="flex flex-col min-w-0 flex-1 gap-0.5">
                      <span className="text-sm font-medium text-on-surface truncate">
                        {selectedShop.name}
                      </span>
                      <span className="text-[11px] text-on-surface-variant truncate">
                        {selectedShop.address}
                      </span>
                      <div className="flex items-center gap-1.5 text-xs text-on-surface-variant">
                        <span className="truncate">{selectedShop.neighborhood}</span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-0.5 text-on-surface font-medium shrink-0">
                          <Star className="w-3.5 h-3.5 text-accent fill-accent" />
                          {selectedShop.rating}
                        </span>
                      </div>
                      <Link
                        to={`/barbearia/${selectedShop.id}`}
                        className="text-xs font-medium text-primary hover:text-accent transition-colors inline-flex items-center gap-1 mt-0.5"
                      >
                        <span>Ver horários</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
