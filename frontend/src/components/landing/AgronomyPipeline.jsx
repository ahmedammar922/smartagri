import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const LEGS = [
  {
    code: '01',
    tag: 'Capteurs Sol',
    title: 'Humidité & conductivité mesurées en continu',
    body: 'Sondes capacitives à 15 cm et 45 cm de profondeur. Chaque parcelle remonte son déficit hydrique réel.',
    metric: '34%',
    unit: 'Humidité sol',
  },
  {
    code: '02',
    tag: 'Station Météo',
    title: 'Micro-climat local & évapotranspiration',
    body: 'Température foliaire, vent et rayonnement solaire croisés heure par heure pour anticiper le stress.',
    metric: '38.2°C',
    unit: 'Pic prévu 15h',
  },
  {
    code: '03',
    tag: 'Analyse Stress',
    title: 'Alerte canicule & calcul de dose optimale',
    body: 'Le moteur agronomique déclenche une vigilance Secteur Nord et calcule le volume exact en m³/ha.',
    metric: '18 m³/ha',
    unit: 'Dose recommandée',
  },
  {
    code: '04',
    tag: 'Irrigation 21h00',
    title: 'Goutte-à-goutte ciblé hors évaporation',
    body: 'Déclenchement nocturne planifié pour économiser jusqu’à 28 % d’eau sur l’ensemble de la campagne.',
    metric: '-28%',
    unit: 'Consommation eau',
  },
];

const PATH_SEGMENTS = [
  'M 90 220 C 170 220, 210 120, 310 120',
  'M 310 120 C 420 120, 450 280, 560 280',
  'M 560 280 C 670 280, 700 140, 810 140',
  'M 810 140 C 900 140, 940 220, 1030 220',
];

const NODES = [
  { x: 90, y: 220, label: 'SOL' },
  { x: 310, y: 120, label: 'MÉTÉO' },
  { x: 560, y: 280, label: 'IA STRESS' },
  { x: 810, y: 140, label: 'DOSE' },
  { x: 1030, y: 220, label: '21H00' },
];

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));

