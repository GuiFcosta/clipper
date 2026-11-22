import { Calendar, Hourglass, Map, MapPin, RefreshCw, Scissors, Star, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { InternalNavbar } from '../components/layout/InternalNavbar';
import { useAuth } from '../contexts/AuthContext';
import type { CheckoutBookingState } from '../types/booking';

interface PastAppointment {
  id: string;
  dateTime: string;
  shopId: string;
  shopName: string;
  barberName: string;
  services: string;
  durationMin: number;
  price: number;
  paymentMethod: string;
  recent90Days: boolean;
}

const PAST_APPOINTMENTS: PastAppointment[] = [
  {
    id: 'hist-1',
    dateTime: '28 Out 2026 • 15:30',
    shopId: 'grid-lab-01',
    shopName: 'The Mayfair Atelier',
    barberName: 'Mestre Diego R.',
    services: 'Corte + Barba (50m)',
    durationMin: 50,
    price: 140,
    paymentMethod: 'Pix',
    recent90Days: true,
  },
  {
    id: 'hist-2',
    dateTime: '05 Out 2026 • 18:00',
    shopId: 'kinetic-cuts',
    shopName: 'Maré & Vinil Studio',
    barberName: 'Lucas Prado',
    services: 'Corte Clássico (30m)',
    durationMin: 30,
    price: 80,
    paymentMethod: 'Cartão',
    recent90Days: true,
  },
  {
    id: 'hist-3',
    dateTime: '14 Set 2026 • 11:15',
    shopId: 'vertice-studio',
    shopName: 'Vértice Studio',
    barberName: 'Alex Silva',
    services: 'Barboterapia & Hidratação (25m)',
    durationMin: 25,
    price: 60,
    paymentMethod: 'Pix',
    recent90Days: true,
  },
  {
    id: 'hist-4',
    dateTime: '22 Ago 2026 • 16:30',
    shopId: 'mono-grooming',
    shopName: 'Mono Barber Lab',
    barberName: 'Mestre Diego R.',
    services: 'Combo Executivo Completo (60m)',
    durationMin: 60,
    price: 150,
    paymentMethod: 'Pix',
    recent90Days: false,
  },
];

export function MyAppointmentsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [historyFilter, setHistoryFilter] = useState<'all' | '90d'>('all');
  const [activeCancelled, setActiveCancelled] = useState(false);

  const filteredHistory =
    historyFilter === '90d'
      ? PAST_APPOINTMENTS.filter((item) => item.recent90Days)
      : PAST_APPOINTMENTS;

  function handleQuickRebook(
    shopId: string,
    shopName: string,
    barberName: string,
    slotTime: string,
    price: number,
    serviceName: string,
  ) {
    const state: CheckoutBookingState = {
      shopId,
      shopName,
      shopAddress: 'Pinheiros, São Paulo - SP',
      barberName,
      barberInitials: barberName
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase(),
      barberBench: 'Bancada #01',
      barberRating: '4.9',
      barberCutsCount: 240,
      dateLabel: slotTime,
      startTime: slotTime.split(' ').pop() ?? '10:30',
      endTime: '11:20',
      totalDuration: 50,
      totalPrice: price,
      services: [{ id: 'rebook', name: serviceName, durationMin: 50, price }],
    };
    navigate('/checkout', { state });
  }

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      <InternalNavbar activeTab="agendamentos" />

      <main className="w-full pt-16 flex-1">
        <div className="w-full px-6 lg:px-10 py-8 flex flex-col gap-8 max-w-7xl mx-auto">
          {/* Header Card */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-paper border border-outline rounded-2xl p-6 shadow-[0_4px_20px_-2px_rgba(25,31,40,0.04)]">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-accent uppercase tracking-wider">
                Área do cliente
              </span>
              <h1 className="font-headline font-semibold text-2xl text-primary">
                Meus Agendamentos • {user?.fullName ?? 'Guilherme B.'}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/b2b"
                className="px-4 py-2 rounded-xl bg-surface-container-low border border-outline hover:bg-surface-container text-xs font-medium text-on-surface transition-colors"
              >
                Ir para Painel B2B
              </Link>
              <button
                type="button"
                onClick={() => void logout()}
                className="px-4 py-2 rounded-xl bg-primary text-white hover:bg-primary/90 text-xs font-medium transition-colors cursor-pointer"
              >
                Sair
              </button>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-surface-paper border border-outline rounded-2xl p-6 shadow-[0_4px_20px_-2px_rgba(25,31,40,0.04)]">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-on-surface-variant">
                  Próximo atendimento
                </span>
                <Calendar className="w-4 h-4 text-accent" />
              </div>
              <div className="font-headline font-semibold text-2xl text-primary">
                {activeCancelled ? 'Sem reserva ativa' : 'Hoje • 15:15'}
              </div>
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-live mt-2">
                <span className="w-1.5 h-1.5 rounded-full bg-live" />
                <span>{activeCancelled ? 'Cancelado' : 'Confirmado • Sem espera'}</span>
              </div>
            </div>

            <div className="bg-surface-paper border border-outline rounded-2xl p-6 shadow-[0_4px_20px_-2px_rgba(25,31,40,0.04)]">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-on-surface-variant">
                  Atendimentos concluídos
                </span>
                <Scissors className="w-4 h-4 text-on-surface-variant" />
              </div>
              <div className="font-headline font-semibold text-2xl text-primary">14 cortes</div>
              <div className="text-xs text-on-surface-variant mt-2">
                Frequência média a cada 21 dias
              </div>
            </div>

            <div className="bg-surface-paper border border-outline rounded-2xl p-6 shadow-[0_4px_20px_-2px_rgba(25,31,40,0.04)]">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-on-surface-variant">
                  Tempo economizado
                </span>
                <Hourglass className="w-4 h-4 text-live" />
              </div>
              <div className="font-headline font-semibold text-2xl text-primary">5h 40m</div>
              <div className="text-xs text-on-surface-variant mt-2">
                100% dos atendimentos no horário
              </div>
            </div>
          </div>

          {/* Active Pass */}
          {!activeCancelled && (
            <div className="bg-surface-paper border border-outline rounded-2xl shadow-[0_8px_28px_-4px_rgba(25,31,40,0.06)] overflow-hidden">
              <div className="bg-primary text-white px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  <span className="font-mono font-semibold text-accent">
                    Passe Digital #CLP-8942
                  </span>
                  <span className="text-white/30">|</span>
                  <span className="flex items-center gap-1.5 text-slate-200">
                    <span className="w-2 h-2 rounded-full bg-live animate-pulse" />
                    Confirmado para hoje às 15:15
                  </span>
                </div>
                <span className="text-slate-300">Hoje, 19 Nov</span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12">
                <div className="lg:col-span-8 p-6 lg:p-8 flex flex-col justify-between gap-6 lg:border-r border-outline">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div>
                      <span className="text-xs font-medium text-on-surface-variant">Estúdio</span>
                      <h2 className="font-headline font-semibold text-2xl text-primary mt-0.5">
                        The Mayfair Atelier
                      </h2>
                      <div className="flex items-center gap-1.5 text-on-surface-variant text-xs mt-1.5">
                        <MapPin className="w-4 h-4 text-accent shrink-0" />
                        <span>Rua dos Pinheiros, 842 — Jardins, São Paulo - SP</span>
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-live/10 text-live text-xs font-medium self-start">
                      ● Bancada #01
                    </span>
                  </div>

                  <div className="bg-surface-container-low rounded-xl p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-outline">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary text-white font-headline font-semibold text-sm flex items-center justify-center">
                          DR
                        </div>
                        <div>
                          <div className="text-[11px] text-on-surface-variant">Barbeiro</div>
                          <div className="font-headline font-semibold text-sm text-primary">
                            Mestre Diego R.
                          </div>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-on-surface">
                        <Star className="w-3.5 h-3.5 text-accent fill-accent" />
                        4.9 (240 cortes)
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div>
                        <span className="text-on-surface-variant block mb-1">Serviços</span>
                        <span className="font-medium text-primary">
                          Corte Clássico / Fade + Barboterapia &amp; Toalha Quente
                        </span>
                      </div>
                      <div>
                        <span className="text-on-surface-variant block mb-1">Horário e valor</span>
                        <span className="font-medium text-primary">
                          15:15 – 16:05 • R$ 140,00 (na barbearia)
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      to="/radar"
                      className="px-4 py-2.5 rounded-xl bg-surface-paper border border-outline text-on-surface text-xs font-medium hover:bg-surface-container-low transition-colors inline-flex items-center gap-2"
                    >
                      <Map className="w-4 h-4 text-accent" />
                      <span>Ver no mapa</span>
                    </Link>
                    <Link
                      to="/barbearia/grid-lab-01"
                      className="px-4 py-2.5 rounded-xl bg-surface-container-low border border-outline text-on-surface text-xs font-medium hover:bg-surface-container transition-colors inline-flex items-center gap-2"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>Reagendar</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => setActiveCancelled(true)}
                      className="px-3 py-2.5 text-on-surface-variant hover:text-accent text-xs font-medium transition-colors inline-flex items-center gap-1.5 ml-auto cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                      <span>Cancelar reserva</span>
                    </button>
                  </div>
                </div>

                {/* QR Check-in */}
                <div className="lg:col-span-4 p-6 lg:p-8 bg-surface-container-low flex flex-col items-center justify-center gap-4 text-center">
                  <div className="text-xs font-medium text-on-surface-variant">
                    Check-in na recepção
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-outline shadow-xs">
                    <svg className="w-36 h-36 text-primary" fill="currentColor" viewBox="0 0 160 160">
                      <rect height="35" width="35" x="10" y="10" />
                      <rect fill="#FFFFFF" height="25" width="25" x="15" y="15" />
                      <rect height="15" width="15" x="20" y="20" />
                      <rect height="35" width="35" x="115" y="10" />
                      <rect fill="#FFFFFF" height="25" width="25" x="120" y="15" />
                      <rect height="15" width="15" x="125" y="20" />
                      <rect height="35" width="35" x="10" y="115" />
                      <rect fill="#FFFFFF" height="25" width="25" x="15" y="120" />
                      <rect height="15" width="15" x="20" y="125" />
                      <rect height="8" width="8" x="55" y="15" />
                      <rect height="8" width="12" x="70" y="15" />
                      <rect height="10" width="10" x="55" y="55" />
                      <rect height="8" width="12" x="75" y="55" />
                      <rect height="8" width="15" x="65" y="75" />
                      <rect height="12" width="8" x="85" y="75" />
                      <rect height="8" width="12" x="55" y="95" />
                      <rect height="10" width="10" x="115" y="120" />
                    </svg>
                  </div>

                  <div>
                    <div className="font-mono text-lg font-semibold text-primary">#CLP-8942</div>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      Apresente este código ao chegar
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Quick Re-book */}
          <div className="space-y-4">
            <h3 className="font-headline font-semibold text-xl text-primary">
              Agendar novamente em 1 clique
            </h3>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-surface-paper border border-outline rounded-2xl p-6 shadow-[0_4px_20px_-2px_rgba(25,31,40,0.04)] flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="text-xs font-medium text-accent">Jardins</span>
                      <h4 className="font-headline font-semibold text-lg text-primary">
                        The Mayfair Atelier
                      </h4>
                      <p className="text-xs text-on-surface-variant mt-0.5">
                        Mestre Diego R. (Fade &amp; Visagismo)
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-on-surface">
                      <Star className="w-3.5 h-3.5 text-accent fill-accent" />
                      4.9
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {['Amanhã 10:30', 'Sex 16:00', 'Sáb 11:30'].map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() =>
                          handleQuickRebook(
                            'grid-lab-01',
                            'The Mayfair Atelier',
                            'Mestre Diego R.',
                            slot,
                            140,
                            'Fade + Barba',
                          )
                        }
                        className="px-3 py-1.5 rounded-lg bg-surface-container-low hover:bg-primary hover:text-white text-xs font-medium text-on-surface transition-colors cursor-pointer"
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-outline flex items-center justify-between gap-4">
                  <span className="text-xs text-on-surface-variant">Último: Fade + Barba</span>
                  <button
                    type="button"
                    onClick={() =>
                      handleQuickRebook(
                        'grid-lab-01',
                        'The Mayfair Atelier',
                        'Mestre Diego R.',
                        'Amanhã 10:30',
                        140,
                        'Fade + Barba',
                      )
                    }
                    className="px-4 py-2 rounded-xl bg-accent text-white text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    Repetir corte (R$ 140)
                  </button>
                </div>
              </div>

              <div className="bg-surface-paper border border-outline rounded-2xl p-6 shadow-[0_4px_20px_-2px_rgba(25,31,40,0.04)] flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="text-xs font-medium text-on-surface-variant">
                        Vila Madalena
                      </span>
                      <h4 className="font-headline font-semibold text-lg text-primary">
                        Maré &amp; Vinil Studio
                      </h4>
                      <p className="text-xs text-on-surface-variant mt-0.5">
                        Lucas &quot;Navalha&quot; Prado (Mullet &amp; Freestyle)
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-on-surface">
                      <Star className="w-3.5 h-3.5 text-accent fill-accent" />
                      4.8
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {['Hoje 18:15', 'Amanhã 14:00', 'Sáb 15:00'].map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() =>
                          handleQuickRebook(
                            'kinetic-cuts',
                            'Maré & Vinil Studio',
                            'Lucas Prado',
                            slot,
                            80,
                            'Corte Clássico',
                          )
                        }
                        className="px-3 py-1.5 rounded-lg bg-surface-container-low hover:bg-primary hover:text-white text-xs font-medium text-on-surface transition-colors cursor-pointer"
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-outline flex items-center justify-between gap-4">
                  <span className="text-xs text-on-surface-variant">Último: Corte Clássico</span>
                  <Link
                    to="/barbearia/kinetic-cuts"
                    className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-medium hover:bg-primary/90 transition-colors"
                  >
                    Ver todos os horários
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* History Table */}
          <div className="bg-surface-paper border border-outline rounded-2xl shadow-[0_4px_20px_-2px_rgba(25,31,40,0.04)] p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h3 className="font-headline font-semibold text-xl text-primary">
                Histórico de atendimentos
              </h3>

              <div className="flex items-center gap-2 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setHistoryFilter('all')}
                  className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    historyFilter === 'all'
                      ? 'bg-primary text-white'
                      : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  Todos ({PAST_APPOINTMENTS.length})
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryFilter('90d')}
                  className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    historyFilter === '90d'
                      ? 'bg-primary text-white'
                      : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  Últimos 90 dias
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-outline text-on-surface-variant">
                    <th className="py-3 px-4 font-medium">Data e hora</th>
                    <th className="py-3 px-4 font-medium">Estúdio e barbeiro</th>
                    <th className="py-3 px-4 font-medium">Serviços</th>
                    <th className="py-3 px-4 font-medium">Valor</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 text-right font-medium">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {filteredHistory.map((row) => (
                    <tr key={row.id} className="hover:bg-surface-container-low/50 transition-colors">
                      <td className="py-4 px-4 font-medium text-on-surface whitespace-nowrap">
                        {row.dateTime}
                      </td>
                      <td className="py-4 px-4">
                        <div className="font-medium text-primary">{row.shopName}</div>
                        <div className="text-on-surface-variant">{row.barberName}</div>
                      </td>
                      <td className="py-4 px-4 text-on-surface">{row.services}</td>
                      <td className="py-4 px-4 font-medium text-on-surface whitespace-nowrap">
                        R$ {row.price},00 ({row.paymentMethod})
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-live/10 text-live font-medium">
                          Concluído
                        </span>
                      </td>
                      <td className="py-4 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            handleQuickRebook(
                              row.shopId,
                              row.shopName,
                              row.barberName,
                              'Amanhã 10:30',
                              row.price,
                              row.services,
                            )
                          }
                          className="px-3 py-1.5 rounded-lg bg-surface-container-low hover:bg-primary hover:text-white text-on-surface font-medium transition-colors cursor-pointer"
                        >
                          Repetir
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
