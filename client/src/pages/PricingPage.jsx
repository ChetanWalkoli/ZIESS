import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Tag, Copy, CheckCircle2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import PricingCard from '../components/PricingCard';
import { RevealSection } from '../components/MotionPrimitives';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { paymentService } from '../services/payment.service';
import { useAuth } from '../hooks/useAuth';
import { useCreditStore } from '../store/creditStore';
import { formatInr } from '../utils/helpers';

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function PricingPage() {
  const [packs, setPacks] = useState([]);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [buyingPackId, setBuyingPackId] = useState(null);
  const [sandboxOrder, setSandboxOrder] = useState(null);
  const [transactions, setTransactions] = useState([]);

  const { user, isAuthenticated } = useAuth();
  const setCredits = useCreditStore((s) => s.setCredits);
  const navigate = useNavigate();

  useEffect(() => {
    paymentService.getPacks().then((r) => setPacks(r.packs || [])).catch(() => {});
    if (isAuthenticated) {
      paymentService.getHistory().then((r) => setTransactions(r.transactions || [])).catch(() => {});
    }
  }, [isAuthenticated]);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.error('Sign in to apply coupon codes');
      navigate('/login');
      return;
    }
    try {
      const res = await paymentService.validateCoupon(couponInput.trim());
      setAppliedCoupon(res);
      toast.success(`Coupon ${res.code} applied (${res.discountPercent}% off)`);
    } catch (err) {
      setAppliedCoupon(null);
      toast.error(err.response?.data?.error || 'Invalid coupon');
    }
  };

  const handleBuyPack = async (pack) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/pricing' } });
      return;
    }
    try {
      setBuyingPackId(pack.id);
      const order = await paymentService.createOrder({
        packId: pack.id,
        couponCode: appliedCoupon?.code || undefined,
      });

      if (order.mode === 'test' || order.mode === 'live') {
        const loaded = await loadRazorpayScript();
        if (!loaded || !window.Razorpay) {
          toast.error('Could not load Razorpay Checkout SDK. Check your internet connection.');
          return;
        }
        const key = order.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID;
        const rzp = new window.Razorpay({
          key,
          amount: order.amount,
          currency: order.currency || 'INR',
          name: 'ZIESS Studio',
          description: `${pack.name} (${pack.credits} credits)`,
          order_id: order.orderId,
          prefill: {
            name: user?.name || '',
            email: user?.email || '',
          },
          notes: {
            packId: pack.id,
          },
          handler: async (response) => {
            await completeVerify(
              response.razorpay_order_id || order.orderId,
              response.razorpay_payment_id,
              response.razorpay_signature
            );
          },
          modal: {
            ondismiss: () => {
              toast('Checkout cancelled');
            },
          },
          theme: { color: '#FF5C28' },
        });
        rzp.on('payment.failed', (resp) => {
          toast.error(resp?.error?.description || 'Payment failed in Razorpay');
        });
        rzp.open();
      } else {
        setSandboxOrder(order);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not initiate order');
    } finally {
      setBuyingPackId(null);
    }
  };

  const completeVerify = async (orderId, paymentId = 'pay_dev_upi_success', signature = 'dev_sig') => {
    try {
      const res = await paymentService.verifyPayment({
        order_id: orderId,
        payment_id: paymentId,
        signature,
      });
      setCredits(res.credits, res.plan);
      setSandboxOrder(null);
      toast.success(`+${res.creditsAdded} credits added to your wallet`);
      const hist = await paymentService.getHistory();
      setTransactions(hist.transactions || []);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Payment verification failed');
    }
  };

  const copyReferral = () => {
    if (!user?.referralCode) return;
    navigator.clipboard.writeText(user.referralCode);
    toast.success('Referral code copied');
  };

  const topThree = packs.slice(0, 3);
  const agencyPack = packs[3];

  return (
    <div className="min-h-screen bg-[#FFFBF5] text-[#191817] flex flex-col">
      <Navbar />

      <main className="max-w-6xl mx-auto w-full px-4 sm:px-6 pt-28 pb-14 flex-1 space-y-12">
        <RevealSection className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <Badge tone="accent">NO SUBSCRIPTION LOCK-IN</Badge>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#191817] mt-3 leading-[1.05]">
              Simple INR credit packs.
            </h1>
            <p className="text-sm sm:text-base text-[#5A5650] mt-2">
              1 credit = Background Cutout · 2 credits = Full Hinglish Agent pipeline. Pay via Razorpay UPI or Cards.
            </p>
          </div>

          <form onSubmit={handleApplyCoupon} className="flex items-center gap-2 w-full md:w-auto">
            <div className="relative flex-1 md:w-56">
              <Tag className="w-4 h-4 text-[#9A948C] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="Try WELCOME50"
                className="pl-10 font-mono uppercase"
              />
            </div>
            <Button type="submit" variant="accent">
              Apply
            </Button>
          </form>
        </RevealSection>

        {appliedCoupon && (
          <div className="p-4 rounded-2xl bg-[#E9F9F1] border border-[#BCEAD5] flex items-center justify-between text-xs text-[#128658]">
            <span className="inline-flex items-center gap-2 font-medium">
              <CheckCircle2 className="w-4 h-4" />
              Coupon <strong className="font-mono">{appliedCoupon.code}</strong> active — {appliedCoupon.discountPercent}% discount applied!
            </span>
            <button onClick={() => setAppliedCoupon(null)} className="underline font-semibold">
              Remove
            </button>
          </div>
        )}

        {/* Main 3-Card Row with Middle Card Highlighted in Warm Black #1A1A18 */}
        <div className="grid md:grid-cols-3 gap-6 items-stretch">
          {topThree.map((pack, idx) => (
            <PricingCard
              key={pack.id}
              pack={pack}
              highlighted={idx === 1}
              discountPercent={appliedCoupon?.discountPercent || 0}
              loading={buyingPackId === pack.id}
              onBuy={handleBuyPack}
            />
          ))}
        </div>

        {/* Agency / Team Wide Banner */}
        {agencyPack && (
          <div className="p-7 rounded-3xl bg-[#FFF3E6] border border-[#EDE6DA] flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <Badge tone="orange">AGENCIES &amp; HIGH-VOLUME SELLERS</Badge>
              <h2 className="font-display text-2xl font-bold text-[#191817]">
                {agencyPack.name} — {agencyPack.credits} credits for ₹
                {appliedCoupon
                  ? Math.max(1, Math.round(agencyPack.priceInr * (1 - appliedCoupon.discountPercent / 100)))
                  : agencyPack.priceInr}
              </h2>
              <p className="text-sm text-[#5A5650]">
                Only {agencyPack.perCredit}/credit · High-volume batch processing, full REST API access &amp; priority support.
              </p>
            </div>
            <Button
              variant="accent"
              size="lg"
              disabled={buyingPackId === agencyPack.id}
              onClick={() => handleBuyPack(agencyPack)}
            >
              Buy {agencyPack.credits} credits
            </Button>
          </div>
        )}

        {/* Refer & Earn */}
        {isAuthenticated && user?.referralCode && (
          <div className="p-6 rounded-3xl bg-white border border-[#EDE6DA] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-[#191817]">Refer &amp; Earn Free Credits</h2>
              <p className="text-sm text-[#5A5650] mt-1">
                Share your invite code with friends or fellow sellers. Both of you receive +3 bonus credits on signup.
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <code className="px-4 py-2.5 rounded-full bg-[#FFF3E6] border border-[#EDE6DA] font-mono text-xs font-semibold text-[#FF5C28]">
                {user.referralCode}
              </code>
              <Button variant="secondary" size="sm" onClick={copyReferral}>
                <Copy className="w-3.5 h-3.5" />
                Copy
              </Button>
            </div>
          </div>
        )}

        {/* Payment History */}
        {transactions.length > 0 && (
          <div className="space-y-3">
            <h2 className="font-display text-xl font-bold text-[#191817]">Recent transactions</h2>
            <div className="rounded-2xl bg-white border border-[#EDE6DA] overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#EDE6DA] bg-[#FFFBF5] text-[#9A948C]">
                  <tr>
                    <th className="py-3.5 px-4 font-semibold">Order ID</th>
                    <th className="py-3.5 px-4 font-semibold">Credits</th>
                    <th className="py-3.5 px-4 font-semibold">Amount</th>
                    <th className="py-3.5 px-4 font-semibold">Coupon</th>
                    <th className="py-3.5 px-4 font-semibold">Status</th>
                    <th className="py-3.5 px-4 font-semibold">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE6DA]">
                  {transactions.map((t) => (
                    <tr key={t._id} className="text-[#5A5650]">
                      <td className="py-3.5 px-4 font-mono text-[11px] text-[#191817]">{t.razorpayOrderId}</td>
                      <td className="py-3.5 px-4 font-mono font-semibold text-[#1DB87A]">+{t.creditsAdded}</td>
                      <td className="py-3.5 px-4 font-mono text-[#191817]">{formatInr(t.amount, true)}</td>
                      <td className="py-3.5 px-4 font-mono text-[#9A948C]">{t.couponUsed || '—'}</td>
                      <td className="py-3.5 px-4">
                        <Badge tone={t.status === 'paid' ? 'success' : 'warning'}>{t.status}</Badge>
                      </td>
                      <td className="py-3.5 px-4 text-[#9A948C]">
                        {new Date(t.createdAt).toLocaleDateString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Razorpay Sandbox Checkout Modal — Scale 0.95 -> 1 + Fade */}
      <AnimatePresence>
        {sandboxOrder && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#191817]/50 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-md rounded-3xl bg-white border border-[#EDE6DA] p-7 shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-full bg-[#FFF1E8] text-[#FF5C28] flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5" />
                  </span>
                  <h3 className="font-display text-lg font-bold text-[#191817]">Razorpay Test Checkout</h3>
                </div>
                <Badge tone="accent">Sandbox</Badge>
              </div>

              <div className="p-4 rounded-2xl bg-[#FFFBF5] border border-[#EDE6DA] space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#9A948C]">Pack</span>
                  <span className="text-[#191817] font-semibold">{sandboxOrder.pack?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#9A948C]">Credits</span>
                  <span className="font-mono font-semibold text-[#1DB87A]">
                    +{sandboxOrder.pack?.credits} credits
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#9A948C]">Order ID</span>
                  <span className="font-mono text-[#5A5650]">{sandboxOrder.orderId}</span>
                </div>
                <div className="flex justify-between pt-2.5 border-t border-[#EDE6DA] text-sm">
                  <span className="font-semibold text-[#191817]">Total Payable</span>
                  <span className="font-mono font-bold text-[#FF5C28]">
                    {formatInr(sandboxOrder.amount, true)}
                  </span>
                </div>
              </div>

              <p className="text-xs text-[#9A948C] leading-relaxed">
                Live Razorpay keys are not set in <code className="text-[#5A5650]">server/.env</code> yet. Click below to simulate UPI verification against <code className="text-[#5A5650]">/api/payment/verify</code>.
              </p>

              <div className="flex items-center gap-3">
                <Button variant="secondary" className="flex-1" onClick={() => setSandboxOrder(null)}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  className="flex-1"
                  onClick={() => completeVerify(sandboxOrder.orderId)}
                >
                  Pay via Test UPI
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />
    </div>
  );
}
