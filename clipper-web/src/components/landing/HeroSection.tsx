import { ArrowRight, MapPin, Minus, Plus, Scissors, Star } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  HERO_FILTER_PILLS,
  HERO_MAP_PINS,
  MAP_BACKGROUND_URL,
  type StyleCategory,
} from '../../data/mockLandingData';

interface HeroSectionProps {
  activeCategory: StyleCategory;
  onCategoryChange: (cat: StyleCategory) => void;
}

export function HeroSection({ activeCategory, onCategoryChange }: HeroSectionProps) {
  const [locationQuery, setLocationQuery] = useState('');
  const [serviceQuery, setServiceQuery] = useState('');
  const [activePinId, setActivePinId] = useState<string>('dom-pedro');
  const [zoom, setZoom] = useState<number>(1);

  const selectedPin = HERO_MAP_PINS.find((p) => p.id === activePinId) ?? HERO_MAP_PINS[0];

  function handleSearchScroll() {
    const target = document.getElementById('barbearias');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  }

  return (
    <section className="w-full max-w-7xl mx-auto px-6 lg:px-12 pt-10 pb-16 lg:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        {/* Left Column (50%) */}
        <div className="lg:col-span-6 flex flex-col gap-6">
          {/* Pre-tag pill */}
          <div className="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-surface-paper border border-outline shadow-xs">
            <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
            <span className="text-xs font-medium text-on-surface-variant">
              Agendamento em tempo real • São Paulo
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
          <div className="w-full bg-surface-paper rounded-2xl p-2 border border-outline shadow-[0_4px_20px_-2px_rgba(25,31,40,0.06)] flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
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
                  onChange={(e) => setLocationQuery(e.target.value)}
                  placeholder="Pinheiros, Jardins..."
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
                  onChange={(e) => setServiceQuery(e.target.value)}
                  placeholder="Corte + Barba"
                  className="w-full bg-transparent text-sm text-on-surface placeholder:text-slate-400 focus:outline-none truncate"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleSearchScroll}
              className="px-6 py-3.5 rounded-xl bg-accent text-on-accent text-sm font-medium hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer"
            >
              <span>Buscar</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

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
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <span className="w-1.5 h-1.5 rounded-full bg-accent inline-block" />
              <span className="text-xs text-on-surface-variant">
                184 cadeiras livres hoje em São Paulo
              </span>
            </div>
          </div>
        </div>

        {/* Right Column (50%) - LIVE GOOGLE MAPS FRAME */}
        <div className="lg:col-span-6 w-full">
          <div className="relative w-full h-[460px] lg:h-[520px] rounded-2xl bg-surface-paper p-2 border border-outline shadow-[0_12px_36px_-8px_rgba(25,31,40,0.08)] overflow-hidden">
            <div className="relative w-full h-full rounded-xl bg-surface-container overflow-hidden">
              {/* Map Background + Architectural Street Grid */}
              <div
                className="absolute inset-0 w-full h-full transition-transform duration-300"
                style={{ transform: `scale(${zoom})` }}
              >
                <div
                  className="absolute inset-0 w-full h-full bg-cover bg-center opacity-40"
                  style={{ backgroundImage: `url('${MAP_BACKGROUND_URL}')` }}
                />
                <svg
                  className="absolute inset-0 w-full h-full pointer-events-none opacity-65"
                  fill="none"
                  viewBox="0 0 600 520"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path d="M-20 140 L620 180" stroke="white" strokeWidth="8" />
                  <path d="M-20 310 L620 260" stroke="white" strokeWidth="10" />
                  <path d="M180 -20 L240 540" stroke="white" strokeWidth="12" />
                  <path d="M410 -20 L380 540" stroke="white" strokeWidth="7" />
                  <path d="M80 40 L520 440" stroke="white" strokeDasharray="6 6" strokeWidth="4" />
                  <rect fill="#E2E8F0" fillOpacity="0.6" height="55" rx="8" width="90" x="260" y="60" />
                  <rect fill="#E2E8F0" fillOpacity="0.6" height="75" rx="12" width="110" x="70" y="340" />
                </svg>

                {/* Street Labels */}
                <span className="absolute top-[25%] left-[12%] text-[11px] font-semibold text-on-surface-variant/70 uppercase tracking-widest pointer-events-none">
                  Vila Madalena
                </span>
                <span className="absolute top-[46%] left-[44%] text-[11px] font-semibold text-on-surface-variant/70 uppercase tracking-widest pointer-events-none">
                  Av. Faria Lima
                </span>
                <span className="absolute top-[65%] left-[62%] text-[11px] font-semibold text-on-surface-variant/70 uppercase tracking-widest pointer-events-none">
                  Jardins
                </span>
                <span className="absolute top-[33%] left-[16%] text-[11px] text-on-surface-variant/60 pointer-events-none">
                  Rua dos Pinheiros
                </span>

                {/* Interactive Map Pins */}
                {HERO_MAP_PINS.map((pin) => {
                  const isActive = pin.id === selectedPin.id;
                  return (
                    <button
                      key={pin.id}
                      type="button"
                      onClick={() => setActivePinId(pin.id)}
                      className={`absolute ${pin.posClass} -translate-x-1/2 -translate-y-1/2 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                        isActive
                          ? 'z-20 bg-accent text-on-accent shadow-md scale-105'
                          : 'z-10 bg-surface-paper text-on-surface shadow-sm hover:bg-primary hover:text-white border border-outline'
                      }`}
                    >
                      {isActive && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      <span>{pin.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Top-left floating map pill */}
              <Link
                to="/radar"
                className="absolute top-4 left-4 z-20 inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-surface-paper/95 backdrop-blur-md border border-outline shadow-sm hover:border-primary/40 transition-colors"
              >
                <span className="w-2 h-2 rounded-full bg-accent" />
                <span className="text-xs font-medium text-on-surface">
                  Mapa em Tempo Real • 12 barbearias próximas
                </span>
              </Link>

              {/* Bottom-left floating Map Preview Card */}
              <div className="absolute bottom-4 left-4 z-20 w-[280px] sm:w-[320px] bg-surface-paper/95 backdrop-blur-md border border-outline rounded-xl p-3 shadow-lg flex items-center gap-3">
                <img
                  src={selectedPin.imageUrl}
                  alt={selectedPin.fullName}
                  className="w-16 h-16 rounded-lg object-cover shrink-0"
                />
                <div className="flex flex-col min-w-0 flex-1 gap-0.5">
                  <span className="text-sm font-medium text-on-surface truncate">
                    {selectedPin.fullName}
                  </span>
                  <div className="flex items-center gap-1.5 text-xs text-on-surface-variant">
                    <span>{selectedPin.neighborhood}</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-0.5 text-on-surface font-medium">
                      <Star className="w-3.5 h-3.5 text-accent fill-accent" />
                      {selectedPin.rating}
                    </span>
                  </div>
                  <Link
                    to={`/barbearia/${selectedPin.shopId}`}
                    className="text-xs font-medium text-primary hover:text-accent transition-colors inline-flex items-center gap-1 mt-0.5"
                  >
                    <span>Ver horários</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              {/* Bottom-right subtle zoom buttons */}
              <div className="absolute bottom-4 right-4 z-20 flex flex-col bg-surface-paper/95 backdrop-blur-md border border-outline rounded-lg shadow-sm overflow-hidden divide-y divide-outline">
                <button
                  type="button"
                  aria-label="Aumentar zoom"
                  onClick={() => setZoom((z) => Math.min(1.3, Number((z + 0.1).toFixed(2))))}
                  className="w-9 h-9 flex items-center justify-center text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Diminuir zoom"
                  onClick={() => setZoom((z) => Math.max(0.9, Number((z - 0.1).toFixed(2))))}
                  className="w-9 h-9 flex items-center justify-center text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
