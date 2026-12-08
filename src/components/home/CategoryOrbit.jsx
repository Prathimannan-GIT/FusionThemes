import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { iconMap } from '../CategoryCard';
import { useTemplates } from '../../context/TemplateContext';
import { useReveal } from '../../hooks/useFx';

const CategoryPill = ({ cat }) => {
  const IconComp = iconMap[cat.icon] || iconMap.Briefcase;
  return (
    <Link
      to={`/category/${cat.slug}`}
      className="group shrink-0 w-64 flex items-center gap-3 p-3.5 rounded-2xl bg-white/90 hover:bg-white border-2 border-purple-100 hover:border-fuchsia-300 backdrop-blur-md shadow-lg shadow-purple-500/10 transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_24px_45px_-16px_rgba(236,72,153,0.35)]"
    >
      <span
        className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-500 group-hover:[transform:rotateY(360deg)_scale(1.1)] shadow-xs ${cat.color}`}
      >
        <IconComp className="w-6 h-6" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-extrabold text-slate-900 group-hover:text-purple-700 truncate">{cat.name}</span>
        <span className="block text-[11px] font-bold text-slate-500 group-hover:text-fuchsia-600">
          {cat.count} {cat.count === 1 ? 'template' : 'templates'}
        </span>
      </span>
      <ArrowRight className="w-4 h-4 text-purple-400 group-hover:text-fuchsia-600 group-hover:translate-x-1 transition-all" />
    </Link>
  );
};

const CategoryOrbit = () => {
  const { categories } = useTemplates();
  const headRef = useReveal(0.2);
  const stageRef = useReveal(0.1);

  const half = Math.ceil(categories.length / 2);
  const rowA = categories.slice(0, half);
  const rowB = categories.slice(half);

  return (
    <section className="relative py-20 bg-gradient-to-b from-sky-50 via-fuchsia-50/70 to-amber-50/70 overflow-hidden">
      <div className="fx-aurora fx-aurora-b top-6 left-1/4 w-[420px] h-[420px] bg-pink-300/35" />
      <div className="fx-aurora fx-aurora-a bottom-0 right-1/4 w-[380px] h-[380px] bg-cyan-300/30" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div ref={headRef} className="fx-reveal flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.25em] text-fuchsia-600 mb-2">Explore</p>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-950 tracking-tight">
              Pick your <span className="fx-gradient-text">niche</span>
            </h2>
          </div>
          <Link
            to="/templates"
            className="group inline-flex items-center gap-2 self-start sm:self-auto px-5 py-2.5 rounded-full text-sm font-extrabold text-white bg-gradient-to-r from-violet-600 via-fuchsia-500 to-cyan-500 shadow-lg shadow-purple-500/25 hover:brightness-110 transition-all"
          >
            <span>All {categories.length} categories</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </div>

      <div
        ref={stageRef}
        className="fx-reveal relative [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]"
      >
        <div className="fx-marquee-stage space-y-4">
          <div className="fx-marquee-wrap">
            <div className="fx-marquee-track fx-marquee-left">
              {[...rowA, ...rowA].map((cat, i) => (
                <CategoryPill key={`a-${cat.id}-${i}`} cat={cat} />
              ))}
            </div>
          </div>
          <div className="fx-marquee-wrap">
            <div className="fx-marquee-track fx-marquee-right">
              {[...rowB, ...rowB].map((cat, i) => (
                <CategoryPill key={`b-${cat.id}-${i}`} cat={cat} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CategoryOrbit;
