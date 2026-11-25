import { ArrowRight, Clock, Crosshair, Minus, Plus, Scissors, Star } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { InternalNavbar } from '../components/layout/InternalNavbar';
import { MAP_BACKGROUND_URL } from '../data/mockLandingData';
import { RADAR_BARBERSHOPS, type RadarBarbershop } from '../data/mockRadarData';
import type { CheckoutBookingState } from '../types/booking';

export function RadarPage() {
  const navigate = useNavigate();

  const [radiusKm, setRadiusKm] = useState<3 | 5>(3);
  const [selectedService, setSelectedService] = useState('Corte + Barba [45 min]');
  const [liveOnly, setLiveOnly] = useState(true);
  const [filterRating, setFilterRating] = useState(false);
  const [filterLate, setFilterLate] = useState(false);
  const [filterPix, setFilterPix] = useState(false);
  const [sortBy, setSortBy] = useState<'slot' | 'distance' | 'rating'>('slot');

  const [selectedShopId, setSelectedShopId] = useState<string>('grid-lab-01');
  const [mapZoom, setMapZoom] = useState<number>(1);

  const filteredShops = useMemo(() => {
    const list = RADAR_BARBERSHOPS.filter((shop) => {
      if (shop.distanceKm > radiusKm) return false;
      if (filterRating && shop.rating < 4.95) return false;
      if (filterLate && !shop.openLate) return false;
      if (filterPix && !shop.acceptsPix1Click) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'distance') return a.distanceKm - b.distanceKm;
      if (sortBy === 'rating') return b.rating - a.rating;
      return a.estimatedCheckinMin - b.estimatedCheckinMin;
    });
  }, [radiusKm, filterRating, filterLate, filterPix, sortBy]);

  const activeShop: RadarBarbershop =
    filteredShops.find((s) => s.id === selectedShopId) ??
    filteredShops[0] ??
    RADAR_BARBERSHOPS[0];

  const totalOpenBenches = filteredShops.reduce((acc, s) => acc + s.availableBenches, 0);

  function handleQuickSlotCheckout(shop: RadarBarbershop, time: string) {
    const state: CheckoutBookingState = {
      shopId: shop.id,
      shopName: shop.name,
      shopAddress: `${shop.neighborhood}, São Paulo - SP`,
      barberName: shop.featuredBarber,
      barberInitials: shop.barberInitials?.[0] ?? 'MB',
      barberBench: 'Bancada #01',
      barberRating: String(shop.rating),
      barberCutsCount: Number(shop.reviewsCount.replace('.', '')),
      dateLabel: 'Hoje',
      startTime: time,
      endTime: time,
      totalDuration: 45,
      totalPrice: 135,
      services: [{ id: 'corte-barba', name: selectedService, durationMin: 45, price: 135 }],
    };
    navigate('/checkout', { state });
  }

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      <InternalNavbar activeTab="radar" />

      <main className="w-full pt-16 flex-1 flex flex-col">
        {/* Top Sober Filter Bar */}
        <section className="w-full bg-surface-paper border-b border-outline">
          <div className="max-w-[1520px] mx-auto px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              {/* Location & Radius */}
              <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline text-xs">
                <Crosshair className="w-4 h-4 text-accent shrink-0" />
                <span className="font-medium text-on-surface">Pinheiros, São Paulo</span>
                <button
                  type="button"
                  onClick={() => setRadiusKm((r) => (r === 3 ? 5 : 3))}
                  className="px-2 py-0.5 rounded-md bg-surface-paper border border-outline font-semibold text-on-surface hover:border-primary/40 transition-colors cursor-pointer"
                >
                  {radiusKm} km
                </button>
              </div>

              {/* Service */}
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline text-xs">
                <Scissors className="w-4 h-4 text-on-surface-variant shrink-0" />
                <select
                  value={selectedService}
                  onChange={(e) => setSelectedService(e.target.value)}
                  className="bg-transparent font-medium text-on-surface focus:outline-none cursor-pointer"
                >
                  <option>Corte + Barba [45 min]</option>
                  <option>Corte Masculino Fade [30 min]</option>
                  <option>Barba Terapia com Toalha [30 min]</option>
                  <option>Cabelo + Visagismo [50 min]</option>
                </select>
              </div>

              {/* Live Only Toggle */}
              <button
                type="button"
                onClick={() => setLiveOnly((v) => !v)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                  liveOnly
                    ? 'bg-primary text-white border-primary'
                    : 'bg-surface-container-low text-on-surface border-outline'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${liveOnly ? 'bg-live animate-pulse' : 'bg-slate-400'}`}
                />
                <span>{liveOnly ? 'Livre agora (< 60 min)' : 'Todos os horários'}</span>
              </button>

              {/* Quick Filter Pills */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setFilterRating((v) => !v)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    filterRating
                      ? 'bg-primary text-white border-primary'
                      : 'bg-surface-paper text-on-surface-variant border-outline hover:bg-surface-container-low'
                  }`}
                >
                  ★ 4.95+
                </button>
                <button
                  type="button"
                  onClick={() => setFilterLate((v) => !v)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    filterLate
                      ? 'bg-primary text-white border-primary'
                      : 'bg-surface-paper text-on-surface-variant border-outline hover:bg-surface-container-low'
                  }`}
                >
                  Até 22h
                </button>
                <button
                  type="button"
                  onClick={() => setFilterPix((v) => !v)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    filterPix
                      ? 'bg-primary text-white border-primary'
                      : 'bg-surface-paper text-on-surface-variant border-outline hover:bg-surface-container-low'
                  }`}
                >
                  Pix 1-Click
                </button>
              </div>
            </div>

            {/* Sort & Count */}
            <div className="flex items-center gap-3 text-xs">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'slot' | 'distance' | 'rating')}
                className="px-3 py-2 rounded-xl bg-surface-container-low border border-outline font-medium text-on-surface focus:outline-none cursor-pointer"
              >
                <option value="slot">Ordenar: Próximo horário</option>
                <option value="distance">Ordenar: Mais próximo</option>
                <option value="rating">Ordenar: Melhor avaliação</option>
              </select>

              <span className="text-on-surface-variant font-medium hidden sm:inline">
                {filteredShops.length} espaços • {totalOpenBenches} cadeiras livres
              </span>
            </div>
          </div>
        </section>

        {/* Split-Screen Workspace */}
        <section className="w-full max-w-[1520px] mx-auto px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1">
          {/* LEFT: Barbershops Feed */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {filteredShops.map((shop, index) => {
              const isSelected = shop.id === activeShop.id;
              return (
                <motion.article
                  layout
                  key={shop.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.24) }}
                  onClick={() => setSelectedShopId(shop.id)}
                  className={`bg-surface-paper rounded-2xl p-6 border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-accent shadow-[0_8px_28px_-4px_rgba(217,78,31,0.12)]'
                      : 'border-outline shadow-[0_4px_20px_-2px_rgba(25,31,40,0.04)] hover:border-primary/40'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs">
                    <div className="flex items-center gap-2 text-on-surface-variant">
                      <span className="font-medium text-on-surface">{shop.neighborhood}</span>
                      <span>•</span>
                      <span>{shop.distanceLabel}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface-container-low text-on-surface font-medium">
                        <Star className="w-3.5 h-3.5 text-accent fill-accent" />
                        {shop.rating} ({shop.reviewsCount})
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          shop.isLastSpot
                            ? 'bg-accent/10 text-accent'
                            : 'bg-live/10 text-live'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            shop.isLastSpot ? 'bg-accent' : 'bg-live'
                          }`}
                        />
                        {shop.availableBenches}/{shop.totalBenches}{' '}
                        {shop.isLastSpot ? 'Última vaga' : 'livres agora'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-baseline justify-between gap-4 mb-1.5">
                    <h2 className="font-headline font-semibold text-xl text-primary">{shop.name}</h2>
                    <span className="text-xs font-medium text-on-surface-variant shrink-0">
                      ~{shop.estimatedCheckinMin} min até lá
                    </span>
                  </div>

                  <p className="text-sm text-on-surface-variant mb-4 leading-relaxed">
                    {shop.address}
                  </p>

                  {/* Pricing Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3 rounded-xl bg-surface-container-low mb-4 text-xs">
                    {shop.prices.map((p) => (
                      <div key={p.label} className="flex flex-col">
                        <span className="text-[11px] text-on-surface-variant font-medium">
                          {p.label}
                        </span>
                        <span className="font-semibold text-on-surface mt-0.5">
                          {p.price}{' '}
                          <span className="font-normal text-on-surface-variant">{p.duration}</span>
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Slots */}
                  <div className="mb-4">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-on-surface-variant mb-2">
                      <Clock className="w-3.5 h-3.5 text-accent" />
                      <span>Horários disponíveis hoje</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {shop.slots.map((slot) => (
                        <button
                          key={slot.time}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleQuickSlotCheckout(shop, slot.time);
                          }}
                          className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                            slot.variant === 'primary' || slot.variant === 'last'
                              ? 'bg-accent text-white hover:opacity-90'
                              : 'bg-surface-container-low text-on-surface hover:bg-primary hover:text-white'
                          }`}
                        >
                          {slot.time}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="pt-3 border-t border-outline flex items-center justify-between gap-2 text-xs">
                    <span className="text-on-surface-variant">{shop.footerNote}</span>
                    <Link
                      to={`/barbearia/${shop.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="font-medium text-primary hover:text-accent transition-colors inline-flex items-center gap-1"
                    >
                      <span>Ver profissionais e grade</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </motion.article>
              );
            })}
          </div>

          {/* RIGHT: Interactive Google-Maps-Style Frame */}
          <div className="lg:col-span-5 lg:sticky lg:top-20 h-[540px] lg:h-[calc(100vh-140px)]">
            <div className="relative w-full h-full rounded-2xl bg-surface-paper p-2 border border-outline shadow-[0_8px_28px_-4px_rgba(25,31,40,0.06)] overflow-hidden">
              <div className="relative w-full h-full rounded-xl bg-surface-container overflow-hidden">
                <div
                  className="absolute inset-0 w-full h-full transition-transform duration-300"
                  style={{ transform: `scale(${mapZoom})` }}
                >
                  <div
                    className="absolute inset-0 w-full h-full bg-cover bg-center opacity-40"
                    style={{ backgroundImage: `url('${MAP_BACKGROUND_URL}')` }}
                  />
                  <svg
                    className="w-full h-full opacity-70"
                    preserveAspectRatio="xMidYMid slice"
                    viewBox="0 0 800 900"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path d="M 120 720 L 380 430 L 680 180" fill="none" stroke="white" strokeWidth="10" />
                    <path d="M 280 880 L 460 410 L 610 80" fill="none" stroke="white" strokeWidth="8" />
                    <path d="M 330 700 L 420 450 L 510 250" fill="none" stroke="white" strokeWidth="6" />
                    <path d="M 430 220 L 760 350" fill="none" stroke="white" strokeWidth="6" />
                    <path d="M 220 280 L 340 180 L 420 120" fill="none" stroke="white" strokeWidth="5" />
                    <path d="M 290 680 L 560 760" fill="none" stroke="white" strokeWidth="6" />

                    {/* User Location */}
                    <g transform="translate(360, 460)">
                      <circle cx="0" cy="0" fill="#191F28" fillOpacity="0.12" r="24" />
                      <circle cx="0" cy="0" fill="#191F28" r="7" stroke="#FFFFFF" strokeWidth="2.5" />
                    </g>
                  </svg>

                  {/* Map Pins */}
                  {filteredShops.map((shop) => {
                    const isActive = shop.id === activeShop.id;
                    const leftPct = `${Math.round((shop.mapCoords.x / 800) * 100)}%`;
                    const topPct = `${Math.round((shop.mapCoords.y / 900) * 100)}%`;

                    return (
                      <button
                        key={shop.id}
                        type="button"
                        onClick={() => setSelectedShopId(shop.id)}
                        style={{ left: leftPct, top: topPct }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                          isActive
                            ? 'z-20 bg-accent text-white shadow-md scale-105'
                            : 'z-10 bg-surface-paper text-on-surface border border-outline shadow-sm hover:bg-primary hover:text-white'
                        }`}
                      >
                        {isActive && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                        <span>
                          {shop.name.split(' ')[0]} • {shop.slots[0]?.time}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Top-left floating pill */}
                <div className="absolute top-4 left-4 z-20 inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-surface-paper/95 backdrop-blur-md border border-outline shadow-sm">
                  <span className="w-2 h-2 rounded-full bg-live animate-pulse" />
                  <span className="text-xs font-medium text-on-surface">
                    Mapa ao vivo • Raio {radiusKm} km
                  </span>
                </div>

                {/* Bottom-left Preview Card */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeShop.id}
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.2 }}
                    className="absolute bottom-4 left-4 z-20 w-[280px] sm:w-[320px] bg-surface-paper/95 backdrop-blur-md border border-outline rounded-xl p-3.5 shadow-lg"
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div>
                        <div className="font-headline font-semibold text-sm text-primary">
                          {activeShop.name}
                        </div>
                        <div className="text-xs text-on-surface-variant">
                          {activeShop.featuredBarber} • {activeShop.featuredSpecialty}
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-0.5 text-xs font-medium text-on-surface">
                        <Star className="w-3.5 h-3.5 text-accent fill-accent" />
                        {activeShop.rating}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-2.5 mt-2 border-t border-outline">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-live">
                        <span className="w-1.5 h-1.5 rounded-full bg-live" />
                        Livre às {activeShop.slots[0]?.time}
                      </span>
                      <Link
                        to={`/barbearia/${activeShop.id}`}
                        className="px-3 py-1.5 rounded-lg bg-accent text-white text-xs font-medium hover:opacity-90 transition-opacity inline-flex items-center gap-1"
                      >
                        <span>Reservar</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </motion.div>
                </AnimatePresence>

                {/* Zoom Controls */}
                <div className="absolute bottom-4 right-4 z-20 flex flex-col bg-surface-paper/95 backdrop-blur-md border border-outline rounded-lg shadow-sm overflow-hidden divide-y divide-outline">
                  <button
                    type="button"
                    aria-label="Aumentar zoom"
                    onClick={() => setMapZoom((z) => Math.min(1.3, Number((z + 0.1).toFixed(2))))}
                    className="w-9 h-9 flex items-center justify-center text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Diminuir zoom"
                    onClick={() => setMapZoom((z) => Math.max(0.9, Number((z - 0.1).toFixed(2))))}
                    className="w-9 h-9 flex items-center justify-center text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
