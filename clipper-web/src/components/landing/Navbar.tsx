import { Search, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { openCommandPalette } from '../layout/CommandPalette';

export function Navbar() {
  const { isAuthenticated, isB2BUser, user } = useAuth();

  return (
    <header className="fixed top-0 left-0 w-full z-50 bg-surface/85 backdrop-blur-xl border-b border-outline/70">
      <div className="h-16 max-w-7xl mx-auto px-6 lg:px-12 flex items-center justify-between gap-4">
        <Link
          to="/"
          className="flex items-center gap-1.5 font-headline font-semibold text-xl text-primary tracking-tight"
        >
          <span>Clipper</span>
          <span className="w-1.5 h-1.5 rounded-full bg-accent inline-block" />
        </Link>

        <nav className="hidden md:flex items-center gap-8 text-sm">
          <Link
            to="/radar"
            className="font-medium text-on-surface hover:text-accent transition-colors"
          >
            Radar Ao Vivo
          </Link>
          <a
            href="#integracao"
            className="font-medium text-on-surface-variant hover:text-on-surface transition-colors"
          >
            Integração
          </a>
          <a
            href="#como-funciona"
            className="font-medium text-on-surface-variant hover:text-on-surface transition-colors"
          >
            Como Funciona
          </a>
          <Link
            to="/para-barbearias"
            className="font-medium text-on-surface-variant hover:text-on-surface transition-colors"
          >
            Para Barbearias
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={openCommandPalette}
            className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-paper border border-outline text-xs text-on-surface-variant hover:text-on-surface hover:border-primary/40 transition-colors cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Buscar</span>
            <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-surface-container-low border border-outline">
              ⌘K
            </kbd>
          </button>

          {isAuthenticated && user ? (
            <>
              {isB2BUser ? (
                <Link
                  to="/b2b"
                  className="text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors hidden sm:inline"
                >
                  Painel B2B
                </Link>
              ) : (
                <Link
                  to="/meus-agendamentos"
                  className="text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors hidden sm:inline"
                >
                  Meus Agendamentos
                </Link>
              )}
              <Link
                to={isB2BUser ? '/b2b' : '/meus-agendamentos'}
                title={user.fullName}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-paper border border-outline text-sm font-medium text-on-surface hover:bg-surface-container-low transition-colors"
              >
                <span className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center">
                  <User className="w-3.5 h-3.5" />
                </span>
                <span className="hidden sm:inline">{user.fullName.split(' ')[0]}</span>
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors"
              >
                Entrar
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-medium hover:bg-primary/90 transition-colors"
              >
                Criar conta
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
