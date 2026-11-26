import { ArrowRight, Clock, Crosshair, RefreshCw, Scissors, Star } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { InternalNavbar } from '../components/layout/InternalNavbar';
import {
  ClipperInteractiveMap,
  type InteractiveMapPin,
} from '../components/map/ClipperInteractiveMap';
import { RADAR_BARBERSHOPS } from '../data/mockRadarData';
import {
  fetchRadarBarbershops,
  getInitials,
  resolveNumericShopId,
  type RadarBarbershopWithApi,
} from '../lib/clipperApi';
import {
  calculateHaversineDistanceKm,
  DEFAULT_PORTUGAL_CENTER,
  resolveFallbackPortugalCoords,
  type GeoCoordinate,
} from '../lib/geocoding';
import { getTodayDateParam } from '../lib/landingApi';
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

  const [apiShops, setApiShops] = useState<RadarBarbershopWithApi[] | null>(null);
  const [apiTotalBenches, setApiTotalBenches] = useState<number | null>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(true);

  const [selectedShopId, setSelectedShopId] = useState<string>('grid-lab-01');
  const [userLocation, setUserLocation] = useState<GeoCoordinate>(DEFAULT_PORTUGAL_CENTER);
  const [userLocationLabel, setUserLocationLabel] = useState<string>('Lisboa, Portugal');

  const handleRequestGeolocation = useCallback(() => {
    if (!('geolocation' in navigator)) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setUserLocationLabel('A sua localização atual');
      },
      () => {
        // Keep default Lisbon center if permission is denied
      },
      { enableHighAccuracy: true, timeout: 6000 },
    );
  }, []);

  useEffect(() => {
    let cancelled = false;

    fetchRadarBarbershops({
      radiusKm,
      service: selectedService,
      liveOnly,
      minRating: filterRating ? 4.9 : undefined,
      openLate: filterLate ? true : undefined,
      acceptsPix: filterPix ? true : undefined,
      sortBy,
    })
      .then((res) => {
        if (cancelled) return;
        if (res.shops.length > 0) {
          setApiShops(res.shops);
          setApiTotalBenches(res.totalAvailableBenchesNow);
        } else {
          setApiShops(null);
          setApiTotalBenches(null);
        }
      })
      .catch(() => {
        if (cancelled) return;
        setApiShops(null);
        setApiTotalBenches(null);
      })
      .finally(() => {
        if (!cancelled) setIsSyncing(false);
      });

    return () => {
      cancelled = true;
    };
  }, [radiusKm, selectedService, liveOnly, filterRating, filterLate, filterPix, sortBy]);

  const filteredShops = useMemo<RadarBarbershopWithApi[]>(() => {
    const rawSource: RadarBarbershopWithApi[] =
      apiShops && apiShops.length > 0 ? apiShops : RADAR_BARBERSHOPS;

    const source = rawSource.map((shop, idx) => {
      const fallback = resolveFallbackPortugalCoords(
        shop.rawAddress || shop.address,
        shop.neighborhood,
        idx,
      );
      const lat = shop.latitude ?? fallback.lat;
      const lng = shop.longitude ?? fallback.lng;
      const distanceKm = calculateHaversineDistanceKm(
        userLocation.lat,
        userLocation.lng,
        lat,
        lng,
      );
      const distanceLabel =
        distanceKm < 1
          ? `${Math.round(distanceKm * 1000)}m de si`
          : `${distanceKm.toFixed(1)}km de si`;

      return {
        ...shop,
        latitude: lat,
        longitude: lng,
        distanceKm,
        distanceLabel,
      };
    });

    const list = source.filter((shop) => {
      if (shop.distanceKm > radiusKm) return false;
      if (filterRating && shop.rating < 4.9) return false;
      if (filterLate && !shop.openLate) return false;
      if (filterPix && !shop.acceptsPix1Click) return false;
      return true;
    });

    const targetList = list.length > 0 ? list : source;

    return [...targetList].sort((a, b) => {
      if (sortBy === 'distance') return a.distanceKm - b.distanceKm;
      if (sortBy === 'rating') return b.rating - a.rating;
      return a.estimatedCheckinMin - b.estimatedCheckinMin;
    });
  }, [apiShops, radiusKm, filterRating, filterLate, filterPix, sortBy, userLocation]);

  const activeShop: RadarBarbershopWithApi =
    filteredShops.find((s) => s.id === selectedShopId) ??
    filteredShops[0] ??
    RADAR_BARBERSHOPS[0];

  const mapPins = useMemo<InteractiveMapPin[]>(
    () =>
      filteredShops.map((shop, idx) => {
        const fallback = resolveFallbackPortugalCoords(
          shop.rawAddress || shop.address,
          shop.neighborhood,
          idx,
        );
        return {
          id: shop.id,
          name: shop.name,
          shortLabel: shop.name.split(' ').slice(0, 2).join(' '),
          address: shop.rawAddress || shop.address,
          neighborhood: shop.neighborhood,
          lat: shop.latitude ?? fallback.lat,
          lng: shop.longitude ?? fallback.lng,
          nextSlot: shop.slots[0]?.time,
          isLastSpot: shop.isLastSpot,
        };
      }),
    [filteredShops],
  );

  const totalOpenBenches =
    apiTotalBenches ?? filteredShops.reduce((acc, s) => acc + s.availableBenches, 0);

  function handleQuickSlotCheckout(shop: RadarBarbershopWithApi, time: string) {
    const duration = shop.primaryServiceDuration ?? 45;
    const price = shop.primaryServicePrice ?? 135;
    const numericShopId = shop.numericShopId ?? resolveNumericShopId(shop.id) ?? 1;

    const state: CheckoutBookingState = {
      shopId: shop.id,
      numericShopId,
      shopName: shop.name,
      shopAddress: shop.rawAddress || `${shop.neighborhood}, ${shop.city || 'Lisboa'}`,
      barberId: shop.primaryBarberId ?? 1,
      barberName: shop.featuredBarber,
      barberInitials: shop.barberInitials?.[0] ?? getInitials(shop.featuredBarber),
      barberBench: 'Bancada #01',
      barberRating: String(shop.rating),
      barberCutsCount: Number(shop.reviewsCount.replace('.', '')) || 120,
      dateLabel: 'Hoje',
      dateIso: getTodayDateParam(),
      startTime: time,
      endTime: time,
      totalDuration: duration,
      totalPrice: price,
      services: [
        {
          id: String(shop.primaryServiceId ?? 'corte-barba'),
          numericId: shop.primaryServiceId ?? 1,
          name: selectedService,
          durationMin: duration,
          price,
        },
      ],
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
                <button
                  type="button"
                  onClick={handleRequestGeolocation}
                  title="Detetar a minha localização em Portugal"
                  className="inline-flex items-center gap-1.5 text-on-surface hover:text-accent transition-colors cursor-pointer"
                >
                  <Crosshair className="w-4 h-4 text-accent shrink-0" />
                  <span className="font-medium">{userLocationLabel}</span>
                </button>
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
              {isSyncing && (
                <RefreshCw className="w-3.5 h-3.5 text-accent animate-spin shrink-0" />
              )}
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

          {/* RIGHT: Interactive Leaflet Map Frame */}
          <div className="lg:col-span-5 lg:sticky lg:top-20 h-[540px] lg:h-[calc(100vh-140px)]">
            <div className="relative w-full h-full rounded-2xl bg-surface-paper p-2 border border-outline shadow-[0_8px_28px_-4px_rgba(25,31,40,0.06)] overflow-hidden">
              <div className="relative w-full h-full rounded-xl bg-surface-container overflow-hidden">
                <ClipperInteractiveMap
                  pins={mapPins}
                  selectedPinId={activeShop.id}
                  onSelectPin={setSelectedShopId}
                  userLocation={userLocation}
                  onLocateUser={handleRequestGeolocation}
                  radiusKm={radiusKm}
                  defaultZoom={14}
                />

                {/* Top-left floating pill */}
                <div className="absolute top-4 left-4 z-[500] inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-surface-paper/95 backdrop-blur-md border border-outline shadow-sm">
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
                    className="absolute bottom-4 left-4 z-[500] w-[280px] sm:w-[320px] bg-surface-paper/95 backdrop-blur-md border border-outline rounded-xl p-3.5 shadow-lg"
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="min-w-0">
                        <div className="font-headline font-semibold text-sm text-primary truncate">
                          {activeShop.name}
                        </div>
                        <div className="text-[11px] text-on-surface-variant truncate">
                          {activeShop.rawAddress || activeShop.address}
                        </div>
                        <div className="text-xs text-on-surface-variant truncate mt-0.5">
                          {activeShop.featuredBarber} • {activeShop.featuredSpecialty}
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-0.5 text-xs font-medium text-on-surface shrink-0">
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
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
