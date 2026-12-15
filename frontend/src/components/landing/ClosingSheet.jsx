import { Link } from 'react-router-dom';
import {
  LuTrendingUp,
  LuWifiOff,
  LuShieldCheck,
  LuArrowRight,
  LuSprout,
  LuArrowUpRight,
  LuRotateCcw,
} from 'react-icons/lu';
import { CountUp, Magnet, SpotlightCard } from './ReactBits';

export default function ClosingSheet({ onRestart }) {
  return (
    <div className="relative z-20 -mt-[8svh] rounded-t-[clamp(28px,4vw,60px)] bg-white border-t border-emerald-950/10 shadow-[0_-24px_80px_-20px_rgba(6,78,59,0.12)]">
      {/* ACT 4: RENTABILITE TND & OFFLINE BENTO */}
      <section
        id="finances"
        className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-20 sm:pt-28 pb-16"
      >
        <div className="grid lg:grid-cols-12 gap-8 items-end mb-12">
          <div className="lg:col-span-8">
            <div className="inline-flex items-center gap-2 font-mono-label text-[#059669] mb-3">
              <LuTrendingUp className="w-4 h-4" />
              <span>03 • Rentabilité &amp; Mode Hors-Ligne</span>
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight leading-[1.06]">
              Mesurez votre marge nette{' '}
              <span className="text-accent">
                en temps réel
              </span>
            </h2>
          </div>
          <p className="lg:col-span-4 text-sm sm:text-base text-slate-600 leading-relaxed">
            Comparez vos revenus de récolte et vos dépenses (intrants, main-d’œuvre, énergie) parcelle par parcelle en TND, même sans connexion internet.
          </p>
        </div>

        {/* 3-Column Spotlight Bento Grid */}
        <div className="grid md:grid-cols-3 gap-5">
          <SpotlightCard className="reveal-card group rounded-3xl bg-[#F4F7F4] border border-emerald-950/10 p-7 flex flex-col justify-between transition-transform duration-500 hover:-translate-y-1">
            <div className="flex items-center justify-between">
              <span className="font-mono-label text-slate-500">01 • Revenus Récolte</span>
              <LuArrowUpRight className="w-4 h-4 text-[#059669]" />
            </div>
            <div className="my-8">
              <div className="font-display text-4xl font-extrabold text-[#15803D]">
                <CountUp to={85680} prefix="+" />{' '}
                <span className="text-xl font-bold">TND</span>
              </div>
              <p className="text-xs text-slate-500 mt-2">
                Olivier &amp; cultures maraîchères • Campagne 2026
              </p>
            </div>
            <div className="h-1.5 w-full rounded-full bg-emerald-950/10 overflow-hidden">
              <div className="h-full w-[82%] rounded-full bg-[#10B981]" />
            </div>
          </SpotlightCard>

          <SpotlightCard
            spotlightColor="rgba(217, 119, 6, 0.14)"
            className="reveal-card group rounded-3xl bg-[#FFFBF7] border border-amber-900/10 p-7 flex flex-col justify-between transition-transform duration-500 hover:-translate-y-1"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono-label text-amber-800/80">02 • Charges &amp; Intrants</span>
              <span className="font-mono-label text-amber-700">-25%</span>
            </div>
            <div className="my-8">
              <div className="font-display text-4xl font-extrabold text-amber-700">
                <CountUp to={21400} prefix="-" />{' '}
                <span className="text-xl font-bold">TND</span>
              </div>
              <p className="text-xs text-slate-500 mt-2">
                Engrais, énergie pompage &amp; main-d’œuvre terrain
              </p>
            </div>
            <div className="h-1.5 w-full rounded-full bg-amber-950/10 overflow-hidden">
              <div className="h-full w-[28%] rounded-full bg-amber-500" />
            </div>
          </SpotlightCard>

          <SpotlightCard
            spotlightColor="rgba(52, 211, 153, 0.22)"
            className="reveal-card group rounded-3xl bg-gradient-to-br from-[#064E3B] to-[#166534] text-white p-7 flex flex-col justify-between shadow-lg transition-transform duration-500 hover:-translate-y-1"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono-label text-emerald-200">03 • Marge Nette</span>
              <span className="px-2 py-0.5 rounded-full bg-white/15 font-mono-label text-[10px] text-white">
                +75% ROI
              </span>
            </div>
            <div className="my-8">
              <div className="font-display text-4xl font-extrabold text-white">
                <CountUp to={64280} prefix="+" />{' '}
                <span className="text-xl font-bold text-emerald-200">TND</span>
              </div>
              <p className="text-xs text-emerald-100/80 mt-2">
                Résultat net consolidé • 14.5 hectares suivis
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-100 pt-3 border-t border-white/15">
              <LuWifiOff className="w-4 h-4 shrink-0" />
              <span>Synchronisation PWA hors-ligne &amp; exports CSV</span>
            </div>
          </SpotlightCard>
        </div>
      </section>

      {/* ACT 5: FINAL CTA */}
      <section id="cta" className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pb-12">
        <div className="reveal-card relative overflow-hidden rounded-[32px] bg-[#064E3B] text-white p-10 sm:p-16 text-center shadow-xl">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[520px] h-[260px] rounded-full bg-emerald-400/20 blur-3xl"
          />
          <div className="relative z-10 max-w-2xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/12 text-emerald-100 font-mono-label mb-5">
              <LuShieldCheck className="w-4 h-4" />
              <span>Application PWA • Terrain &amp; Bureau</span>
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight mb-4">
              Prêt à moderniser votre{' '}
              <span className="text-emerald-300">
                exploitation ?
              </span>
            </h2>
            <p className="text-emerald-100/85 text-sm sm:text-base leading-relaxed mb-8">
              Centralisez vos parcelles, suivez vos cultures et interventions, anticipez les aléas météo et maîtrisez votre rentabilité en TND — même hors-ligne.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3.5">
              <Magnet strength={0.22}>
                <Link
                  to="/register"
                  className="glint inline-flex items-center gap-2.5 px-7 py-3.5 bg-white text-[#064E3B] font-semibold rounded-full hover:bg-emerald-50 transition-all shadow-sm text-sm"
                >
                  <span>Commencer gratuitement</span>
                  <LuArrowRight className="w-4 h-4" />
                </Link>
              </Magnet>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-white/12 hover:bg-white/20 text-white border border-white/20 font-semibold rounded-full transition-all text-sm"
              >
                <span>Se connecter</span>
              </Link>
              <button
                type="button"
                onClick={onRestart}
                className="inline-flex items-center gap-1.5 px-4 py-3.5 text-emerald-200 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <LuRotateCcw className="w-3.5 h-3.5" />
                <span>Haut de page</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Oversized Watermark Footer */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-6 pb-10 overflow-hidden">
        <div
          aria-hidden="true"
          className="font-display font-extrabold tracking-[-0.05em] leading-[0.82] text-[clamp(3.2rem,13vw,11rem)] text-emerald-950/[0.05] select-none text-center"
        >
          SMARTAGRI
        </div>
        <div className="mt-6 pt-6 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2 font-display font-bold text-[#166534]">
            <LuSprout className="w-4 h-4" />
            <span>SmartAgri — Carnet Numérique 3D</span>
          </div>
          <p className="font-mono-label text-slate-400">
            &copy; 2026 SmartAgri • ENET&apos;Com • Ahmed Ammar &amp; Edam Abid
          </p>
        </div>
      </footer>
    </div>
  );
}
