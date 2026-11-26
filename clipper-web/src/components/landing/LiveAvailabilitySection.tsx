import { AlertCircle, ArrowRight, RefreshCw, Scissors, Star } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { StyleCategory } from '../../data/mockLandingData';
import type { LandingBarbershop } from '../../types/barbershop';
import type { CheckoutBookingState } from '../../types/booking';
import { BarbershopImage } from '../common/BarbershopImage';

interface LiveAvailabilitySectionProps {
  activeCategory: StyleCategory;
  shops: LandingBarbershop[];
  isLoading: boolean;
  error: string | null;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
  onRetry: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return 'CB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function addMinutesToTime(startTime: string, minutesToAdd: number): string {
  const [hoursStr, minutesStr] = startTime.split(':');
  const hours = Number(hoursStr);
  const minutes = Number(minutesStr);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return startTime;
  const totalMinutes = hours * 60 + minutes + minutesToAdd;
  const endHours = Math.floor(totalMinutes / 60) % 24;
  const endMinutes = totalMinutes % 60;
  return `${String(endHours).padStart(2, '0')}:${String(endMinutes).padStart(2, '0')}`;
}

export function LiveAvailabilitySection({
  activeCategory,
  shops,
  isLoading,
  error,
  hasActiveFilters,
  onClearFilters,
  onRetry,
}: LiveAvailabilitySectionProps) {
  const navigate = useNavigate();
  const [selectedSlots, setSelectedSlots] = useState<Record<number, string>>({});

  const visibleShops =
    activeCategory === 'todos'
      ? shops
      : shops.filter((shop) => shop.category === activeCategory);

  function handleSlotClick(shopId: number, time: string) {
    setSelectedSlots((prev) => ({ ...prev, [shopId]: time }));
  }

  function handleReserve(shop: LandingBarbershop) {
    const chosen = selectedSlots[shop.id];
    if (!chosen || !shop.primaryService || !shop.primaryBarber) {
      navigate(`/barbearia/${shop.id}`);
      return;
    }

    const duration = shop.primaryService.duration || 45;
    const price = shop.primaryService.price;

    const state: CheckoutBookingState = {
      shopId: String(shop.id),
      numericShopId: shop.id,
      shopName: shop.name,
      shopAddress: shop.address,
      barberId: shop.primaryBarber.id,
      barberName: shop.primaryBarber.name,
      barberInitials: getInitials(shop.primaryBarber.name),
      barberBench: shop.primaryBarber.bench || 'Bancada #01',
      barberRating:
        shop.primaryBarber.averageRating > 0
          ? shop.primaryBarber.averageRating.toFixed(1)
          : shop.rating,
      barberCutsCount:
        shop.primaryBarber.completedCutsCount ||
        shop.primaryBarber.totalReviews ||
        shop.reviewsCount,
      dateLabel: 'Hoje',
      startTime: chosen,
      endTime: addMinutesToTime(chosen, duration),
      totalDuration: duration,
      totalPrice: price,
      services: [
        {
          id: String(shop.primaryService.id),
          numericId: shop.primaryService.id,
          name: shop.primaryService.name,
          durationMin: duration,
          price,
        },
      ],
    };
    navigate('/checkout', { state });
  }

  return (
    <section id="barbearias" className="w-full max-w-7xl mx-auto px-6 lg:px-12 py-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-widest">
            Curadoria em São Paulo
          </span>
          <h2 className="font-headline font-semibold text-3xl text-primary tracking-tight">
            Cada espaço com sua assinatura
          </h2>
        </div>
        <p className="text-sm text-on-surface-variant max-w-md leading-relaxed">
          Estúdios selecionados pela técnica, atmosfera e pontualidade. Escolha o horário e
          confirme na hora.
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="bg-surface-paper border border-outline rounded-2xl overflow-hidden animate-pulse flex flex-col"
            >
              <div className="aspect-[16/10] w-full bg-surface-container" />
              <div className="p-6 flex flex-col gap-4">
                <div className="h-5 w-2/3 bg-surface-container rounded" />
                <div className="h-3 w-1/2 bg-surface-container rounded" />
                <div className="h-4 w-full bg-surface-container rounded" />
                <div className="flex gap-2 pt-2">
                  <div className="h-7 w-14 bg-surface-container rounded-lg" />
                  <div className="h-7 w-14 bg-surface-container rounded-lg" />
                  <div className="h-7 w-14 bg-surface-container rounded-lg" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="bg-surface-paper border border-outline rounded-2xl p-8 text-center flex flex-col items-center gap-3">
          <AlertCircle className="w-8 h-8 text-accent" />
          <p className="text-sm font-medium text-on-surface">
            Não foi possível conectar com a API de barbearias.
          </p>
          <p className="text-xs text-on-surface-variant max-w-md">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-medium hover:bg-primary/90 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Tentar novamente</span>
          </button>
        </div>
      ) : visibleShops.length === 0 ? (
        <div className="bg-surface-paper border border-outline rounded-2xl p-10 text-center flex flex-col items-center gap-3">
          <Scissors className="w-8 h-8 text-on-surface-variant" />
          <p className="text-sm font-medium text-on-surface">
            Nenhuma barbearia encontrada para os critérios selecionados.
          </p>
          <p className="text-xs text-on-surface-variant max-w-md">
            Tente outro bairro, nome ou serviço, ou explore todas as barbearias disponíveis.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="mt-2 px-4 py-2 rounded-lg bg-surface-container text-on-surface text-xs font-medium hover:bg-surface-container-high transition-colors cursor-pointer"
            >
              Limpar filtros
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {visibleShops.map((shop, idx) => {
            const chosenSlot = selectedSlots[shop.id];
            return (
              <motion.article
                layout
                key={shop.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.4, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                className="bg-surface-paper border border-outline rounded-2xl overflow-hidden shadow-[0_4px_20px_-2px_rgba(25,31,40,0.05)] hover:shadow-[0_12px_32px_-4px_rgba(25,31,40,0.08)] transition-shadow flex flex-col"
              >
                <Link
                  to={`/barbearia/${shop.id}`}
                  className="relative aspect-[16/10] w-full overflow-hidden block"
                >
                  <BarbershopImage
                    src={shop.imageUrl}
                    alt={shop.name}
                    loading="lazy"
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                    iconClassName="w-10 h-10 text-on-surface-variant/60"
                  />
                  <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-surface-paper/90 backdrop-blur-md text-[11px] font-semibold text-on-surface border border-outline/60">
                    {shop.styleTag}
                  </span>
                </Link>

                <div className="p-6 flex flex-col flex-1 justify-between gap-5">
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-col min-w-0">
                        <Link
                          to={`/barbearia/${shop.id}`}
                          className="font-headline font-semibold text-xl text-primary truncate hover:text-accent transition-colors"
                        >
                          {shop.name}
                        </Link>
                        <span className="text-xs text-on-surface-variant truncate">
                          {shop.address}
                        </span>
                      </div>

                      <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface-container-low shrink-0">
                        <Star className="w-3.5 h-3.5 text-accent fill-accent" />
                        <span className="text-xs font-medium text-on-surface">{shop.rating}</span>
                        <span className="text-xs text-on-surface-variant">({shop.reviewsCount})</span>
                      </div>
                    </div>

                    <p className="text-sm text-on-surface-variant line-clamp-1">{shop.bio}</p>

                    {/* Time Pills */}
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      {shop.slots.length > 0 ? (
                        shop.slots.map((time) => {
                          const isChosen = chosenSlot === time;
                          return (
                            <button
                              key={time}
                              type="button"
                              onClick={() => handleSlotClick(shop.id, time)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                                isChosen
                                  ? 'bg-primary text-on-primary'
                                  : 'bg-surface-container-low hover:bg-primary hover:text-on-primary text-on-surface'
                              }`}
                            >
                              {time}
                            </button>
                          );
                        })
                      ) : (
                        <span className="text-xs text-on-surface-variant">
                          Consulte horários disponíveis
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-outline/60 flex items-center justify-between">
                    <span className="text-xs font-medium text-on-surface-variant">
                      A partir de{' '}
                      <strong className="text-on-surface font-semibold">{shop.startingPrice}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleReserve(shop)}
                      className="text-sm font-medium text-primary hover:text-accent transition-colors inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>{chosenSlot ? `Reservar (${chosenSlot})` : 'Reservar cadeira'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      <div className="mt-10 text-center">
        <Link
          to="/radar"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-on-surface-variant hover:text-primary transition-colors"
        >
          <span>Explorar barbearias credenciadas no Radar</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </section>
  );
}