export default function AgronomyPipeline() {
  const rootRef = useRef(null);
  const segRefs = useRef([]);
  const pulseRef = useRef(null);
  const progressBarRef = useRef(null);
  const [activeLeg, setActiveLeg] = useState(0);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    let lastIdx = 0;
    const st = ScrollTrigger.create({
      trigger: root,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        const raw = self.progress;
        const u = clamp((raw - 0.05) / 0.88) * PATH_SEGMENTS.length;
        const idx = clamp(Math.floor(u), 0, PATH_SEGMENTS.length - 1);

        if (idx !== lastIdx) {
          lastIdx = idx;
          setActiveLeg(idx);
        }

        segRefs.current.forEach((path, i) => {
          if (!path) return;
          const k = clamp(u - i);
          const eased = 1 - Math.pow(1 - k, 3);
          path.style.strokeDashoffset = String(1 - eased);
          if (i === idx && pulseRef.current) {
            const len = path.getTotalLength();
            const pt = path.getPointAtLength(len * eased);
            pulseRef.current.setAttribute('transform', `translate(${pt.x} ${pt.y})`);
          }
        });

        if (progressBarRef.current) {
          progressBarRef.current.style.transform = `scaleX(${clamp(u / PATH_SEGMENTS.length)})`;
        }
      },
    });

    return () => st.kill();
  }, []);

  const current = LEGS[activeLeg];

  return (
    <section
      ref={rootRef}
      id="meteo"
      aria-labelledby="meteo-title"
      className="relative h-[240svh]"
    >
      <div className="sticky top-0 h-screen flex flex-col justify-between overflow-hidden bg-[#F4F7F4]/86 backdrop-blur-md border-y border-emerald-950/10 px-4 sm:px-6 lg:px-10 pt-22 pb-8">
        <div className="max-w-7xl mx-auto w-full flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="font-mono-label text-[#059669]">
              02 • Suivi Cultural &amp; Pipeline Hydrique
            </p>
            <h2
              id="meteo-title"
              className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight mt-2"
            >
              Du capteur au goutte-à-goutte,{' '}
              <span className="text-accent">
                tracé au scroll
              </span>
            </h2>
          </div>

          <div className="flex items-center gap-4 bg-white/90 border border-emerald-900/10 rounded-2xl px-4 py-2.5 shadow-xs">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
            <div>
              <div className="font-mono-label text-slate-500">{current.unit}</div>
              <div className="font-display text-xl font-bold text-slate-900 tabular-nums leading-tight">
                {current.metric}
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto w-full flex-1 min-h-0 flex items-center py-4">
          <svg
            viewBox="0 0 1120 380"
            className="w-full h-auto max-h-full"
            role="img"
            aria-label="Pipeline agronomique en 4 étapes : sol, météo, analyse stress, irrigation"
          >
            <g stroke="#064E3B" strokeOpacity="0.06" strokeWidth="1">
              {[90, 310, 560, 810, 1030].map((x) => (
                <line key={x} x1={x} y1="30" x2={x} y2="340" strokeDasharray="3 6" />
              ))}
              <line x1="40" y1="220" x2="1080" y2="220" />
            </g>

            {PATH_SEGMENTS.map((d, i) => (
              <path
                key={`g-${i}`}
                d={d}
                fill="none"
                stroke="#064E3B"
                strokeOpacity="0.14"
                strokeWidth="2.5"
                strokeDasharray="4 7"
              />
            ))}

            {PATH_SEGMENTS.map((d, i) => (
              <path
                key={i}
                ref={(el) => {
                  segRefs.current[i] = el;
                }}
                d={d}
                pathLength={1}
                fill="none"
                stroke={i === 2 ? '#D97706' : '#059669'}
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray="1 1"
                strokeDashoffset="1"
              />
            ))}

            {NODES.map((n, i) => {
              const reached = i <= activeLeg + 1;
              return (
                <g key={n.label} transform={`translate(${n.x} ${n.y})`}>
                  <circle
                    r="16"
                    fill={reached ? '#ECFDF5' : '#F8FAFC'}
                    stroke={reached ? '#059669' : '#CBD5E1'}
                    strokeWidth="2"
                  />
                  <circle
                    r="5"
                    fill={i === 2 && reached ? '#D97706' : reached ? '#166534' : '#94A3B8'}
                  />
                  <text
                    y="36"
                    textAnchor="middle"
                    fontFamily="Plus Jakarta Sans, Inter, sans-serif"
                    fontWeight="700"
                    fontSize="11"
                    letterSpacing="1.2"
                    fill={reached ? '#064E3B' : '#64748B'}
                  >
                    {n.label}
                  </text>
                </g>
              );
            })}

            <g ref={pulseRef} transform="translate(90 220)">
              <circle r="15" fill="#10B981" opacity="0.22" />
              <circle r="6" fill="#166534" stroke="#FFFFFF" strokeWidth="2" />
            </g>
          </svg>
        </div>

        <div className="max-w-7xl mx-auto w-full border-t border-emerald-950/10 pt-4">
          <div className="grid md:grid-cols-[auto_1fr_auto] gap-4 md:gap-10 items-end">
            <div className="font-mono-label text-[#059669]">
              Étape {current.code} / 04 • {current.tag}
            </div>
            <div>
              <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                {current.title}
              </h3>
              <p className="text-sm text-slate-600 mt-1 max-w-2xl">{current.body}</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-32 h-1.5 rounded-full bg-emerald-950/10 overflow-hidden">
                <div
                  ref={progressBarRef}
                  className="h-full w-full origin-left bg-[#166534]"
                  style={{ transform: 'scaleX(0)' }}
                />
              </div>
              <span className="font-mono-label text-slate-500 tabular-nums">
                0{activeLeg + 1}/04
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
