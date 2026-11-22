import { ArrowLeft, Lock, Mail, ShieldCheck, Zap } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ApiError } from '../lib/api';

export function LoginPage() {
  const { login, loginDemo, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const state = location.state as { from?: string } | null;
  const redirectTo = state?.from ?? '/meus-agendamentos';
  const isFromB2B = redirectTo.startsWith('/b2b');

  const [email, setEmail] = useState(
    isFromB2B ? 'b2b.demo@clipper.app' : 'guilherme.demo@clipper.app',
  );
  const [password, setPassword] = useState('Clipper@2026');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  function handleDemoLogin(role: 'Customer' | 'BarberShopOwner') {
    loginDemo(role);
    const target = role === 'BarberShopOwner' ? '/b2b' : redirectTo;
    navigate(target, { replace: true });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login({ email, password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Erro ao autenticar. Verifique suas credenciais.',
      );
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

      {/* Main Split Card */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-4xl bg-surface-paper border border-outline rounded-2xl shadow-[0_12px_36px_-8px_rgba(25,31,40,0.08)] grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          {/* Left Panel */}
          <div className="md:col-span-5 bg-primary text-white p-8 lg:p-10 flex flex-col justify-between space-y-8">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-medium text-slate-200">
                <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                <span>Acesso Clipper</span>
              </div>

              <h1 className="font-headline font-semibold text-3xl tracking-tight leading-snug">
                Seu horário, sem complicação.
              </h1>

              <p className="text-sm text-slate-300 leading-relaxed">
                Entre para agendar em segundos com preenchimento automático, acompanhar seus
                atendimentos e acessar seu passe digital.
              </p>
            </div>

            <div className="space-y-3 border-t border-white/15 pt-6 text-xs text-slate-300">
              <div className="flex items-center gap-2.5">
                <Zap className="w-4 h-4 text-accent shrink-0" />
                <span>Reserva em 15 segundos sem preencher formulários</span>
              </div>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-live shrink-0" />
                <span>Histórico completo e check-in com QR Code</span>
              </div>
            </div>
          </div>

          {/* Right Panel: Form */}
          <div className="md:col-span-7 p-8 sm:p-10 flex flex-col justify-between space-y-6">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-accent uppercase tracking-wider">
                Bem-vindo de volta
              </span>
              <h2 className="font-headline font-semibold text-2xl text-primary tracking-tight">
                Entrar na sua conta
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-on-surface-variant">E-mail</span>
                <div className="flex items-center gap-2.5 border border-outline rounded-xl bg-surface-container-low/60 px-3.5 py-3 focus-within:border-primary focus-within:bg-white transition-colors">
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

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-on-surface-variant">Senha</span>
                <div className="flex items-center gap-2.5 border border-outline rounded-xl bg-surface-container-low/60 px-3.5 py-3 focus-within:border-primary focus-within:bg-white transition-colors">
                  <Lock className="w-4 h-4 text-on-surface-variant shrink-0" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-transparent text-sm text-on-surface focus:outline-none"
                  />
                </div>
              </label>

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
                {submitting ? 'Entrando...' : 'Entrar no Clipper'}
              </button>
            </form>

            {/* Quick Demo Access */}
            <div className="p-4 rounded-xl bg-surface-container-low border border-outline space-y-2.5">
              <div className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider">
                Acesso rápido para demonstração
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <button
                  type="button"
                  onClick={() => handleDemoLogin('Customer')}
                  className="py-2.5 px-3 rounded-lg bg-surface-paper hover:bg-surface-container text-on-surface border border-outline font-medium transition-colors cursor-pointer"
                >
                  Entrar como Cliente
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoLogin('BarberShopOwner')}
                  className="py-2.5 px-3 rounded-lg bg-primary hover:bg-primary/90 text-white font-medium transition-colors cursor-pointer"
                >
                  Entrar como Barbearia (B2B)
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-outline flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <span className="text-on-surface-variant">Ainda não tem conta?</span>
              <Link
                to="/register"
                state={{ from: redirectTo }}
                className="font-semibold text-primary hover:text-accent transition-colors"
              >
                Criar conta gratuitamente →
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
