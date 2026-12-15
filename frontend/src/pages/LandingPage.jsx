import { Component, Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  LuSprout,
  LuArrowRight,
  LuMapPin,
  LuChevronDown,
  LuRuler,
  LuLayers,
} from 'react-icons/lu';
import AgronomyPipeline from '../components/landing/AgronomyPipeline';
import ClosingSheet from '../components/landing/ClosingSheet';
import { CountUp, Magnet, SplitText, SpotlightCard } from '../components/landing/ReactBits';

gsap.registerPlugin(ScrollTrigger);

// Scène 3D (three.js, ~1 Mo, et modèle de 8 Mo) chargée à part : le texte de la page
// s'affiche sans l'attendre (CDC §4.3, chargement < 3 s).
const SmartParcelScene = lazy(() => import('../components/landing/SmartParcelScene'));

// Économiseur de données ou réseau 2G : la page reste complète, sans la scène 3D.
const lightMode = () => {
  const connection = typeof navigator === 'undefined' ? null : navigator.connection;
  return Boolean(connection && (connection.saveData || /(^|-)2g$/.test(connection.effectiveType || '')));
};

// Sans WebGL ou si la scène ne se charge pas (hors ligne), la page s'affiche sans elle.
class SceneBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function LandingPage() {
  const scrollRef = useRef(0);
  const mouseRef = useRef({ x: 0, y: 0 });
  const lenisRef = useRef(null);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const lenis = new Lenis({
      lerp: reduced ? 1 : 0.08,
      smoothWheel: !reduced,
      wheelMultiplier: 0.9,
    });
    lenisRef.current = lenis;

    let lastScrolled = false;
    lenis.on('scroll', () => {
      ScrollTrigger.update();
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const progress = maxScroll > 0 ? window.scrollY / maxScroll : 0;
      scrollRef.current = Math.max(0, Math.min(1, progress));

      const nextScrolled = window.scrollY > 32;
      if (nextScrolled !== lastScrolled) {
        lastScrolled = nextScrolled;
        setIsScrolled(nextScrolled);
      }
    });

