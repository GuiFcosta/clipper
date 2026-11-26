import { Calendar, Hourglass, Map, MapPin, RefreshCw, Scissors, Star, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { InternalNavbar } from '../components/layout/InternalNavbar';
import { useAuth } from '../contexts/AuthContext';
import { tokenStorage } from '../lib/api';
import {
  cancelAppointmentOnApi,
  fetchMyAppointmentsOnApi,
  fetchMyCustomerStatsOnApi,
  fetchMyQuickRebookOnApi,
  getInitials,
  resolveNumericShopId,
} from '../lib/clipperApi';
import { getTodayDateParam } from '../lib/landingApi';
import type {
  AppointmentDto,
  AppointmentStatusValue,
  CustomerStatsDto,
  QuickRebookItemDto,
} from '../types/barbershop';
import type { CheckoutBookingState } from '../types/booking';

interface PastAppointment {
  id: string;
  numericId?: number;
  dateTime: string;
  shopId: string;
  numericShopId?: number;
  shopName: string;
  barberId?: number;
  barberName: string;
  serviceId?: number;
  services: string;
  durationMin: number;
  price: number;
  paymentMethod: string;
  statusLabel: string;
  recent90Days: boolean;
}

interface ActivePassModel {
  numericId?: number;
  bookingCode: string;
  statusText: string;
  dateHeaderLabel: string;
  timeOnly: string;
  endTimeOnly: string;
  shopId: string;
  shopName: string;
  shopAddress: string;
  benchLabel: string;
  barberName: string;
  barberInitials: string;
  servicesLabel: string;
  price: number;
  paymentNote: string;
}

const DEFAULT_ACTIVE_PASS: ActivePassModel = {
  bookingCode: '#CLP-8942',
  statusText: 'Confirmado para hoje às 15:15',
  dateHeaderLabel: 'Hoje, 19 Nov',
  timeOnly: '15:15',
  endTimeOnly: '16:05',
  shopId: 'grid-lab-01',
  shopName: 'The Mayfair Atelier',
  shopAddress: 'Rua dos Pinheiros, 842 — Jardins, São Paulo - SP',
  benchLabel: 'Bancada #01',
  barberName: 'Mestre Diego R.',
  barberInitials: 'DR',
  servicesLabel: 'Corte Clássico / Fade + Barboterapia & Toalha Quente',
  price: 140,
  paymentNote: 'na barbearia',
};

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
    statusLabel: 'Concluído',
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
    statusLabel: 'Concluído',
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
    statusLabel: 'Concluído',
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
    statusLabel: 'Concluído',
    recent90Days: false,
  },
];

function isUpcomingStatus(status: AppointmentStatusValue): boolean {
  return (
    status === 0 ||
    status === 1 ||
    status === 4 ||
    status === 'Pending' ||
    status === 'Confirmed' ||
    status === 'InChair'
  );
}

function isCancelledStatus(status: AppointmentStatusValue): boolean {
  return status === 3 || status === 'Cancelled';
}

function formatPaymentLabel(raw: string | undefined): string {
  const lower = (raw ?? '').toLowerCase();
  if (lower.includes('pix')) return 'Pix';
  if (lower.includes('card') || lower.includes('cart')) return 'Cartão';
  if (lower.includes('cash') || lower.includes('dinheiro')) return 'Dinheiro';
  return 'Na barbearia';
}

