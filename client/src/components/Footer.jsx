import React from 'react';
import { Link } from 'react-router-dom';
import BrandLogo from './BrandLogo';

export default function Footer({ transparent = false }) {
  return (
    <footer
      className={
        transparent
          ? 'relative z-10 bg-[#0B101A]/45 backdrop-blur-xl text-[#FFFBF5] border-t border-white/[0.12]'
          : 'bg-[#FFFBF5] text-[#191817] border-t border-[#EDE6DA]'
      }
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
        <div
          className={`grid grid-cols-2 md:grid-cols-12 gap-8 pb-10 border-b ${
            transparent ? 'border-white/[0.12]' : 'border-[#EDE6DA]'
          }`}
        >
          <div className="col-span-2 md:col-span-5 space-y-3">
            <Link to="/" className="inline-block">
              <BrandLogo variant={transparent ? 'dark' : 'light'} size="lg" showSubtitle />
            </Link>
            <p
              className={`text-sm max-w-xs leading-relaxed ${
                transparent ? 'text-[#FFFBF5]/70' : 'text-[#5A5650]'
              }`}
            >
              Photo studio, without the studio. Built for Indian sellers, students, and creators.
            </p>
          </div>

          <div className="col-span-1 md:col-span-2 space-y-3">
            <div className={`text-xs font-semibold ${transparent ? 'text-[#FFFBF5]' : 'text-[#191817]'}`}>
              Studio
            </div>
            <ul className={`space-y-2 text-sm ${transparent ? 'text-[#FFFBF5]/70' : 'text-[#5A5650]'}`}>
              <li><Link to="/dashboard" className="hover:text-[#FFC53D] transition-colors">Editor &amp; Agent</Link></li>
              <li><Link to="/batch" className="hover:text-[#FFC53D] transition-colors">Batch ZIP</Link></li>
              <li><Link to="/history" className="hover:text-[#FFC53D] transition-colors">My Creations</Link></li>
              <li><Link to="/pricing" className="hover:text-[#FFC53D] transition-colors">INR Pricing</Link></li>
            </ul>
          </div>

          <div className="col-span-1 md:col-span-3 space-y-3">
            <div className={`text-xs font-semibold ${transparent ? 'text-[#FFFBF5]' : 'text-[#191817]'}`}>
              Tools
            </div>
            <ul className={`space-y-2 text-sm ${transparent ? 'text-[#FFFBF5]/70' : 'text-[#5A5650]'}`}>
              <li><Link to="/tools/passport" className="hover:text-[#FFC53D] transition-colors">Passport 35×45mm Maker</Link></li>
              <li><Link to="/tools/product" className="hover:text-[#FFC53D] transition-colors">Amazon / Meesho Studio</Link></li>
              <li><Link to="/tools/thumbnail" className="hover:text-[#FFC53D] transition-colors">YouTube Thumbnail Maker</Link></li>
              <li><Link to="/tools/headshot" className="hover:text-[#FFC53D] transition-colors">LinkedIn Headshots</Link></li>
            </ul>
          </div>

          <div className="col-span-2 md:col-span-2 space-y-3">
            <div className={`text-xs font-semibold ${transparent ? 'text-[#FFFBF5]' : 'text-[#191817]'}`}>
              Platform
            </div>
            <ul className={`space-y-2 text-sm ${transparent ? 'text-[#FFFBF5]/70' : 'text-[#5A5650]'}`}>
              <li><Link to="/api-docs" className="hover:text-[#FFC53D] transition-colors">REST API Docs</Link></li>
              <li><Link to="/login" className="hover:text-[#FFC53D] transition-colors">Sign In</Link></li>
              <li><Link to="/register" className="hover:text-[#FFC53D] transition-colors">Create Account</Link></li>
            </ul>
          </div>
        </div>

        <div
          className={`pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs ${
            transparent ? 'text-[#FFFBF5]/55' : 'text-[#9A948C]'
          }`}
        >
          <span>© {new Date().getFullYear()} ZIESS AI Photo Studio · Made in India</span>
          <span className="font-mono">UPI · Cards · NetBanking via Razorpay</span>
        </div>
      </div>
    </footer>
  );
}
