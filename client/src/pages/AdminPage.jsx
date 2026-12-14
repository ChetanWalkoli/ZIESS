import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Users, Image as ImageIcon, IndianRupee, Activity, Plus } from 'lucide-react';
import { toast } from 'sonner';
import StudioLayout from '../components/StudioLayout';
import { CountUpNumber } from '../components/MotionPrimitives';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import Loader from '../components/Loader';
import api from '../services/api';

export default function AdminPage() {
  const [stats, setStats] = useState(null);
  const [dailySeries, setDailySeries] = useState([]);
  const [users, setUsers] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);

  const [couponCode, setCouponCode] = useState('');
  const [discountPercent, setDiscountPercent] = useState(25);
  const [maxUse, setMaxUse] = useState(100);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [sRes, uRes, cRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/users'),
        api.get('/admin/coupons'),
      ]);
      setStats(sRes.data.stats);
      setDailySeries(sRes.data.dailySeries || []);
      setUsers(uRes.data.users || []);
      setCoupons(cRes.data.coupons || []);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load admin stats');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleGrantCredits = async (userId, amount = 20) => {
    try {
      const { data } = await api.post('/admin/add-credits', { userId, credits: amount });
      setUsers((prev) => prev.map((u) => (u._id === userId ? data.user : u)));
      toast.success(`Granted +${amount} credits`);
    } catch {
      toast.error('Could not grant credits');
    }
  };

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    try {
      const { data } = await api.post('/admin/coupon', {
        code: couponCode.trim().toUpperCase(),
        discountPercent: Number(discountPercent),
        maxUse: Number(maxUse),
      });
      setCoupons((prev) => [data.coupon, ...prev]);
      setCouponCode('');
      toast.success(`Coupon ${data.coupon.code} created`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not create coupon');
    }
  };

  return (
    <StudioLayout>
      <div className="p-6 lg:p-8 max-w-6xl mx-auto w-full space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#191817]">Admin Panel</h1>
          <p className="text-sm text-[#5A5650] mt-1">
            Studio overview, user credit management, and Razorpay discount coupons.
          </p>
        </div>

        {loading ? (
          <Loader label="Loading studio numbers..." />
        ) : (
          <>
            {/* KPI Cards */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Users', value: stats?.totalUsers ?? 0, sub: `${stats?.proUsers ?? 0} paid`, icon: Users },
                { label: 'Images Processed', value: stats?.totalImages ?? 0, sub: 'All workflows', icon: ImageIcon },
                { label: 'Agent Runs', value: stats?.agentRuns ?? 0, sub: 'Multi-step edits', icon: Activity },
                { label: 'Revenue (INR)', value: stats?.revenueInr ?? 0, prefix: '₹', sub: 'Razorpay verified', icon: IndianRupee },
              ].map((kpi) => (
                <div key={kpi.label} className="p-5 rounded-2xl bg-white border border-[#EDE6DA] studio-card-hover space-y-2">
                  <div className="flex items-center justify-between text-xs font-medium text-[#5A5650]">
                    <span>{kpi.label}</span>
                    <span className="w-8 h-8 rounded-full bg-[#FFF3E6] text-[#FF5C28] flex items-center justify-center">
                      <kpi.icon className="w-4 h-4" strokeWidth={1.8} />
                    </span>
                  </div>
                  <div className="text-3xl font-bold text-[#191817]">
                    <CountUpNumber value={kpi.value} prefix={kpi.prefix || ''} />
                  </div>
                  <div className="text-[11px] font-mono text-[#9A948C]">{kpi.sub}</div>
                </div>
              ))}
            </div>

            {/* 7-Day Activity Chart */}
            <div className="p-6 rounded-3xl bg-white border border-[#EDE6DA] space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#191817]">7-day studio volume</h2>
                <span className="font-mono text-xs text-[#9A948C]">Orange: Total · Green: Agent runs</span>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dailySeries}>
                    <CartesianGrid stroke="#EDE6DA" vertical={false} />
                    <XAxis dataKey="day" stroke="#9A948C" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke="#9A948C" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #EDE6DA',
                        borderRadius: 12,
                        fontSize: 12,
                        color: '#191817',
                      }}
                    />
                    <Area type="monotone" dataKey="images" stroke="#FF5C28" fill="#FF5C28" fillOpacity={0.14} strokeWidth={2.5} />
                    <Area type="monotone" dataKey="agentRuns" stroke="#1DB87A" fill="#1DB87A" fillOpacity={0.14} strokeWidth={2.5} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Users & Coupons */}
            <div className="grid lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 rounded-3xl bg-white border border-[#EDE6DA] overflow-hidden">
                <div className="px-6 py-4 border-b border-[#EDE6DA] font-display text-lg font-bold text-[#191817]">
                  Users ({users.length})
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#EDE6DA] bg-[#FFFBF5] text-[#9A948C]">
                      <tr>
                        <th className="py-3 px-4 font-semibold">User</th>
                        <th className="py-3 px-4 font-semibold">Plan</th>
                        <th className="py-3 px-4 font-semibold">Credits</th>
                        <th className="py-3 px-4 font-semibold text-right">Grant</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDE6DA]">
                      {users.map((u) => (
                        <tr key={u._id} className="text-[#5A5650]">
                          <td className="py-3 px-4">
                            <div className="font-semibold text-[#191817]">{u.name}</div>
                            <div className="text-[11px] text-[#9A948C]">{u.email}</div>
                          </td>
                          <td className="py-3 px-4">
                            <Badge tone={u.plan !== 'free' ? 'accent' : 'neutral'}>{u.plan}</Badge>
                          </td>
                          <td className="py-3 px-4 font-mono font-semibold text-[#191817]">{u.credits}</td>
                          <td className="py-3 px-4 text-right">
                            <Button size="sm" variant="secondary" onClick={() => handleGrantCredits(u._id, 20)}>
                              <Plus className="w-3 h-3" />
                              20
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="lg:col-span-5 rounded-3xl bg-white border border-[#EDE6DA] p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-[#191817]">Coupons</h2>
                <form onSubmit={handleCreateCoupon} className="space-y-3">
                  <Input
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="Code e.g. HOLI40"
                    className="font-mono uppercase"
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <Input
                      type="number"
                      min={1}
                      max={90}
                      value={discountPercent}
                      onChange={(e) => setDiscountPercent(e.target.value)}
                      placeholder="% Off"
                    />
                    <Input
                      type="number"
                      min={1}
                      value={maxUse}
                      onChange={(e) => setMaxUse(e.target.value)}
                      placeholder="Max uses"
                    />
                  </div>
                  <Button type="submit" variant="primary" className="w-full">
                    Create Coupon
                  </Button>
                </form>

                <div className="divide-y divide-[#EDE6DA] border-t border-[#EDE6DA] pt-2">
                  {coupons.map((c) => (
                    <div key={c._id} className="py-3 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-mono font-semibold text-[#191817]">{c.code}</span>
                        <span className="ml-2 text-[#9A948C] font-mono">
                          {c.usedCount}/{c.maxUse} used
                        </span>
                      </div>
                      <Badge tone="success">{c.discountPercent}% off</Badge>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </StudioLayout>
  );
}
