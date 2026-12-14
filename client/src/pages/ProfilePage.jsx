import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Coins,
  Image as ImageIcon,
  Copy,
  ShieldCheck,
  Calendar,
  CreditCard,
  LogOut,
  Sliders,
  History,
  KeyRound,
} from 'lucide-react';
import { toast } from 'sonner';
import StudioLayout from '../components/StudioLayout';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { useAuth } from '../hooks/useAuth';
import { useCreditStore } from '../store/creditStore';
import { paymentService } from '../services/payment.service';
import { formatInr } from '../utils/helpers';

export default function ProfilePage() {
  const { user, logout, refreshUser } = useAuth();
  const { credits, plan } = useCreditStore();
  const [transactions, setTransactions] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    refreshUser();
    paymentService
      .getHistory()
      .then((r) => setTransactions(r.transactions || []))
      .catch(() => {});
  }, []);

  const copyReferral = () => {
    if (!user?.referralCode) return;
    navigator.clipboard.writeText(user.referralCode);
    toast.success('Referral code copied');
  };

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out');
    navigate('/');
  };

  const initial = (user?.name || user?.email || 'Z')[0].toUpperCase();

  return (
    <StudioLayout>
      <div className="p-6 lg:p-8 max-w-4xl mx-auto w-full space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-[#191817]">Your Profile</h1>
            <p className="text-sm text-[#5A5650] mt-1">
              Account details, studio credits, referral rewards, and billing history.
            </p>
          </div>
          <Button variant="danger" size="sm" onClick={handleLogout}>
            <LogOut className="w-4 h-4" />
            Sign out
          </Button>
        </div>

        {/* Profile Identity Card */}
        <div className="p-6 sm:p-8 rounded-3xl bg-white border border-[#EDE6DA] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={user.name}
                className="w-16 h-16 rounded-full object-cover border-2 border-[#EDE6DA]"
              />
            ) : (
              <span className="w-16 h-16 rounded-full bg-[#FF5C28] text-white font-display text-2xl font-bold flex items-center justify-center shrink-0 shadow-cta">
                {initial}
              </span>
            )}
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-2xl font-bold text-[#191817]">{user?.name}</h2>
                <Badge tone="accent">{plan || user?.plan || 'free'}</Badge>
                {user?.isAdmin && <Badge tone="orange">Admin</Badge>}
              </div>
              <div className="text-sm text-[#5A5650]">{user?.email}</div>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[#9A948C]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#1DB87A]" />
                  Login: <strong className="text-[#5A5650] capitalize">{user?.authProvider || 'email'}</strong>
                </span>
                {user?.createdAt && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    Joined {new Date(user.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
                  </span>
                )}
              </div>
            </div>
          </div>

          <Link to="/pricing">
            <Button variant="primary">Top up Credits</Button>
          </Link>
        </div>

        {/* Metrics Row */}
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-white border border-[#EDE6DA] space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[#9A948C]">
              <span>Available Credits</span>
              <Coins className="w-4 h-4 text-[#FFC53D]" />
            </div>
            <div className="font-mono text-3xl font-bold text-[#191817]">{credits}</div>
            <div className="text-[11px] text-[#5A5650]">Never expire · 1 credit / cutout</div>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-[#EDE6DA] space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[#9A948C]">
              <span>Photos Edited</span>
              <ImageIcon className="w-4 h-4 text-[#FF5C28]" />
            </div>
            <div className="font-mono text-3xl font-bold text-[#191817]">{user?.totalImages ?? 0}</div>
            <div className="text-[11px] text-[#5A5650]">Saved in My Creations</div>
          </div>

          <div className="p-5 rounded-2xl bg-[#FFF3E6] border border-[#EDE6DA] space-y-2">
            <div className="text-xs font-semibold text-[#191817]">Your Referral Code</div>
            <div className="flex items-center justify-between gap-2">
              <code className="font-mono text-sm font-bold text-[#FF5C28] truncate">
                {user?.referralCode || 'ZIESS-INVITE'}
              </code>
              <Button size="sm" variant="secondary" onClick={copyReferral}>
                <Copy className="w-3.5 h-3.5" />
                Copy
              </Button>
            </div>
            <div className="text-[11px] text-[#5A5650]">+3 free credits for you &amp; your friend</div>
          </div>
        </div>

        {/* Quick Shortcuts */}
        <div className="grid sm:grid-cols-3 gap-3">
          {[
            { to: '/dashboard', label: 'Open Studio Editor', desc: 'Upload & edit in Hinglish', icon: Sliders },
            { to: '/history', label: 'My Creations', desc: 'Download or re-edit photos', icon: History },
            { to: '/api-docs', label: 'Developer API Keys', desc: 'Manage REST API keys', icon: KeyRound },
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="p-4 rounded-2xl bg-white border border-[#EDE6DA] hover:border-[#FF5C28] studio-card-hover flex items-center gap-3.5"
            >
              <span className="w-10 h-10 rounded-full bg-[#FFF3E6] text-[#FF5C28] flex items-center justify-center shrink-0">
                <item.icon className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#191817]">{item.label}</div>
                <div className="text-xs text-[#9A948C] truncate">{item.desc}</div>
              </div>
            </Link>
          ))}
        </div>

        {/* Billing History */}
        <div className="rounded-3xl bg-white border border-[#EDE6DA] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EDE6DA] flex items-center justify-between">
            <div className="flex items-center gap-2 font-display text-lg font-bold text-[#191817]">
              <CreditCard className="w-4 h-4 text-[#FF5C28]" />
              Recent Credit Purchases
            </div>
            <Link to="/pricing" className="text-xs font-semibold text-[#FF5C28] hover:underline">
              Buy credits →
            </Link>
          </div>
          {transactions.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#9A948C]">
              No purchases yet. Your account includes free starter credits.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#EDE6DA] bg-[#FFFBF5] text-[#9A948C]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Order ID</th>
                    <th className="py-3 px-4 font-semibold">Credits</th>
                    <th className="py-3 px-4 font-semibold">Amount</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE6DA]">
                  {transactions.map((t) => (
                    <tr key={t._id} className="text-[#5A5650]">
                      <td className="py-3 px-4 font-mono text-[11px] text-[#191817]">{t.razorpayOrderId}</td>
                      <td className="py-3 px-4 font-mono font-semibold text-[#1DB87A]">+{t.creditsAdded}</td>
                      <td className="py-3 px-4 font-mono text-[#191817]">{formatInr(t.amount, true)}</td>
                      <td className="py-3 px-4">
                        <Badge tone={t.status === 'paid' ? 'success' : 'warning'}>{t.status}</Badge>
                      </td>
                      <td className="py-3 px-4 text-[#9A948C]">
                        {new Date(t.createdAt).toLocaleDateString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </StudioLayout>
  );
}