    const tick = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    if (!reduced) {
      gsap.fromTo(
        '.hero-stagger',
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.85,
          stagger: 0.1,
          delay: 0.15,
          ease: 'power3.out',
        }
      );
    }

    gsap.utils.toArray('.reveal-card').forEach((card) => {
      gsap.fromTo(
        card,
        { y: 36, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.85,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: card,
            start: 'top 84%',
            toggleActions: 'play none none reverse',
          },
        }
      );
    });

    const handleMouseMove = (e) => {
      mouseRef.current = {
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: -(e.clientY / window.innerHeight) * 2 + 1,
      };
    };
    window.addEventListener('mousemove', handleMouseMove);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
      ScrollTrigger.getAll().forEach((st) => st.kill());
    };
  }, []);

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, {
        duration: 1.5,
        easing: (t) => 1 - Math.pow(1 - t, 4),
      });
    } else {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="relative min-h-screen text-[#0F172A] selection:bg-[#DCFCE7] selection:text-[#166534]">
      {/* Fixed 3D Smart Parcel Canvas */}
      {!lightMode() && (
        <SceneBoundary>
          <Suspense fallback={null}>
            <SmartParcelScene scrollRef={scrollRef} mouseRef={mouseRef} />
          </Suspense>
        </SceneBoundary>
      )}

      {/* Subtle Architectural Vertical Hairlines */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1] hidden lg:flex justify-between px-[28%] opacity-45"
      >
        <span className="w-px h-full bg-emerald-950/[0.05]" />
        <span className="w-px h-full bg-emerald-950/[0.05]" />
      </div>

      {/* Subtle paper/film grain */}
      <div className="grain-light" aria-hidden="true" />

      {/* Navbar: transparent over Hero, frosted bar when scrolled */}
      <header
        className={`fixed top-0 left-0 right-0 z-50 px-4 sm:px-6 lg:px-10 transition-all duration-300 ${
          isScrolled
            ? 'py-3 bg-[#F4F7F4]/90 backdrop-blur-xl border-b border-emerald-950/10 shadow-[0_6px_28px_-10px_rgba(6,78,59,0.1)]'
            : 'py-4 bg-transparent border-b border-transparent pointer-events-none'
        }`}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => scrollToSection('hero')}
            className="pointer-events-auto flex items-center gap-2.5 text-left cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#166534] to-[#059669] flex items-center justify-center text-white shadow-sm">
              <LuSprout className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <span className="font-display text-lg font-bold text-[#064E3B] tracking-tight leading-none">
                SmartAgri
              </span>
              <span className="font-mono-label text-[9px] text-slate-500 mt-0.5">
                Carnet 3D
              </span>
            </div>
          </button>

          <nav
            aria-label="Navigation principale"
            className="pointer-events-auto hidden md:flex items-center gap-1 p-1.5 rounded-2xl bg-white/75 backdrop-blur-md border border-emerald-950/10 shadow-xs"
          >
            {[
              { id: 'parcelles', label: 'Parcelles' },
              { id: 'meteo', label: 'Pipeline Hydrique' },
              { id: 'finances', label: 'Rentabilité' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 hover:text-[#166534] hover:bg-emerald-50/80 transition-colors cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="pointer-events-auto flex items-center gap-3">
            <Link
              to="/login"
              className="hidden sm:inline-flex px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:text-[#166534] transition-colors"
            >
              Se connecter
            </Link>
            <Magnet strength={0.18}>
              <Link
                to="/register"
                className="glint inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#166534] hover:bg-[#15803D] rounded-full shadow-sm transition-all"
              >
                <span>Commencer</span>
                <LuArrowRight className="w-4 h-4" />
              </Link>
            </Magnet>
          </div>
        </div>
      </header>

      {/* Scroll Story Content */}
      <main className="relative z-10">
        {/* ACT 1: FRAMELESS HERO */}
        <section
          id="hero"
          className="relative min-h-screen flex flex-col justify-between pt-28 pb-10 px-4 sm:px-6 lg:px-10"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_75%_at_12%_45%,rgba(244,247,244,0.92)_0%,rgba(244,247,244,0.58)_48%,transparent_80%)]"
          />

          <div className="max-w-7xl mx-auto w-full my-auto">
            <div className="max-w-xl">
              <div className="hero-stagger inline-flex items-center gap-2.5 pt-3 border-t border-emerald-950/15 font-mono-label text-[#065F46] mb-6">
                <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
                <span>Agriculture de Précision • PWA 3D</span>
              </div>

              <h1 className="font-display text-5xl sm:text-6xl lg:text-[4.25rem] font-extrabold text-slate-900 tracking-[-0.03em] leading-[0.98] mb-6">
                <SplitText delay={0.1}>
                  <span data-split-word className="inline-block mr-[0.22em]">Votre</span>
                  <span data-split-word className="inline-block mr-[0.22em]">carnet</span>
                  <span data-split-word className="inline-block mr-[0.22em]">numérique</span>
                  <span data-split-word className="inline-block mr-[0.22em]">en</span>
                  <span data-split-word className="inline-block text-accent mr-[0.22em]">3D</span>
                  <span data-split-word className="inline-block text-accent">
                    vivante
                  </span>
                </SplitText>
              </h1>

              <p className="hero-stagger text-base sm:text-lg text-slate-600 leading-relaxed max-w-md mb-8">
                Pilotez vos parcelles, anticipez le stress hydrique et mesurez votre rentabilité en TND — dans une interface pensée pour le terrain.
              </p>

              <div className="hero-stagger flex flex-wrap items-center gap-4">
                <Magnet strength={0.22}>
                  <button
                    type="button"
                    onClick={() => scrollToSection('parcelles')}
                    className="glint inline-flex items-center gap-3 pl-6 pr-2 py-2 bg-gradient-to-r from-[#166534] to-[#059669] text-white text-sm font-semibold rounded-full shadow-[0_14px_34px_-8px_rgba(22,101,52,0.45)] hover:-translate-y-0.5 transition-all cursor-pointer"
                  >
                    <span>Explorer la parcelle</span>
                    <span className="w-8 h-8 rounded-full bg-white text-[#166534] flex items-center justify-center">
                      <LuChevronDown className="w-4 h-4" />
                    </span>
                  </button>
                </Magnet>

                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-5 py-3 bg-white/80 backdrop-blur-sm hover:bg-white text-slate-700 border border-emerald-950/10 text-sm font-semibold rounded-full transition-all"
                >
                  <span>Créer un compte</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Bottom Telemetry Bar */}
          <div className="hero-stagger max-w-7xl mx-auto w-full flex flex-wrap items-end justify-between gap-4 pt-6 border-t border-emerald-950/10">
            <div className="font-mono-label text-slate-500">
              Secteur Sfax • Olivier &amp; Maraîchage
            </div>
            <div className="flex items-center gap-6">
              <div>
                <div className="font-mono-label text-slate-400">Surface active</div>
                <div className="font-display text-lg font-bold text-slate-900 tabular-nums">
                  14.5 ha
                </div>
              </div>
              <div className="h-7 w-px bg-emerald-950/10" />
              <div>
                <div className="font-mono-label text-slate-400">Coordonnées</div>
                <div className="font-display text-sm font-bold text-[#166534] tabular-nums">
                  34.7406°N, 10.7600°E
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ACT 2: PARCELLES & GPS (Right-docked Spotlight HUD panel) */}
        <section
          id="parcelles"
          className="min-h-screen flex items-center py-24 px-4 sm:px-6 lg:px-10"
        >
          <div className="max-w-7xl mx-auto w-full flex justify-end">
            <SpotlightCard className="reveal-card max-w-md w-full bg-[#F7F9F7]/88 backdrop-blur-xl border border-emerald-950/10 rounded-3xl p-7 sm:p-9 shadow-[0_20px_60px_-20px_rgba(6,78,59,0.14)]">
              <div
                aria-hidden="true"
                className="brackets pointer-events-none absolute inset-3 text-emerald-700/25"
              />

              <div className="flex items-center justify-between font-mono-label text-slate-400 mb-6">
                <span>N°01 / 04</span>
                <span className="text-[#059669]">Cartographie &amp; Sols</span>
              </div>

              <div className="w-11 h-11 rounded-2xl bg-[#DCFCE7] text-[#166534] flex items-center justify-center mb-4">
                <LuMapPin className="w-5 h-5" />
              </div>

              <h2 className="font-display text-3xl font-extrabold text-slate-900 tracking-tight mb-3">
                Chaque parcelle géolocalisée{' '}
                <span className="text-accent">
                  au mètre près
                </span>
              </h2>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-6">
                Délimitez vos exploitations avec leurs bornes GPS, surface exacte en hectares et typologie de sol pour des recommandations ciblées.
              </p>

              <div className="grid grid-cols-2 gap-3 mb-5">
                <div className="rounded-2xl bg-white border border-emerald-950/8 p-3.5">
                  <div className="flex items-center gap-1.5 font-mono-label text-slate-400">
                    <LuRuler className="w-3.5 h-3.5 text-[#166534]" />
                    <span>Surface</span>
                  </div>
                  <div className="font-display text-2xl font-bold text-slate-900 mt-1">
                    <CountUp to={14.5} decimals={1} suffix=" ha" />
                  </div>
                </div>
                <div className="rounded-2xl bg-white border border-emerald-950/8 p-3.5">
                  <div className="flex items-center gap-1.5 font-mono-label text-slate-400">
                    <LuLayers className="w-3.5 h-3.5 text-[#059669]" />
                    <span>Sol dominant</span>
                  </div>
                  <div className="font-display text-base font-bold text-slate-900 mt-2">
                    Argilo-limoneux
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-3 border-t border-emerald-950/10">
                {['4 bornes RTK', 'pH 7.4', 'Pente 2.1%'].map((chip) => (
                  <span
                    key={chip}
                    className="px-2.5 py-1 rounded-full bg-emerald-50 text-[#065F46] font-mono-label text-[10px]"
                  >
                    {chip}
                  </span>
                ))}
              </div>
            </SpotlightCard>
          </div>
        </section>

        {/* ACT 3: CULTURES & METEO (GSAP ScrollTrigger SVG Pipeline) */}
        <AgronomyPipeline />

        {/* ACT 4 & 5: RISING ROUNDED-SHOULDER CLOSING SHEET + WATERMARK FOOTER */}
        <ClosingSheet onRestart={() => scrollToSection('hero')} />
      </main>
    </div>
  );
}
