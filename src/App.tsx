import React, { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  X as CloseIcon,
  Sparkles,
  Sliders,
  RotateCcw,
  ChevronRight,
  ArrowDown,
  MousePointer2,
} from 'lucide-react';
import FestivityCanvas from './components/FestivityCanvas';
import Loader from './components/Loader';
import Footer from './components/Footer';
import { SceneControl } from './types';

// Available luxury aesthetic themes (the hero base palette)
const THEME_PRESETS = {
  roseGold: {
    id: 'roseGold',
    name: 'Royal Blue & Pearl',
    description: 'Hyper-distinct cobalt spheres floating in soft white-slate gradients.',
    cssGradient: 'radial-gradient(circle at center, #ffffff 0%, #ecefff 35%, #c2d1ff 100%)',
    primaryColor: '#2F69FF',
    color: '#2F69FF',
  },
  pinkBlush: {
    id: 'pinkBlush',
    name: 'Rose Blush & Crème',
    description: 'Sweet candy pinks and juicy strawberry accents in a pearl studio.',
    cssGradient: 'radial-gradient(circle at center, #ffffff 0%, #fff0f1 35%, #ffd1d5 100%)',
    primaryColor: '#FFA6B3',
    color: '#FFC5C2',
  },
  voltLime: {
    id: 'voltLime',
    name: 'Volt Lime & Slate',
    description: 'Electric neon volt-lime against a clean white-slate horizon.',
    cssGradient: 'radial-gradient(circle at center, #ffffff 0%, #fbffe5 35%, #ebffa6 100%)',
    primaryColor: '#E1FC03',
    color: '#E1FC03',
  },
  arcticBlue: {
    id: 'arcticBlue',
    name: 'Arctic Sky & Crystal',
    description: 'Cool arctic crystal blues with a translucent glass sheen.',
    cssGradient: 'radial-gradient(circle at center, #ffffff 0%, #edfaff 35%, #cdeeff 100%)',
    primaryColor: '#96E5FF',
    color: '#96E5FF',
  },
} as const;

type ThemeKey = keyof typeof THEME_PRESETS;

// Background gradients matched to the scroll-driven sphere palette.
const LIME_BG = 'radial-gradient(circle at center, #ffffff 0%, #fbffe5 38%, #e8ff9c 100%)';
const PINK_BG = 'radial-gradient(circle at center, #ffffff 0%, #fff0f1 38%, #ffd1d5 100%)';

