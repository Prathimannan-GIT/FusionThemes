import React, { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ShoppingBag,
  ChevronDown,
  Menu,
  X,
  Check,
  LogOut,
  LayoutDashboard,
  Bot,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import Logo from './Logo';
import { iconMap } from './CategoryCard';
import { useCart } from '../context/CartContext';
import { useCurrency, currencies } from '../context/CurrencyContext';
import { useTemplates } from '../context/TemplateContext';

const NAV_ITEMS = [
  { key: 'home', label: 'Home', to: '/', match: (p) => p === '/' },
  { key: 'themes', label: 'Themes', mega: true, match: (p) => p.startsWith('/category') },
  {
    key: 'templates',
    label: 'Templates',
    to: '/templates',
    match: (p) => p.startsWith('/templates') || p.startsWith('/template/')
  },
  { key: 'kits', label: 'UI Kits', to: '/ui-kits', match: (p) => p.startsWith('/ui-kits') },
  { key: 'help', label: 'Help', to: '/help', match: (p) => p.startsWith('/help') }
];

const Navbar = () => {
  const { cartItems, setIsCartOpen, openAuth, currentUser, logoutUser, openAiChat } = useCart();
  const { categories, templates } = useTemplates();
  const { selectedCurrency, changeCurrency } = useCurrency();
  const location = useLocation();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMegaOpen, setIsMegaOpen] = useState(false);
  const [isCurrencyOpen, setIsCurrencyOpen] = useState(false);
  const [currencySearch, setCurrencySearch] = useState('');
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hoveredKey, setHoveredKey] = useState(null);
  const [blob, setBlob] = useState({ left: 0, width: 0, visible: false });

  const currencyRef = useRef(null);
  const userRef = useRef(null);
  const itemRefs = useRef({});

  const activeKey = (NAV_ITEMS.find((item) => item.match(location.pathname)) || {}).key || null;

  const moveBlob = useCallback((key) => {
    const el = key ? itemRefs.current[key] : null;
    if (!el) {
      setBlob((prev) => ({ ...prev, visible: false }));
      return;
    }
    setBlob({ left: el.offsetLeft, width: el.offsetWidth, visible: true });
  }, []);

  useLayoutEffect(() => {
    moveBlob(activeKey);
  }, [activeKey, moveBlob]);

  useEffect(() => {
    const onResize = () => moveBlob(activeKey);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [activeKey, moveBlob]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsMegaOpen(false);
    setIsUserDropdownOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (currencyRef.current && !currencyRef.current.contains(e.target)) {
        setIsCurrencyOpen(false);
        setCurrencySearch('');
      }
      if (userRef.current && !userRef.current.contains(e.target)) {
        setIsUserDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredCurrencies = currencies.filter(
    (c) =>
      c.country.toLowerCase().includes(currencySearch.toLowerCase()) ||
      c.code.toLowerCase().includes(currencySearch.toLowerCase()) ||
      c.name.toLowerCase().includes(currencySearch.toLowerCase())
  );

  const iconBtn =
    'relative w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-slate-700 hover:text-purple-700 bg-gradient-to-br from-purple-50 to-pink-50 hover:from-purple-100 hover:to-pink-100 border border-purple-200/70 hover:border-purple-400 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:[transform:perspective(240px)_rotateX(-14deg)_translateY(-2px)] cursor-pointer';

  return (
    <header className="sticky top-0 z-40 w-full h-20 pointer-events-none">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-2.5">
        {/* ===== Floating Prismatic 3D Glass Pill ===== */}
        <div
          className={`pointer-events-auto relative rounded-full flex items-center justify-between gap-2 px-3 sm:px-5 backdrop-blur-xl shadow-[0_18px_48px_-14px_rgba(139,92,246,0.35),0_10px_25px_-12px_rgba(236,72,153,0.28)] transition-all duration-300 ${
            scrolled ? 'h-14' : 'h-16'
          }`}
        >
          <span className="fx-nav-border" aria-hidden="true" />

          {/* Brand */}
          <div className="relative z-10 shrink-0">
            <Logo variant="light" showSubtitle={false} size="small" />
          </div>

          {/* Desktop Navigation with Sliding Colorful Gradient Capsule */}
          <nav
            className="relative z-10 hidden lg:flex items-center rounded-full bg-gradient-to-r from-purple-100/70 via-pink-50/70 to-sky-100/70 border border-purple-200/70 p-1 shadow-inner"
            onMouseLeave={() => {
              setHoveredKey(null);
              moveBlob(activeKey);
            }}
          >
            <span
              aria-hidden="true"
              className="absolute top-1 bottom-1 rounded-full bg-gradient-to-r from-violet-600 via-fuchsia-500 to-cyan-500 shadow-[0_8px_22px_-5px_rgba(168,85,247,0.7)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                left: blob.left,
                width: blob.width,
                opacity: blob.visible ? 1 : 0
              }}
            />

            {NAV_ITEMS.map((item) => {
              const isActive = activeKey === item.key;
              const isHighlighted = hoveredKey ? hoveredKey === item.key : isActive;
              const labelClass = `relative z-10 flex items-center gap-1 px-4 py-1.5 text-[13px] font-extrabold rounded-full transition-colors duration-200 ${
                isHighlighted ? 'text-white' : 'text-slate-700 hover:text-white'
              }`;

              if (item.mega) {
                return (
                  <div
                    key={item.key}
                    ref={(el) => (itemRefs.current[item.key] = el)}
                    className="relative"
                    onMouseEnter={() => {
                      setIsMegaOpen(true);
                      setHoveredKey(item.key);
                      moveBlob(item.key);
                    }}
                    onMouseLeave={() => setIsMegaOpen(false)}
                  >
                    <button type="button" className={labelClass} aria-haspopup="true" aria-expanded={isMegaOpen}>
                      <span>{item.label}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-300 ${isMegaOpen ? 'rotate-180' : ''}`}
                      />
                    </button>

                    {isMegaOpen && (
                      <div className="absolute top-full left-1/2 -translate-x-1/2 pt-4 z-50">
                        <div className="fx-menu-in w-[min(740px,92vw)] rounded-3xl bg-white/95 backdrop-blur-2xl border-2 border-purple-200/80 shadow-[0_32px_80px_-18px_rgba(139,92,246,0.4),0_16px_40px_-15px_rgba(236,72,153,0.28)] p-5">
                          <div className="flex items-center justify-between mb-4 px-1 pb-3 border-b border-purple-100">
                            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-purple-700">
                              <Sparkles className="w-4 h-4 text-fuchsia-500" />
                              <span>{categories.length} Categories • {templates.length} Templates</span>
                            </div>
                            <Link
                              to="/templates"
                              className="group inline-flex items-center gap-1.5 text-xs font-extrabold text-white bg-gradient-to-r from-violet-600 via-fuchsia-500 to-cyan-500 px-3.5 py-1.5 rounded-full shadow-md hover:brightness-110 transition-all"
                            >
                              <span>View All</span>
                              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                            </Link>
                          </div>

                          <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-[60vh] overflow-y-auto pr-1">
                            {categories.map((cat, idx) => {
                              const IconComp = iconMap[cat.icon] || ShoppingBag;
                              return (
                                <Link
                                  key={cat.id}
                                  to={`/category/${cat.slug}`}
                                  style={{ '--i': `${idx * 20}ms` }}
                                  className="fx-stagger group flex items-center gap-3 p-2.5 rounded-2xl border border-transparent hover:border-purple-200 bg-gradient-to-br from-white to-purple-50/40 hover:from-purple-50 hover:to-pink-50 transition-all duration-200 hover:[transform:perspective(500px)_translateZ(12px)_rotateX(-4deg)] hover:shadow-md"
                                >
                                  <span
                                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-500 group-hover:[transform:rotateY(360deg)] shadow-xs ${cat.color}`}
                                  >
                                    <IconComp className="w-5 h-5" />
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span className="block text-[13px] font-bold text-slate-900 group-hover:text-purple-700 truncate">
                                      {cat.name}
                                    </span>
                                    <span className="block text-[11px] font-semibold text-slate-500 group-hover:text-fuchsia-600">
                                      {cat.count} {cat.count === 1 ? 'template' : 'templates'}
                                    </span>
                                  </span>
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <Link
                  key={item.key}
                  to={item.to}
                  ref={(el) => (itemRefs.current[item.key] = el)}
                  onMouseEnter={() => {
                    setHoveredKey(item.key);
                    moveBlob(item.key);
                  }}
                  className={labelClass}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Colorful Actions */}
          <div className="relative z-10 flex items-center gap-1.5 sm:gap-2">
            {/* Ask AI */}
            <button
              type="button"
              onClick={() => openAiChat()}
              className="hidden md:inline-flex items-center gap-2 pl-3 pr-4 h-9 sm:h-10 rounded-full text-xs font-extrabold text-white bg-gradient-to-r from-fuchsia-600 via-purple-600 to-cyan-500 hover:brightness-110 shadow-md shadow-fuchsia-500/30 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
              title="Ask Fusion AI (live data)"
            >
              <span className="relative flex">
                <Bot className="w-4 h-4" />
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-300" />
                <span
                  className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-300"
                  style={{ animation: 'fx-badge-ping 1.8s ease-out infinite' }}
                />
              </span>
              <span>Ask AI</span>
            </button>

            {/* Currency picker */}
            <div className="relative" ref={currencyRef}>
              <button
                onClick={() => {
                  setIsCurrencyOpen(!isCurrencyOpen);
                  setCurrencySearch('');
                }}
                className={`${iconBtn} !w-auto px-2.5 gap-1.5 ${isCurrencyOpen ? '!border-purple-500 !bg-purple-100' : ''}`}
                title="Select Currency"
                aria-label="Select currency"
              >
                <span
                  className="flag-lg text-xl leading-none select-none"
                  style={{ fontFamily: 'Noto Color Emoji, Apple Color Emoji, Segoe UI Emoji, sans-serif' }}
                >
                  {selectedCurrency.flag}
                </span>
                <span className="hidden xl:inline text-xs font-extrabold tracking-wide text-slate-800">{selectedCurrency.code}</span>
                <ChevronDown className={`w-3 h-3 transition-transform duration-200 ${isCurrencyOpen ? 'rotate-180' : ''}`} />
              </button>

              {isCurrencyOpen && (
                <div className="absolute top-full right-0 mt-3 w-72 bg-white rounded-2xl shadow-2xl border border-purple-100 z-50 overflow-hidden fx-menu-in">
                  <div className="px-4 pt-4 pb-3 border-b border-gray-100">
                    <div className="flex items-center gap-2 mb-3">
                      <span
                        className="flag-xl text-2xl leading-none"
                        style={{ fontFamily: 'Noto Color Emoji, Apple Color Emoji, Segoe UI Emoji, sans-serif' }}
                      >
                        {selectedCurrency.flag}
                      </span>
                      <span className="text-sm font-extrabold text-gray-900">Select Currency</span>
                    </div>
                    <input
                      type="text"
                      value={currencySearch}
                      onChange={(e) => setCurrencySearch(e.target.value)}
                      placeholder="Search country or currency..."
                      className="w-full px-3 py-2 text-xs text-gray-900 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-400"
                      autoFocus
                    />
                  </div>

                  <div className="overflow-y-auto max-h-72 py-2">
                    {filteredCurrencies.length === 0 ? (
                      <p className="text-xs text-gray-400 text-center py-6">No results found</p>
                    ) : (
                      filteredCurrencies.map((currency) => (
                        <button
                          key={currency.code}
                          onClick={() => {
                            changeCurrency(currency.code);
                            setIsCurrencyOpen(false);
                            setCurrencySearch('');
                          }}
                          className={`w-full flex items-center justify-between px-4 py-2.5 hover:bg-purple-50 transition-colors group ${
                            selectedCurrency.code === currency.code ? 'bg-purple-50' : ''
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className="flag-xl text-2xl leading-none select-none flex-shrink-0"
                              style={{ fontFamily: 'Noto Color Emoji, Apple Color Emoji, Segoe UI Emoji, sans-serif' }}
                            >
                              {currency.flag}
                            </span>
                            <div className="text-left">
                              <div className="text-xs font-bold text-gray-900 group-hover:text-purple-700 leading-tight">
                                {currency.country}
                              </div>
                              <div className="text-[11px] text-gray-400">{currency.name}</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <span className="text-xs font-extrabold px-2 py-0.5 rounded-lg border text-purple-700 bg-purple-50 border-purple-100">
                              {currency.symbol}&nbsp;{currency.code}
                            </span>
                            {selectedCurrency.code === currency.code && <Check className="w-4 h-4 text-purple-600 flex-shrink-0" />}
                          </div>
                        </button>
                      ))
                    )}
                  </div>

                  <div className="px-4 py-2.5 border-t border-gray-100 bg-gray-50">
                    <p className="text-[11px] text-gray-400 text-center">All prices converted from USD base rate</p>
                  </div>
                </div>
              )}
            </div>

            {/* Cart */}
            <button onClick={() => setIsCartOpen(true)} className={iconBtn} title="Shopping Cart" aria-label="Open cart">
              <ShoppingBag className="w-[18px] h-[18px]" />
              {cartItems.length > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-gradient-to-br from-fuchsia-500 to-amber-500 text-white text-[10px] font-extrabold rounded-full flex items-center justify-center border-2 border-white shadow-sm">
                  {cartItems.length}
                </span>
              )}
            </button>

            {/* Dashboard */}
            <Link
              to="/dashboard"
              className={`${iconBtn} hidden sm:flex ${
                location.pathname === '/dashboard'
                  ? '!bg-gradient-to-r !from-violet-600 !to-fuchsia-600 !text-white !border-transparent shadow-md'
                  : ''
              }`}
              title="Dashboard"
              aria-label="Dashboard"
            >
              <LayoutDashboard className="w-[18px] h-[18px]" />
            </Link>

            {/* Account */}
            {currentUser ? (
              <div className="relative" ref={userRef}>
                <button
                  onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
                  className="flex items-center gap-2 pl-1 pr-2.5 h-9 sm:h-10 rounded-full bg-gradient-to-r from-purple-50 to-pink-50 hover:from-purple-100 hover:to-pink-100 border border-purple-200/80 transition-all duration-200 cursor-pointer shadow-xs"
                >
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-tr from-violet-600 via-fuchsia-500 to-amber-500 text-white font-extrabold text-xs flex items-center justify-center shadow-md">
                    {currentUser.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="hidden xl:block text-left leading-tight">
                    <div className="text-xs font-bold text-slate-900 truncate max-w-[84px]">{currentUser.name}</div>
                    <div className="text-[9px] font-extrabold uppercase tracking-wider text-purple-600">{currentUser.role}</div>
                  </div>
                  <ChevronDown className="w-3 h-3 text-slate-500" />
                </button>

                {isUserDropdownOpen && (
                  <div className="fx-menu-in absolute right-0 mt-3 w-60 bg-white/95 backdrop-blur-2xl rounded-2xl shadow-2xl border border-purple-100 py-2 z-50">
                    <div className="px-4 py-2 border-b border-gray-100 mb-1.5">
                      <p className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">Signed in</p>
                      <p className="text-xs font-bold text-gray-900 truncate mt-0.5">{currentUser.email}</p>
                    </div>
                    <Link
                      to="/dashboard"
                      className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-gray-700 hover:bg-purple-50 hover:text-purple-700 transition-colors"
                    >
                      <LayoutDashboard className="w-4 h-4 text-purple-600" />
                      <span>My Dashboard</span>
                    </Link>
                    <button
                      onClick={() => {
                        setIsUserDropdownOpen(false);
                        logoutUser();
                      }}
                      className="w-full flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors text-left"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Log Out</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={() => openAuth('signup')}
                className="relative group overflow-hidden px-5 h-9 sm:h-10 text-xs font-extrabold text-white rounded-full bg-gradient-to-r from-violet-600 via-fuchsia-500 to-amber-500 shadow-[0_10px_25px_-6px_rgba(236,72,153,0.65)] transition-all duration-200 hover:-translate-y-0.5 active:scale-95 cursor-pointer"
              >
                <span className="relative z-10">Sign Up</span>
                <span className="absolute inset-0 -translate-x-full group-hover:translate-x-full bg-gradient-to-r from-transparent via-white/35 to-transparent transition-transform duration-700" />
              </button>
            )}

            {/* Mobile toggle */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className={`${iconBtn} lg:hidden`}
              aria-label="Toggle menu"
              aria-expanded={isMobileMenuOpen}
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* ===== Mobile 3D Drawer ===== */}
        {isMobileMenuOpen && (
          <div className="pointer-events-auto lg:hidden mt-3 fx-menu-in rounded-3xl bg-white/95 backdrop-blur-2xl border-2 border-purple-200 shadow-[0_28px_70px_-18px_rgba(139,92,246,0.45)] p-4 max-h-[calc(100vh-6rem)] overflow-y-auto">
            <div className="grid gap-1.5">
              {NAV_ITEMS.filter((i) => !i.mega).map((item, idx) => (
                <Link
                  key={item.key}
                  to={item.to}
                  style={{ '--i': `${idx * 45}ms` }}
                  className={`fx-stagger flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-bold transition-colors ${
                    activeKey === item.key
                      ? 'bg-gradient-to-r from-violet-600 via-fuchsia-500 to-cyan-500 text-white shadow-md'
                      : 'text-slate-800 bg-purple-50/70 hover:bg-purple-100'
                  }`}
                >
                  <span>{item.label}</span>
                  <ArrowRight className="w-4 h-4 opacity-70" />
                </Link>
              ))}
            </div>

            <div className="mt-4">
              <p className="px-1 mb-2 text-[11px] font-extrabold uppercase tracking-widest text-purple-600">
                {categories.length} Categories
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {categories.map((cat, idx) => {
                  const IconComp = iconMap[cat.icon] || ShoppingBag;
                  return (
                    <Link
                      key={cat.id}
                      to={`/category/${cat.slug}`}
                      style={{ '--i': `${180 + idx * 18}ms` }}
                      className="fx-stagger flex items-center gap-2 p-2 rounded-xl bg-purple-50/60 hover:bg-purple-100 text-xs font-bold text-slate-800"
                    >
                      <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${cat.color}`}>
                        <IconComp className="w-3.5 h-3.5" />
                      </span>
                      <span className="truncate">{cat.name}</span>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  openAiChat();
                }}
                className="flex items-center justify-center gap-2 py-3 rounded-2xl text-xs font-extrabold text-white bg-gradient-to-r from-fuchsia-600 to-cyan-500 shadow-md"
              >
                <Bot className="w-4 h-4" />
                <span>Ask AI</span>
              </button>
              <Link
                to="/dashboard"
                className="flex items-center justify-center gap-2 py-3 rounded-2xl text-xs font-extrabold text-purple-700 bg-purple-100 hover:bg-purple-200"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Dashboard</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
