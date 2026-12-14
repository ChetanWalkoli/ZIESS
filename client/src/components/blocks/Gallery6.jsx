import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { MoveHorizontal, ArrowRight, Check } from 'lucide-react';
import { STUDIO_EASE } from '../MotionPrimitives';

export const DEFAULT_GALLERY_ITEMS = [
  {
    id: 'product',
    label: 'Product',
    preset: 'Amazon & Meesho White BG',
    tag: '1000×1000 · Shadow',
    title: 'Sneaker Listing — Pure White + Ground Shadow',
    shortDesc: 'Messy room cutout to Amazon pure white.',
    description:
      'Strips cluttered bedroom backgrounds, restores true shoe color, grounds a soft contact shadow, and exports at 1000×1000 px.',
    ctaTo: '/tools/product',
    beforeSrc:
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1000&q=80',
    afterSrc:
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1000&q=90',
    beforeFilter: 'brightness(0.76) contrast(0.88) saturate(0.7) sepia(0.18)',
    afterFilter: 'brightness(1.12) contrast(1.12) saturate(1.18)',
  },
  {
    id: 'passport',
    label: 'Passport',
    preset: '35×45mm @ 300 DPI',
    tag: '8-Up 4×6 Sheet',
    title: 'Indian Passport & Visa Ready in 10 Seconds',
    shortDesc: 'Home selfie to 35×45mm white BG.',
    description:
      'Removes home wall clutter, balances lighting evenly across the face, crops to 35×45mm (413×531 px), and arranges 8 copies on a 4×6 print sheet.',
    ctaTo: '/tools/passport',
    beforeSrc:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=900&q=80',
    afterSrc:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=900&q=90',
    beforeFilter: 'brightness(0.78) contrast(0.86) saturate(0.72) sepia(0.16)',
    afterFilter: 'brightness(1.1) contrast(1.08) saturate(1.04)',
  },
  {
    id: 'portrait',
    label: 'Portrait',
    preset: 'LinkedIn Studio Light',
    tag: '800×800 · Bokeh',
    title: 'Corporate Headshot With Warm Key Lighting',
    shortDesc: 'Flat lighting to crisp studio portrait.',
    description:
      'Lifts shadows on dull phone selfies, softens distractions behind your shoulders, and adds calm studio contrast ready for LinkedIn and resumes.',
    ctaTo: '/tools/headshot',
    beforeSrc:
      'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&w=900&q=80',
    afterSrc:
      'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&w=900&q=90',
    beforeFilter: 'brightness(0.75) contrast(0.84) saturate(0.62)',
    afterFilter: 'brightness(1.08) contrast(1.12) saturate(1.16)',
  },
  {
    id: 'thumbnail',
    label: 'Thumbnail',
    preset: 'YouTube 1280×720',
    tag: '16:9 · High Pop',
    title: 'Punchy Creator Thumbnail That Wins Clicks',
    shortDesc: 'Plain shot to vibrant 16:9 cover.',
    description:
      'Boosts subject separation, pumps crisp creator contrast, and formats directly to 1280×720 with room for bold display headlines.',
    ctaTo: '/tools/thumbnail',
    beforeSrc:
      'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1000&q=80',
    afterSrc:
      'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1000&q=90',
    beforeFilter: 'brightness(0.74) contrast(0.85) saturate(0.55)',
    afterFilter: 'brightness(1.1) contrast(1.22) saturate(1.38)',
  },
  {
    id: 'festival',
    label: 'Festival',
    preset: 'Diwali & Offer Poster',
    tag: 'Hinglish Prompt',
    title: 'Festive Diwali Gold & Marigold Offer Creative',
    shortDesc: 'Plain product to warm festive poster.',
    description:
      'Type "Diwali sale poster bana do" — isolates your product, wraps it in warm marigold lighting, and exports for WhatsApp catalogs & Instagram.',
    ctaTo: '/dashboard',
    beforeSrc:
      'https://images.unsplash.com/photo-1585386959984-a4155224a1ad?auto=format&fit=crop&w=900&q=80',
    afterSrc:
      'https://images.unsplash.com/photo-1585386959984-a4155224a1ad?auto=format&fit=crop&w=900&q=90',
    beforeFilter: 'brightness(0.76) contrast(0.85) saturate(0.65)',
    afterFilter: 'brightness(1.08) contrast(1.14) saturate(1.32) sepia(0.18)',
  },
  {
    id: 'pet',
    label: 'Pet',
    preset: 'Clean Pastel Studio',
    tag: 'Fine Fur Edges',
    title: 'Fur-Accurate Cutout On Soft Warm Pastel',
    shortDesc: 'Cluttered floor to clean pastel frame.',
    description:
      'Preserves whiskers and fine fur edges cleanly while replacing messy indoor rooms with warm cream or pastel backdrops.',
    ctaTo: '/dashboard',
    beforeSrc:
      'https://images.unsplash.com/photo-1517849845537-4d257902454a?auto=format&fit=crop&w=900&q=80',
    afterSrc:
      'https://images.unsplash.com/photo-1517849845537-4d257902454a?auto=format&fit=crop&w=900&q=90',
    beforeFilter: 'brightness(0.75) contrast(0.84) saturate(0.68)',
    afterFilter: 'brightness(1.1) contrast(1.1) saturate(1.2)',
  },
];

