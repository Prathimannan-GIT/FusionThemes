import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Twitter,
  Github,
  Dribbble,
  Disc as Discord,
  Heart,
  Send,
  Sparkles,
  ArrowUpRight,
  CheckCircle2,
  Layers,
  ShieldCheck
} from 'lucide-react';
import Logo from './Logo';
import { useTemplates } from '../context/TemplateContext';
import { useCart } from '../context/CartContext';
import { useTilt, useReveal } from '../hooks/useFx';

const Footer = () => {
  const { categories, templates } = useTemplates();
  const { showNotification } = useCart();
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const brandTilt = useTilt(9);
  const contentReveal = useReveal(0.1);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
    showNotification('Subscribed to new Fusion Themes releases!', 'success');
    setTimeout(() => setSubscribed(false), 4000);
  };

  // Show top categories + always highlight Agriculture so the new category is right in reach
  const spotlightCategories = [
    ...categories.slice(0, 5),
    ...categories.filter((c) => c.slug === 'agriculture')
  ].filter((cat, idx, arr) => arr.findIndex((x) => x.id === cat.id) === idx);

  return (
    <footer className="relative overflow-hidden bg-gradient-to-br from-violet-700 via-fuchsia-600 to-cyan-600 text-white pt-16 pb-10">
      {/* Animated Colorful Aurora Blobs & 3D Grid Floor */}
      <div className="fx-aurora fx-aurora-a -top-24 -left-24 w-[460px] h-[460px] bg-amber-300/35" />
      <div className="fx-aurora fx-aurora-b top-10 -right-24 w-[440px] h-[440px] bg-cyan-300/35" />
      <div className="fx-aurora fx-aurora-a -bottom-24 left-1/3 w-[420px] h-[420px] bg-pink-400/35" />
      <div className="fx-grid-floor-light" />

      {/* Top glowing rainbow divider */}
      <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-amber-300 via-pink-400 to-cyan-300" />

      <div ref={contentReveal} className="fx-reveal relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Main 3D Glass Panels Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-12 border-b border-white/20">
          {/* Left 3D Tilt Brand & Newsletter Card */}
          <div className="lg:col-span-5 fx-tilt">
            <div
              {...brandTilt}
              className="fx-tilt-card h-full rounded-3xl bg-white/15 backdrop-blur-2xl border border-white/30 p-6 sm:p-7 shadow-[0_25px_60px_-15px_rgba(15,23,42,0.35)] space-y-5"
            >
              <div className="fx-pop flex items-start justify-between gap-4">
                <Logo size="normal" variant="dark" showSubtitle={true} />
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 border border-white/30 text-[11px] font-extrabold text-amber-200 shrink-0">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>{templates.length}+ Live</span>
                </span>
              </div>

              <p className="fx-pop text-xs sm:text-sm text-white/90 font-medium leading-relaxed">
                Explore colorful, animated 3D React &amp; Tailwind templates crafted across {categories.length} niches—complete with instant live demos and clean source code.
              </p>

              {/* Newsletter Capsule */}
              <div className="fx-pop space-y-2 pt-1">
                <span className="text-[11px] font-black uppercase tracking-widest text-amber-200 block">
                  Get New Template Alerts
                </span>
                <form onSubmit={handleSubscribe} className="flex items-center p-1 rounded-2xl bg-white/20 border border-white/30 backdrop-blur-md">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address..."
                    className="flex-1 min-w-0 px-3 py-2 text-xs font-semibold text-white placeholder-white/70 bg-transparent focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-pink-500 to-purple-600 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-lg hover:brightness-110 transition cursor-pointer active:scale-95 shrink-0"
                  >
                    {subscribed ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Joined!</span>
                      </>
                    ) : (
                      <>
                        <span>Join</span>
                        <Send className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </form>
              </div>

              {/* Quick 3D Action Pills */}
              <div className="fx-pop flex flex-wrap items-center gap-2 pt-1">
                <Link
                  to="/templates"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-purple-700 text-xs font-extrabold shadow-md hover:-translate-y-0.5 transition"
                >
                  <Sparkles className="w-3.5 h-3.5 text-fuchsia-600" />
                  <span>Browse Templates</span>
                </Link>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-extrabold transition hover:-translate-y-0.5"
                >
                  <Layers className="w-3.5 h-3.5 text-cyan-200" />
                  <span>Creator Portal</span>
                </Link>
              </div>

              <div className="fx-glare" />
            </div>
          </div>

          {/* Right Columns inside Frosted 3D Glass Grid */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-5">
            {/* Column 1: Top Niches */}
            <div className="rounded-3xl bg-white/10 backdrop-blur-xl border border-white/25 p-5 space-y-4 hover:bg-white/15 transition-colors">
              <h4 className="text-xs font-black uppercase tracking-widest text-amber-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Popular Niches</span>
              </h4>
              <ul className="space-y-2">
                {spotlightCategories.map((cat) => (
                  <li key={cat.id}>
                    <Link
                      to={`/category/${cat.slug}`}
                      className="group flex items-center justify-between px-3 py-2 rounded-xl bg-white/10 hover:bg-white text-white hover:text-purple-700 text-xs font-bold transition-all duration-200 hover:[transform:perspective(400px)_translateZ(8px)_translateX(3px)]"
                    >
                      <span className="truncate">{cat.name}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/20 group-hover:bg-purple-100 group-hover:text-purple-700 font-extrabold">
                        {cat.count}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 2: Explore */}
            <div className="rounded-3xl bg-white/10 backdrop-blur-xl border border-white/25 p-5 space-y-4 hover:bg-white/15 transition-colors">
              <h4 className="text-xs font-black uppercase tracking-widest text-cyan-200">Marketplace</h4>
              <ul className="space-y-2 text-xs font-bold">
                {[
                  { label: 'Home', to: '/' },
                  { label: 'All Templates', to: '/templates' },
                  { label: 'Creator Dashboard', to: '/dashboard' },
                  { label: 'Plugins & Tools', to: '/plugins' },
                  { label: 'UI Kits & Systems', to: '/ui-kits' },
                  { label: 'Help Center & FAQ', to: '/help' }
                ].map((item) => (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      className="group flex items-center justify-between px-3 py-2 rounded-xl hover:bg-white/15 text-white/90 hover:text-white transition-all hover:translate-x-1"
                    >
                      <span>{item.label}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: Quality & Social */}
            <div className="rounded-3xl bg-white/10 backdrop-blur-xl border border-white/25 p-5 flex flex-col justify-between space-y-4 hover:bg-white/15 transition-colors">
              <div className="space-y-3">
                <h4 className="text-xs font-black uppercase tracking-widest text-pink-200">Guarantees</h4>
                <div className="space-y-2 text-xs text-white/90 font-semibold">
                  <Link to="/help" className="flex items-center gap-2 p-2.5 rounded-xl bg-white/10 hover:bg-white/20 transition">
                    <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
                    <span>Commercial License &amp; 30-Day Refund</span>
                  </Link>
                  <Link to="/dashboard" className="flex items-center gap-2 p-2.5 rounded-xl bg-white/10 hover:bg-white/20 transition">
                    <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>85% Author Royalty Share</span>
                  </Link>
                </div>
              </div>

              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-white/75 mb-2.5">Connect</p>
                <div className="flex items-center gap-2">
                  {[
                    { icon: Twitter, label: 'Twitter', href: 'https://twitter.com' },
                    { icon: Github, label: 'GitHub', href: 'https://github.com/Prathimannan-GIT/FusionThemes' },
                    { icon: Dribbble, label: 'Dribbble', href: 'https://dribbble.com' },
                    { icon: Discord, label: 'Discord', href: 'https://discord.com' }
                  ].map((s) => {
                    const SocialIcon = s.icon;
                    return (
                      <a
                        key={s.label}
                        href={s.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={s.label}
                        className="w-10 h-10 rounded-xl bg-white/15 hover:bg-white text-white hover:text-purple-700 border border-white/25 flex items-center justify-center shadow-md transition-all duration-300 hover:[transform:perspective(300px)_rotateY(18deg)_translateY(-4px)]"
                      >
                        <SocialIcon className="w-4 h-4" />
                      </a>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Signature Bar */}
        <div className="pt-7 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-1.5 text-white/90 font-semibold">
            <span>© {new Date().getFullYear()} Fusion Themes. Crafted with</span>
            <Heart className="w-4 h-4 text-rose-300 fill-rose-300 animate-pulse" />
            <span>for web creators.</span>
          </div>

          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/20 backdrop-blur-xl border border-white/35 shadow-lg hover:scale-105 transition-transform">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span className="font-bold text-white/90">Designed by</span>
            <span className="font-black tracking-wide bg-gradient-to-r from-amber-200 via-white to-cyan-200 bg-clip-text text-transparent">
              Prathimannan M
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
