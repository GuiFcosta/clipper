import { ArrowRight, Star } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SHOWCASE_BARBERSHOPS, type StyleCategory } from '../../data/mockLandingData';
import type { CheckoutBookingState } from '../../types/booking';

interface LiveAvailabilitySectionProps {
  activeCategory: StyleCategory;
}

export function LiveAvailabilitySection({ activeCategory }: LiveAvailabilitySectionProps) {
  const navigate = useNavigate();
  const [selectedSlots, setSelectedSlots] = useState<Record<string, string>>({});

  const visibleShops =
    activeCategory === 'todos'
      ? SHOWCASE_BARBERSHOPS
      : SHOWCASE_BARBERSHOPS.filter((shop) => shop.category === activeCategory);

  function handleSlotClick(shopId: string, time: string) {
    setSelectedSlots((prev) => ({ ...prev, [shopId]: time }));
  }

  function handleReserve(shop: (typeof SHOWCASE_BARBERSHOPS)[number]) {
    const chosen = selectedSlots[shop.id];
    if (!chosen) {
      navigate(`/barbearia/${shop.id}`);
      return;
    }

    const priceNum = Number(shop.startingPrice.replace(/\D/g, '')) || 90;
    const state: CheckoutBookingState = {
      shopId: shop.id,
      shopName: shop.name,
      shopAddress: `${shop.neighborhood}, São Paulo - SP`,
      barberName: 'Mestre Diego R.',
      barberInitials: 'DR',
      barberBench: 'Bancada #01',
      barberRating: shop.rating,
      barberCutsCount: Number(shop.reviewsCount),
      dateLabel: 'Hoje',
      startTime: chosen,
      endTime: chosen,
      totalDuration: 45,
      totalPrice: priceNum,
      services: [{ id: 'corte', name: 'Corte Clássico / Fade', durationMin: 45, price: priceNum }],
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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {visibleShops.map((shop) => {
          const chosenSlot = selectedSlots[shop.id];
          return (
            <article
              key={shop.id}
              className="bg-surface-paper border border-outline rounded-2xl overflow-hidden shadow-[0_4px_20px_-2px_rgba(25,31,40,0.05)] hover:shadow-[0_12px_32px_-4px_rgba(25,31,40,0.08)] transition-shadow flex flex-col"
            >
              <Link to={`/barbearia/${shop.id}`} className="relative aspect-[16/10] w-full overflow-hidden block">
                <img
                  src={shop.imageUrl}
                  alt={shop.name}
                  loading="lazy"
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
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
                      <span className="text-xs text-on-surface-variant">
                        {shop.neighborhood} • {shop.distanceLabel}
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
                    {shop.slots.map((time) => {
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
                    })}
                  </div>
                </div>

                <div className="pt-3 border-t border-outline/60 flex items-center justify-between">
                  <span className="text-xs font-medium text-on-surface-variant">
                    A partir de <strong className="text-on-surface font-semibold">{shop.startingPrice}</strong>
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
            </article>
          );
        })}
      </div>

      <div className="mt-10 text-center">
        <Link
          to="/radar"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-on-surface-variant hover:text-primary transition-colors"
        >
          <span>Explorar mais de 60 barbearias credenciadas no Radar</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </section>
  );
}