let loggedFallbackNotice = false;

export default function Gallery6({ items = DEFAULT_GALLERY_ITEMS, theme = 'warm' }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [position, setPosition] = useState(52);
  const [isDragging, setIsDragging] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const containerRef = useRef(null);
  const isGlass = theme === 'glass';

  useEffect(() => {
    if (!loggedFallbackNotice && !import.meta.env.VITE_REACTBITS_LICENSE_KEY) {
      console.info(
        '[ZIESS Gallery6] Using local Gallery6 fallback block (set REACTBITS_LICENSE_KEY to pull @reactbits-pro/gallery-6).'
      );
      loggedFallbackNotice = true;
    }
  }, []);

  const activeItem = items[activeIndex] || items[0];

  const updateFromClientX = useCallback((clientX) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.max(4, Math.min(96, pct)));
  }, []);

  const handlePointerDown = (e) => {
    setIsDragging(true);
    setHasInteracted(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setHasInteracted(true);
      setPosition((p) => Math.max(4, p - 4));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setHasInteracted(true);
      setPosition((p) => Math.min(96, p + 4));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setPosition(5);
    } else if (e.key === 'End') {
      e.preventDefault();
      setPosition(95);
    }
  };

  return (
    <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
      <div className="lg:col-span-7 flex flex-col">
        <div
          ref={containerRef}
          role="slider"
          tabIndex={0}
          aria-label="Before and after comparison"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(position)}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={handleKeyDown}
          className={`relative w-full aspect-square md:aspect-[4/3] rounded-[24px] overflow-hidden cursor-ew-resize select-none touch-none focus:outline-none focus:ring-4 focus:ring-[#FF5C28]/30 ${
            isGlass
              ? 'border border-white/20 bg-[#0B101A]/40 shadow-[0_24px_60px_rgba(0,0,0,0.4)]'
              : 'border border-[#EDE6DA] bg-white shadow-[0_20px_50px_rgba(25,24,23,0.08)]'
          }`}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={activeItem.id}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.28, ease: STUDIO_EASE }}
              className="absolute inset-0"
            >
              <img
                src={activeItem.afterSrc}
                alt={`${activeItem.label} after ZIESS edit`}
                loading={activeIndex === 0 ? 'eager' : 'lazy'}
                draggable={false}
                style={{ filter: activeItem.afterFilter }}
                className="absolute inset-0 w-full h-full object-cover pointer-events-none"
              />
              <div
                className="absolute inset-0 overflow-hidden pointer-events-none"
                style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
              >
                <img
                  src={activeItem.beforeSrc}
                  alt={`${activeItem.label} before edit`}
                  loading={activeIndex === 0 ? 'eager' : 'lazy'}
                  draggable={false}
                  style={{ filter: activeItem.beforeFilter }}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="pointer-events-none absolute top-4 left-4 z-10 px-3 py-1 rounded-full bg-white text-[#191817] border border-[#EDE6DA] font-mono text-[11px] font-semibold tracking-wide shadow-sm">
            BEFORE
          </div>
          <div className="pointer-events-none absolute top-4 right-4 z-10 px-3 py-1 rounded-full bg-[#1A1A18] text-[#FFFBF5] font-mono text-[11px] font-semibold tracking-wide shadow-sm">
            AFTER
          </div>

          <div
            className="pointer-events-none absolute inset-y-0 z-20 flex items-center justify-center"
            style={{ left: `${position}%`, transform: 'translateX(-50%)' }}
          >
            <div className="w-[2.5px] h-full bg-[#FF5C28] shadow-[0_0_14px_rgba(255,92,40,0.45)]" />
            <motion.div
              animate={{ scale: isDragging ? 1.14 : 1 }}
              transition={{ type: 'spring', stiffness: 460, damping: 24 }}
              className={`absolute w-12 h-12 rounded-full bg-[#FF5C28] text-white border-[3px] border-white shadow-[0_8px_24px_rgba(255,92,40,0.42)] flex items-center justify-center ${
                !hasInteracted ? 'animate-handle-hint' : ''
              }`}
            >
              <MoveHorizontal className="w-5 h-5" strokeWidth={2.2} />
            </motion.div>
          </div>

          <div className="pointer-events-none absolute bottom-3.5 left-4 z-10 px-3 py-1 rounded-full bg-[#FFFBF5]/90 backdrop-blur-sm border border-[#EDE6DA] font-mono text-[10px] font-medium text-[#5A5650]">
            {activeItem.tag}
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 flex flex-col justify-between gap-5 min-w-0">
        <div className="space-y-3 min-w-0">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#9A948C]">
              Choose a preset
            </span>
            <span className="font-mono text-[11px] text-[#9A948C]">
              {activeIndex + 1} / {items.length}
            </span>
          </div>

          <div className="flex lg:hidden gap-2 overflow-x-auto pb-2 snap-x snap-mandatory -mx-1 px-1">
            {items.map((item, idx) => {
              const active = idx === activeIndex;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setActiveIndex(idx)}
                  className={`snap-start shrink-0 px-4 py-2 rounded-full text-xs font-semibold border transition-all ${
                    isGlass
                      ? active
                        ? 'bg-[#FF5C28] text-white border-[#FF5C28]'
                        : 'bg-white/[0.08] text-[#FFFBF5]/85 border-white/15 hover:bg-white/[0.16]'
                      : active
                        ? 'bg-[#1A1A18] text-white border-[#1A1A18]'
                        : 'bg-white text-[#5A5650] border-[#EDE6DA] hover:border-[#191817]'
                  }`}
                >
                  {item.label}
                </motion.button>
              );
            })}
          </div>

          <div className="hidden lg:grid grid-cols-1 gap-2">
            {items.map((item, idx) => {
              const active = idx === activeIndex;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  whileHover={{ x: 5 }}
                  whileTap={{ scale: 0.985 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                  onClick={() => setActiveIndex(idx)}
                  className={`w-full px-4 py-3 rounded-2xl border text-left flex items-center justify-between gap-3 transition-all duration-200 ${
                    isGlass
                      ? active
                        ? 'bg-white/[0.16] text-[#FFFBF5] border-[#FFC53D]/70 backdrop-blur-md shadow-lg'
                        : 'bg-white/[0.05] text-[#FFFBF5]/85 border-white/[0.12] hover:bg-white/[0.12] hover:border-white/30 backdrop-blur-sm'
                      : active
                        ? 'bg-[#1A1A18] text-[#FFFBF5] border-[#1A1A18] shadow-md'
                        : 'bg-white text-[#191817] border-[#EDE6DA] hover:border-[#FF5C28] hover:bg-[#FFFBF5]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-mono font-semibold shrink-0 ${
                        active
                          ? 'bg-[#FF5C28] text-white'
                          : isGlass
                            ? 'bg-white/10 text-[#FFFBF5]/80'
                            : 'bg-[#FFF3E6] text-[#5A5650]'
                      }`}
                    >
                      {active ? <Check className="w-3.5 h-3.5" strokeWidth={2.5} /> : idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{item.label}</div>
                      <div
                        className={`text-[11px] truncate ${
                          isGlass ? 'text-[#FFFBF5]/60' : active ? 'text-[#B8B1A6]' : 'text-[#9A948C]'
                        }`}
                      >
                        {item.preset}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`font-mono text-[10px] px-2.5 py-0.5 rounded-full shrink-0 ${
                      active
                        ? 'bg-[#FFC53D] text-[#191817] font-semibold'
                        : isGlass
                          ? 'bg-white/10 text-[#FFFBF5]/75'
                          : 'bg-[#FFF3E6] text-[#5A5650]'
                    }`}
                  >
                    {item.tag}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeItem.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: STUDIO_EASE }}
            className={`p-5 sm:p-6 rounded-2xl border space-y-3 ${
              isGlass
                ? 'bg-white/[0.06] border-white/[0.14] backdrop-blur-md text-[#FFFBF5]'
                : 'bg-white border-[#EDE6DA] text-[#191817]'
            }`}
          >
            <h3
              className={`font-display text-xl sm:text-2xl font-bold leading-tight ${
                isGlass ? 'text-[#FFFBF5]' : 'text-[#191817]'
              }`}
            >
              {activeItem.title}
            </h3>
            <p className={`hidden md:block text-sm leading-relaxed ${isGlass ? 'text-[#FFFBF5]/75' : 'text-[#5A5650]'}`}>
              {activeItem.description}
            </p>
            <p className={`md:hidden text-xs leading-relaxed ${isGlass ? 'text-[#FFFBF5]/75' : 'text-[#5A5650]'}`}>
              {activeItem.shortDesc}
            </p>
            <div className="pt-1">
              <Link
                to={activeItem.ctaTo || '/dashboard'}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FF5C28] hover:bg-[#E84A15] text-white text-xs sm:text-sm font-semibold shadow-cta hover:shadow-cta-lg transition-all duration-200 hover:-translate-y-0.5"
              >
                Try This Look
                <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
              </Link>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