// ---------------------------------------------------------------------------
// Reveal — scroll-triggered entrance used by section content.
// ---------------------------------------------------------------------------
function Reveal({
  children,
  delay = 0,
  className = '',
  y = 42,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  y?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y, filter: 'blur(8px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, amount: 0.45 }}
      // Slow, premium ease — long settle, gentle blur clear.
      transition={{ duration: 1.5, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

export default function App() {
  const [activeTheme, setActiveTheme] = useState<ThemeKey>('roseGold');
  const [selectedColor, setSelectedColor] = useState('#2F69FF');
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Loader handshake
  const [sceneReady, setSceneReady] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [loaderGone, setLoaderGone] = useState(false);

  // Background follows the scroll-driven sphere palette (0 = hero, 1 = lime, 2 = pink)
  const [bgStage, setBgStage] = useState(0);

  // High-performance refs (no React re-render on pointer / scroll)
  const mousePosRef = useRef({ x: 99, y: 99, isDown: false });
  const controlRef = useRef<SceneControl>({ progress: 0, started: false });

  // --- Lenis smooth scroll ---
  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.09,
      wheelMultiplier: 1,
      smoothWheel: true,
    });
    let raf = 0;
    const loop = (t: number) => {
      lenis.raf(t);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
    };
  }, []);

  // --- pointer tracking (drives ball repulsion globally) ---
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      mousePosRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mousePosRef.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    const onDown = () => { mousePosRef.current.isDown = true; };
    const onUp = () => { mousePosRef.current.isDown = false; };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('mousedown', onDown);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('mouseup', onUp);
    };
  }, []);

  // --- scroll → physics progress + background stage (rAF-throttled) ---
  useEffect(() => {
    let raf = 0;
    let queued = false;
    const update = () => {
      queued = false;
      const vh = window.innerHeight || 1;
      const progress = window.scrollY / vh;
      controlRef.current.progress = progress;
      const stage = progress > 1.55 ? 2 : progress > 0.7 ? 1 : 0;
      setBgStage((s) => (s === stage ? s : stage));
    };
    const onScroll = () => {
      if (!queued) {
        queued = true;
        raf = requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  const handleReady = useCallback(() => setSceneReady(true), []);
  const handleLoaderDone = useCallback(() => {
    setRevealed(true);
    controlRef.current.started = true;
    setLoaderGone(true);
  }, []);
  const noop = useCallback(() => {}, []);

  const heroGradient = () => {
    const hex = selectedColor.toLowerCase();
    if (hex === '#ffc5c2' || hex === '#ffa19e') return PINK_BG;
    if (hex === '#e1fc03') return LIME_BG;
    if (hex === '#96e5ff') return 'radial-gradient(circle at center, #ffffff 0%, #edfaff 35%, #cdeeff 100%)';
    if (hex === '#2f69ff') return 'radial-gradient(circle at center, #ffffff 0%, #ecefff 35%, #c2d1ff 100%)';
    return THEME_PRESETS[activeTheme].cssGradient;
  };
  const background = bgStage === 2 ? PINK_BG : bgStage === 1 ? LIME_BG : heroGradient();

  return (
    <div className="relative w-full">
      {/* Fixed background gradient behind everything — eases between palettes */}
      <div
        className="fixed inset-0 -z-10"
        style={{ background, transition: 'background 1.2s cubic-bezier(0.65,0,0.35,1)' }}
      />

      {/* THREE.JS WEBGL — fixed, spans the whole scroll journey */}
      <FestivityCanvas
        key={selectedColor}
        onInteract={noop}
        onReady={handleReady}
        mousePosRef={mousePosRef}
        controlRef={controlRef}
        ballColor={selectedColor}
      />

      {/* LOADER */}
      {!loaderGone && <Loader ready={sceneReady} onDone={handleLoaderDone} />}

      {/* HEADER */}
      <motion.header
        initial={{ opacity: 0, y: -16 }}
        animate={revealed ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="fixed top-0 inset-x-0 h-20 md:h-24 z-30 px-6 md:px-12 flex items-center justify-between font-sans pointer-events-none"
      >
        <div className="pointer-events-auto flex items-center gap-2">
          <span className="font-display font-black text-lg md:text-xl tracking-[0.25em] text-neutral-950 select-none">
            GRAVITY
          </span>
        </div>

        <nav className="hidden md:flex absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 items-center gap-12 font-raleway text-[14px] font-medium text-neutral-950">
          {['Works', 'Services', 'Team', 'Story', 'Contact'].map((l) => (
            <span key={l} className="hover:opacity-60 cursor-pointer pointer-events-auto transition-opacity duration-200">
              {l}
            </span>
          ))}
        </nav>

        <div className="flex items-center gap-2.5 md:gap-3 pointer-events-auto">
          <button
            onClick={() => setIsMenuOpen(true)}
            aria-label="Open studio controls"
            className="w-10 h-10 md:w-11 md:h-11 rounded-full border border-white/40 bg-white/20 backdrop-blur-xl shadow-[inset_0_1.5px_2px_rgba(255,255,255,0.7),_0_8px_30px_rgba(0,0,0,0.04)] hover:bg-white/30 flex items-center justify-center text-neutral-950 transition-all duration-300 cursor-pointer"
          >
            <Sliders className="w-4 h-4" />
          </button>

          <button className="flex items-center gap-3 md:gap-[14px] pl-5 md:pl-6 pr-1.5 py-1.5 rounded-full border border-t-white/90 border-b-white/85 border-x-white/10 bg-white/12 backdrop-blur-xl shadow-[inset_0_1.5px_2px_rgba(255,255,255,0.75),_0_8px_30px_rgba(0,0,0,0.03)] hover:bg-white/18 transition-all duration-300 group cursor-pointer relative overflow-hidden">
            <span className="font-raleway font-medium text-[13px] md:text-[14px] text-neutral-950 select-none pb-[1px] relative z-10">
              Contact us
            </span>
            <div className="w-8 h-8 rounded-full bg-[radial-gradient(circle_at_50%_30%,_#5175ff_0%,_#0e2ac5_55%,_#020b40_100%)] border border-white/85 flex items-center justify-center text-white shadow-[inset_0_3px_5px_rgba(255,255,255,0.7),_0_4px_8px_rgba(14,42,197,0.25)] group-hover:scale-105 transition-transform duration-300 relative z-10">
              <ChevronRight className="w-4 h-4 stroke-[2.5]" />
            </div>
          </button>
        </div>
      </motion.header>

      {/* ===================== SECTION 01 — HERO ===================== */}
      <section className="relative z-10 min-h-[100svh] w-full flex items-end pointer-events-none">
        <motion.div
          initial={{ opacity: 0 }}
          animate={revealed ? { opacity: 1 } : {}}
          transition={{ duration: 0.6 }}
          className="w-full px-6 md:px-12 pb-12 md:pb-14"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
            <div className="flex flex-col gap-3.5 items-start">
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={revealed ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.8, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
                className="font-raleway font-medium text-xs md:text-[14px] tracking-[0.05em] text-[#0E2AC5] uppercase select-none mb-4 md:mb-[24px]"
              >
                [ Digital studio ]
              </motion.div>
              <motion.span
                initial={{ opacity: 0, y: 22 }}
                animate={revealed ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 1, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="font-raleway font-medium text-[2.6rem] leading-[0.95] sm:text-6xl md:text-[90px] md:leading-none text-neutral-950 tracking-tighter select-none md:whitespace-nowrap"
              >
                Less noise. More gravity.
              </motion.span>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={revealed ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.8, delay: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="md:w-[260px] pb-1 md:pb-2.5 flex-shrink-0 text-left"
            >
              <p className="font-raleway font-medium text-[15px] leading-[1.35] text-neutral-950">
                We design digital experiences that remove distraction and amplify presence.
              </p>
              {/* Copyright / agency credit, hero aesthetic */}
              <p className="font-mono text-[10px] tracking-[0.18em] uppercase text-neutral-500 mt-5">
                © 2026 — Independent digital agency
              </p>
              <div className="hidden md:flex items-center gap-2 mt-4 text-neutral-500 animate-pulse">
                <ArrowDown className="w-3.5 h-3.5" />
                <span className="font-mono text-[10px] tracking-[0.2em] uppercase">Scroll</span>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </section>

      {/* ===================== SECTION 02 — DROP ===================== */}
      <section className="relative z-10 min-h-[100svh] w-full flex items-center pt-32 md:pt-40 pb-40 px-6 md:px-12 pointer-events-none">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start pointer-events-auto">
          {/* Left: heading + copy — flush to the page grid like every section */}
          <div className="lg:col-span-7">
            <Reveal>
              <span className="font-mono text-[11px] tracking-[0.25em] uppercase text-[#0E2AC5]/80">
                [ 02 — Physics ]
              </span>
            </Reveal>
            <Reveal delay={0.1}>
              <h2 className="mt-6 font-raleway font-medium text-[2.6rem] leading-[1.0] sm:text-6xl md:text-[80px] md:leading-[0.92] tracking-tight text-neutral-950">
                When structure<br className="hidden sm:block" /> lets go.
              </h2>
            </Reveal>
            <Reveal delay={0.2}>
              <p className="mt-8 max-w-lg font-raleway text-[16px] md:text-[19px] leading-[1.55] text-neutral-700">
                Keep scrolling and the field surrenders to gravity. Every sphere obeys
                real simulated physics — mass, momentum, restitution — tumbling down and
                bouncing off the floor until the energy finally settles.
              </p>
            </Reveal>
          </div>

          {/* Right: slick glass stat cards fill the former empty gap */}
          <div className="lg:col-span-5 lg:pt-3">
            <Reveal delay={0.25} className="relative flex flex-col gap-3.5">
              {[
                { n: '01', k: 'Solver', v: 'Verlet · 4 sub-steps', d: 'Stable stacking at 60fps' },
                { n: '02', k: 'Restitution', v: '0.65 — bouncy', d: 'Energy lost on every contact' },
                { n: '03', k: 'Bodies', v: 'Real-time GPU', d: 'No pre-baked animation' },
              ].map((s) => (
                <div
                  key={s.k}
                  className="group relative overflow-hidden rounded-[1.4rem] p-[1px] bg-gradient-to-b from-white/80 via-white/30 to-white/10 shadow-[0_14px_40px_-12px_rgba(14,42,197,0.18)] transition-transform duration-500 hover:-translate-y-0.5"
                >
                  <div className="relative rounded-[1.35rem] bg-white/25 backdrop-blur-xl px-6 py-5">
                    {/* top sheen */}
                    <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/90 to-transparent" />
                    <div className="pointer-events-none absolute -inset-y-8 -left-10 w-16 rotate-12 bg-white/30 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-[10px] tracking-[0.18em] text-[#0E2AC5]/70">{s.n}</span>
                      <span className="font-mono text-[10px] tracking-[0.2em] uppercase text-neutral-400">{s.k}</span>
                      <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[radial-gradient(circle_at_35%_30%,#5175ff,#0e2ac5)] shadow-[0_0_8px_rgba(47,105,255,0.6)]" />
                    </div>
                    <div className="mt-2 font-raleway font-semibold text-[18px] text-neutral-900">{s.v}</div>
                    <p className="mt-1 font-raleway text-[13px] text-neutral-500">{s.d}</p>
                  </div>
                </div>
              ))}
            </Reveal>
          </div>
        </div>
      </section>

      {/* ===================== SECTION 03 — SHAPE ===================== */}
      <section className="relative z-10 min-h-[100svh] w-full flex flex-col justify-between py-36 md:py-44 px-6 md:px-12 pointer-events-none">
        <div className="pointer-events-auto">
          <Reveal>
            <span className="font-mono text-[11px] tracking-[0.25em] uppercase text-[#0E2AC5]/80">
              [ 03 — Form ]
            </span>
          </Reveal>
          <Reveal delay={0.1}>
            <h2 className="mt-6 max-w-2xl font-raleway font-medium text-[2.6rem] leading-[1.0] sm:text-6xl md:text-[80px] md:leading-[0.92] tracking-tight text-neutral-950">
              Chaos, then form.
            </h2>
          </Reveal>
        </div>

        <div className="self-end max-w-sm text-left md:text-right pointer-events-auto">
          <Reveal delay={0.15}>
            <p className="font-raleway text-[16px] md:text-[19px] leading-[1.55] text-neutral-700">
              Out of free-fall, the field reassembles — every bubble finding its
              place in a single shape. Move your cursor through it and watch the
              order ripple, scatter, and recover.
            </p>
          </Reveal>
          <Reveal delay={0.28}>
            <div className="mt-7 inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-white/55 bg-white/35 backdrop-blur-md text-neutral-700">
              <MousePointer2 className="w-3.5 h-3.5" />
              <span className="font-mono text-[10px] tracking-[0.2em] uppercase">Swipe through it</span>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ===================== SECTION 04 — RELEASE (fly into camera) ===================== */}
      <section className="relative z-10 min-h-[100svh] w-full flex flex-col items-center justify-center text-center py-36 md:py-44 px-6 md:px-12 pointer-events-none">
        <div className="pointer-events-auto max-w-3xl">
          <Reveal>
            <span className="font-mono text-[11px] tracking-[0.25em] uppercase text-[#0E2AC5]/80">
              [ 04 — Release ]
            </span>
          </Reveal>
          <Reveal delay={0.12}>
            <h2 className="mt-7 font-raleway font-medium text-[2.8rem] leading-[1.0] sm:text-7xl md:text-[88px] md:leading-[0.92] tracking-tight text-neutral-950">
              And then,<br /> weightless.
            </h2>
          </Reveal>
          <Reveal delay={0.24}>
            <p className="mt-8 mx-auto max-w-md font-raleway text-[16px] md:text-[19px] leading-[1.55] text-neutral-700">
              The whole field lifts off the screen and rushes past you — every sphere
              accelerating into the lens until nothing remains but light. Less noise.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ===================== FOOTER ===================== */}
      <Footer />

      {/* ===================== STUDIO CONTROLS DRAWER ===================== */}
      <AnimatePresence>
        {isMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMenuOpen(false)}
              className="fixed inset-0 bg-neutral-950/20 backdrop-blur-sm z-40 cursor-pointer"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 220 }}
              className="fixed top-0 right-0 h-full w-full sm:w-[420px] max-w-full bg-white/95 backdrop-blur-xl border-l border-neutral-100 z-50 p-8 shadow-2xl flex flex-col justify-between overflow-y-auto"
            >
              <div>
                <div className="flex items-center justify-between pb-6 border-b border-neutral-100">
                  <div className="flex items-center gap-2">
                    <Sliders size={16} className="text-neutral-900" />
                    <span className="font-display font-black text-sm tracking-[0.2em] uppercase text-neutral-950">
                      Studio Controls
                    </span>
                  </div>
                  <button
                    onClick={() => setIsMenuOpen(false)}
                    className="w-10 h-10 rounded-full border border-neutral-100 hover:border-neutral-900 hover:bg-neutral-50 flex items-center justify-center text-neutral-500 hover:text-neutral-900 active:scale-95 transition-all cursor-pointer"
                  >
                    <CloseIcon size={16} />
                  </button>
                </div>

                <p className="text-xs text-neutral-400 font-mono mt-4 leading-relaxed italic">
                  Set the hero sphere palette. As you scroll, the scene morphs to volt-lime,
                  then rose-pink as the heart assembles.
                </p>

                <div className="mt-8">
                  <h3 className="text-[10px] font-mono tracking-[0.2em] font-bold text-neutral-800 uppercase mb-4 flex items-center gap-1.5">
                    <Sparkles size={11} className="text-neutral-800" />
                    Hero Palette Shaders
                  </h3>
                  <div className="grid grid-cols-1 gap-3.5">
                    {Object.values(THEME_PRESETS).map((preset) => (
                      <button
                        key={preset.id}
                        onClick={() => {
                          setActiveTheme(preset.id as ThemeKey);
                          setSelectedColor(preset.color);
                        }}
                        className={`group relative text-left p-4 rounded-xl border transition-all cursor-pointer ${
                          activeTheme === preset.id
                            ? 'border-neutral-950 bg-neutral-950 text-white shadow-md scale-[1.02]'
                            : 'border-neutral-200/60 bg-white/50 hover:bg-neutral-50 hover:border-neutral-400 text-neutral-900'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-sans font-bold text-xs tracking-wide">{preset.name}</span>
                          <div
                            className="w-3 h-3 rounded-full border border-white/20 shadow-inner group-hover:scale-125 transition-transform"
                            style={{ backgroundColor: preset.primaryColor }}
                          />
                        </div>
                        <p className={`text-[10px] mt-1.5 leading-relaxed ${activeTheme === preset.id ? 'text-neutral-300' : 'text-neutral-400'}`}>
                          {preset.description}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-neutral-100 mt-10">
                <div className="flex items-center justify-between text-[9px] font-mono text-neutral-400">
                  <span>RENDER ENGINE</span>
                  <span>THREE.JS WEBGL</span>
                </div>
                <div className="flex items-center justify-between text-[9px] font-mono text-neutral-400 mt-1">
                  <span>DYNAMICS SOLVER</span>
                  <span>3D COLLISION VERLET</span>
                </div>
                <button
                  onClick={() => { setActiveTheme('roseGold'); setSelectedColor('#2F69FF'); }}
                  className="w-full mt-4 flex items-center justify-center gap-1.5 py-2.5 rounded-lg border border-neutral-200 hover:border-neutral-950 hover:bg-neutral-50 transition-all font-mono text-[10px] text-neutral-700 hover:text-neutral-950 font-bold active:scale-95 cursor-pointer"
                >
                  <RotateCcw size={10} />
                  Reset Defaults
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