function formatSavedTime(minutes: number): string {
  if (minutes <= 0) return '5h 40m';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function MyAppointmentsPage() {
  const { user, isB2BUser, logout } = useAuth();
  const navigate = useNavigate();

  const [historyFilter, setHistoryFilter] = useState<'all' | '90d'>('all');
  const [activeCancelled, setActiveCancelled] = useState(false);
  const [isSyncing, setIsSyncing] = useState(() => Boolean(tokenStorage.getToken()));

  const [apiAppointments, setApiAppointments] = useState<AppointmentDto[] | null>(null);
  const [apiStats, setApiStats] = useState<CustomerStatsDto | null>(null);
  const [apiQuickRebook, setApiQuickRebook] = useState<QuickRebookItemDto[] | null>(null);

  useEffect(() => {
    if (!tokenStorage.getToken()) return;
    let cancelled = false;

    Promise.allSettled([
      fetchMyAppointmentsOnApi(),
      fetchMyCustomerStatsOnApi(),
      fetchMyQuickRebookOnApi(),
    ])
      .then(([apptsRes, statsRes, rebookRes]) => {
        if (cancelled) return;
        if (apptsRes.status === 'fulfilled' && apptsRes.value.length > 0) {
          setApiAppointments(apptsRes.value);
        }
        if (statsRes.status === 'fulfilled') {
          setApiStats(statsRes.value);
        }
        if (rebookRes.status === 'fulfilled' && rebookRes.value.length > 0) {
          setApiQuickRebook(rebookRes.value);
        }
      })
      .finally(() => {
        if (!cancelled) setIsSyncing(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const activePass = useMemo<ActivePassModel>(() => {
    if (!apiAppointments || apiAppointments.length === 0) {
      return DEFAULT_ACTIVE_PASS;
    }
    const upcoming = apiAppointments.find((a) => isUpcomingStatus(a.status));
    if (!upcoming) {
      return DEFAULT_ACTIVE_PASS;
    }

    const [datePart, timePart] = (upcoming.startTime || '').split(' ');
    const timeOnly = timePart || '15:15';
    const endDate = upcoming.endTime ? new Date(upcoming.endTime) : null;
    const endTimeOnly =
      endDate && !Number.isNaN(endDate.getTime())
        ? `${String(endDate.getHours()).padStart(2, '0')}:${String(endDate.getMinutes()).padStart(2, '0')}`
        : timeOnly;

    const barberName = upcoming.barberName || 'Mestre Diego R.';
    const servicesLabel =
      upcoming.serviceName ||
      (upcoming.services?.length
        ? upcoming.services.map((s) => s.serviceName).join(' + ')
        : 'Corte & Acabamento');

    return {
      numericId: upcoming.id,
      bookingCode: upcoming.bookingCode || `#CLP-${1000 + upcoming.id}`,
      statusText: `Confirmado para ${datePart || 'hoje'} às ${timeOnly}`,
      dateHeaderLabel: datePart || 'Hoje',
      timeOnly,
      endTimeOnly,
      shopId: String(upcoming.barberShopId || 'grid-lab-01'),
      shopName: upcoming.barberShopName || 'The Mayfair Atelier',
      shopAddress: 'São Paulo - SP',
      benchLabel: upcoming.barberBench || 'Bancada #01',
      barberName,
      barberInitials: getInitials(barberName),
      servicesLabel,
      price: upcoming.finalPrice || upcoming.servicePrice || 140,
      paymentNote: formatPaymentLabel(upcoming.paymentMethod).toLowerCase(),
    };
  }, [apiAppointments]);

  const pastList = useMemo<PastAppointment[]>(() => {
    if (!apiAppointments || apiAppointments.length === 0) {
      return PAST_APPOINTMENTS;
    }

    const refMs = Date.parse(`${getTodayDateParam()}T23:59:59`);
    const ninetyDaysMs = 90 * 24 * 60 * 60 * 1000;

    return apiAppointments.map((a) => {
      const parsedMs = Date.parse(a.startTime.replace(' ', 'T'));
      const recent90Days =
        Number.isNaN(parsedMs) || Number.isNaN(refMs) ? true : refMs - parsedMs <= ninetyDaysMs;
      const cancelled = isCancelledStatus(a.status);
      return {
        id: String(a.id),
        numericId: a.id,
        dateTime: a.startTime.replace(' ', ' • '),
        shopId: String(a.barberShopId),
        numericShopId: a.barberShopId,
        shopName: a.barberShopName || 'Barbearia Clipper',
        barberId: a.barberId,
        barberName: a.barberName || 'Profissional Clipper',
        serviceId: a.serviceId,
        services:
          a.serviceName ||
          (a.services?.length
            ? a.services.map((s) => s.serviceName).join(' + ')
            : 'Corte & Barba'),
        durationMin: a.serviceDuration || 45,
        price: a.finalPrice || a.servicePrice || 90,
        paymentMethod: formatPaymentLabel(a.paymentMethod),
        statusLabel: cancelled ? 'Cancelado' : 'Concluído',
        recent90Days,
      };
    });
  }, [apiAppointments]);

  const filteredHistory =
    historyFilter === '90d'
      ? pastList.filter((item) => item.recent90Days)
      : pastList;

  async function handleCancelActivePass() {
    setActiveCancelled(true);
    if (activePass.numericId && tokenStorage.getToken()) {
      try {
        await cancelAppointmentOnApi(activePass.numericId);
      } catch {
        // Keep optimistic UI state
      }
    }
  }

  function handleQuickRebook(
    shopId: string,
    shopName: string,
    barberName: string,
    slotTime: string,
    price: number,
    serviceName: string,
    extra?: { barberId?: number; serviceId?: number; durationMin?: number; dateIso?: string },
  ) {
    const durationMin = extra?.durationMin ?? 50;
    const numericShopId = resolveNumericShopId(shopId) ?? 1;
    const state: CheckoutBookingState = {
      shopId,
      numericShopId,
      shopName,
      shopAddress: 'Pinheiros, São Paulo - SP',
      barberId: extra?.barberId ?? 1,
      barberName,
      barberInitials: getInitials(barberName),
      barberBench: 'Bancada #01',
      barberRating: '4.9',
      barberCutsCount: 240,
      dateLabel: slotTime,
      dateIso: extra?.dateIso ?? getTodayDateParam(),
      startTime: slotTime.split(' ').pop() ?? '10:30',
      endTime: '11:20',
      totalDuration: durationMin,
      totalPrice: price,
      services: [
        {
          id: String(extra?.serviceId ?? 'rebook'),
          numericId: extra?.serviceId ?? 1,
          name: serviceName,
          durationMin,
          price,
        },
      ],
    };
    navigate('/checkout', { state });
  }

  const completedCutsCount = apiStats?.completedAppointmentsCount ?? 14;
  const avgFreqDays = apiStats?.averageFrequencyDays || 21;
  const savedTimeDisplay = apiStats
    ? formatSavedTime(apiStats.estimatedTimeSavedMinutes)
    : '5h 40m';

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      <InternalNavbar activeTab="agendamentos" />

      <main className="w-full pt-16 flex-1">
        <div className="w-full px-6 lg:px-10 py-8 flex flex-col gap-8 max-w-7xl mx-auto">
          {/* Header Card */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-paper border border-outline rounded-2xl p-6 shadow-[0_4px_20px_-2px_rgba(25,31,40,0.04)]">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-accent uppercase tracking-wider">
                  Área do cliente
                </span>
                {isSyncing && <RefreshCw className="w-3.5 h-3.5 text-accent animate-spin" />}
              </div>
              <h1 className="font-headline font-semibold text-2xl text-primary">
                Meus Agendamentos • {user?.fullName ?? 'Guilherme B.'}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {isB2BUser && (
                <Link
                  to="/b2b"
                  className="px-4 py-2 rounded-xl bg-surface-container-low border border-outline hover:bg-surface-container text-xs font-medium text-on-surface transition-colors"
                >
                  Ir para Painel B2B
                </Link>
              )}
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
                {activeCancelled ? 'Sem reserva ativa' : `${activePass.dateHeaderLabel} • ${activePass.timeOnly}`}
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
              <div className="font-headline font-semibold text-2xl text-primary">
                {completedCutsCount} cortes
              </div>
              <div className="text-xs text-on-surface-variant mt-2">
                Frequência média a cada {avgFreqDays} dias
              </div>
            </div>

            <div className="bg-surface-paper border border-outline rounded-2xl p-6 shadow-[0_4px_20px_-2px_rgba(25,31,40,0.04)]">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-on-surface-variant">
                  Tempo economizado
                </span>
                <Hourglass className="w-4 h-4 text-live" />
              </div>
              <div className="font-headline font-semibold text-2xl text-primary">
                {savedTimeDisplay}
              </div>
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
                    Passe Digital {activePass.bookingCode}
                  </span>
                  <span className="text-white/30">|</span>
                  <span className="flex items-center gap-1.5 text-slate-200">
                    <span className="w-2 h-2 rounded-full bg-live animate-pulse" />
                    {activePass.statusText}
                  </span>
                </div>
                <span className="text-slate-300">{activePass.dateHeaderLabel}</span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12">
                <div className="lg:col-span-8 p-6 lg:p-8 flex flex-col justify-between gap-6 lg:border-r border-outline">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div>
                      <span className="text-xs font-medium text-on-surface-variant">Estúdio</span>
                      <h2 className="font-headline font-semibold text-2xl text-primary mt-0.5">
                        {activePass.shopName}
                      </h2>
                      <div className="flex items-center gap-1.5 text-on-surface-variant text-xs mt-1.5">
                        <MapPin className="w-4 h-4 text-accent shrink-0" />
                        <span>{activePass.shopAddress}</span>
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-live/10 text-live text-xs font-medium self-start">
                      ● {activePass.benchLabel}
                    </span>
                  </div>

                  <div className="bg-surface-container-low rounded-xl p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-outline">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary text-white font-headline font-semibold text-sm flex items-center justify-center">
                          {activePass.barberInitials}
                        </div>
                        <div>
                          <div className="text-[11px] text-on-surface-variant">Barbeiro</div>
                          <div className="font-headline font-semibold text-sm text-primary">
                            {activePass.barberName}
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
                          {activePass.servicesLabel}
                        </span>
                      </div>
                      <div>
                        <span className="text-on-surface-variant block mb-1">Horário e valor</span>
                        <span className="font-medium text-primary">
                          {activePass.timeOnly} – {activePass.endTimeOnly} • R$ {activePass.price},00 ({activePass.paymentNote})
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
                      to={`/barbearia/${activePass.shopId}`}
                      className="px-4 py-2.5 rounded-xl bg-surface-container-low border border-outline text-on-surface text-xs font-medium hover:bg-surface-container transition-colors inline-flex items-center gap-2"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>Reagendar</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => void handleCancelActivePass()}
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
                    <div className="font-mono text-lg font-semibold text-primary">
                      {activePass.bookingCode}
                    </div>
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

            {apiQuickRebook && apiQuickRebook.length > 0 ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {apiQuickRebook.slice(0, 2).map((item) => {
                  const slots =
                    item.nextAvailableSlots.length > 0
                      ? item.nextAvailableSlots.slice(0, 3)
                      : ['10:30', '15:00', '17:30'];

                  return (
                    <div
                      key={`${item.barberShopId}-${item.barberId}-${item.serviceId}`}
                      className="bg-surface-paper border border-outline rounded-2xl p-6 shadow-[0_4px_20px_-2px_rgba(25,31,40,0.04)] flex flex-col justify-between gap-5"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <span className="text-xs font-medium text-accent">
                              {item.barberShopNeighborhood || 'São Paulo'}
                            </span>
                            <h4 className="font-headline font-semibold text-lg text-primary">
                              {item.barberShopName}
                            </h4>
                            <p className="text-xs text-on-surface-variant mt-0.5">
                              {item.barberName} ({item.serviceName})
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-on-surface">
                            <Star className="w-3.5 h-3.5 text-accent fill-accent" />
                            4.9
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {slots.map((slot) => (
                            <button
                              key={slot}
                              type="button"
                              onClick={() =>
                                handleQuickRebook(
                                  String(item.barberShopId),
                                  item.barberShopName,
                                  item.barberName,
                                  slot,
                                  item.servicePrice,
                                  item.serviceName,
                                  {
                                    barberId: item.barberId,
                                    serviceId: item.serviceId,
                                    durationMin: item.serviceDuration,
                                    dateIso: item.nextAvailableDate,
                                  },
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
                        <span className="text-xs text-on-surface-variant">
                          Último: {item.serviceName}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleQuickRebook(
                              String(item.barberShopId),
                              item.barberShopName,
                              item.barberName,
                              slots[0],
                              item.servicePrice,
                              item.serviceName,
                              {
                                barberId: item.barberId,
                                serviceId: item.serviceId,
                                durationMin: item.serviceDuration,
                                dateIso: item.nextAvailableDate,
                              },
                            )
                          }
                          className="px-4 py-2 rounded-xl bg-accent text-white text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer"
                        >
                          Repetir corte (R$ {item.servicePrice})
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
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
            )}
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
                  Todos ({pastList.length})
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
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-medium ${
                            row.statusLabel === 'Cancelado'
                              ? 'bg-accent/10 text-accent'
                              : 'bg-live/10 text-live'
                          }`}
                        >
                          {row.statusLabel}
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
                              {
                                barberId: row.barberId,
                                serviceId: row.serviceId,
                                durationMin: row.durationMin,
                              },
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
