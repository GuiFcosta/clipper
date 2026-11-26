import {
  ArrowLeft,
  Building2,
  Lock,
  Mail,
  MapPin,
  Phone,
  Scissors,
  User,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ApiError } from '../lib/api';
import { geocodePortugalAddress } from '../lib/geocoding';
import type { RegisterRequest } from '../types/auth';

export function RegisterPage() {
  const { register, isAuthenticated, isB2BUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const state = location.state as { from?: string } | null;
  const requestedFrom = state?.from;

  const [role, setRole] = useState<RegisterRequest['role']>('Customer');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [barberShopName, setBarberShopName] = useState('');
  const [barberShopAddress, setBarberShopAddress] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    const defaultTarget = isB2BUser ? '/b2b' : '/meus-agendamentos';
    const target =
      requestedFrom && !(requestedFrom.startsWith('/b2b') && !isB2BUser)
        ? requestedFrom
        : defaultTarget;
    return <Navigate to={target} replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError('As senhas não coincidem.');
      return;
    }

    setSubmitting(true);
    try {
      let geoCoords: {
        lat?: string;
        lng?: string;
        neighborhood?: string;
        city?: string;
      } = {};

      if (role === 'BarberShopOwner' && barberShopAddress.trim()) {
        const resolved = await geocodePortugalAddress(barberShopAddress.trim());
        geoCoords = {
          lat: String(resolved.lat),
          lng: String(resolved.lng),
          neighborhood: resolved.neighborhood,
          city: resolved.city,
        };
      }

      await register({
        fullName,
        email,
        phoneNumber,
        password,
        confirmPassword,
        role,
        ...(role === 'BarberShopOwner'
          ? {
              barberShopName: barberShopName.trim() || undefined,
              barberShopAddress: barberShopAddress.trim() || undefined,
              barberShopNeighborhood: geoCoords.neighborhood,
              barberShopCity: geoCoords.city,
              barberShopLatitude: geoCoords.lat,
              barberShopLongitude: geoCoords.lng,
            }
          : {}),
      });
      const defaultTarget = role === 'BarberShopOwner' ? '/b2b' : '/meus-agendamentos';
      const target =
        requestedFrom && !(requestedFrom.startsWith('/b2b') && role !== 'BarberShopOwner')
          ? requestedFrom
          : defaultTarget;
      navigate(target, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao criar conta. Verifique os dados.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      {/* Top Bar */}
      <header className="w-full bg-surface-paper/90 backdrop-blur-xl border-b border-outline">
        <div className="h-16 max-w-7xl mx-auto px-6 lg:px-10 flex items-center justify-between">
          <Link
            to="/"
            className="flex items-center gap-1.5 font-headline font-semibold text-xl text-primary tracking-tight"
          >
            <span>Clipper</span>
            <span className="w-1.5 h-1.5 rounded-full bg-accent inline-block" />
          </Link>

          <Link
            to="/"
            className="flex items-center gap-2 text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar para início</span>
          </Link>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-4xl bg-surface-paper border border-outline rounded-2xl shadow-[0_12px_36px_-8px_rgba(25,31,40,0.08)] grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          {/* Left Panel */}
          <div className="md:col-span-5 bg-primary text-white p-8 lg:p-10 flex flex-col justify-between space-y-8">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-medium text-slate-200">
                <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                <span>Nova conta Clipper</span>
              </div>

              <h1 className="font-headline font-semibold text-3xl tracking-tight leading-snug">
                Crie sua conta gratuitamente.
              </h1>

              <p className="text-sm text-slate-300 leading-relaxed">
                {role === 'Customer'
                  ? 'Cadastre-se como cliente para reservar horários em segundos, salvar preferências de corte e nunca mais esperar em fila.'
                  : 'Cadastre sua barbearia no Clipper e apresente seu estúdio com identidade própria e agenda ao vivo.'}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-white/5 border border-white/15 text-xs text-slate-300 space-y-2">
              <div className="text-white font-semibold">Vantagens da conta</div>
              <div>• Preenchimento automático no checkout</div>
              <div>• Passe digital com QR Code na bancada</div>
              <div>• Cancelamento flexível em 1 clique</div>
            </div>
          </div>

          {/* Right Panel: Form */}
          <div className="md:col-span-7 p-8 sm:p-10 space-y-6">
            <div className="space-y-3">
              <span className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                Tipo de conta
              </span>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('Customer')}
                  className={`p-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    role === 'Customer'
                      ? 'bg-primary text-white border-primary'
                      : 'bg-surface-container-low text-on-surface border-outline hover:bg-surface-container'
                  }`}
                >
                  <User className="w-4 h-4" />
                  <span>Sou Cliente</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('BarberShopOwner')}
                  className={`p-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    role === 'BarberShopOwner'
                      ? 'bg-primary text-white border-primary'
                      : 'bg-surface-container-low text-on-surface border-outline hover:bg-surface-container'
                  }`}
                >
                  <Scissors className="w-4 h-4" />
                  <span>Sou Barbearia</span>
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-on-surface-variant">Nome completo *</span>
                  <div className="flex items-center gap-2 border border-outline rounded-xl bg-surface-container-low/60 px-3 py-2.5 focus-within:border-primary focus-within:bg-white transition-colors">
                    <User className="w-4 h-4 text-on-surface-variant shrink-0" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Seu nome"
                      className="w-full bg-transparent text-sm text-on-surface focus:outline-none"
                    />
                  </div>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-on-surface-variant">WhatsApp *</span>
                  <div className="flex items-center gap-2 border border-outline rounded-xl bg-surface-container-low/60 px-3 py-2.5 focus-within:border-primary focus-within:bg-white transition-colors">
                    <Phone className="w-4 h-4 text-on-surface-variant shrink-0" />
                    <input
                      type="tel"
                      required
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="(11) 99999-9999"
                      className="w-full bg-transparent text-sm text-on-surface focus:outline-none"
                    />
                  </div>
                </label>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-on-surface-variant">E-mail *</span>
                <div className="flex items-center gap-2 border border-outline rounded-xl bg-surface-container-low/60 px-3 py-2.5 focus-within:border-primary focus-within:bg-white transition-colors">
                  <Mail className="w-4 h-4 text-on-surface-variant shrink-0" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="voce@email.com"
                    className="w-full bg-transparent text-sm text-on-surface focus:outline-none"
                  />
                </div>
              </label>

              {role === 'BarberShopOwner' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-on-surface-variant">
                      Nome da barbearia *
                    </span>
                    <div className="flex items-center gap-2 border border-outline rounded-xl bg-surface-container-low/60 px-3 py-2.5 focus-within:border-primary focus-within:bg-white transition-colors">
                      <Building2 className="w-4 h-4 text-on-surface-variant shrink-0" />
                      <input
                        type="text"
                        required
                        value={barberShopName}
                        onChange={(e) => setBarberShopName(e.target.value)}
                        placeholder="Ex: The Mayfair Atelier"
                        className="w-full bg-transparent text-sm text-on-surface focus:outline-none"
                      />
                    </div>
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-on-surface-variant">
                      Morada da unidade (Portugal) *
                    </span>
                    <div className="flex items-center gap-2 border border-outline rounded-xl bg-surface-container-low/60 px-3 py-2.5 focus-within:border-primary focus-within:bg-white transition-colors">
                      <MapPin className="w-4 h-4 text-on-surface-variant shrink-0" />
                      <input
                        type="text"
                        required
                        value={barberShopAddress}
                        onChange={(e) => setBarberShopAddress(e.target.value)}
                        placeholder="Ex: Avenida da Liberdade 144, Lisboa"
                        className="w-full bg-transparent text-sm text-on-surface focus:outline-none"
                      />
                    </div>
                  </label>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-on-surface-variant">Senha *</span>
                  <div className="flex items-center gap-2 border border-outline rounded-xl bg-surface-container-low/60 px-3 py-2.5 focus-within:border-primary focus-within:bg-white transition-colors">
                    <Lock className="w-4 h-4 text-on-surface-variant shrink-0" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      className="w-full bg-transparent text-sm text-on-surface focus:outline-none"
                    />
                  </div>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-on-surface-variant">
                    Confirmar senha *
                  </span>
                  <div className="flex items-center gap-2 border border-outline rounded-xl bg-surface-container-low/60 px-3 py-2.5 focus-within:border-primary focus-within:bg-white transition-colors">
                    <Lock className="w-4 h-4 text-on-surface-variant shrink-0" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repita a senha"
                      className="w-full bg-transparent text-sm text-on-surface focus:outline-none"
                    />
                  </div>
                </label>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 px-6 rounded-xl bg-accent hover:opacity-90 disabled:opacity-60 text-white text-sm font-medium transition-all cursor-pointer"
              >
                {submitting ? 'Criando conta...' : 'Criar conta no Clipper'}
              </button>
            </form>

            <div className="pt-4 border-t border-outline flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <span className="text-on-surface-variant">Já possui uma conta?</span>
              <Link
                to="/login"
                state={requestedFrom ? { from: requestedFrom } : undefined}
                className="font-semibold text-primary hover:text-accent transition-colors"
              >
                Entrar na minha conta →
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
