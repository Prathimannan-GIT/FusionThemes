import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Bot, ArrowRight, Star, Layers, Code2, Zap } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useCurrency } from '../../context/CurrencyContext';
import { useTemplates } from '../../context/TemplateContext';
import { useCountUp } from '../../hooks/useFx';

const ROTATING_WORDS = ['Business', 'SaaS Apps', 'Portfolios', 'Agriculture', 'eCommerce', 'Web3'];

const QUICK_TAGS = [
  { label: 'AI SaaS', cls: 'bg-violet-100/90 text-violet-800 border-violet-300 hover:bg-violet-600 hover:text-white' },
  { label: 'Portfolio', cls: 'bg-sky-100/90 text-sky-800 border-sky-300 hover:bg-sky-600 hover:text-white' },
  { label: 'eCommerce', cls: 'bg-pink-100/90 text-pink-800 border-pink-300 hover:bg-pink-600 hover:text-white' },
  { label: 'Agriculture', cls: 'bg-lime-100/90 text-lime-800 border-lime-300 hover:bg-lime-600 hover:text-white' },
  { label: 'Web3', cls: 'bg-amber-100/90 text-amber-800 border-amber-300 hover:bg-amber-500 hover:text-white' }
];

const PARTICLE_COLORS = [
  'rgba(139, 92, 246, 0.75)',
  'rgba(236, 72, 153, 0.75)',
  'rgba(6, 182, 212, 0.75)',
  'rgba(245, 158, 11, 0.75)',
  'rgba(16, 185, 129, 0.75)'
];

const StatBox = ({ value, label, suffix = '', gradient }) => {
  const animated = useCountUp(value);
  return (
    <div className="px-4 py-3 rounded-2xl bg-white/80 border border-white shadow-lg shadow-purple-500/10 backdrop-blur-md hover:-translate-y-1 transition-transform">
      <div className={`text-2xl sm:text-3xl font-black tracking-tight tabular-nums bg-clip-text text-transparent bg-gradient-to-r ${gradient}`}>
        {animated}
        {suffix}
      </div>
      <div className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500">{label}</div>
    </div>
  );
};

const SceneCard = ({ template, style, z, rz, dur, delay, formatPrice, ringClass }) => (
  <div className="absolute fx-layer" style={style}>
    <div
      className={`fx-float-3d fx-layer w-[240px] sm:w-[276px] rounded-2xl overflow-hidden bg-white/95 backdrop-blur-xl border-2 shadow-[0_28px_60px_-16px_rgba(139,92,246,0.35),0_14px_30px_-12px_rgba(236,72,153,0.28)] ${ringClass}`}
      style={{ '--z': z, '--rz': rz, '--dur': dur, '--delay': delay }}
    >
      {template ? (
        <img src={template.image} alt={template.title} loading="eager" className="w-full h-36 sm:h-40 object-cover object-top" />
      ) : (
        <div className="w-full h-36 sm:h-40 bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-500" />
      )}
      <div className="p-3 flex items-center justify-between gap-2 bg-gradient-to-r from-white via-purple-50/50 to-pink-50/50">
        <div className="min-w-0">
          <div className="text-xs font-extrabold text-slate-900 truncate">{template ? template.title : 'Fusion Template'}</div>
          <div className="text-[10px] font-bold text-purple-600 truncate">
            {template ? template.categoryName : 'Premium'}
          </div>
        </div>
        <span className="shrink-0 text-xs font-black px-2.5 py-1 rounded-lg bg-gradient-to-r from-violet-600 to-fuchsia-500 text-white shadow-sm">
          {template ? formatPrice(template.price) : '$24'}
        </span>
      </div>
    </div>
  </div>
);

const FloatChip = ({ icon: Icon, text, style, z, dur, delay, tone }) => (
  <div className="absolute fx-layer" style={style}>
    <div
      className={`fx-float-3d inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/90 border backdrop-blur-md text-[11px] font-extrabold shadow-xl ${tone}`}
      style={{ '--z': z, '--dur': dur, '--delay': delay }}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span className="whitespace-nowrap">{text}</span>
    </div>
  </div>
);

