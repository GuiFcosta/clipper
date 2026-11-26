import { ArrowUpRight, Search, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { openCommandPalette } from './CommandPalette';

interface InternalNavbarProps {
  activeTab?: 'radar' | 'agendamentos' | 'b2b' | 'barbearias';
}

export function InternalNavbar({ activeTab = 'radar' }: InternalNavbarProps) {
  const { isAuthenticated, isB2BUser, user } = useAuth();

  const navItems: { id: 'radar' | 'agendamentos' | 'b2b'; label: string; to: string }[] = [
    { id: 'radar', label: 'Radar Ao Vivo', to: '/radar' },
    { id: 'agendamentos', label: 'Meus Agendamentos', to: '/meus-agendamentos' },
    ...(isB2BUser ? [{ id: 'b2b' as const, label: 'Painel B2B', to: '/b2b' }] : []),
  ];

  return (
    <header className="fixed top-0 left-0 w-full z-50 bg-surface-paper/90 backdrop-blur-xl border-b border-outline">
      <div className="h-16 max-w-7xl mx-auto px-6 lg:px-10 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link
            to="/"
            className="flex items-center gap-1.5 font-headline font-semibold text-xl text-primary tracking-tight"
          >
            <span>Clipper</span>
            <span className="w-1.5 h-1.5 rounded-full bg-accent inline-block" />
          </Link>

          <div className="hidden xl:flex items-center gap-2 px-3 py-1 rounded-full bg-surface-container-low border border-outline text-xs font-medium text-on-surface-variant">
            <span className="w-1.5 h-1.5 rounded-full bg-live animate-pulse" />
            <span>84 espaços online</span>
          </div>
        </div>

        <nav className="hidden lg:flex items-center gap-1">
          {navItems.map((item) => {
            const isActive = item.id === activeTab;
            return (
              <Link
                key={item.id}
                to={item.to}
                className={`px-3.5 py-2 rounded-lg text-sm transition-colors ${
                  isActive
                    ? 'bg-surface-container font-semibold text-primary'
                    : 'font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={openCommandPalette}
            className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-container-low border border-outline text-xs text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            <kbd className="font-mono text-[10px]">⌘K</kbd>
          </button>

          <Link
            to="/radar"
            className="hidden sm:inline-flex items-center gap-1.5 bg-accent text-on-accent px-4 py-2 rounded-lg text-xs font-medium hover:opacity-90 transition-opacity"
          >
            <span>Agendar horário</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>

          <Link
            to={isAuthenticated ? '/meus-agendamentos' : '/login'}
            title={isAuthenticated && user ? user.fullName : 'Entrar'}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-surface-container-low border border-outline hover:bg-surface-container transition-colors"
          >
            <span className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center">
              <User className="w-3.5 h-3.5" />
            </span>
            <span className="hidden md:inline text-xs font-medium text-on-surface">
              {isAuthenticated && user ? user.fullName.split(' ')[0] : 'Entrar'}
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
}
