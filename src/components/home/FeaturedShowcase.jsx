import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Eye, Heart, ShoppingCart, Star } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useCurrency } from '../../context/CurrencyContext';
import { useTemplates } from '../../context/TemplateContext';
import { useReveal, useTilt } from '../../hooks/useFx';

const BORDER_ACCENTS = [
  'border-violet-200 hover:border-violet-400',
  'border-pink-200 hover:border-pink-400',
  'border-cyan-200 hover:border-cyan-400',
  'border-amber-200 hover:border-amber-400',
  'border-emerald-200 hover:border-emerald-400',
  'border-indigo-200 hover:border-indigo-400'
];

const FeaturedCard = ({ template, index }) => {
  const tilt = useTilt(11);
  const revealRef = useReveal(0.12);
  const { addToCart, setLivePreviewTemplate } = useCart();
  const { formatPrice } = useCurrency();
  const hasDemo = template.demoUrl && !template.demoUrl.includes('example.com');
  const borderCls = BORDER_ACCENTS[index % BORDER_ACCENTS.length];

  return (
    <div ref={revealRef} className="fx-reveal fx-tilt" style={{ '--reveal-delay': `${(index % 3) * 110}ms` }}>
      <div
        {...tilt}
        className={`fx-tilt-card group rounded-3xl bg-white/95 backdrop-blur-xl border-2 shadow-xl shadow-purple-500/10 ${borderCls}`}
      >
        <div className="relative fx-layer">
          <div className="aspect-[16/10] overflow-hidden rounded-t-3xl bg-purple-50">
            <img
              src={template.image}
              alt={template.title}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-110"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/35 via-transparent to-transparent" />
          </div>

          <span className="fx-pop absolute top-3 left-3 px-3 py-1 rounded-full text-[11px] font-extrabold text-purple-900 bg-white/95 backdrop-blur-md border border-purple-200 shadow-sm">
            {template.categoryName}
          </span>
          <span className="fx-pop-lg absolute top-3 right-3 px-3 py-1 rounded-full text-sm font-black text-white bg-gradient-to-r from-violet-600 via-fuchsia-500 to-amber-500 shadow-lg shadow-fuchsia-500/40">
            {formatPrice(template.price)}
          </span>
        </div>

        <div className="p-5 fx-pop space-y-3">
          <div>
            <Link to={`/template/${template.id}`} className="block text-base font-extrabold text-slate-950 hover:text-purple-700 transition-colors line-clamp-1">
              {template.title}
            </Link>
            <p className="text-xs text-slate-600 font-medium line-clamp-2 mt-1">{template.subtitle}</p>
          </div>

          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
            <span className="truncate pr-2 text-purple-700">by {template.developerName}</span>
            <span className="flex items-center gap-3 shrink-0">
              <span className="flex items-center gap-1 text-rose-500">
                <Heart className="w-3 h-3 fill-rose-500" />
                {template.likes || 0}
              </span>
              <span className="flex items-center gap-1 text-amber-600">
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                {template.rating ? Number(template.rating).toFixed(1) : 'New'}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2 pt-1">
            {hasDemo && (
              <button
                type="button"
                onClick={() => setLivePreviewTemplate(template)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-extrabold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 transition cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Live Demo</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => addToCart(template)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-extrabold text-white bg-gradient-to-r from-violet-600 via-fuchsia-500 to-indigo-600 hover:brightness-110 shadow-md shadow-purple-500/30 transition cursor-pointer active:scale-95"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Add to Cart</span>
            </button>
          </div>
        </div>

        <div className="fx-glare" />
      </div>
    </div>
  );
};

const FeaturedShowcase = () => {
  const { templates } = useTemplates();
  const headRef = useReveal(0.2);

  const picks = useMemo(() => {
    const approved = templates.filter((t) => t.isApproved !== false && t.image);
    const featured = approved.filter((t) => t.isFeatured);
    const rest = approved
      .filter((t) => !t.isFeatured)
      .sort((a, b) => (b.sales || 0) + (b.likes || 0) - ((a.sales || 0) + (a.likes || 0)));
    return [...featured, ...rest].slice(0, 6);
  }, [templates]);

  return (
    <section className="relative pt-10 pb-24 bg-gradient-to-b from-amber-50/70 via-violet-50/80 to-cyan-50/80 overflow-hidden">
      <div className="fx-aurora fx-aurora-a top-10 left-10 w-[400px] h-[400px] bg-violet-300/30" />
      <div className="fx-aurora fx-aurora-b bottom-0 right-0 w-[460px] h-[460px] bg-cyan-300/30" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div ref={headRef} className="fx-reveal flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.25em] text-purple-600 mb-2">Handpicked</p>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-950 tracking-tight">
              Featured <span className="fx-gradient-text">templates</span>
            </h2>
          </div>
          <Link
            to="/templates"
            className="group inline-flex items-center gap-2 self-start sm:self-auto px-5 py-2.5 rounded-full text-sm font-extrabold text-white bg-gradient-to-r from-fuchsia-600 via-purple-600 to-cyan-500 shadow-lg shadow-purple-500/25 hover:brightness-110 transition-all"
          >
            <span>Browse all {templates.length}</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {picks.map((template, idx) => (
            <FeaturedCard key={template.id} template={template} index={idx} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturedShowcase;
