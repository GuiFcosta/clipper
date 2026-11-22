import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Timer,
  User,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import type { CheckoutBookingState } from '../types/booking';

const DEFAULT_BOOKING: CheckoutBookingState = {
  shopId: 'grid-lab-01',
  shopName: 'The Mayfair Atelier',
  shopAddress: 'Rua dos Pinheiros, 842 — Jardins, São Paulo - SP',
  barberName: 'Mestre Diego R.',
  barberInitials: 'DR',
  barberBench: 'Bancada #01',
  barberRating: '4.9',
  barberCutsCount: 380,
  dateLabel: 'Hoje, 19 Nov',
  startTime: '15:15',
  endTime: '16:05',
  totalDuration: 50,
  totalPrice: 140,
  services: [
    { id: 'corte-fade', name: 'Corte Clássico / Fade de Precisão', durationMin: 30, price: 85 },
    { id: 'barboterapia', name: 'Barboterapia & Toalha Quente', durationMin: 20, price: 55 },
  ],
};

const VISAGISM_CHIPS = [
  'Fade Baixo 0.5',
  'Tesoura no Topo',
  'Barba Alinhada na Navalha',
  'Toalha Bem Quente',
  'Café Espresso Curto',
];

function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function CheckoutPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  const stateBooking = location.state as CheckoutBookingState | null;
  const booking = stateBooking ?? DEFAULT_BOOKING;

  const [secondsLeft, setSecondsLeft] = useState(288);
  useEffect(() => {
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const timerDisplay =
    secondsLeft > 0
      ? `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(secondsLeft % 60).padStart(2, '0')}`
      : 'Expirado';

  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [selectedChips, setSelectedChips] = useState<string[]>([
    'Fade Baixo 0.5',
    'Barba Alinhada na Navalha',
  ]);
  const [notes, setNotes] = useState(
    'Degradê baixo na 0.5 mantendo volume natural em cima. Acabamento fino nas têmporas e toalha extra quente na barba.',
  );

  const [paymentMethod, setPaymentMethod] = useState<'bench' | 'pix' | 'card'>('bench');
  const [bookingStatus, setBookingStatus] = useState<'idle' | 'submitting' | 'confirmed'>('idle');

  const finalPrice = paymentMethod === 'pix' ? booking.totalPrice * 0.95 : booking.totalPrice;
  const displayClientName = isAuthenticated && user ? user.fullName : guestName.trim() || 'Convidado';

  function toggleChip(chip: string) {
    setSelectedChips((prev) => {
      const exists = prev.includes(chip);
      if (exists) {
        return prev.filter((item) => item !== chip);
      }
      if (!notes.includes(chip)) {
        setNotes((curr) => (curr ? `${curr} • ${chip}` : chip));
      }
      return [...prev, chip];
    });
  }

  function handleConfirmBooking(e?: FormEvent) {
    if (e) e.preventDefault();
    if (bookingStatus !== 'idle') return;

    if (!isAuthenticated) {
      if (!guestName.trim() || !guestEmail.trim() || !guestPhone.trim()) {
        setFormError(
          'Preencha seu nome, e-mail e número de telefone para finalizar sem conta, ou entre na sua conta Clipper.',
        );
        return;
      }
    }

    setFormError(null);
    setBookingStatus('submitting');
    setTimeout(() => {
      setBookingStatus('confirmed');
    }, 800);
  }

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      {/* Sober Checkout Header */}
      <header className="fixed top-0 left-0 w-full z-50 bg-surface-paper/90 backdrop-blur-xl border-b border-outline">
        <div className="h-16 max-w-7xl mx-auto px-6 lg:px-10 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="flex items-center gap-1.5 font-headline font-semibold text-xl text-primary tracking-tight"
          >
            <span>Clipper</span>
            <span className="w-1.5 h-1.5 rounded-full bg-accent inline-block" />
          </Link>

          <div className="hidden md:flex items-center gap-3 text-xs font-medium text-on-surface-variant">
            <span>01. Serviços ✓</span>
            <span>/</span>
            <span>02. Profissional ✓</span>
            <span>/</span>
            <span className="text-primary font-semibold">03. Confirmação</span>
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-container-low border border-outline text-xs font-medium">
            <Timer className="w-3.5 h-3.5 text-accent" />
            <span className="text-on-surface-variant">Reserva segura:</span>
            <span className="font-mono font-semibold text-primary">{timerDisplay}</span>
          </div>
        </div>
      </header>

      <main className="w-full pt-16 flex-1">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-8">
          <Link
            to={`/barbearia/${booking.shopId}`}
            className="inline-flex items-center gap-2 text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar para seleção de horários</span>
          </Link>

          <form
            onSubmit={handleConfirmBooking}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
          >
            {/* LEFT COLUMN */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              {/* Block 1: Summary */}
              <div className="bg-surface-paper border border-outline rounded-2xl p-6 shadow-[0_4px_20px_-2px_rgba(25,31,40,0.04)] space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <span className="text-xs font-semibold text-accent uppercase tracking-wider">
                      Local selecionado
                    </span>
                    <h1 className="font-headline font-semibold text-2xl text-primary mt-0.5">
                      {booking.shopName}
                    </h1>
                    <p className="text-sm text-on-surface-variant mt-1 flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 shrink-0" />
                      <span>{booking.shopAddress}</span>
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-live/10 text-live text-xs font-medium self-start">
                    ● Horário disponível
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-outline">
                  <div className="p-4 rounded-xl bg-surface-container-low flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-primary text-white flex items-center justify-center font-headline font-semibold text-sm shrink-0">
                      {booking.barberInitials}
                    </div>
                    <div>
                      <div className="text-[11px] text-on-surface-variant">Profissional</div>
                      <div className="font-headline font-semibold text-sm text-primary">
                        {booking.barberName}
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-surface-container-low flex flex-col justify-center">
                    <div className="text-[11px] text-on-surface-variant">Data e janela</div>
                    <div className="font-semibold text-sm text-primary mt-0.5">
                      {booking.dateLabel} • {booking.startTime} – {booking.endTime}
                    </div>
                    <div className="text-xs text-accent font-medium mt-0.5">
                      Duração total: {booking.totalDuration} minutos
                    </div>
                  </div>
                </div>
              </div>

              {/* Block 2: Guest vs Authenticated Identification */}
              <div className="bg-surface-paper border border-outline rounded-2xl p-6 shadow-[0_4px_20px_-2px_rgba(25,31,40,0.04)] space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-headline font-semibold text-lg text-primary">
                    Seus dados
                  </h2>
                  {isAuthenticated && user ? (
                    <span className="px-3 py-1 rounded-full bg-live/10 text-live text-xs font-medium">
                      ✓ Conta conectada
                    </span>
                  ) : (
                    <span className="text-xs text-on-surface-variant">
                      Reserve sem conta ou faça login
                    </span>
                  )}
                </div>

                {isAuthenticated && user ? (
                  <div className="p-4 rounded-xl bg-surface-container-low border border-outline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="font-headline font-semibold text-sm text-primary">
                        {user.fullName}
                      </div>
                      <div className="text-xs text-on-surface-variant mt-0.5">{user.email}</div>
                    </div>
                    <span className="text-xs font-medium text-live">
                      Dados preenchidos automaticamente ✓
                    </span>
                  </div>
                ) : (
                  <div className="space-y-5">
                    <div className="p-4 rounded-xl bg-surface-container-low border border-outline flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <div className="text-sm font-medium text-primary">
                          Já tem conta no Clipper?
                        </div>
                        <p className="text-xs text-on-surface-variant mt-0.5">
                          Entrando na sua conta você não precisa preencher nenhum campo abaixo.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate('/login', { state: { from: '/checkout' } })}
                        className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-medium transition-colors shrink-0 cursor-pointer"
                      >
                        Entrar ou criar conta
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <label className="flex flex-col gap-1.5">
                        <span className="text-xs font-medium text-on-surface-variant">
                          Nome completo *
                        </span>
                        <div className="flex items-center gap-2 border border-outline rounded-xl bg-surface-container-low/60 px-3 py-2.5 focus-within:border-primary focus-within:bg-white transition-colors">
                          <User className="w-4 h-4 text-on-surface-variant shrink-0" />
                          <input
                            type="text"
                            required
                            value={guestName}
                            onChange={(e) => setGuestName(e.target.value)}
                            placeholder="Ex: Guilherme Silva"
                            className="w-full bg-transparent text-sm text-on-surface focus:outline-none"
                          />
                        </div>
                      </label>

                      <label className="flex flex-col gap-1.5">
                        <span className="text-xs font-medium text-on-surface-variant">
                          Número / WhatsApp *
                        </span>
                        <div className="flex items-center gap-2 border border-outline rounded-xl bg-surface-container-low/60 px-3 py-2.5 focus-within:border-primary focus-within:bg-white transition-colors">
                          <Phone className="w-4 h-4 text-on-surface-variant shrink-0" />
                          <input
                            type="tel"
                            required
                            value={guestPhone}
                            onChange={(e) => setGuestPhone(e.target.value)}
                            placeholder="(11) 99999-9999"
                            className="w-full bg-transparent text-sm text-on-surface focus:outline-none"
                          />
                        </div>
                      </label>
                    </div>

                    <label className="flex flex-col gap-1.5">
                      <span className="text-xs font-medium text-on-surface-variant">
                        E-mail para receber o comprovante *
                      </span>
                      <div className="flex items-center gap-2 border border-outline rounded-xl bg-surface-container-low/60 px-3 py-2.5 focus-within:border-primary focus-within:bg-white transition-colors">
                        <Mail className="w-4 h-4 text-on-surface-variant shrink-0" />
                        <input
                          type="email"
                          required
                          value={guestEmail}
                          onChange={(e) => setGuestEmail(e.target.value)}
                          placeholder="voce@email.com"
                          className="w-full bg-transparent text-sm text-on-surface focus:outline-none"
                        />
                      </div>
                    </label>
                  </div>
                )}

                {formError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                    {formError}
                  </div>
                )}
              </div>

              {/* Block 3: Notes */}
              <div className="bg-surface-paper border border-outline rounded-2xl p-6 shadow-[0_4px_20px_-2px_rgba(25,31,40,0.04)] space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-headline font-semibold text-lg text-primary">
                    Notas para o barbeiro
                  </h2>
                  <span className="text-xs text-on-surface-variant">Opcional</span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {VISAGISM_CHIPS.map((chip) => {
                    const isSelected = selectedChips.includes(chip);
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => toggleChip(chip)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-primary text-white'
                            : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                        }`}
                      >
                        {isSelected ? `✓ ${chip}` : `+ ${chip}`}
                      </button>
                    );
                  })}
                </div>

                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Adicione preferências de corte, altura do fade ou bebida..."
                  className="w-full rounded-xl bg-surface-container-low/60 border border-outline p-3.5 text-sm text-on-surface focus:outline-none focus:border-primary focus:bg-white transition-colors resize-none"
                />
              </div>

              {/* Block 4: Payment */}
              <div className="bg-surface-paper border border-outline rounded-2xl p-6 shadow-[0_4px_20px_-2px_rgba(25,31,40,0.04)] space-y-4">
                <h2 className="font-headline font-semibold text-lg text-primary">
                  Forma de pagamento
                </h2>

                <div className="flex flex-col gap-3">
                  <label
                    className={`cursor-pointer rounded-xl border p-4 flex items-start gap-3.5 transition-all ${
                      paymentMethod === 'bench'
                        ? 'border-primary bg-surface-container-low/40'
                        : 'border-outline hover:border-primary/40'
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment_method"
                      checked={paymentMethod === 'bench'}
                      onChange={() => setPaymentMethod('bench')}
                      className="mt-1 accent-primary cursor-pointer"
                    />
                    <div className="flex-1">
                      <div className="font-medium text-sm text-primary">
                        Pagar na barbearia (Zero cobrança prévia)
                      </div>
                      <p className="text-xs text-on-surface-variant mt-1">
                        Pague diretamente no estúdio via Pix ou cartão após o atendimento.
                      </p>
                    </div>
                  </label>

                  <label
                    className={`cursor-pointer rounded-xl border p-4 flex items-start gap-3.5 transition-all ${
                      paymentMethod === 'pix'
                        ? 'border-primary bg-surface-container-low/40'
                        : 'border-outline hover:border-primary/40'
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment_method"
                      checked={paymentMethod === 'pix'}
                      onChange={() => setPaymentMethod('pix')}
                      className="mt-1 accent-primary cursor-pointer"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm text-primary">
                          Pix Instantâneo
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-live/10 text-live text-[11px] font-medium">
                          -5% OFF
                        </span>
                      </div>
                      <p className="text-xs text-on-surface-variant mt-1">
                        Confirmação imediata e saída rápida sem passar no caixa.
                      </p>
                    </div>
                  </label>

                  <label
                    className={`cursor-pointer rounded-xl border p-4 flex items-start gap-3.5 transition-all ${
                      paymentMethod === 'card'
                        ? 'border-primary bg-surface-container-low/40'
                        : 'border-outline hover:border-primary/40'
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment_method"
                      checked={paymentMethod === 'card'}
                      onChange={() => setPaymentMethod('card')}
                      className="mt-1 accent-primary cursor-pointer"
                    />
                    <div className="flex-1">
                      <div className="font-medium text-sm text-primary">
                        Cartão de Crédito (pós check-in)
                      </div>
                      <p className="text-xs text-on-surface-variant mt-1">
                        Cobrança processada apenas após a confirmação na cadeira.
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              <div className="rounded-xl bg-surface-container-low border border-outline p-4 flex items-start gap-3 text-xs text-on-surface-variant">
                <ShieldCheck className="w-4 h-4 text-live shrink-0 mt-0.5" />
                <span>
                  Cancelamento ou reagendamento gratuito até 2 horas antes do horário marcado.
                </span>
              </div>
            </div>

            {/* RIGHT COLUMN: Digital Pass */}
            <div className="lg:col-span-5 lg:sticky lg:top-24">
              <div className="bg-surface-paper border border-outline rounded-2xl shadow-[0_8px_28px_-4px_rgba(25,31,40,0.06)] overflow-hidden">
                <div className="bg-primary text-white p-5 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] text-slate-300">Passe Digital</div>
                    <div className="font-headline font-semibold text-base">
                      Clipper Pass #CLP-8942
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-white/10 font-mono text-xs">
                    {booking.startTime}
                  </span>
                </div>

                <div className="grid grid-cols-3 border-b border-outline divide-x divide-outline bg-surface-container-low text-xs">
                  <div className="p-3">
                    <div className="text-[10px] text-on-surface-variant">Cliente</div>
                    <div className="font-medium text-primary truncate mt-0.5">
                      {displayClientName}
                    </div>
                  </div>
                  <div className="p-3">
                    <div className="text-[10px] text-on-surface-variant">Status</div>
                    <div
                      className={`font-medium mt-0.5 ${
                        bookingStatus === 'confirmed' ? 'text-live' : 'text-accent'
                      }`}
                    >
                      {bookingStatus === 'confirmed' ? 'Confirmado' : 'Pré-reserva'}
                    </div>
                  </div>
                  <div className="p-3">
                    <div className="text-[10px] text-on-surface-variant">Duração</div>
                    <div className="font-medium text-primary mt-0.5">
                      {booking.totalDuration} min
                    </div>
                  </div>
                </div>

                <div className="p-6 space-y-4 text-xs">
                  <div className="space-y-2.5 pb-4 border-b border-outline">
                    {booking.services.map((srv) => (
                      <div key={srv.id} className="flex items-center justify-between">
                        <span className="text-on-surface-variant">{srv.name}</span>
                        <span className="font-medium text-on-surface">{formatBRL(srv.price)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-end justify-between">
                    <div>
                      <span className="text-xs text-on-surface-variant block">Total</span>
                      <span className="font-headline font-semibold text-3xl text-primary">
                        {formatBRL(finalPrice)}
                      </span>
                    </div>
                    <span className="text-[11px] font-medium text-on-surface-variant bg-surface-container-low px-2.5 py-1 rounded-lg">
                      {paymentMethod === 'pix'
                        ? 'Pix (-5%)'
                        : paymentMethod === 'card'
                          ? 'Cartão'
                          : 'Na barbearia'}
                    </span>
                  </div>

                  {/* QR Code */}
                  <div className="rounded-xl border border-outline p-4 bg-surface-container-low flex flex-col items-center gap-2.5">
                    <div className="w-24 h-24 bg-white rounded-lg border border-outline p-1.5 flex items-center justify-center">
                      <svg className="w-full h-full text-primary" fill="currentColor" viewBox="0 0 100 100">
                        <rect fill="currentColor" height="30" width="30" x="5" y="5" />
                        <rect fill="#FFFFFF" height="20" width="20" x="10" y="10" />
                        <rect fill="currentColor" height="10" width="10" x="15" y="15" />
                        <rect fill="currentColor" height="30" width="30" x="65" y="5" />
                        <rect fill="#FFFFFF" height="20" width="20" x="70" y="10" />
                        <rect fill="currentColor" height="10" width="10" x="75" y="15" />
                        <rect fill="currentColor" height="30" width="30" x="5" y="65" />
                        <rect fill="#FFFFFF" height="20" width="20" x="10" y="70" />
                        <rect fill="currentColor" height="10" width="10" x="15" y="75" />
                        <rect height="6" width="6" x="42" y="10" />
                        <rect height="6" width="6" x="52" y="15" />
                        <rect height="12" width="12" x="45" y="45" />
                        <rect height="12" width="6" x="42" y="65" />
                        <rect height="6" width="10" x="65" y="65" />
                        <rect height="12" width="6" x="55" y="80" />
                      </svg>
                    </div>
                    <span className="text-[11px] font-medium text-on-surface-variant">
                      {bookingStatus === 'confirmed'
                        ? 'QR Code liberado para check-in ✓'
                        : 'QR Code liberado após confirmação'}
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={bookingStatus === 'submitting'}
                    className={`w-full py-3.5 px-6 rounded-xl text-white text-sm font-medium transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      bookingStatus === 'confirmed'
                        ? 'bg-live'
                        : bookingStatus === 'submitting'
                          ? 'bg-primary'
                          : 'bg-accent hover:opacity-90'
                    }`}
                  >
                    {bookingStatus === 'submitting' ? (
                      <>
                        <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Confirmando...</span>
                      </>
                    ) : bookingStatus === 'confirmed' ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Reserva confirmada • #CLP-8942</span>
                      </>
                    ) : (
                      <span>Confirmar reserva</span>
                    )}
                  </button>

                  {bookingStatus === 'confirmed' && (
                    <div className="p-3 rounded-xl bg-live/10 text-live text-xs font-medium text-center">
                      Comprovante enviado para{' '}
                      {isAuthenticated && user ? user.email : guestEmail}
                    </div>
                  )}

                  <div className="flex items-center justify-center gap-1.5 text-[11px] text-on-surface-variant pt-1">
                    <Lock className="w-3.5 h-3.5 text-live" />
                    <span>Agenda sincronizada em tempo real com {booking.barberName}</span>
                  </div>
                </div>
              </div>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
