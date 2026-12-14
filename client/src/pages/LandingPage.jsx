import React, { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useScroll, useTransform, useSpring, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  ChevronDown,
  Check,
  Scissors,
  IdCard,
  ShoppingBag,
  Youtube,
  Layers,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import GridDistortion from '../components/bits/GridDistortion';
import {
  RevealSection,
  MagneticButton,
  CountUpNumber,
  STUDIO_EASE,
} from '../components/MotionPrimitives';

const Gallery6 = lazy(() => import('../components/blocks/Gallery6'));

const PHOTOS = {
  bentoBgRemove:
    'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1000&q=85',
  bentoPassport:
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=85',
  bentoSeller:
    'https://images.unsplash.com/photo-1585386959984-a4155224a1ad?auto=format&fit=crop&w=900&q=85',
  bentoCreator:
    'https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&w=800&q=85',
};

const QUICK_LAUNCH = [
  { to: '/dashboard', label: 'BG Cutout', spec: '1 click', icon: Scissors },
  { to: '/tools/product', label: 'Amazon Ready', spec: '1000×1000', icon: ShoppingBag },
  { to: '/tools/passport', label: 'Passport Sheet', spec: '35×45mm', icon: IdCard },
  { to: '/tools/thumbnail', label: 'YT Thumbnail', spec: '1280×720', icon: Youtube },
  { to: '/batch', label: 'Batch ZIP', spec: '25 photos', icon: Layers },
];

const MARQUEE_ITEMS = [
  'Passport Photo',
  'Amazon Ready',
  'Festival Poster',
  'YouTube Thumbnail',
  'LinkedIn Headshot',
  'Meesho Catalog',
  'Batch ZIP Export',
];

const LANDING_PACKS = [
  {
    id: 'starter',
    name: 'Starter Pack',
    credits: 20,
    priceInr: 99,
    perCredit: '₹4.95',
    badge: 'Try it out',
    features: [
      '20 studio credits (never expire)',
      '1-click background removal',
      '35×45mm passport print sheets',
      'Clean exports with no watermark',
    ],
  },
  {
    id: 'creator',
    name: 'Creator Pack',
    credits: 50,
    priceInr: 199,
    perCredit: '₹3.98',
    badge: 'Most Popular',
    featured: true,
    features: [
      '50 studio credits (never expire)',
      'Hinglish Agent mode (4–6 auto steps)',
      'YouTube & Diwali poster templates',
      'HD PNG, JPG & WEBP downloads',
    ],
  },
  {
    id: 'seller',
    name: 'Seller Pro',
    credits: 200,
    priceInr: 699,
    perCredit: '₹3.49',
    badge: 'Best Value',
    features: [
      '200 studio credits (never expire)',
      'Batch process 25 photos into 1 ZIP',
      'Amazon / Meesho 1000×1000 pure white',
      'Developer REST API key included',
    ],
  },
];

const FAQS = [
  {
    q: 'Can I actually type instructions in Hinglish?',
    a: 'Haan bilkul. Type "Amazon ready white background shadow ke saath" or "Passport photo bana do" — ZIESS plans the cutout, lighting, shadow, and exact dimensions automatically.',
  },
  {
    q: 'How is this better than using remove.bg plus Canva?',
    a: 'Instead of jumping across four tabs and paying ₹500 to a freelancer for one catalog photo, ZIESS handles background cutout, shadow grounding, color grading, resize, and print sheet export in one pass.',
  },
  {
    q: 'Do my INR credits expire every month?',
    a: 'Never. Buy a pack once via Razorpay UPI or Card and use your credits whenever you launch a catalog, apply for a visa, or run a Diwali offer.',
  },
  {
    q: 'Can I print the Passport sheet at a local photo shop?',
    a: 'Yes. We export exact 35×45mm (413×531 px @ 300 DPI) photos laid out as 8 copies on a standard 4×6 inch sheet so any neighborhood print shop can print it for ₹20.',
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const [openFaq, setOpenFaq] = useState(0);
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 120, damping: 24, mass: 0.35 });
  const bgScale = useTransform(smoothProgress, [0, 1], [1.0, 1.09]);
  const bgY = useTransform(smoothProgress, [0, 1], ['0%', '-4%']);
  const heroOpacity = useTransform(smoothProgress, [0, 0.22], [1, 0.4]);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return (
    <div className="relative min-h-screen text-[#FFFBF5] flex flex-col overflow-x-clip bg-[#0B101A]">
      {/* FULL-SCREEN FIXED GRID DISTORTION BACKDROP */}
      <motion.div
        style={{ scale: bgScale, y: bgY }}
        className="fixed inset-0 z-0 w-screen h-screen will-change-transform"
      >
        <GridDistortion
          imageSrc="/images/hero-grid-scene.jpg"
          grid={isMobile ? 10 : 15}
          radius={0.18}
          strength={0.15}
          relaxation={0.96}
          mode="drag"
          softness={0}
          chroma={0}
          idle={isMobile ? 0.15 : 0.3}
          clickRipple={true}
          intro={true}
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#080D16]/45 via-[#080D16]/20 to-[#080D16]/72"
          aria-hidden="true"
        />
      </motion.div>

      <Navbar transparent />

      <div className="relative z-10 flex flex-col">
        {/* COMPLETE-SCREEN HERO SECTION */}
        <section className="min-h-screen flex flex-col justify-between pt-24 pb-8 px-4 sm:px-6 max-w-7xl mx-auto w-full">
          <motion.div style={{ opacity: heroOpacity }} className="my-auto py-10 max-w-3xl space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: STUDIO_EASE }}
              whileHover={{ x: 4 }}
              className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] backdrop-blur-md border border-white/[0.16] text-xs font-medium text-[#FFFBF5] transition-colors cursor-default"
            >
              <span className="w-2 h-2 rounded-full bg-[#1DB87A]" />
              <span>ZIESS · India&apos;s Agentic AI Photo Studio</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.08, ease: STUDIO_EASE }}
              className="font-display text-[44px] sm:text-[62px] lg:text-[76px] font-bold leading-[1.02] tracking-[-0.025em] text-[#FFFBF5] drop-shadow-[0_6px_28px_rgba(0,0,0,0.45)]"
            >
              Photo studio,{' '}
              <span className="text-[#FFC53D]">without</span> the studio.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.16, ease: STUDIO_EASE }}
              className="text-base sm:text-lg lg:text-xl text-[#FFFBF5]/85 max-w-xl leading-[1.6]"
            >
              Upload any phone photo, type{' '}
              <span className="font-semibold text-[#FFC53D]">&ldquo;Amazon ready bana do&rdquo;</span> or{' '}
              <span className="font-semibold text-[#FFC53D]">&ldquo;Passport sheet&rdquo;</span>, and export crisp studio-grade photos in under 15 seconds.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.24, ease: STUDIO_EASE }}
              className="flex flex-wrap items-center gap-3.5 pt-2"
            >
              <MagneticButton
                onClick={() => navigate('/dashboard')}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-[#FF5C28] hover:bg-[#E84A15] text-white text-sm font-semibold shadow-cta hover:shadow-cta-lg transition-colors"
              >
                Open Studio Free
                <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
              </MagneticButton>
              <motion.a
                href="#gallery"
                whileHover={{ scale: 1.03, y: -2 }}
                whileTap={{ scale: 0.97 }}
                className="inline-flex items-center justify-center h-12 px-6 rounded-full bg-white/[0.1] hover:bg-white/[0.2] text-[#FFFBF5] border border-white/[0.22] backdrop-blur-md text-sm font-semibold transition-colors"
              >
                See Before &amp; After
              </motion.a>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.32, ease: STUDIO_EASE }}
              className="pt-4 flex flex-wrap gap-2.5"
            >
              {QUICK_LAUNCH.map((item) => (
                <motion.div
                  key={item.label}
                  whileHover={{ y: -4, scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                >
                  <Link
                    to={item.to}
                    className="group inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-[#0B101A]/40 hover:bg-white/[0.16] backdrop-blur-md border border-white/[0.16] hover:border-[#FFC53D]/60 transition-colors"
                  >
                    <item.icon className="w-3.5 h-3.5 text-[#FFC53D] group-hover:text-[#FF5C28] transition-colors" />
                    <span className="text-xs font-semibold text-[#FFFBF5]">{item.label}</span>
                    <span className="font-mono text-[10px] text-[#FFFBF5]/60">{item.spec}</span>
                  </Link>
                </motion.div>
              ))}
            </motion.div>
          </motion.div>
        </section>

        {/* TRANSLUCENT FROSTED MARQUEE STRIP */}
        <div className="marquee-wrapper bg-[#0B101A]/45 backdrop-blur-md border-y border-white/[0.12] py-4 overflow-hidden select-none">
          <div className="marquee-track flex items-center gap-8">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-8 font-display text-lg font-semibold text-[#FFFBF5]/90 whitespace-nowrap"
              >
                <span>{item}</span>
                <span className="w-2 h-2 rounded-full bg-[#FF5C28]" />
              </span>
            ))}
          </div>
        </div>

        {/* GALLERY 6 */}
        <section id="gallery" className="max-w-7xl mx-auto w-full px-4 sm:px-6 pt-20 lg:pt-28">
          <RevealSection>
            <div className="relative overflow-hidden rounded-[32px] bg-[#0B101A]/45 backdrop-blur-xl border border-white/[0.16] p-5 sm:p-8 lg:p-12 space-y-8 lg:space-y-10 shadow-[0_24px_70px_rgba(0,0,0,0.35)]">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                <div>
                  <span className="font-mono text-xs font-semibold text-[#FFC53D] uppercase tracking-wider">
                    SEE IT IN ACTION
                  </span>
                  <h2 className="font-display text-3xl sm:text-[44px] font-bold leading-[1.06] text-[#FFFBF5] mt-2">
                    Drag it. See the magic.
                  </h2>
                  <p className="text-sm sm:text-base text-[#FFFBF5]/75 mt-2">
                    No Photoshop. Just drag the divider and pick any studio look.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-3 sm:gap-4 shrink-0">
                  {[
                    { val: 15, suffix: 's', label: 'Upload to Export', color: 'text-[#FFFBF5]' },
                    { val: 300, suffix: '', label: 'DPI Print Ready', color: 'text-[#FF5C28]' },
                    { val: 6, suffix: '', label: 'Studio Presets', color: 'text-[#1DB87A]' },
                  ].map((stat) => (
                    <motion.div
                      key={stat.label}
                      whileHover={{ y: -4, scale: 1.03 }}
                      className="px-4 py-3 rounded-2xl bg-white/[0.06] border border-white/[0.14] backdrop-blur-md"
                    >
                      <div className={`text-xl sm:text-2xl font-bold ${stat.color}`}>
                        <CountUpNumber value={stat.val} suffix={stat.suffix} />
                      </div>
                      <div className="text-[10px] sm:text-[11px] text-[#FFFBF5]/60">{stat.label}</div>
                    </motion.div>
                  ))}
                </div>
              </div>

              <Suspense
                fallback={
                  <div className="grid lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-7 aspect-square md:aspect-[4/3] rounded-[24px] bg-white/10 animate-pulse" />
                    <div className="lg:col-span-5 space-y-3">
                      <div className="h-14 rounded-2xl bg-white/10 animate-pulse" />
                      <div className="h-14 rounded-2xl bg-white/10 animate-pulse" />
                      <div className="h-36 rounded-2xl bg-white/10 animate-pulse" />
                    </div>
                  </div>
                }
              >
                <Gallery6 theme="glass" />
              </Suspense>

              <div className="pt-2 flex flex-wrap items-center justify-center gap-3.5">
                <MagneticButton
                  onClick={() => navigate('/dashboard')}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#FF5C28] hover:bg-[#E84A15] text-white text-sm font-semibold shadow-cta hover:shadow-cta-lg transition-colors"
                >
                  Open Studio Free
                  <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
                </MagneticButton>
                <Link
                  to="/pricing"
                  className="inline-flex items-center justify-center h-12 px-6 rounded-full bg-white/[0.1] hover:bg-white/[0.2] text-[#FFFBF5] border border-white/[0.2] backdrop-blur-md text-sm font-semibold transition-all hover:-translate-y-0.5"
                >
                  View INR Pricing
                </Link>
              </div>
            </div>
          </RevealSection>
        </section>

        {/* TRANSPARENT CLICKABLE GESTURE BENTO TOOLS */}
        <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-20 lg:py-28">
          <RevealSection className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div>
              <span className="font-mono text-xs font-semibold text-[#FFC53D] uppercase tracking-wider">
                One Studio · Every Format
              </span>
              <h2 className="font-display text-3xl sm:text-[44px] font-bold leading-[1.06] text-[#FFFBF5] mt-2">
                Everything sellers &amp; creators need.
              </h2>
            </div>
            <p className="text-sm text-[#FFFBF5]/75 max-w-sm">
              Every tile below is clickable — jump straight into the exact studio tool you need.
            </p>
          </RevealSection>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <RevealSection className="md:col-span-7">
              <motion.div
                whileHover={{ y: -8, scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                className="h-full"
              >
                <Link
                  to="/dashboard"
                  className="group relative block h-full min-h-[340px] rounded-[28px] bg-[#0B101A]/42 hover:bg-[#0B101A]/60 backdrop-blur-xl border border-white/[0.16] hover:border-[#FFC53D]/60 overflow-hidden p-6 flex flex-col justify-between transition-colors shadow-[0_20px_50px_rgba(0,0,0,0.3)]"
                >
                  <div className="flex items-start justify-between gap-4 z-10">
                    <div className="max-w-sm">
                      <span className="inline-block px-3 py-1 rounded-full bg-[#FF5C28]/20 border border-[#FF5C28]/40 text-[#FFC53D] text-xs font-semibold mb-3">
                        Most Used
                      </span>
                      <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#FFFBF5]">
                        Instant Background Cutout &amp; Agent
                      </h3>
                      <p className="text-sm text-[#FFFBF5]/75 mt-2">
                        Clean hair and product edges in 1 click, then drop onto white, festive, or custom studio backdrops.
                      </p>
                    </div>
                    <span className="w-11 h-11 rounded-full bg-white/[0.12] border border-white/20 text-[#FFFBF5] flex items-center justify-center shrink-0 group-hover:bg-[#FF5C28] group-hover:border-[#FF5C28] group-hover:translate-x-1 transition-all">
                      <ArrowRight className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="mt-6 h-56 rounded-2xl overflow-hidden border border-white/10">
                    <img
                      src={PHOTOS.bentoBgRemove}
                      alt="Sneaker product background removal"
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                </Link>
              </motion.div>
            </RevealSection>

            <RevealSection delay={0.08} className="md:col-span-5 md:row-span-2">
              <motion.div
                whileHover={{ y: -8, scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                className="h-full"
              >
                <Link
                  to="/tools/product"
                  className="group relative block h-full min-h-[380px] rounded-[28px] bg-[#0B101A]/42 hover:bg-[#0B101A]/60 backdrop-blur-xl border border-white/[0.16] hover:border-[#FFC53D]/60 overflow-hidden p-6 flex flex-col justify-between transition-colors shadow-[0_20px_50px_rgba(0,0,0,0.3)]"
                >
                  <div>
                    <span className="inline-block px-3 py-1 rounded-full bg-[#FFC53D] text-[#191817] font-mono text-[11px] font-semibold mb-3">
                      AMAZON · MEESHO · FLIPKART
                    </span>
                    <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#FFFBF5]">
                      E-Commerce Seller Studio
                    </h3>
                    <p className="text-sm text-[#FFFBF5]/75 mt-2">
                      Pure white 1000×1000 canvas, soft contact shadows, crisp color balance, and batch 25-photo ZIP downloads.
                    </p>
                  </div>
                  <div className="mt-6 flex-1 min-h-[260px] rounded-2xl overflow-hidden border border-white/10">
                    <img
                      src={PHOTOS.bentoSeller}
                      alt="Cosmetic bottle on clean studio surface"
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="mt-4 flex items-center justify-between text-xs font-semibold text-[#FFFBF5]">
                    <span className="group-hover:translate-x-1 transition-transform">Open Seller Studio</span>
                    <span className="font-mono text-[#FFC53D]">₹3.49 / photo →</span>
                  </div>
                </Link>
              </motion.div>
            </RevealSection>

            <RevealSection delay={0.12} className="md:col-span-3">
              <motion.div
                whileHover={{ y: -8, scale: 1.015 }}
                whileTap={{ scale: 0.985 }}
                transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                className="h-full"
              >
                <Link
                  to="/tools/passport"
                  className="group block h-full rounded-[28px] bg-[#0B101A]/42 hover:bg-[#0B101A]/60 backdrop-blur-xl border border-white/[0.16] hover:border-[#1DB87A]/70 overflow-hidden p-5 flex flex-col justify-between transition-colors shadow-[0_20px_50px_rgba(0,0,0,0.3)]"
                >
                  <div className="h-40 rounded-2xl overflow-hidden mb-4 border border-white/10">
                    <img
                      src={PHOTOS.bentoPassport}
                      alt="Indian passport portrait"
                      loading="lazy"
                      className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div>
                    <span className="font-mono text-[10px] font-semibold text-[#1DB87A]">35×45MM · 300 DPI</span>
                    <h3 className="font-display text-xl font-bold text-[#FFFBF5] mt-1">Passport &amp; 4×6 Sheet</h3>
                    <p className="text-xs text-[#FFFBF5]/70 mt-1">White or blue BG + 8 printable copies.</p>
                  </div>
                </Link>
              </motion.div>
            </RevealSection>

            <RevealSection delay={0.16} className="md:col-span-4">
              <motion.div
                whileHover={{ y: -8, scale: 1.015 }}
                whileTap={{ scale: 0.985 }}
                transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                className="h-full"
              >
                <Link
                  to="/tools/thumbnail"
                  className="group block h-full rounded-[28px] bg-[#0B101A]/42 hover:bg-[#0B101A]/60 backdrop-blur-xl border border-white/[0.16] hover:border-[#FF6B9D]/70 overflow-hidden p-5 flex flex-col justify-between transition-colors shadow-[0_20px_50px_rgba(0,0,0,0.3)]"
                >
                  <div className="h-40 rounded-2xl overflow-hidden mb-4 border border-white/10">
                    <img
                      src={PHOTOS.bentoCreator}
                      alt="Creator studio desk for YouTube thumbnails"
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div>
                    <span className="font-mono text-[10px] font-semibold text-[#FF6B9D]">YOUTUBE · DIWALI · INSTA</span>
                    <h3 className="font-display text-xl font-bold text-[#FFFBF5] mt-1">Thumbnails &amp; Offer Posters</h3>
                    <p className="text-xs text-[#FFFBF5]/70 mt-1">Punchy 16:9 titles &amp; WhatsApp catalog banners.</p>
                  </div>
                </Link>
              </motion.div>
            </RevealSection>
          </div>
        </section>

        {/* TRANSPARENT GLASS PRICING CARDS */}
        <section className="max-w-6xl mx-auto w-full px-4 sm:px-6 pb-20 lg:pb-28">
          <RevealSection className="text-left sm:text-center max-w-2xl sm:mx-auto mb-14 space-y-3">
            <span className="inline-block px-3.5 py-1 rounded-full bg-[#FFC53D] text-[#191817] font-mono text-xs font-semibold">
              USE CODE WELCOME50 FOR 50% OFF
            </span>
            <h2 className="font-display text-3xl sm:text-[44px] font-bold leading-[1.06] text-[#FFFBF5]">
              Pay per photo, not ₹2,000 every month.
            </h2>
            <p className="text-sm text-[#FFFBF5]/75">
              Simple INR credit packs with Razorpay UPI, Cards, and NetBanking. Credits never expire.
            </p>
          </RevealSection>

          <div className="grid md:grid-cols-3 gap-6 items-stretch">
            {LANDING_PACKS.map((pack, i) => (
              <RevealSection key={pack.id} delay={i * 0.08} className="flex">
                <motion.div
                  whileHover={{ y: -8, scale: 1.02 }}
                  whileTap={{ scale: 0.985 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                  onClick={() => navigate('/pricing')}
                  className={`w-full rounded-[28px] p-7 flex flex-col justify-between cursor-pointer backdrop-blur-xl border transition-colors ${
                    pack.featured
                      ? 'bg-[#0B101A]/72 border-[#FFC53D]/70 shadow-[0_24px_60px_rgba(255,92,40,0.2)]'
                      : 'bg-[#0B101A]/42 hover:bg-[#0B101A]/58 border-white/[0.16] hover:border-white/35'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-5">
                      <h3 className="font-display text-xl font-bold text-[#FFFBF5]">{pack.name}</h3>
                      <span
                        className={`px-3 py-1 rounded-full text-[11px] font-mono font-semibold ${
                          pack.featured
                            ? 'bg-[#FFC53D] text-[#191817]'
                            : 'bg-white/[0.1] text-[#FFFBF5]/85'
                        }`}
                      >
                        {pack.badge}
                      </span>
                    </div>

                    <div className="flex items-baseline gap-2 mb-1">
                      <span className="text-4xl font-bold font-mono text-[#FFFBF5]">₹{pack.priceInr}</span>
                      <span className="text-xs text-[#FFFBF5]/60">one-time</span>
                    </div>
                    <div className="text-xs font-mono text-[#FFC53D] mb-6">
                      {pack.credits} credits · {pack.perCredit} / credit
                    </div>

                    <ul className="space-y-3 mb-8">
                      {pack.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5 text-sm text-[#FFFBF5]/80">
                          <span className="w-5 h-5 rounded-full bg-[#1DB87A]/20 text-[#1DB87A] flex items-center justify-center shrink-0 mt-0.5">
                            <Check className="w-3 h-3" strokeWidth={2.5} />
                          </span>
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    className={`w-full h-12 rounded-full text-sm font-semibold transition-all ${
                      pack.featured
                        ? 'bg-[#FF5C28] hover:bg-[#E84A15] text-white shadow-cta'
                        : 'bg-white/[0.12] hover:bg-white/[0.22] text-[#FFFBF5] border border-white/20'
                    }`}
                  >
                    Buy {pack.credits} credits →
                  </button>
                </motion.div>
              </RevealSection>
            ))}
          </div>
        </section>

        {/* TRANSPARENT GLASS FAQ */}
        <section className="max-w-4xl mx-auto w-full px-4 sm:px-6 pb-24">
          <RevealSection>
            <h2 className="font-display text-3xl sm:text-[40px] font-bold text-[#FFFBF5] mb-8">
              Common questions
            </h2>
            <div className="space-y-3">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <motion.div
                    key={item.q}
                    whileHover={{ x: 4 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    className="rounded-2xl bg-[#0B101A]/45 backdrop-blur-xl border border-white/[0.15] hover:border-white/30 overflow-hidden transition-colors"
                  >
                    <button
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      className="w-full px-6 py-5 text-left flex items-center justify-between gap-4"
                    >
                      <span className="text-base font-semibold text-[#FFFBF5]">{item.q}</span>
                      <ChevronDown
                        className={`w-5 h-5 text-[#FFFBF5]/60 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#FFC53D]' : ''
                        }`}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.22 }}
                          className="overflow-hidden"
                        >
                          <div className="px-6 pb-5 text-sm text-[#FFFBF5]/75 leading-relaxed">
                            {item.a}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </div>
          </RevealSection>
        </section>

        <Footer transparent />
      </div>
    </div>
  );
}
