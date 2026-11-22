import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="w-full bg-surface-container-low border-t border-outline py-12">
      <div className="max-w-7xl mx-auto px-6 lg:px-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-1 flex flex-col gap-2.5">
          <div className="flex items-center gap-1.5 font-headline font-semibold text-xl text-primary">
            <span>Clipper</span>
            <span className="w-1.5 h-1.5 rounded-full bg-accent inline-block" />
          </div>
          <p className="text-xs text-on-surface-variant leading-relaxed">
            Agendamento inteligente e descoberta de barbearias artesanais em tempo real.
          </p>
        </div>

        <div className="flex flex-col gap-2.5">
          <span className="text-xs font-semibold text-on-surface uppercase tracking-wider">
            Clientes
          </span>
          <a
            href="#barbearias"
            className="text-xs text-on-surface-variant hover:text-on-surface transition-colors"
          >
            Explorar Barbearias
          </a>
          <Link
            to="/radar"
            className="text-xs text-on-surface-variant hover:text-on-surface transition-colors"
          >
            Radar Ao Vivo
          </Link>
          <a
            href="#como-funciona"
            className="text-xs text-on-surface-variant hover:text-on-surface transition-colors"
          >
            Como Funciona
          </a>
        </div>

        <div className="flex flex-col gap-2.5">
          <span className="text-xs font-semibold text-on-surface uppercase tracking-wider">
            Barbearias
          </span>
          <Link
            to="/para-barbearias"
            className="text-xs text-on-surface-variant hover:text-on-surface transition-colors"
          >
            Para Barbearias
          </Link>
          <Link
            to="/b2b"
            className="text-xs text-on-surface-variant hover:text-on-surface transition-colors"
          >
            Painel B2B
          </Link>
          <Link
            to="/register"
            className="text-xs text-on-surface-variant hover:text-on-surface transition-colors"
          >
            Cadastrar Estúdio
          </Link>
        </div>

        <div className="flex flex-col gap-2.5">
          <span className="text-xs font-semibold text-on-surface uppercase tracking-wider">
            Sobre
          </span>
          <a
            href="#como-funciona"
            className="text-xs text-on-surface-variant hover:text-on-surface transition-colors"
          >
            Nossa Missão
          </a>
          <Link
            to="/login"
            className="text-xs text-on-surface-variant hover:text-on-surface transition-colors"
          >
            Acessar Conta
          </Link>
        </div>
      </div>
    </footer>
  );
}
