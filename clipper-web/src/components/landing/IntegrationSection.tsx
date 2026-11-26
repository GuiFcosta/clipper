import { ArrowLeftRight, ArrowRight, CalendarCheck2, Layers } from 'lucide-react';
import { motion, useScroll, useSpring, useTransform } from 'motion/react';
import { useRef } from 'react';
import { Link } from 'react-router-dom';

const HAIR_TICKS = Array.from({ length: 28 }, (_, i) => i);

export function IntegrationSection() {
  const trackRef = useRef<HTMLDivElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ['start 92%', 'end 18%'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 24,
    mass: 0.35,
  });

  // Horizontal travel across the track as user scrolls down
  const toolLeft = useTransform(smoothProgress, [0, 1], ['4%', '94%']);
  const trimmedWidth = useTransform(smoothProgress, [0, 1], ['4%', '94%']);

  // Clipper motor micro-vibration & blade teeth oscillation while scrolling
  const clipperY = useTransform(smoothProgress, (p) => Math.sin(p * Math.PI * 36) * 1.4);
  const teethShiftY = useTransform(smoothProgress, (p) => (Math.sin(p * Math.PI * 44) > 0 ? 0.5 : -0.5));

  return (
    <section id="integracao" className="w-full max-w-7xl mx-auto px-6 lg:px-12 py-12">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="bg-surface-paper border border-outline rounded-2xl p-8 lg:p-12 shadow-[0_4px_20px_-2px_rgba(25,31,40,0.04)] space-y-10"
      >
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

        {/* Scroll-Driven Pixel-Art Clipper Trim Track */}
        <div
          ref={trackRef}
          className="rounded-xl bg-surface-container-low border border-outline p-4 sm:px-5 sm:py-4 flex flex-col md:flex-row items-center justify-between gap-4"
        >
          {/* Left Endpoint */}
          <div className="px-4 py-2.5 rounded-xl bg-surface-paper border border-outline text-xs font-semibold text-primary flex items-center gap-2 shrink-0 whitespace-nowrap shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
            <span>Clipper Hub</span>
          </div>

          {/* Center Interactive Trim Line */}
          <div className="relative flex-1 w-full h-12 flex items-center select-none overflow-hidden px-2">
            {/* Untrimmed comb / hair guide ticks across the full track */}
            <div className="absolute inset-x-3 flex items-center justify-between pointer-events-none">
              {HAIR_TICKS.map((idx) => (
                <div
                  key={idx}
                  className="flex flex-col items-center gap-1"
                  style={{
                    height: idx % 2 === 0 ? '18px' : '12px',
                  }}
                >
                  <span className="w-[1.5px] h-full rounded-full bg-slate-300/90" />
                </div>
              ))}
            </div>

            {/* Base untrimmed dashed line */}
            <div className="w-full border-t border-dashed border-slate-300" />

            {/* Trimmed precision line behind the pixel-art clipper */}
            <motion.div
              style={{ width: trimmedWidth }}
              className="absolute left-0 h-5 bg-surface-container-low flex items-center overflow-hidden pointer-events-none"
            >
              <div className="w-full h-[2px] bg-gradient-to-r from-primary/30 via-accent to-accent rounded-full" />
            </motion.div>

            {/* Pixel-Art Barber Clipper (horizontal, facing right) */}
            <motion.div
              style={{ left: toolLeft, y: clipperY }}
              className="absolute -translate-x-1/2 z-20 pointer-events-none drop-shadow-[0_2px_4px_rgba(25,31,40,0.22)]"
              aria-hidden="true"
            >
              <svg
                width="44"
                height="28"
                viewBox="0 0 22 14"
                shapeRendering="crispEdges"
                xmlns="http://www.w3.org/2000/svg"
              >
                {/* Cord / tail on left */}
                <rect x="0" y="6" width="2" height="2" fill="#475569" />

                {/* Main clipper body silhouette */}
                <rect x="2" y="4" width="12" height="6" fill="#191F28" />
                <rect x="3" y="3" width="11" height="8" fill="#191F28" />
                <rect x="13" y="2" width="3" height="10" fill="#191F28" />

                {/* Top highlight bevel */}
                <rect x="4" y="4" width="8" height="1" fill="#334155" />
                <rect x="13" y="3" width="2" height="1" fill="#475569" />

                {/* Grip texture pixels */}
                <rect x="4" y="6" width="1" height="2" fill="#2B3544" />
                <rect x="6" y="6" width="1" height="2" fill="#2B3544" />

                {/* Burnt-orange power switch & accent stripe */}
                <rect x="8" y="5" width="3" height="4" fill="#D94E1F" />
                <rect x="9" y="6" width="1" height="2" fill="#FFFFFF" />

                {/* Metallic guard plate */}
                <rect x="16" y="2" width="2" height="10" fill="#94A3B8" />
                <rect x="16" y="3" width="1" height="8" fill="#CBD5E1" />

                {/* Oscillating pixel clipper teeth facing right */}
                <motion.g style={{ y: teethShiftY }}>
                  <rect x="18" y="2" width="3" height="1" fill="#64748B" />
                  <rect x="18" y="4" width="3" height="1" fill="#64748B" />
                  <rect x="18" y="6" width="3" height="1" fill="#64748B" />
                  <rect x="18" y="8" width="3" height="1" fill="#64748B" />
                  <rect x="18" y="10" width="3" height="1" fill="#64748B" />
                  <rect x="20" y="2" width="1" height="1" fill="#CBD5E1" />
                  <rect x="20" y="6" width="1" height="1" fill="#CBD5E1" />
                  <rect x="20" y="10" width="1" height="1" fill="#CBD5E1" />
                </motion.g>
              </svg>
            </motion.div>
          </div>

          {/* Right Endpoint */}
          <div className="px-4 py-2.5 rounded-xl bg-surface-paper border border-outline text-xs font-semibold text-primary flex items-center gap-2 shrink-0 whitespace-nowrap shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-live" />
            <span>Sua Plataforma Atual ou Nativa</span>
          </div>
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
            {[
              'API REST & Webhooks',
              'Agendas Próprias / ERPs',
              'Google Calendar',
              'Painel Nativo Clipper',
            ].map((item) => (
              <span
                key={item}
                className="px-3 py-1 rounded-full bg-surface-container-low border border-outline text-xs font-medium text-on-surface-variant"
              >
                {item}
              </span>
            ))}
          </div>
          <span className="inline-flex items-center gap-1.5 text-live font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-live" />
            Zero conflito de horários
          </span>
        </div>
      </motion.div>
    </section>
  );
}
