import {
  ArrowLeftRight,
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  MapPin,
  Palette,
  ShieldCheck,
  Sparkles,
  Store,
  Webhook,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Footer } from '../components/landing/Footer';
import { Navbar } from '../components/landing/Navbar';

const ADVANTAGES = [
  {
    icon: Palette,
    title: 'Identidade preservada',
    description:
      'O Clipper atua como uma moldura neutra. Seu estúdio aparece com suas próprias fotos, atmosfera e posicionamento — seja clássico, street ou minimalista.',
  },
  {
    icon: MapPin,
    title: 'Descoberta no mapa ao vivo',
    description:
      'Clientes na sua região visualizam suas cadeiras livres no exato momento em que procuram um corte ou barba, preenchendo horários ociosos.',
  },
  {
    icon: ShieldCheck,
    title: 'Zero conflito e menos faltas',
    description:
      'Sincronia precisa com intervalos de higienização e confirmações rápidas, evitando overbooking e reduzindo ausências sem aviso.',
  },
  {
    icon: ArrowLeftRight,
    title: 'Liberdade de ferramenta',
    description:
      'Use o painel de gestão completo do Clipper gratuitamente ou mantenha o sistema de marcação online que sua barbearia já utiliza.',
  },
];

const SIGNUP_STEPS = [
  {
    step: '01',
    title: 'Crie sua conta de estúdio',
    description:
      'Acesse a página de registro, selecione o perfil "Sou Barbearia" e informe os dados básicos da sua unidade (nome, endereço e contato).',
  },
  {
    step: '02',
    title: 'Monte a vitrine do seu espaço',
    description:
      'Adicione fotografias reais do ambiente, escolha a tag de estilo que representa sua casa e destaque seus diferenciais (café, vinil, lounge, etc.).',
  },
  {
    step: '03',
    title: 'Configure equipe e serviços',
    description:
      'Cadastre cada barbeiro, seus horários de expediente, valores e durações exatas de cada procedimento (corte, barba, combos).',
  },
  {
    step: '04',
    title: 'Fique visível no Radar Ao Vivo',
    description:
      'Pronto! Suas cadeiras passam a aparecer no mapa do Clipper e você gerencia tudo pelo Painel B2B com check-in por QR Code.',
  },
];

const INTEGRATION_STEPS = [
  {
    step: '01',
    title: 'Selecione "Já uso outro sistema"',
    description:
      'Durante o onboarding no Painel B2B, escolha o modo de Agenda Externa em vez de usar a agenda nativa do Clipper.',
  },
  {
    step: '02',
    title: 'Conecte sua plataforma atual',
    description:
      'Informe a chave de API, webhook ou conecte sua agenda (ERPs de barbearia, sistemas próprios ou Google Calendar) em poucos cliques.',
  },
  {
    step: '03',
    title: 'Mapeie barbeiros e serviços',
    description:
      'Vincule os profissionais e procedimentos do seu sistema atual aos cards do Clipper para garantir durações e preços 100% idênticos.',
  },
  {
    step: '04',
    title: 'Receba marcações no seu sistema',
    description:
      'Quando um cliente reserva pelo Clipper, o agendamento é gravado automaticamente na plataforma que você já usa no dia a dia.',
  },
];