const Hero3D = () => {
  const navigate = useNavigate();
  const { setSearchQuery, openAiChat } = useCart();
  const { formatPrice } = useCurrency();
  const { templates, categories, developers } = useTemplates();

  const [query, setQuery] = useState('');
  const [wordIdx, setWordIdx] = useState(0);
  const [hovering, setHovering] = useState(false);
  const innerRef = useRef(null);

  useEffect(() => {
    const id = setInterval(() => setWordIdx((i) => (i + 1) % ROTATING_WORDS.length), 2400);
    return () => clearInterval(id);
  }, []);

  const picks = useMemo(() => {
    const pool = templates.filter((t) => t.image);
    const featured = pool.filter((t) => t.isFeatured);
    const rest = pool.filter((t) => !t.isFeatured);
    return [...featured, ...rest].slice(0, 3);
  }, [templates]);

  const particles = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        left: `${(i * 37 + 11) % 100}%`,
        size: 6 + (i % 4) * 3,
        dur: 9 + (i % 7) * 2,
        delay: -((i % 9) * 1.4),
        dx: ((i % 5) - 2) * 26,
        color: PARTICLE_COLORS[i % PARTICLE_COLORS.length]
      })),
    []
  );

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) {
      setSearchQuery(query.trim());
      navigate('/templates');
    }
  };

  const handleTag = (tag) => {
    setSearchQuery(tag);
    navigate('/templates');
  };

  const handleSceneMove = (e) => {
    const el = innerRef.current;
    if (!el) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    el.style.setProperty('--ry', `${((px - 0.5) * 30).toFixed(2)}deg`);
    el.style.setProperty('--rx', `${((0.5 - py) * 22).toFixed(2)}deg`);
  };

  return (
    <section className="relative -mt-20 pt-28 pb-20 min-h-[calc(100vh-1rem)] flex items-center overflow-hidden bg-gradient-to-br from-violet-100 via-pink-100 to-cyan-100 text-slate-900">
      {/* Vibrant Colorful Aurora Orbs */}
      <div className="fx-aurora fx-aurora-a -top-36 -left-24 w-[520px] h-[520px] bg-fuchsia-400/35" />
      <div className="fx-aurora fx-aurora-b top-1/4 -right-32 w-[500px] h-[500px] bg-cyan-400/35" />
      <div className="fx-aurora fx-aurora-a bottom-0 left-1/3 w-[440px] h-[440px] bg-amber-300/35" />
      <div className="fx-aurora fx-aurora-b -bottom-24 left-10 w-[380px] h-[380px] bg-emerald-300/30" />

      {/* 3D Perspective Floor Grid + Colorful Particles */}
      <div className="fx-grid-floor" />
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {particles.map((p, i) => (
          <span
            key={i}
            className="fx-particle"
            style={{
              left: p.left,
              width: p.size,
              height: p.size,
              animationDuration: `${p.dur}s`,
              animationDelay: `${p.delay}s`,
              '--dx': `${p.dx}px`,
              '--pcolor': p.color
            }}
          />
        ))}
      </div>

      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-6 items-center">
          {/* ===== Copy ===== */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/85 border border-purple-200 shadow-md shadow-purple-500/10 backdrop-blur-md text-xs font-extrabold text-purple-900">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
              </span>
              <span>Live marketplace • {templates.length} templates • {categories.length} categories</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-slate-950 leading-[1.08]">
              Launch a stunning
              <br />
              <span key={wordIdx} className="fx-word-flip fx-gradient-text pb-1">
                {ROTATING_WORDS[wordIdx]}
              </span>
              <br />
              website in minutes.
            </h1>

            <p className="max-w-xl text-base sm:text-lg text-slate-700 font-semibold leading-relaxed">
              Hand-crafted React &amp; Tailwind templates with live demos, vibrant 3D UI, and instant source code.
            </p>

            <form onSubmit={handleSearch} className="max-w-xl">
              <div className="relative flex items-center rounded-2xl bg-white/95 border-2 border-purple-200/90 shadow-xl shadow-purple-500/15 backdrop-blur-xl p-1.5 focus-within:border-fuchsia-500 focus-within:shadow-[0_0_0_4px_rgba(236,72,153,0.18)] transition-all">
                <Search className="w-5 h-5 text-purple-600 ml-3 shrink-0" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search AI SaaS, Portfolio, Agriculture..."
                  className="flex-1 min-w-0 bg-transparent px-3 py-3 text-sm sm:text-base font-semibold text-slate-900 placeholder-slate-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-5 py-3 rounded-xl text-xs sm:text-sm font-extrabold text-white bg-gradient-to-r from-violet-600 via-fuchsia-500 to-amber-500 hover:brightness-110 shadow-lg shadow-fuchsia-500/30 transition active:scale-95 cursor-pointer"
                >
                  Search
                </button>
              </div>
            </form>

            <div className="flex flex-wrap items-center gap-2">
              {QUICK_TAGS.map((tag) => (
                <button
                  key={tag.label}
                  type="button"
                  onClick={() => handleTag(tag.label)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border shadow-xs transition-all hover:-translate-y-0.5 cursor-pointer ${tag.cls}`}
                >
                  {tag.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate('/templates')}
                className="group inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl text-sm font-extrabold text-white bg-gradient-to-r from-violet-600 via-fuchsia-600 to-indigo-600 shadow-xl shadow-purple-600/30 hover:brightness-110 transition-all hover:-translate-y-0.5 active:scale-95 cursor-pointer"
              >
                <span>Explore Templates</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>
              <button
                type="button"
                onClick={() => openAiChat()}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl text-sm font-extrabold text-purple-800 bg-white/90 hover:bg-white border-2 border-purple-200 hover:border-fuchsia-400 shadow-lg shadow-purple-500/10 transition-all hover:-translate-y-0.5 active:scale-95 cursor-pointer"
              >
                <Bot className="w-4 h-4 text-fuchsia-600" />
                <span>Ask Fusion AI</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 max-w-md pt-2">
              <StatBox value={templates.length} label="Templates" suffix="+" gradient="from-violet-600 to-indigo-600" />
              <StatBox value={categories.length} label="Categories" gradient="from-fuchsia-600 to-rose-500" />
              <StatBox value={developers.length} label="Authors" gradient="from-cyan-600 to-emerald-500" />
            </div>
          </div>

          {/* ===== Colorful 3D Scene ===== */}
          <div
            className="hidden md:block lg:col-span-6 fx-scene relative h-[520px]"
            onMouseEnter={() => setHovering(true)}
            onMouseMove={handleSceneMove}
            onMouseLeave={() => {
              setHovering(false);
              const el = innerRef.current;
              if (el) {
                el.style.setProperty('--rx', '8deg');
                el.style.setProperty('--ry', '-14deg');
              }
            }}
          >
            <div ref={innerRef} className={`fx-scene-inner absolute inset-0 ${hovering ? '' : 'fx-idle'}`}>
              {/* Rainbow center orb + dual dashed orbit rings */}
              <div
                className="absolute left-1/2 top-1/2 w-56 h-56 rounded-full bg-gradient-to-br from-fuchsia-400 via-violet-400 to-cyan-400 blur-2xl opacity-55"
                style={{ transform: 'translateZ(-140px)', marginLeft: -112, marginTop: -112 }}
              />
              <div
                className="absolute left-1/2 top-1/2 w-[440px] h-[440px] fx-layer"
                style={{ marginLeft: -220, marginTop: -220, transform: 'rotateX(72deg) translateZ(-60px)' }}
              >
                <div className="fx-ring fx-ring-spin" />
              </div>
              <div
                className="absolute left-1/2 top-1/2 w-[540px] h-[540px] fx-layer"
                style={{ marginLeft: -270, marginTop: -270, transform: 'rotateX(72deg) rotateY(14deg) translateZ(-120px)' }}
              >
                <div className="fx-ring-pink fx-ring-spin-rev" />
              </div>

              <SceneCard template={picks[0]} style={{ left: '0%', top: '2%' }} z="-90px" rz="-9deg" dur="7.5s" delay="0s" formatPrice={formatPrice} ringClass="border-cyan-300" />
              <SceneCard template={picks[1]} style={{ left: '22%', top: '28%' }} z="10px" rz="3deg" dur="6.5s" delay="-2s" formatPrice={formatPrice} ringClass="border-fuchsia-300" />
              <SceneCard template={picks[2]} style={{ left: '40%', top: '56%' }} z="110px" rz="-4deg" dur="6s" delay="-3.5s" formatPrice={formatPrice} ringClass="border-violet-300" />

              <FloatChip icon={Code2} text="React 18 + Tailwind" style={{ right: '2%', top: '8%' }} z="150px" dur="5.5s" delay="-1s" tone="text-sky-700 border-sky-200" />
              <FloatChip icon={Star} text="Live Demo Preview" style={{ right: '0%', top: '44%' }} z="170px" dur="6.8s" delay="-2.5s" tone="text-amber-700 border-amber-200" />
              <FloatChip icon={Layers} text={`${templates.length}+ Templates`} style={{ left: '0%', top: '70%' }} z="140px" dur="6.2s" delay="-0.5s" tone="text-fuchsia-700 border-fuchsia-200" />
              <FloatChip icon={Zap} text="Instant Source Code" style={{ left: '30%', top: '2%' }} z="160px" dur="7s" delay="-4s" tone="text-emerald-700 border-emerald-200" />
            </div>
          </div>
        </div>
      </div>

      <div className="absolute bottom-0 inset-x-0 h-24 bg-gradient-to-t from-sky-50/90 to-transparent pointer-events-none" />
    </section>
  );
};

export default Hero3D;
