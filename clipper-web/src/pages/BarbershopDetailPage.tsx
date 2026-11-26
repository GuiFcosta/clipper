import { ArrowRight, Check, MapPin, RefreshCw, ShieldCheck, Star, Timer, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { InternalNavbar } from '../components/layout/InternalNavbar';
import { BarbershopImage } from '../components/common/BarbershopImage';
import { getBarbershopById, type TimeSlotOption } from '../data/mockBarbershopDetail';
import {
  fetchBarberSlotsForDate,
  fetchBarbershopDetailById,
  holdSlotOnApi,
  resolveNumericShopId,
  type BarbershopDetailWithApi,
} from '../lib/clipperApi';
import type { CheckoutBookingState } from '../types/booking';

function addMinutes(timeStr: string, minutesToAdd: number): string {
  const [hStr, mStr] = timeStr.split(':');
  const total = Number(hStr) * 60 + Number(mStr) + minutesToAdd;
  const hh = String(Math.floor(total / 60) % 24).padStart(2, '0');
  const mm = String(total % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function BarbershopDetailPage() {
  const { id } = useParams<{ id: string }>();
  const fallbackShop = useMemo<BarbershopDetailWithApi>(() => getBarbershopById(id), [id]);
  const [loadedShop, setLoadedShop] = useState<{
    paramId: string | undefined;
    shop: BarbershopDetailWithApi;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetchBarbershopDetailById(id)
      .then((apiShop) => {
        if (!cancelled) {
          setLoadedShop({ paramId: id, shop: apiShop });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadedShop({ paramId: id, shop: getBarbershopById(id) });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  const isLoadingShop = loadedShop?.paramId !== id;
  const shop = !isLoadingShop && loadedShop ? loadedShop.shop : fallbackShop;

  return (
    <BarbershopDetailContent
      key={`${shop.id}-${shop.numericShopId ?? 'mock'}`}
      shop={shop}
      isLoadingShop={isLoadingShop}
    />
  );
}

function BarbershopDetailContent({
  shop,
  isLoadingShop,
}: {
  shop: BarbershopDetailWithApi;
  isLoadingShop: boolean;
}) {
  const navigate = useNavigate();
  const firstBarberId = shop.barbers[0].id;
  const firstAvailableSlot =
    shop.slotsByBarber[firstBarberId]?.find((s) => s.status !== 'occupied')?.time ?? '15:15';

  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>(() => {
    const defaults = shop.services.filter((s) => s.defaultSelected).map((s) => s.id);
    return defaults.length > 0 ? defaults : [shop.services[0]?.id].filter(Boolean);
  });
  const [selectedBarberId, setSelectedBarberId] = useState<string>(firstBarberId);
  const [selectedDateId, setSelectedDateId] = useState<string>(shop.dates[0].id);
  const [selectedSlotTime, setSelectedSlotTime] = useState<string>(firstAvailableSlot);
  const [dynamicSlots, setDynamicSlots] = useState<Record<string, TimeSlotOption[]>>(
    () => shop.slotsByBarber,
  );
  const [isHoldingSlot, setIsHoldingSlot] = useState<boolean>(false);
  const [lockSeconds, setLockSeconds] = useState<number>(292);
  const [showGalleryModal, setShowGalleryModal] = useState<boolean>(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLockSeconds((prev) => (prev > 0 ? prev - 1 : 292));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const selectedServices = shop.services.filter((s) => selectedServiceIds.includes(s.id));
  const totalDuration = selectedServices.reduce((acc, s) => acc + s.durationMin, 0);
  const totalPrice = selectedServices.reduce((acc, s) => acc + s.price, 0);

  const selectedBarber =
    shop.barbers.find((b) => b.id === selectedBarberId) ?? shop.barbers[0];
  const selectedDate = shop.dates.find((d) => d.id === selectedDateId) ?? shop.dates[0];
  const effectiveDuration = totalDuration > 0 ? totalDuration : 30;
  const selectedServicesKey = selectedServiceIds.join(',');

  // Refresh availability dynamically when date, barber, or services change on an API-backed shop
  useEffect(() => {
    const numericBarberId =
      shop.barberNumericIds?.[selectedBarber.id] ??
      (Number.isInteger(Number(selectedBarber.id)) ? Number(selectedBarber.id) : null);

    if (!numericBarberId) return;

    const numericServiceIds = selectedServicesKey
      .split(',')
      .filter(Boolean)
      .map(
        (sId) =>
          shop.serviceNumericIds?.[sId] ?? (Number.isInteger(Number(sId)) ? Number(sId) : null),
      )
      .filter((n): n is number => n !== null && n > 0);

    let cancelled = false;

    fetchBarberSlotsForDate({
      barberId: numericBarberId,
      dateIso: selectedDate.id,
      serviceIds: numericServiceIds.length > 0 ? numericServiceIds : undefined,
      durationMinutes: effectiveDuration,
    })
      .then((slots) => {
        if (cancelled || slots.length === 0) return;
        const key = `${selectedBarber.id}:${selectedDate.id}`;
        setDynamicSlots((prev) => ({
          ...prev,
          [selectedBarber.id]: slots,
          [key]: slots,
        }));
        setSelectedSlotTime((curr) =>
          slots.some((s) => s.time === curr && s.status !== 'occupied')
            ? curr
            : (slots.find((s) => s.status !== 'occupied')?.time ?? curr),
        );
      })
      .catch(() => {
        // Keep existing slots fallback
      });

    return () => {
      cancelled = true;
    };
  }, [
    shop.barberNumericIds,
    shop.serviceNumericIds,
    selectedBarber.id,
    selectedDate.id,
    effectiveDuration,
    selectedServicesKey,
  ]);

  const barberSlots =
    dynamicSlots[`${selectedBarber.id}:${selectedDate.id}`] ??
    dynamicSlots[selectedBarber.id] ??
    shop.slotsByBarber[selectedBarber.id] ??
    shop.slotsByBarber['diego-r'] ??
    [];

  const endTime = addMinutes(selectedSlotTime, effectiveDuration);

  const lockMin = String(Math.floor(lockSeconds / 60)).padStart(2, '0');
  const lockSec = String(lockSeconds % 60).padStart(2, '0');

  function toggleService(serviceId: string) {
    const clickedService = shop.services.find((s) => s.id === serviceId);
    if (!clickedService) return;

    setSelectedServiceIds((prev) => {
      if (prev.includes(serviceId)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== serviceId);
      }

      if (clickedService.includesServiceIds?.length) {
        const included = new Set(clickedService.includesServiceIds);
        return [...prev.filter((item) => !included.has(item)), serviceId];
      }

      const next = prev.filter((item) => {
        const existing = shop.services.find((s) => s.id === item);
        return !existing?.includesServiceIds?.includes(serviceId);
      });
      return [...next, serviceId];
    });
  }

  function handleSelectBarber(barberId: string) {
    setSelectedBarberId(barberId);
    const slots = dynamicSlots[barberId] ?? shop.slotsByBarber[barberId];
    const firstAvailable = slots?.find((s) => s.status !== 'occupied');
    if (firstAvailable) {
      setSelectedSlotTime(firstAvailable.time);
    }
  }

  async function handleProceedToCheckout() {
    if (isHoldingSlot) return;

    const numericShopId = shop.numericShopId ?? resolveNumericShopId(shop.id) ?? 1;
    const numericBarberId =
      shop.barberNumericIds?.[selectedBarber.id] ??
      (Number.isInteger(Number(selectedBarber.id)) ? Number(selectedBarber.id) : 1);

    const mappedServices = selectedServices.map((s, idx) => {
      const numId =
        shop.serviceNumericIds?.[s.id] ??
        (Number.isInteger(Number(s.id)) ? Number(s.id) : idx + 1);
      return {
        id: s.id,
        numericId: numId,
        name: s.name,
        durationMin: s.durationMin,
        price: s.price,
      };
    });

    const numericServiceIds = mappedServices
      .map((s) => s.numericId)
      .filter((n): n is number => typeof n === 'number' && n > 0);

    let holdToken: string | undefined;
    let holdRemainingSeconds: number | undefined;

    setIsHoldingSlot(true);
    try {
      const holdRes = await holdSlotOnApi({
        barberId: numericBarberId,
        barberShopId: numericShopId,
        date: selectedDate.id,
        startTime: selectedSlotTime,
        serviceId: numericServiceIds[0],
        serviceIds: numericServiceIds,
        durationMinutes: effectiveDuration,
        holdDurationSeconds: 300,
      });
      holdToken = holdRes.holdToken;
      holdRemainingSeconds = holdRes.remainingSeconds;
    } catch {
      // Proceed even if backend hold endpoint is offline
    } finally {
      setIsHoldingSlot(false);
    }

    const checkoutState: CheckoutBookingState = {
      shopId: shop.id,
      numericShopId,
      shopName: shop.name,
      shopAddress: shop.address,
      barberId: numericBarberId,
      barberName: selectedBarber.name,
      barberInitials: selectedBarber.initials,
      barberBench: selectedBarber.bench,
      barberRating: selectedBarber.rating,
      barberCutsCount: selectedBarber.cutsCount,
      dateLabel: selectedDate.label,
      dateIso: selectedDate.id,
      startTime: selectedSlotTime,
      endTime,
      totalDuration: effectiveDuration,
      totalPrice,
      holdToken,
      holdRemainingSeconds,
      services: mappedServices,
    };
    navigate('/checkout', { state: checkoutState });
  }

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      <InternalNavbar activeTab="barbearias" />

      <main className="w-full pt-16 flex-1 flex flex-col">
        {/* Breadcrumb */}
        <section className="w-full bg-surface-paper border-b border-outline">
          <div className="max-w-7xl mx-auto px-6 lg:px-10 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-on-surface-variant">
              <Link to="/radar" className="hover:text-on-surface transition-colors">
                Radar Ao Vivo
              </Link>
              <span>/</span>
              <span>{shop.cityLabel}</span>
              <span>/</span>
              <span className="font-medium text-on-surface">{shop.name}</span>
            </div>

            <div className="flex items-center gap-3">
              {isLoadingShop && (
                <RefreshCw className="w-3.5 h-3.5 text-accent animate-spin" />
              )}
              <span className="inline-flex items-center gap-1.5 text-live font-medium">
                <span className="w-2 h-2 rounded-full bg-live animate-pulse" />
                {shop.availableBenches} cadeiras livres agora
              </span>
            </div>
          </div>
        </section>

        {/* Hero Card */}
        <section className="w-full max-w-7xl mx-auto px-6 lg:px-10 pt-8">
          <div className="bg-surface-paper border border-outline rounded-2xl overflow-hidden shadow-[0_4px_20px_-2px_rgba(25,31,40,0.05)] grid grid-cols-1 lg:grid-cols-12">
            {/* Left Info */}
            <div className="lg:col-span-8 p-6 lg:p-8 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-live/10 text-live font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-live" />
                    Aberto até {shop.openUntil}
                  </span>
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-surface-container-low text-on-surface font-medium">
                    <Star className="w-3.5 h-3.5 text-accent fill-accent" />
                    {shop.rating} ({shop.reviewsCount} avaliações)
                  </span>
                  <span className="px-3 py-1 rounded-full bg-surface-container-low text-on-surface-variant font-medium">
                    {shop.distanceLabel}
                  </span>
                </div>

                <div>
                  <h1 className="font-headline font-semibold text-3xl sm:text-4xl text-primary tracking-tight">
                    {shop.name}
                  </h1>
                  <p className="text-sm text-on-surface-variant mt-2 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-accent shrink-0" />
                    <span>{shop.address}</span>
                  </p>
                </div>

                <p className="text-sm text-on-surface-variant max-w-2xl leading-relaxed">
                  {shop.description}
                </p>
              </div>

              <div className="pt-4 border-t border-outline flex flex-wrap gap-2">
                {shop.amenities.map((amenity) => (
                  <span
                    key={amenity}
                    className="px-3 py-1 rounded-lg bg-surface-container-low text-xs font-medium text-on-surface-variant"
                  >
                    {amenity.replace(/^\[|\]$/g, '')}
                  </span>
                ))}
              </div>
            </div>

            {/* Right Photo */}
            <div className="lg:col-span-4 relative min-h-[260px] lg:min-h-full overflow-hidden">
              <BarbershopImage
                src={shop.heroImageUrl}
                alt={shop.heroImageAlt}
                className="absolute inset-0 w-full h-full object-cover"
                iconClassName="w-12 h-12 text-on-surface-variant/60"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end justify-end p-4">
                <button
                  type="button"
                  onClick={() => setShowGalleryModal(true)}
                  className="bg-surface-paper/95 backdrop-blur-md text-on-surface hover:bg-white px-3.5 py-2 rounded-xl text-xs font-medium shadow-sm transition-colors cursor-pointer"
                >
                  Ver fotos do espaço
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Main 2-Column Booking Workspace */}
        <div className="w-full max-w-7xl mx-auto px-6 lg:px-10 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT COLUMN */}
            <div className="lg:col-span-8 space-y-10">
              {/* Step 1: Services */}
              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-semibold text-accent uppercase tracking-wider">
                      Passo 01
                    </span>
                    <h2 className="font-headline font-semibold text-xl text-primary">
                      Escolha os serviços
                    </h2>
                  </div>
                  <span className="text-xs text-on-surface-variant">
                    Cálculo automático de tempo e valor
                  </span>
                </div>

                <div className="space-y-3">
                  {shop.services.map((service) => {
                    const isSelected = selectedServiceIds.includes(service.id);
                    return (
                      <div
                        key={service.id}
                        onClick={() => toggleService(service.id)}
                        className={`rounded-2xl border p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-surface-paper border-primary shadow-[0_4px_20px_-2px_rgba(25,31,40,0.06)]'
                            : 'bg-surface-paper border-outline hover:border-primary/40'
                        }`}
                      >
                        <div className="flex items-start gap-4">
                          <div
                            className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                              isSelected
                                ? 'bg-primary border-primary text-white'
                                : 'bg-white border-outline-strong'
                            }`}
                          >
                            {isSelected && <Check className="w-3.5 h-3.5" />}
                          </div>

                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-headline font-semibold text-base text-primary">
                                {service.name}
                              </h3>
                              {service.badge && (
                                <span className="px-2 py-0.5 rounded-full bg-surface-container text-[11px] font-medium text-on-surface-variant">
                                  {service.badge}
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-on-surface-variant leading-relaxed">
                              {service.description}
                            </p>
                          </div>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-1 shrink-0 pl-9 sm:pl-0">
                          <span className="font-semibold text-base text-primary">
                            {formatBRL(service.price)}
                          </span>
                          <span className="text-xs text-on-surface-variant">
                            {service.durationMin} min
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Step 2: Barber */}
              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-semibold text-accent uppercase tracking-wider">
                      Passo 02
                    </span>
                    <h2 className="font-headline font-semibold text-xl text-primary">
                      Escolha o profissional
                    </h2>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {shop.barbers.map((barber) => {
                    const isSelected = barber.id === selectedBarber.id;
                    return (
                      <div
                        key={barber.id}
                        onClick={() => handleSelectBarber(barber.id)}
                        className={`rounded-2xl border p-5 space-y-3 transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-surface-paper border-primary shadow-[0_4px_20px_-2px_rgba(25,31,40,0.06)]'
                            : 'bg-surface-paper border-outline hover:border-primary/40'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h4 className="font-headline font-semibold text-base text-primary">
                              {barber.name}
                            </h4>
                            {barber.rating ? (
                              <span className="text-xs text-on-surface-variant inline-flex items-center gap-1 mt-0.5">
                                <Star className="w-3.5 h-3.5 text-accent fill-accent" />
                                {barber.rating} ({barber.cutsCount} cortes)
                              </span>
                            ) : (
                              <span className="text-xs text-accent font-medium">
                                {barber.tags[0]}
                              </span>
                            )}
                          </div>

                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center font-headline font-semibold text-sm ${
                              isSelected
                                ? 'bg-primary text-white'
                                : 'bg-surface-container-low text-primary'
                            }`}
                          >
                            {barber.initials}
                          </div>
                        </div>

                        {barber.description ? (
                          <p className="text-xs text-on-surface-variant leading-relaxed">
                            {barber.description}
                          </p>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {barber.tags.map((tag) => (
                              <span
                                key={tag}
                                className="px-2.5 py-0.5 rounded-md bg-surface-container-low text-xs text-on-surface-variant"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="pt-2 border-t border-outline flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-1.5 text-live font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-live" />
                            {barber.nextAvailable}
                          </span>
                          <span
                            className={`font-medium ${
                              isSelected ? 'text-primary' : 'text-on-surface-variant'
                            }`}
                          >
                            {isSelected ? 'Selecionado' : 'Selecionar'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Step 3: Time Slots */}
              <section id="grade-horarios" className="space-y-4">
                <div>
                  <span className="text-[11px] font-semibold text-accent uppercase tracking-wider">
                    Passo 03
                  </span>
                  <h2 className="font-headline font-semibold text-xl text-primary">
                    Horários disponíveis • {selectedBarber.name}
                  </h2>
                </div>

                <div className="bg-surface-paper border border-outline rounded-xl p-3.5 text-xs text-on-surface-variant flex items-center gap-2">
                  <Timer className="w-4 h-4 text-accent shrink-0" />
                  <span>
                    Duração estimada: <strong className="text-on-surface">{effectiveDuration} minutos</strong>{' '}
                    (inclui 5 min de higienização entre atendimentos)
                  </span>
                </div>

                {/* Date Strip */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {shop.dates.map((d) => {
                    const isActive = d.id === selectedDate.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setSelectedDateId(d.id)}
                        className={`relative overflow-hidden px-4 py-2 rounded-xl border text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                          isActive
                            ? 'text-white border-primary'
                            : 'bg-surface-paper text-on-surface-variant border-outline hover:bg-surface-container-low'
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="detail-date-pill"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-xl bg-primary"
                          />
                        )}
                        <span className="relative z-10">{d.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Slots Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {barberSlots.map((slot) => {
                    const slotEnd = addMinutes(slot.time, effectiveDuration);
                    const isSelected = slot.time === selectedSlotTime;

                    if (slot.status === 'occupied') {
                      return (
                        <div
                          key={slot.time}
                          className="rounded-xl bg-surface-container-low border border-dashed border-outline p-3.5 opacity-60 cursor-not-allowed"
                        >
                          <div className="font-headline font-semibold text-lg line-through text-slate-400">
                            {slot.time}
                          </div>
                          <div className="text-xs text-slate-400">Indisponível</div>
                        </div>
                      );
                    }

                    return (
                      <button
                        key={slot.time}
                        type="button"
                        onClick={() => setSelectedSlotTime(slot.time)}
                        className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-primary text-white border-primary shadow-md'
                            : 'bg-surface-paper text-on-surface border-outline hover:border-primary/40'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span
                            className={`font-medium ${
                              isSelected
                                ? 'text-slate-300'
                                : slot.status === 'last'
                                  ? 'text-accent'
                                  : 'text-live'
                            }`}
                          >
                            {isSelected
                              ? 'Selecionado'
                              : slot.status === 'last'
                                ? 'Última vaga'
                                : 'Disponível'}
                          </span>
                        </div>
                        <div className="font-headline font-semibold text-xl">{slot.time}</div>
                        <div
                          className={`text-xs mt-0.5 ${
                            isSelected ? 'text-slate-300' : 'text-on-surface-variant'
                          }`}
                        >
                          {slot.time} – {slotEnd}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* RIGHT COLUMN: Sticky Booking Summary */}
            <aside className="lg:col-span-4 lg:sticky lg:top-24">
              <div className="bg-surface-paper border border-outline rounded-2xl shadow-[0_8px_28px_-4px_rgba(25,31,40,0.06)] overflow-hidden">
                <div className="p-5 border-b border-outline flex items-center justify-between">
                  <div>
                    <div className="text-xs text-on-surface-variant">Resumo da reserva</div>
                    <div className="font-headline font-semibold text-lg text-primary">
                      {shop.name}
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-surface-container-low font-mono text-[11px] font-semibold text-accent">
                    {lockMin}:{lockSec}
                  </span>
                </div>

                <div className="p-5 space-y-4 text-xs">
                  <div className="space-y-2 pb-4 border-b border-outline">
                    <div className="flex justify-between">
                      <span className="text-on-surface-variant">Profissional</span>
                      <span className="font-medium text-on-surface">{selectedBarber.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-on-surface-variant">Data e horário</span>
                      <span className="font-medium text-on-surface">
                        {selectedDate.label} • {selectedSlotTime} – {endTime}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-on-surface-variant">Duração total</span>
                      <span className="font-medium text-on-surface">{effectiveDuration} min</span>
                    </div>
                  </div>

                  <div className="space-y-2 pb-4 border-b border-outline">
                    {selectedServices.map((srv) => (
                      <div key={srv.id} className="flex items-center justify-between">
                        <span className="text-on-surface-variant truncate max-w-[200px]">
                          {srv.name}
                        </span>
                        <span className="font-medium text-on-surface">{formatBRL(srv.price)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-baseline justify-between pt-1">
                    <span className="text-sm font-medium text-on-surface-variant">Total</span>
                    <span className="font-headline font-semibold text-3xl text-primary">
                      {formatBRL(totalPrice)}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={isHoldingSlot}
                    onClick={() => void handleProceedToCheckout()}
                    className="w-full py-3.5 px-4 rounded-xl bg-accent hover:opacity-90 disabled:opacity-60 text-white text-sm font-medium transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>
                      {isHoldingSlot ? 'Reservando horário...' : 'Continuar para confirmação'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <div className="p-3 rounded-xl bg-surface-container-low text-[11px] text-on-surface-variant flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-live shrink-0 mt-0.5" />
                    <span>Horário reservado diretamente na agenda do profissional, sem filas.</span>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>

      {/* Gallery Modal */}
      <AnimatePresence>
        {showGalleryModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setShowGalleryModal(false)}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-surface-paper border border-outline rounded-2xl shadow-xl max-w-2xl w-full p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <span className="font-headline font-semibold text-base text-primary">
                  {shop.name}
                </span>
                <button
                  type="button"
                  onClick={() => setShowGalleryModal(false)}
                  className="p-1.5 rounded-lg hover:bg-surface-container-low cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {shop.galleryImages && shop.galleryImages.length > 1 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[70vh] overflow-y-auto">
                  {shop.galleryImages.map((imgUrl, idx) => (
                    <BarbershopImage
                      key={`${imgUrl}-${idx}`}
                      src={imgUrl}
                      alt={`${shop.name} foto ${idx + 1}`}
                      className="w-full h-56 object-cover rounded-xl"
                      iconClassName="w-10 h-10 text-on-surface-variant/60"
                    />
                  ))}
                </div>
              ) : (
                <BarbershopImage
                  src={shop.heroImageUrl}
                  alt={shop.heroImageAlt}
                  className="w-full h-80 object-cover rounded-xl"
                  iconClassName="w-12 h-12 text-on-surface-variant/60"
                />
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