export function ForBarbershopsPage() {
  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      <Navbar />

      <main className="w-full pt-16 flex-1">
        {/* Hero */}
        <section className="w-full max-w-7xl mx-auto px-6 lg:px-12 pt-14 pb-16">
          <div className="bg-surface-paper border border-outline rounded-2xl p-8 lg:p-14 shadow-[0_4px_20px_-2px_rgba(25,31,40,0.05)] flex flex-col lg:flex-row lg:items-center justify-between gap-10">
            <div className="max-w-2xl space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-container-low border border-outline text-xs font-medium text-on-surface-variant">
                <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                <span>Para Donos de Barbearia &amp; Estúdios Independentes</span>
              </div>

              <h1 className="font-headline font-semibold text-4xl sm:text-[44px] leading-[1.15] tracking-tight text-primary">
                Sua barbearia em destaque, sem perder sua identidade.
              </h1>

              <p className="text-base text-on-surface-variant leading-relaxed">
                O Clipper conecta clientes da sua região diretamente às suas cadeiras livres —
                respeitando o estilo do seu espaço e permitindo que você use o nosso sistema ou
                integre a plataforma de marcação que já utiliza.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/register"
                  className="px-6 py-3.5 rounded-xl bg-accent text-on-accent text-sm font-medium hover:opacity-90 transition-opacity inline-flex items-center gap-2"
                >
                  <span>Inscrever minha barbearia</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/b2b"
                  className="px-6 py-3.5 rounded-xl bg-surface-container-low border border-outline text-on-surface text-sm font-medium hover:bg-surface-container transition-colors"
                >
                  Ver Painel B2B
                </Link>
              </div>
            </div>

            <div className="lg:w-80 bg-surface-container-low border border-outline rounded-2xl p-6 space-y-4 shrink-0">
              <div className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                Resumo da parceria
              </div>
              <div className="space-y-3 text-sm">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-live shrink-0 mt-0.5" />
                  <span>Setup completo em até 15 minutos</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-live shrink-0 mt-0.5" />
                  <span>Compatível com agenda própria via API</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-live shrink-0 mt-0.5" />
                  <span>Sem mensalidade fixa de adesão</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-live shrink-0 mt-0.5" />
                  <span>Presença imediata no Mapa Ao Vivo</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Advantages */}
        <section className="w-full max-w-7xl mx-auto px-6 lg:px-12 py-10 space-y-8">
          <div className="space-y-2 max-w-2xl">
            <span className="text-[11px] font-semibold text-accent uppercase tracking-widest">
              Vantagens Clipper
            </span>
            <h2 className="font-headline font-semibold text-3xl text-primary tracking-tight">
              Por que estar no Clipper?
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {ADVANTAGES.map((adv) => {
              const Icon = adv.icon;
              return (
                <div
                  key={adv.title}
                  className="bg-surface-paper border border-outline rounded-2xl p-6 shadow-[0_4px_20px_-2px_rgba(25,31,40,0.04)] space-y-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-surface-container-low flex items-center justify-center text-primary">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-headline font-semibold text-lg text-primary">{adv.title}</h3>
                  <p className="text-sm text-on-surface-variant leading-relaxed">
                    {adv.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Step-by-step 1: Inscrição */}
        <section className="w-full max-w-7xl mx-auto px-6 lg:px-12 py-12 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                <Store className="w-4 h-4 text-accent" />
                <span>Passo a passo 01</span>
              </div>
              <h2 className="font-headline font-semibold text-3xl text-primary tracking-tight">
                Como fazer a inscrição da sua barbearia
              </h2>
            </div>
            <Link
              to="/register"
              className="text-sm font-medium text-primary hover:text-accent transition-colors inline-flex items-center gap-1"
            >
              <span>Começar cadastro agora</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {SIGNUP_STEPS.map((item) => (
              <div
                key={item.step}
                className="bg-surface-paper border border-outline rounded-2xl p-6 shadow-[0_4px_20px_-2px_rgba(25,31,40,0.04)] flex flex-col gap-3"
              >
                <span className="font-mono text-xs font-semibold text-accent">
                  ETAPA {item.step}
                </span>
                <h3 className="font-headline font-semibold text-base text-primary">{item.title}</h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Step-by-step 2: Integração com plataforma existente */}
        <section className="w-full max-w-7xl mx-auto px-6 lg:px-12 py-12 space-y-8">
          <div className="bg-surface-paper border border-outline rounded-2xl p-8 lg:p-12 shadow-[0_4px_20px_-2px_rgba(25,31,40,0.05)] space-y-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-accent uppercase tracking-wider">
                  <Webhook className="w-4 h-4" />
                  <span>Passo a passo 02 • Integração</span>
                </div>
                <h2 className="font-headline font-semibold text-3xl text-primary tracking-tight">
                  Já usa outra plataforma de marcações? Veja como integrar
                </h2>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  Você não precisa abandonar o sistema que sua equipe já usa. Conecte sua
                  plataforma atual ao Clipper e receba os agendamentos diretamente nela, em tempo
                  real.
                </p>
              </div>

              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-live/10 text-live text-xs font-medium shrink-0 self-start lg:self-auto">
                <CalendarCheck2 className="w-4 h-4" />
                <span>Sincronia bidirecional em tempo real</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {INTEGRATION_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="bg-surface-container-low border border-outline rounded-xl p-5 flex flex-col gap-2.5"
                >
                  <span className="font-mono text-xs font-semibold text-primary">
                    INTEGRAÇÃO {item.step}
                  </span>
                  <h3 className="font-headline font-semibold text-base text-primary">
                    {item.title}
                  </h3>
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="w-full max-w-7xl mx-auto px-6 lg:px-12 pb-20 pt-4">
          <div className="bg-primary text-white rounded-2xl p-8 lg:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-slate-300">
                <Sparkles className="w-4 h-4 text-accent" />
                <span>Pronto para começar?</span>
              </div>
              <h3 className="font-headline font-semibold text-2xl lg:text-3xl">
                Coloque seu estúdio no mapa hoje mesmo.
              </h3>
              <p className="text-sm text-slate-300">
                Crie sua conta gratuitamente ou fale com nossa equipe para ativar a integração com
                seu sistema atual.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/register"
                className="px-6 py-3.5 rounded-xl bg-accent text-white text-sm font-medium hover:opacity-90 transition-opacity inline-flex items-center gap-2"
              >
                <span>Credenciar meu estilo</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
