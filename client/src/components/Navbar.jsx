import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LogOut,
  Menu,
  X,
  User,
  Coins,
  Copy,
  History,
  Sliders,
  Shield,
  CreditCard,
  ChevronDown,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../hooks/useAuth';
import { useCreditStore } from '../store/creditStore';
import CreditWidget from './CreditWidget';
import BrandLogo from './BrandLogo';
import { Button } from './ui/button';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Studio' },
  { to: '/tools/passport', label: 'Passport' },
  { to: '/tools/product', label: 'Sellers' },
  { to: '/batch', label: 'Batch' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/api-docs', label: 'API' },
];

export default function Navbar({ transparent = false }) {
  const { user, isAuthenticated, logout } = useAuth();
  const { credits, plan } = useCreditStore();
  const [scrolled, setScrolled] = useState(false);
  const [hoveredPath, setHoveredPath] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 14);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!profileOpen) return;
    const onClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setProfileOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [profileOpen]);

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
    toast.success('Signed out');
    navigate('/');
  };

  const copyReferral = () => {
    if (!user?.referralCode) return;
    navigator.clipboard.writeText(user.referralCode);
    toast.success('Referral code copied');
  };

  const isOverlay = transparent;
  const initial = (user?.name || user?.email || 'Z')[0].toUpperCase();

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isOverlay
          ? scrolled
            ? 'h-[62px] bg-[#0B101A]/60 backdrop-blur-xl border-b border-white/[0.12] shadow-[0_8px_32px_rgba(0,0,0,0.28)]'
            : 'h-[76px] bg-transparent border-b border-white/[0.06]'
          : scrolled
            ? 'h-[60px] bg-[#FFFBF5]/92 backdrop-blur-md border-b border-[#EDE6DA] shadow-[0_6px_24px_rgba(25,24,23,0.06)]'
            : 'h-[72px] bg-[#FFFBF5]/95 backdrop-blur-sm border-b border-[#EDE6DA]'
      }`}
    >
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
        <Link to="/" className="shrink-0">
          <BrandLogo variant={isOverlay ? 'dark' : 'light'} size="md" />
        </Link>

        <nav
          onMouseLeave={() => setHoveredPath(null)}
          className={`hidden md:flex items-center gap-1 p-1 rounded-full transition-colors ${
            isOverlay
              ? 'bg-white/[0.06] border border-white/[0.12] backdrop-blur-md'
              : 'bg-transparent'
          }`}
        >
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onMouseEnter={() => setHoveredPath(item.to)}
              className={`relative px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                isOverlay
                  ? 'text-[#FFFBF5]/85 hover:text-[#FFFBF5]'
                  : 'text-[#5A5650] hover:text-[#191817]'
              }`}
            >
              {hoveredPath === item.to && (
                <motion.span
                  layoutId="nav-hover-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                  className={`absolute inset-0 rounded-full -z-10 ${
                    isOverlay ? 'bg-white/[0.14]' : 'bg-[#FFF3E6]'
                  }`}
                />
              )}
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          {isAuthenticated ? (
            <>
              <CreditWidget compact transparent={isOverlay} />
              <Link to="/dashboard" className="hidden sm:block">
                <Button variant="primary" size="sm">
                  Open Studio
                </Button>
              </Link>

              <div className="relative" ref={profileRef}>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setProfileOpen((v) => !v)}
                  aria-label="Open profile menu"
                  aria-expanded={profileOpen}
                  className={`h-9 pl-1.5 pr-2.5 rounded-full border inline-flex items-center gap-1.5 transition-colors ${
                    isOverlay
                      ? 'border-white/20 bg-white/[0.1] hover:bg-white/[0.18] text-[#FFFBF5] backdrop-blur-md'
                      : 'border-[#EDE6DA] bg-white hover:bg-[#FFF3E6] text-[#191817]'
                  }`}
                >
                  {user?.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className="w-6 h-6 rounded-full object-cover"
                    />
                  ) : (
                    <span className="w-6 h-6 rounded-full bg-[#FF5C28] text-white font-mono text-[11px] font-bold flex items-center justify-center">
                      {initial}
                    </span>
                  )}
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      profileOpen ? 'rotate-180' : ''
                    }`}
                  />
                </motion.button>

                <AnimatePresence>
                  {profileOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.96 }}
                      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                      className={`absolute right-0 mt-2.5 w-72 rounded-2xl border p-4 shadow-2xl z-50 ${
                        isOverlay
                          ? 'bg-[#0E1420]/92 backdrop-blur-xl border-white/[0.16] text-[#FFFBF5]'
                          : 'bg-white border-[#EDE6DA] text-[#191817]'
                      }`}
                    >
                      <div
                        className={`flex items-center gap-3 pb-3.5 border-b ${
                          isOverlay ? 'border-white/[0.12]' : 'border-[#EDE6DA]'
                        }`}
                      >
                        {user?.avatar ? (
                          <img
                            src={user.avatar}
                            alt={user.name}
                            className="w-11 h-11 rounded-full object-cover border border-white/20"
                          />
                        ) : (
                          <span className="w-11 h-11 rounded-full bg-[#FF5C28] text-white font-display text-lg font-bold flex items-center justify-center shrink-0">
                            {initial}
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold truncate">{user?.name || 'ZIESS User'}</div>
                          <div
                            className={`text-xs truncate ${
                              isOverlay ? 'text-[#FFFBF5]/65' : 'text-[#9A948C]'
                            }`}
                          >
                            {user?.email}
                          </div>
                          <div className="flex items-center gap-1.5 mt-1">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase bg-[#FFC53D] text-[#191817]">
                              {plan || user?.plan || 'free'}
                            </span>
                            {user?.authProvider && (
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-mono capitalize ${
                                  isOverlay
                                    ? 'bg-white/10 text-[#FFFBF5]/80'
                                    : 'bg-[#FFF3E6] text-[#5A5650]'
                                }`}
                              >
                                {user.authProvider}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div
                        className={`grid grid-cols-2 gap-2 py-3 border-b ${
                          isOverlay ? 'border-white/[0.12]' : 'border-[#EDE6DA]'
                        }`}
                      >
                        <div
                          className={`px-3 py-2 rounded-xl ${
                            isOverlay ? 'bg-white/[0.06]' : 'bg-[#FFFBF5]'
                          }`}
                        >
                          <div
                            className={`text-[10px] font-mono ${
                              isOverlay ? 'text-[#FFFBF5]/55' : 'text-[#9A948C]'
                            }`}
                          >
                            Credits
                          </div>
                          <div className="font-mono text-sm font-bold flex items-center gap-1.5 mt-0.5">
                            <Coins className="w-3.5 h-3.5 text-[#FFC53D]" />
                            {credits}
                          </div>
                        </div>
                        <div
                          className={`px-3 py-2 rounded-xl ${
                            isOverlay ? 'bg-white/[0.06]' : 'bg-[#FFFBF5]'
                          }`}
                        >
                          <div
                            className={`text-[10px] font-mono ${
                              isOverlay ? 'text-[#FFFBF5]/55' : 'text-[#9A948C]'
                            }`}
                          >
                            Edits
                          </div>
                          <div className="font-mono text-sm font-bold mt-0.5">
                            {user?.totalImages ?? 0}
                          </div>
                        </div>
                      </div>

                      {user?.referralCode && (
                        <div
                          className={`my-3 px-3 py-2 rounded-xl flex items-center justify-between gap-2 ${
                            isOverlay ? 'bg-white/[0.06]' : 'bg-[#FFF3E6]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div
                              className={`text-[10px] ${
                                isOverlay ? 'text-[#FFFBF5]/55' : 'text-[#9A948C]'
                              }`}
                            >
                              Referral code (+3 credits)
                            </div>
                            <div className="font-mono text-xs font-semibold text-[#FFC53D] truncate">
                              {user.referralCode}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={copyReferral}
                            className={`p-1.5 rounded-lg transition-colors ${
                              isOverlay ? 'hover:bg-white/10' : 'hover:bg-white'
                            }`}
                            title="Copy referral code"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      <div className="space-y-0.5 py-1 text-xs font-medium">
                        {[
                          { to: '/profile', label: 'View Profile & Account', icon: User },
                          { to: '/dashboard', label: 'Studio Editor', icon: Sliders },
                          { to: '/history', label: 'My Creations', icon: History },
                          { to: '/pricing', label: 'Credits & Billing', icon: CreditCard },
                          ...(user?.isAdmin ? [{ to: '/admin', label: 'Admin Panel', icon: Shield }] : []),
                        ].map((item) => (
                          <Link
                            key={item.to}
                            to={item.to}
                            onClick={() => setProfileOpen(false)}
                            className={`flex items-center gap-2.5 px-3 py-2 rounded-xl transition-colors ${
                              isOverlay
                                ? 'text-[#FFFBF5]/85 hover:bg-white/[0.1] hover:text-white'
                                : 'text-[#5A5650] hover:bg-[#FFF3E6] hover:text-[#191817]'
                            }`}
                          >
                            <item.icon className="w-3.5 h-3.5 text-[#FF5C28]" />
                            <span>{item.label}</span>
                          </Link>
                        ))}
                      </div>

                      <div
                        className={`pt-2 mt-2 border-t ${
                          isOverlay ? 'border-white/[0.12]' : 'border-[#EDE6DA]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={handleLogout}
                          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                            isOverlay
                              ? 'text-[#FCA5A5] hover:bg-[#DC2626]/20'
                              : 'text-[#DC2626] hover:bg-[#FEF2F2]'
                          }`}
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Sign out</span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="hidden sm:block">
                <button
                  type="button"
                  className={`h-9 px-4 rounded-full text-xs font-semibold transition-all hover:scale-105 ${
                    isOverlay
                      ? 'text-[#FFFBF5]/90 hover:text-white hover:bg-white/[0.1]'
                      : 'text-[#5A5650] hover:text-[#191817] hover:bg-[#FFF3E6]'
                  }`}
                >
                  Sign in
                </button>
              </Link>
              <Link to="/login">
                <Button variant="primary" size="sm">
                  Open Studio
                </Button>
              </Link>
            </>
          )}

          <button
            onClick={() => setMobileOpen((v) => !v)}
            className={`md:hidden w-9 h-9 rounded-full border flex items-center justify-center ${
              isOverlay
                ? 'border-white/20 bg-white/10 text-[#FFFBF5]'
                : 'border-[#EDE6DA] bg-white text-[#191817]'
            }`}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          className={`md:hidden px-4 py-4 space-y-1.5 backdrop-blur-xl border-b shadow-xl ${
            isOverlay
              ? 'bg-[#0B101A]/90 border-white/15 text-[#FFFBF5]'
              : 'bg-[#FFFBF5] border-[#EDE6DA] text-[#191817]'
          }`}
        >
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={`block px-4 py-2.5 rounded-xl text-sm font-medium ${
                isOverlay ? 'hover:bg-white/10' : 'hover:bg-[#FFF3E6]'
              }`}
            >
              {item.label}
            </Link>
          ))}
          {isAuthenticated && (
            <Link
              to="/profile"
              onClick={() => setMobileOpen(false)}
              className={`block px-4 py-2.5 rounded-xl text-sm font-semibold ${
                isOverlay ? 'text-[#FFC53D] hover:bg-white/10' : 'text-[#FF5C28] hover:bg-[#FFF3E6]'
              }`}
            >
              My Profile ({user?.name})
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
