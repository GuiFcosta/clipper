import { ArrowLeftRight, ArrowRight, CalendarCheck2, Layers } from 'lucide-react';
import { Link } from 'react-router-dom';

export function IntegrationSection() {
  return (
    <section id="integracao" className="w-full max-w-7xl mx-auto px-6 lg:px-12 py-12">
      <div className="bg-surface-paper border border-outline rounded-2xl p-8 lg:p-12 shadow-[0_4px_20px_-2px_rgba(25,31,40,0.04)] space-y-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <span className="text-[11px] font-semibold text-accent uppercase tracking-widest">
              Integração Aberta
            </span>
            <h2 className="font-headline font-semibold text-3xl text-primary tracking-tight">
              Já usa outro sistema de agenda? Conecte ao Clipper sem mudar sua rotina.
            </h2>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Se a sua barbearia já possui uma plataforma própria de marcação online, você não
              precisa migrar nem abandonar o sistema que sua equipe já domina. Integre sua agenda ao
              Clipper: seu estúdio aparece no nosso mapa e cada reserva feita aqui vai direto para a
              sua plataforma atual.
            </p>
          </div>

          <Link
            to="/register"
            className="px-5 py-3 rounded-xl bg-primary hover:bg-primary/90 text-white text-sm font-medium transition-colors inline-flex items-center gap-2 shrink-0 self-start lg:self-auto"
          >
            <span>Integrar minha agenda</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* 3-Step Integration Flow */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-xl bg-surface-container-low border border-outline space-y-3">
            <div className="w-9 h-9 rounded-lg bg-surface-paper border border-outline flex items-center justify-center text-primary">
              <Layers className="w-4 h-4" />
            </div>
            <div className="font-headline font-semibold text-base text-primary">
              1. Conecte sua plataforma atual
            </div>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Plugue seu sistema de agendamento existente via API ou webhook. Se preferir não usar
              nenhum sistema externo, utilize o painel nativo do Clipper gratuitamente.
            </p>
          </div>

          <div className="p-6 rounded-xl bg-surface-container-low border border-outline space-y-3">
            <div className="w-9 h-9 rounded-lg bg-surface-paper border border-outline flex items-center justify-center text-accent">
              <ArrowLeftRight className="w-4 h-4" />
            </div>
            <div className="font-headline font-semibold text-base text-primary">
              2. Sincronia bidirecional ao vivo
            </div>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Os horários livres dos seus barbeiros são espelhados em tempo real no Clipper,
              respeitando bloqueios, intervalos e durações configuradas na sua plataforma.
            </p>
          </div>

          <div className="p-6 rounded-xl bg-surface-container-low border border-outline space-y-3">
            <div className="w-9 h-9 rounded-lg bg-surface-paper border border-outline flex items-center justify-center text-live">
              <CalendarCheck2 className="w-4 h-4" />
            </div>
            <div className="font-headline font-semibold text-base text-primary">
              3. Reserva gravada onde você já trabalha
            </div>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              O cliente encontra sua barbearia no Clipper e agenda em segundos; a marcação é
              registrada automaticamente na sua ferramenta de origem, sem conflito de horários.
            </p>
          </div>
        </div>

        {/* Subtle Compatibility Strip */}
        <div className="pt-6 border-t border-outline flex flex-wrap items-center justify-between gap-4 text-xs text-on-surface-variant">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-on-surface">Compatível com:</span>
            {['API REST & Webhooks', 'Agendas Próprias / ERPs', 'Google Calendar', 'Painel Nativo Clipper'].map(
              (item) => (
                <span
                  key={item}
                  className="px-3 py-1 rounded-full bg-surface-container-low border border-outline text-xs font-medium text-on-surface-variant"
                >
                  {item}
                </span>
              ),
            )}
          </div>
          <span className="inline-flex items-center gap-1.5 text-live font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-live" />
            Zero conflito de horários
          </span>
        </div>
      </div>
    </section>
  );
}
