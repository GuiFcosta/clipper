import { Calendar, Clock, Compass, Palette, Store, User } from 'lucide-react';

export function SchedulingEngineSection() {
  return (
    <section id="como-funciona" className="w-full max-w-7xl mx-auto px-6 lg:px-12 pt-8 pb-12">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Para Clientes */}
        <div className="bg-surface-paper border border-outline rounded-2xl p-8 lg:p-10 shadow-[0_4px_20px_-2px_rgba(25,31,40,0.04)] flex flex-col gap-6">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-surface-container-low flex items-center justify-center text-primary">
              <User className="w-5 h-5" />
            </div>
            <h3 className="font-headline font-semibold text-2xl text-primary tracking-tight">
              Para Clientes
            </h3>
          </div>

          <div className="flex flex-col gap-5">
            <div className="flex items-start gap-3.5">
              <Clock className="w-5 h-5 text-on-surface-variant shrink-0 mt-0.5" />
              <div>
                <p className="font-headline font-medium text-base text-on-surface">
                  Disponibilidade real, sem mensagens
                </p>
                <p className="text-sm text-on-surface-variant mt-0.5 leading-relaxed">
                  Veja exatamente qual cadeira está livre agora e reserve em três toques.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <Compass className="w-5 h-5 text-on-surface-variant shrink-0 mt-0.5" />
              <div>
                <p className="font-headline font-medium text-base text-on-surface">
                  Descoberta por atmosfera
                </p>
                <p className="text-sm text-on-surface-variant mt-0.5 leading-relaxed">
                  Filtre por estilo de estúdio, bairro e especialidade do barbeiro.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Para Donos de Barbearia */}
        <div className="bg-surface-paper border border-outline rounded-2xl p-8 lg:p-10 shadow-[0_4px_20px_-2px_rgba(25,31,40,0.04)] flex flex-col gap-6">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-surface-container-low flex items-center justify-center text-primary">
              <Store className="w-5 h-5" />
            </div>
            <h3 className="font-headline font-semibold text-2xl text-primary tracking-tight">
              Para Donos de Barbearia
            </h3>
          </div>

          <div className="flex flex-col gap-5">
            <div className="flex items-start gap-3.5">
              <Calendar className="w-5 h-5 text-on-surface-variant shrink-0 mt-0.5" />
              <div>
                <p className="font-headline font-medium text-base text-on-surface">
                  Agenda organizada e sem faltas
                </p>
                <p className="text-sm text-on-surface-variant mt-0.5 leading-relaxed">
                  Lembretes automáticos e gestão de cadeiras em tempo real para sua equipe.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <Palette className="w-5 h-5 text-on-surface-variant shrink-0 mt-0.5" />
              <div>
                <p className="font-headline font-medium text-base text-on-surface">
                  Vitrine que respeita sua marca
                </p>
                <p className="text-sm text-on-surface-variant mt-0.5 leading-relaxed">
                  Seu espaço apresentado com fotografia editorial e curadoria limpa.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
