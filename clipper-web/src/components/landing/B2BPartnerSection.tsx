import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export function B2BPartnerSection() {
  return (
    <section id="parceiros" className="w-full max-w-7xl mx-auto px-6 lg:px-12 pb-20">
      <div className="w-full bg-surface-container-low border border-outline rounded-2xl p-8 lg:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex flex-col gap-1.5 max-w-2xl">
          <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-widest">
            Parceria Clipper
          </span>
          <h3 className="font-headline font-semibold text-2xl text-primary tracking-tight">
            Sua barbearia em destaque, sem perder sua identidade
          </h3>
          <p className="text-sm text-on-surface-variant leading-relaxed mt-1">
            Conecte sua agenda ao mapa ao vivo de São Paulo e receba clientes alinhados ao estilo
            do seu estúdio.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            to="/para-barbearias"
            className="px-6 py-3.5 rounded-xl bg-accent text-on-accent text-sm font-medium hover:opacity-90 active:scale-[0.98] transition-all inline-flex items-center gap-2"
          >
            <span>Credenciar meu estilo</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
