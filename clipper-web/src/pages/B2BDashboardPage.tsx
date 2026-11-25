import { CheckCircle2, ChevronLeft, ChevronRight, LogOut, Plus, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

interface B2BReservation {
  id: string;
  code: string;
  bench: string;
  barberName: string;
  clientName: string;
  visitsLabel: string;
  timeRange: string;
  durationMin: number;
  services: string;
  price: number;
  paymentNote: string;
  clientNote?: string;
  status: 'in_chair' | 'confirmed' | 'completed';
}

interface B2BBarberConfig {
  id: string;
  bench: string;
  name: string;
  schedule: string;
  rating: string;
  commission: string;
  tags: string[];
  online: boolean;
}

interface B2BServiceConfig {
  id: string;
  name: string;
  duration: string;
  buffer: string;
  price: string;
  active: boolean;
}

interface B2BTimeBlock {
  id: string;
  target: string;
  windowLabel: string;
  reason: string;
  recurringLabel: string;
}

const INITIAL_RESERVATIONS: B2BReservation[] = [
  {
    id: 'res-1',
    code: '#CLP-8930',
    bench: 'Bancada #01',
    barberName: 'Mestre Diego R.',
    clientName: 'Rafael Mendes',
    visitsLabel: '6 visitas',
    timeRange: '14:30 – 15:05',
    durationMin: 35,
    services: 'Corte Fade (30m)',
    price: 85,
    paymentNote: 'Pago (Pix)',
    status: 'in_chair',
  },
  {
    id: 'res-2',
    code: '#CLP-8942',
    bench: 'Bancada #01',
    barberName: 'Mestre Diego R.',
    clientName: 'Guilherme B.',
    visitsLabel: '14 visitas • VIP',
    timeRange: '15:15 – 16:05',
    durationMin: 50,
    services: 'Corte Clássico + Barboterapia',
    price: 140,
    paymentNote: 'Na barbearia',
    clientNote: 'Degradê baixo na 0.5 mantendo volume natural em cima.',
    status: 'confirmed',
  },
  {
    id: 'res-3',
    code: '#CLP-8951',
    bench: 'Bancada #02',
    barberName: 'Lucas "Navalha"',
    clientName: 'Thiago Alves',
    visitsLabel: '3 visitas',
    timeRange: '15:45 – 16:20',
    durationMin: 35,
    services: 'Corte Freestyle + Linhas (35m)',
    price: 80,
    paymentNote: 'Na barbearia',
    status: 'confirmed',
  },
  {
    id: 'res-4',
    code: '#CLP-8948',
    bench: 'Bancada #03',
    barberName: 'Alex Silva',
    clientName: 'Pedro Henrique',
    visitsLabel: '9 visitas',
    timeRange: '14:45 – 15:30',
    durationMin: 45,
    services: 'Barboterapia Real & Vapor (45m)',
    price: 65,
    paymentNote: 'Pago (Pix)',
    status: 'in_chair',
  },
  {
    id: 'res-5',
    code: '#CLP-8960',
    bench: 'Bancada #03',
    barberName: 'Alex Silva',
    clientName: 'Marcelo Lima',
    visitsLabel: '5 visitas',
    timeRange: '16:00 – 16:45',
    durationMin: 45,
    services: 'Corte Clássico na Tesoura (45m)',
    price: 90,
    paymentNote: 'Cartão salvo',
    status: 'confirmed',
  },
  {
    id: 'res-6',
    code: '#CLP-8974',
    bench: 'Bancada #04',
    barberName: 'Renan Costa',
    clientName: 'André Silva',
    visitsLabel: '2 visitas',
    timeRange: '16:00 – 16:45',
    durationMin: 45,
    services: 'Combo Executivo Completo',
    price: 150,
    paymentNote: 'Na barbearia',
    status: 'confirmed',
  },
];

const INITIAL_BARBERS: B2BBarberConfig[] = [
  {
    id: 'b1',
    bench: 'Bancada #01',
    name: 'Mestre Diego R.',
    schedule: 'Seg–Sáb • 09:00–20:00',
    rating: '4.99',
    commission: '50% comissão',
    tags: ['Fade', 'Visagismo'],
    online: true,
  },
  {
    id: 'b2',
    bench: 'Bancada #02',
    name: 'Lucas "Navalha"',
    schedule: 'Ter–Sáb • 10:00–21:00',
    rating: '4.95',
    commission: '45% comissão',
    tags: ['Mullet', 'Freestyle'],
    online: true,
  },
  {
    id: 'b3',
    bench: 'Bancada #03',
    name: 'Alex Silva',
    schedule: 'Seg–Sex • 09:00–19:00',
    rating: '4.97',
    commission: '50% comissão',
    tags: ['Barboterapia', 'Clássico'],
    online: true,
  },
  {
    id: 'b4',
    bench: 'Bancada #04',
    name: 'Renan Costa',
    schedule: 'Qua–Dom • 11:00–20:00',
    rating: '4.92',
    commission: '45% comissão',
    tags: ['Combo', 'Degradê'],
    online: false,
  },
];

const INITIAL_SERVICES: B2BServiceConfig[] = [
  {
    id: 's1',
    name: 'Corte Clássico / Fade de Precisão',
    duration: '30 min',
    buffer: '+5 min',
    price: 'R$ 85,00',
    active: true,
  },
  {
    id: 's2',
    name: 'Barboterapia & Toalha Quente',
    duration: '20 min',
    buffer: '+5 min',
    price: 'R$ 55,00',
    active: true,
  },
  {
    id: 's3',
    name: 'Combo Executivo (Corte + Barba)',
    duration: '50 min',
    buffer: '+5 min',
    price: 'R$ 140,00',
    active: true,
  },
  {
    id: 's4',
    name: 'Acabamento / Pezinho & Sobrancelha',
    duration: '15 min',
    buffer: '+0 min',
    price: 'R$ 35,00',
    active: true,
  },
  {
    id: 's5',
    name: 'Platinado / Freestyle Artístico',
    duration: '90 min',
    buffer: '+10 min',
    price: 'R$ 220,00',
    active: true,
  },
];

const INITIAL_TIMEBLOCKS: B2BTimeBlock[] = [
  {
    id: 'tb-1',
    target: 'Renan Costa',
    windowLabel: '15:00–16:00',
    reason: 'Almoço & Higienização',
    recurringLabel: 'Recorrente',
  },
  {
    id: 'tb-2',
    target: 'Mestre Diego R.',
    windowLabel: '12:00–13:00',
    reason: 'Almoço',
    recurringLabel: 'Concluído',
  },
  {
    id: 'tb-3',
    target: 'Toda a Unidade',
    windowLabel: 'Dom 22 Nov • 08:00–11:00',
    reason: 'Manutenção Elétrica',
    recurringLabel: 'Agendado',
  },
];

export function B2BDashboardPage() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<'schedule' | 'team'>('schedule');
  const [viewMode, setViewMode] = useState<'Dia' | 'Semana' | 'Lista'>('Dia');

  const [reservations, setReservations] = useState<B2BReservation[]>(INITIAL_RESERVATIONS);
  const [selectedResId, setSelectedResId] = useState<string>('res-2');
  const [inspectorActionMsg, setInspectorActionMsg] = useState<string | null>(null);

  const [barbers, setBarbers] = useState<B2BBarberConfig[]>(INITIAL_BARBERS);
  const [services, setServices] = useState<B2BServiceConfig[]>(INITIAL_SERVICES);
  const [timeBlocks, setTimeBlocks] = useState<B2BTimeBlock[]>(INITIAL_TIMEBLOCKS);

  const [tbTarget, setTbTarget] = useState('Renan Costa (Bancada #04)');
  const [tbReason, setTbReason] = useState('Almoço');
  const [tbStart, setTbStart] = useState('15:00');
  const [tbEnd, setTbEnd] = useState('16:00');

  const selectedRes =
    reservations.find((r) => r.id === selectedResId) ?? reservations[1] ?? reservations[0];

  function handleValidateCheckin(id: string) {
    setReservations((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: 'in_chair' } : r)),
    );
    setInspectorActionMsg('Check-in QR validado! Cliente encaminhado para a cadeira.');
  }

  function handleCompleteReservation(id: string) {
    setReservations((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: 'completed' } : r)),
    );
    setInspectorActionMsg('Atendimento marcado como concluído.');
  }

  function toggleBarberOnline(id: string) {
    setBarbers((prev) => prev.map((b) => (b.id === id ? { ...b, online: !b.online } : b)));
  }

  function toggleServiceActive(id: string) {
    setServices((prev) => prev.map((s) => (s.id === id ? { ...s, active: !s.active } : s)));
  }

  function handleAddTimeBlock(e: FormEvent) {
    e.preventDefault();
    const newBlock: B2BTimeBlock = {
      id: `tb-${Date.now()}`,
      target: tbTarget.split('(')[0].trim(),
      windowLabel: `${tbStart}–${tbEnd}`,
      reason: tbReason,
      recurringLabel: 'Ativo agora',
    };
    setTimeBlocks((prev) => [newBlock, ...prev]);
  }

  function handleRemoveTimeBlock(id: string) {
    setTimeBlocks((prev) => prev.filter((b) => b.id !== id));
  }

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      {/* Top Bar */}
      <header className="w-full bg-surface-paper border-b border-outline px-6 py-3 flex flex-wrap items-center justify-between gap-3 z-30">
        <div className="flex items-center gap-4">
          <Link
            to="/"
            className="flex items-center gap-1.5 font-headline font-semibold text-xl text-primary tracking-tight"
          >
            <span>Clipper</span>
            <span className="w-1.5 h-1.5 rounded-full bg-accent inline-block" />
            <span className="text-xs font-medium text-on-surface-variant ml-1">Estúdio</span>
          </Link>

          <div className="hidden sm:flex items-center gap-2 bg-surface-container-low px-3 py-1.5 rounded-xl border border-outline text-xs">
            <span className="w-2 h-2 rounded-full bg-live animate-pulse" />
            <span className="font-medium text-primary">The Mayfair Atelier</span>
            <span className="text-on-surface-variant">(Jardins, SP)</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/meus-agendamentos"
            className="px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline hover:bg-surface-container text-xs font-medium text-on-surface transition-colors"
          >
            Área do Cliente
          </Link>
          <button
            type="button"
            onClick={() => void logout()}
            className="px-3.5 py-2 rounded-xl bg-primary text-white hover:bg-primary/90 text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sair</span>
          </button>
        </div>
      </header>

      {/* Main Viewport */}
      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Left Sidebar */}
        <aside className="w-full lg:w-64 bg-surface-paper border-b lg:border-b-0 lg:border-r border-outline flex flex-col justify-between shrink-0 p-4 gap-6">
          <div className="space-y-6">
            <div className="p-3.5 rounded-xl bg-surface-container-low border border-outline">
              <div className="text-[11px] font-medium text-on-surface-variant">
                Gestão • {user?.fullName ?? 'Proprietário'}
              </div>
              <div className="font-headline font-semibold text-sm text-primary mt-0.5">
                The Mayfair Atelier
              </div>
              <div className="text-xs text-on-surface-variant mt-0.5">4 cadeiras • Jardins</div>
            </div>

            <nav className="space-y-1">
              <button
                type="button"
                onClick={() => setActiveTab('schedule')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                  activeTab === 'schedule'
                    ? 'bg-primary text-white'
                    : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                }`}
              >
                <span>Agenda ao vivo</span>
                <span className="w-2 h-2 rounded-full bg-live" />
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('team')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                  activeTab === 'team'
                    ? 'bg-primary text-white'
                    : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                }`}
              >
                <span>Equipe &amp; Serviços</span>
                <span className="text-[11px] opacity-75">{barbers.length}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('team')}
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors cursor-pointer"
              >
                <span>Bloqueios de horário</span>
                <span className="text-[11px] font-semibold text-accent">{timeBlocks.length}</span>
              </button>
            </nav>
          </div>

          <div className="hidden lg:block p-3.5 rounded-xl bg-surface-container-low border border-outline space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-on-surface-variant">Visível no mapa</span>
              <span className="text-live font-medium">● Online</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-on-surface-variant">Cadeiras ativas</span>
              <span className="font-semibold text-primary">
                {barbers.filter((b) => b.online).length}/{barbers.length}
              </span>
            </div>
          </div>
        </aside>

        {/* Workspace */}
        {activeTab === 'schedule' ? (
          <main className="flex-1 flex flex-col overflow-y-auto p-6 space-y-6">
            {/* Command Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center bg-surface-paper border border-outline rounded-xl overflow-hidden">
                  <button
                    type="button"
                    className="p-2 hover:bg-surface-container-low border-r border-outline cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div className="px-4 py-1.5 text-xs font-medium text-primary">
                    Hoje • Qui, 19 Nov 2026
                  </div>
                  <button
                    type="button"
                    className="p-2 hover:bg-surface-container-low border-l border-outline cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex bg-surface-container-low border border-outline rounded-xl p-1">
                  {(['Dia', 'Semana', 'Lista'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setViewMode(mode)}
                      className={`relative px-3 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                        viewMode === mode
                          ? 'text-primary'
                          : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {viewMode === mode && (
                        <motion.span
                          layoutId="b2b-view-mode"
                          transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                          className="absolute inset-0 rounded-lg bg-surface-paper shadow-xs"
                        />
                      )}
                      <span className="relative z-10">{mode}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('team')}
                  className="px-4 py-2 rounded-xl border border-outline bg-surface-paper hover:bg-surface-container-low text-xs font-medium text-on-surface flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Bloquear horário</span>
                </button>
                <Link
                  to="/barbearia/grid-lab-01"
                  className="px-4 py-2 rounded-xl bg-accent text-white hover:opacity-90 text-xs font-medium transition-opacity"
                >
                  + Agendamento manual
                </Link>
              </div>
            </div>

            {/* KPI Cards */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-surface-paper border border-outline rounded-2xl p-4 shadow-xs">
                <span className="text-xs text-on-surface-variant">Ocupação hoje</span>
                <div className="font-headline font-semibold text-2xl text-primary mt-1">87%</div>
                <span className="text-xs text-live font-medium">26 de 30 horários</span>
              </div>

              <div className="bg-surface-paper border border-outline rounded-2xl p-4 shadow-xs">
                <span className="text-xs text-on-surface-variant">Faturamento previsto</span>
                <div className="font-headline font-semibold text-2xl text-primary mt-1">
                  R$ 3.420
                </div>
                <span className="text-xs text-live font-medium">+18% vs quinta passada</span>
              </div>

              <div className="bg-surface-paper border border-outline rounded-2xl p-4 shadow-xs">
                <span className="text-xs text-on-surface-variant">Em atendimento</span>
                <div className="font-headline font-semibold text-2xl text-primary mt-1">
                  3 clientes
                </div>
                <span className="text-xs text-on-surface-variant">Sem atrasos</span>
              </div>

              <div className="bg-surface-paper border border-accent/40 rounded-2xl p-4 shadow-xs">
                <span className="text-xs text-accent font-medium">Próximo check-in</span>
                <div className="font-headline font-semibold text-2xl text-primary mt-1">15:15</div>
                <span className="text-xs text-on-surface-variant truncate block">
                  Guilherme B. • Diego
                </span>
              </div>
            </section>

            {/* Timeline + Inspector */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Timeline */}
              <div className="lg:col-span-8 bg-surface-paper border border-outline rounded-2xl overflow-hidden shadow-[0_4px_20px_-2px_rgba(25,31,40,0.04)] overflow-x-auto">
                <div className="border-b border-outline flex min-w-[640px]">
                  <div className="w-16 shrink-0 border-r border-outline bg-surface-container-low flex items-center justify-center p-2 text-[11px] font-medium text-on-surface-variant">
                    Hora
                  </div>
                  <div className="flex-1 grid grid-cols-4 divide-x divide-outline">
                    {barbers.map((b) => (
                      <div key={b.id} className="p-3 bg-surface-paper">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-medium text-on-surface-variant">
                            {b.bench}
                          </span>
                          <span
                            className={`w-2 h-2 rounded-full ${b.online ? 'bg-live' : 'bg-slate-300'}`}
                          />
                        </div>
                        <div className="font-headline font-semibold text-sm text-primary truncate mt-0.5">
                          {b.name}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="relative flex min-w-[640px]">
                  <div className="w-16 shrink-0 border-r border-outline bg-surface-container-low flex flex-col text-xs font-medium text-on-surface-variant">
                    {['14:00', '15:00', '16:00', '17:00'].map((h) => (
                      <div
                        key={h}
                        className={`h-28 p-2.5 border-b border-outline last:border-b-0 ${
                          h === '15:00' ? 'text-accent font-semibold' : ''
                        }`}
                      >
                        {h}
                      </div>
                    ))}
                  </div>

                  <div className="flex-1 grid grid-cols-4 divide-x divide-outline relative">
                    {/* Live Indicator */}
                    <div className="absolute left-0 right-0 top-[127px] z-20 pointer-events-none flex items-center">
                      <div className="h-[2px] w-full bg-accent relative">
                        <span className="absolute left-1 -top-2.5 bg-accent text-white text-[10px] font-medium px-2 py-0.5 rounded-full">
                          15:08 agora
                        </span>
                      </div>
                    </div>

                    {barbers.map((barber) => {
                      const benchRes = reservations.filter((r) => r.bench === barber.bench);
                      return (
                        <div key={barber.id} className="p-2.5 space-y-2.5 min-h-[448px]">
                          {benchRes.map((res) => {
                            const isSelected = res.id === selectedRes?.id;
                            return (
                              <button
                                key={res.id}
                                type="button"
                                onClick={() => {
                                  setSelectedResId(res.id);
                                  setInspectorActionMsg(null);
                                }}
                                className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                                  isSelected
                                    ? 'border-accent bg-accent/5 shadow-xs'
                                    : res.status === 'in_chair'
                                      ? 'border-primary bg-primary text-white'
                                      : res.status === 'completed'
                                        ? 'border-outline bg-surface-container-low opacity-70'
                                        : 'border-outline bg-surface-paper hover:border-primary/40'
                                }`}
                              >
                                <div className="flex items-center justify-between text-[11px] opacity-80">
                                  <span>{res.timeRange}</span>
                                  <span>
                                    {res.status === 'in_chair'
                                      ? 'Na cadeira'
                                      : res.status === 'completed'
                                        ? 'Concluído'
                                        : res.code}
                                  </span>
                                </div>
                                <div className="font-headline font-semibold text-xs mt-1">
                                  {res.clientName}
                                </div>
                                <div className="text-[11px] opacity-80 mt-0.5 truncate">
                                  {res.services}
                                </div>
                              </button>
                            );
                          })}

                          {barber.bench === 'Bancada #04' && (
                            <div className="rounded-xl border border-dashed border-outline-strong bg-surface-container-low p-3 text-xs">
                              <div className="text-[11px] text-on-surface-variant">15:00 – 16:00</div>
                              <div className="font-medium text-on-surface mt-0.5">
                                Pausa • Almoço &amp; Higienização
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Inspector */}
              <aside className="lg:col-span-4 bg-surface-paper border border-outline rounded-2xl p-6 shadow-[0_4px_20px_-2px_rgba(25,31,40,0.04)]">
                <AnimatePresence mode="wait">
                  {selectedRes && (
                    <motion.div
                      key={selectedRes.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.18 }}
                      className="space-y-5"
                    >
                      <div className="space-y-1 pb-4 border-b border-outline">
                        <span className="text-xs font-mono text-accent font-semibold">
                          {selectedRes.code}
                        </span>
                        <h2 className="font-headline font-semibold text-xl text-primary">
                          {selectedRes.clientName}
                        </h2>
                        <p className="text-xs text-on-surface-variant">{selectedRes.visitsLabel}</p>
                      </div>

                      <div className="space-y-2.5 text-xs pb-4 border-b border-outline">
                        <div className="flex justify-between">
                          <span className="text-on-surface-variant">Profissional</span>
                          <span className="font-medium text-on-surface">
                            {selectedRes.barberName}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-on-surface-variant">Horário</span>
                          <span className="font-medium text-on-surface">{selectedRes.timeRange}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-on-surface-variant">Serviços</span>
                          <span className="font-medium text-on-surface text-right">
                            {selectedRes.services}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-on-surface-variant">Valor</span>
                          <span className="font-medium text-on-surface">
                            R$ {selectedRes.price},00 ({selectedRes.paymentNote})
                          </span>
                        </div>
                      </div>

                      {selectedRes.clientNote && (
                        <div className="p-3.5 rounded-xl bg-surface-container-low text-xs">
                          <span className="font-medium text-primary block mb-1">Nota do cliente</span>
                          <span className="text-on-surface-variant">
                            &quot;{selectedRes.clientNote}&quot;
                          </span>
                        </div>
                      )}

                      {inspectorActionMsg && (
                        <div className="p-3 rounded-xl bg-live/10 text-live text-xs font-medium flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>{inspectorActionMsg}</span>
                        </div>
                      )}

                      <div className="space-y-2.5">
                        <button
                          type="button"
                          onClick={() => handleValidateCheckin(selectedRes.id)}
                          className="w-full py-3 px-4 rounded-xl bg-accent hover:opacity-90 text-white text-xs font-medium transition-opacity cursor-pointer"
                        >
                          Validar check-in (QR)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCompleteReservation(selectedRes.id)}
                          className="w-full py-3 px-4 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-medium transition-colors cursor-pointer"
                        >
                          Finalizar atendimento
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </aside>
            </div>
          </main>
        ) : (
          /* TAB 2: EQUIPE, SERVIÇOS & BLOQUEIOS */
          <main className="flex-1 p-6 space-y-6 overflow-y-auto">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-xs font-semibold text-accent uppercase tracking-wider">
                  Configurações do estúdio
                </span>
                <h1 className="font-headline font-semibold text-2xl text-primary">
                  Equipe, Serviços &amp; Bloqueios
                </h1>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('schedule')}
                className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-medium cursor-pointer"
              >
                ← Voltar para agenda ao vivo
              </button>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <div className="xl:col-span-8 space-y-6">
                {/* Barbers */}
                <div className="bg-surface-paper border border-outline rounded-2xl p-6 space-y-4 shadow-xs">
                  <h2 className="font-headline font-semibold text-lg text-primary">
                    Equipe &amp; Expedientes ({barbers.length})
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {barbers.map((b) => (
                      <div
                        key={b.id}
                        className="border border-outline rounded-xl p-4 bg-surface-container-low/50 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[11px] text-on-surface-variant">{b.bench}</span>
                            <h3 className="font-headline font-semibold text-base text-primary">
                              {b.name}
                            </h3>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleBarberOnline(b.id)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
                              b.online
                                ? 'bg-live/10 text-live'
                                : 'bg-surface-container text-on-surface-variant'
                            }`}
                          >
                            {b.online ? '● Online' : 'Em pausa'}
                          </button>
                        </div>
                        <div className="text-xs text-on-surface-variant space-y-0.5">
                          <div>{b.schedule}</div>
                          <div className="font-medium text-on-surface">
                            ★ {b.rating} • {b.commission}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Services */}
                <div className="bg-surface-paper border border-outline rounded-2xl p-6 space-y-4 shadow-xs">
                  <h2 className="font-headline font-semibold text-lg text-primary">
                    Catálogo de serviços
                  </h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-outline text-on-surface-variant">
                          <th className="py-2.5 px-3 font-medium">Serviço</th>
                          <th className="py-2.5 px-3 font-medium">Duração</th>
                          <th className="py-2.5 px-3 font-medium">Intervalo</th>
                          <th className="py-2.5 px-3 font-medium">Preço</th>
                          <th className="py-2.5 px-3 font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-outline">
                        {services.map((srv) => (
                          <tr key={srv.id}>
                            <td className="py-3 px-3 font-medium text-primary">{srv.name}</td>
                            <td className="py-3 px-3 text-on-surface-variant">{srv.duration}</td>
                            <td className="py-3 px-3 text-on-surface-variant">{srv.buffer}</td>
                            <td className="py-3 px-3 font-medium">{srv.price}</td>
                            <td className="py-3 px-3">
                              <button
                                type="button"
                                onClick={() => toggleServiceActive(srv.id)}
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium cursor-pointer ${
                                  srv.active
                                    ? 'bg-live/10 text-live'
                                    : 'bg-surface-container text-on-surface-variant'
                                }`}
                              >
                                {srv.active ? 'Ativo' : 'Inativo'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Right: TimeBlocks */}
              <div className="xl:col-span-4 space-y-6">
                <form
                  onSubmit={handleAddTimeBlock}
                  className="bg-surface-paper border border-outline rounded-2xl p-6 space-y-4 shadow-xs"
                >
                  <h2 className="font-headline font-semibold text-lg text-primary">
                    Criar bloqueio de horário
                  </h2>

                  <div className="space-y-4 text-xs">
                    <label className="flex flex-col gap-1.5">
                      <span className="font-medium text-on-surface-variant">
                        Profissional ou unidade
                      </span>
                      <select
                        value={tbTarget}
                        onChange={(e) => setTbTarget(e.target.value)}
                        className="border border-outline rounded-xl p-2.5 bg-surface-container-low/60 font-medium text-on-surface"
                      >
                        <option>Renan Costa (Bancada #04)</option>
                        <option>Mestre Diego R. (Bancada #01)</option>
                        <option>Lucas &quot;Navalha&quot; (Bancada #02)</option>
                        <option>Alex Silva (Bancada #03)</option>
                        <option>Toda a Unidade</option>
                      </select>
                    </label>

                    <div>
                      <span className="font-medium text-on-surface-variant block mb-1.5">
                        Motivo
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        {['Almoço', 'Folga', 'Manutenção', 'Treinamento'].map((reason) => (
                          <button
                            key={reason}
                            type="button"
                            onClick={() => setTbReason(reason)}
                            className={`py-2 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                              tbReason === reason
                                ? 'bg-primary text-white border-primary'
                                : 'bg-surface-container-low border-outline hover:bg-surface-container'
                            }`}
                          >
                            {reason}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="flex flex-col gap-1">
                        <span className="font-medium text-on-surface-variant">Início</span>
                        <input
                          type="time"
                          value={tbStart}
                          onChange={(e) => setTbStart(e.target.value)}
                          className="border border-outline rounded-xl p-2 bg-surface-container-low/60 font-medium"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-medium text-on-surface-variant">Fim</span>
                        <input
                          type="time"
                          value={tbEnd}
                          onChange={(e) => setTbEnd(e.target.value)}
                          className="border border-outline rounded-xl p-2 bg-surface-container-low/60 font-medium"
                        />
                      </label>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3 rounded-xl bg-accent hover:opacity-90 text-white font-medium cursor-pointer transition-opacity"
                    >
                      Aplicar bloqueio na agenda
                    </button>
                  </div>
                </form>

                <div className="bg-surface-paper border border-outline rounded-2xl p-6 space-y-3 shadow-xs">
                  <div className="font-headline font-semibold text-sm text-primary">
                    Bloqueios ativos ({timeBlocks.length})
                  </div>
                  <div className="space-y-2.5">
                    {timeBlocks.map((tb) => (
                      <div
                        key={tb.id}
                        className="border border-outline rounded-xl p-3 bg-surface-container-low/60 flex items-start justify-between gap-2 text-xs"
                      >
                        <div>
                          <div className="font-medium text-primary">
                            {tb.target} • {tb.windowLabel}
                          </div>
                          <div className="text-[11px] text-accent font-medium mt-0.5">
                            {tb.reason} • {tb.recurringLabel}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveTimeBlock(tb.id)}
                          title="Remover bloqueio"
                          className="p-1.5 rounded-lg hover:bg-surface-container text-on-surface-variant hover:text-accent cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </main>
        )}
      </div>
    </div>
  );
}
