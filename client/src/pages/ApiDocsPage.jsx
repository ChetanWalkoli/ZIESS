import React, { useEffect, useState } from 'react';
import { KeyRound, Copy, Plus, Terminal } from 'lucide-react';
import { toast } from 'sonner';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { authService } from '../services/auth.service';
import { useAuth } from '../hooks/useAuth';

export default function ApiDocsPage() {
  const { isAuthenticated } = useAuth();
  const [keys, setKeys] = useState([]);
  const [keyName, setKeyName] = useState('Production Storefront');
  const [newRawKey, setNewRawKey] = useState('');
  const [health, setHealth] = useState(null);

  useEffect(() => {
    authService.getHealth().then(setHealth).catch(() => {});
    if (isAuthenticated) {
      authService.listApiKeys().then((r) => setKeys(r.keys || [])).catch(() => {});
    }
  }, [isAuthenticated]);

  const handleGenerateKey = async (e) => {
    e.preventDefault();
    try {
      const res = await authService.createApiKey(keyName);
      setNewRawKey(res.apiKey);
      setKeys((prev) => [res.record, ...prev]);
      toast.success('API key created — copy it now');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not generate API key');
    }
  };

  const copyText = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard');
  };

  const curlExample = `curl -X POST http://localhost:5000/api/v1/agent \\
  -H "x-api-key: ${newRawKey || 'zs_live_YOUR_API_KEY'}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "imageUrl": "https://example.com/product.jpg",
    "prompt": "Make it Amazon ready with pure white background and shadow"
  }'`;

  return (
    <div className="min-h-screen bg-[#FFFBF5] text-[#191817] flex flex-col">
      <Navbar />
      <main className="max-w-5xl mx-auto w-full px-4 sm:px-6 pt-28 pb-14 flex-1 space-y-8">
        <div>
          <Badge tone="accent">DEVELOPER REST API v1</Badge>
          <h1 className="font-display text-4xl font-bold tracking-tight text-[#191817] mt-3 leading-[1.08]">
            Automate catalog edits via API.
          </h1>
          <p className="text-sm sm:text-base text-[#5A5650] mt-2">
            Plug ZIESS background removal and Hinglish studio pipelines straight into Meesho seller tools, Shopify apps, or agency workflows.
          </p>
        </div>

        {/* Active Backend Provider Modes */}
        {health?.providers && (
          <div className="p-5 rounded-2xl bg-white border border-[#EDE6DA] space-y-3">
            <div className="text-xs font-semibold text-[#191817]">Active backend modes</div>
            <div className="flex flex-wrap gap-2">
              {Object.entries(health.providers).map(([k, v]) => (
                <div
                  key={k}
                  className="px-3 py-1 rounded-full bg-[#FFFBF5] border border-[#EDE6DA] font-mono text-[11px]"
                >
                  <span className="text-[#9A948C]">{k}: </span>
                  <span className={v.includes('fallback') ? 'text-[#FF5C28] font-medium' : 'text-[#1DB87A] font-semibold'}>
                    {v}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* API Key Generator */}
        <div className="p-6 rounded-3xl bg-white border border-[#EDE6DA] space-y-4">
          <div className="flex items-center gap-2 font-display text-lg font-bold text-[#191817]">
            <KeyRound className="w-5 h-5 text-[#FF5C28]" />
            API Keys
          </div>

          {isAuthenticated ? (
            <>
              <form onSubmit={handleGenerateKey} className="flex flex-col sm:flex-row gap-2.5">
                <Input
                  value={keyName}
                  onChange={(e) => setKeyName(e.target.value)}
                  placeholder="Key label"
                  className="sm:max-w-xs"
                />
                <Button type="submit" variant="primary">
                  <Plus className="w-4 h-4" />
                  Generate New Key
                </Button>
              </form>

              {newRawKey && (
                <div className="p-4 rounded-2xl bg-[#FFF3E6] border border-[#FFC53D] flex items-center justify-between gap-3">
                  <code className="font-mono text-xs font-semibold text-[#191817] break-all">{newRawKey}</code>
                  <Button size="sm" variant="accent" onClick={() => copyText(newRawKey)}>
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </Button>
                </div>
              )}

              {keys.length > 0 && (
                <div className="divide-y divide-[#EDE6DA] border-t border-[#EDE6DA]">
                  {keys.map((k) => (
                    <div key={k._id} className="py-3 flex items-center justify-between text-xs">
                      <div>
                        <span className="text-[#191817] font-semibold">{k.name}</span>
                        <span className="ml-3 font-mono text-[#9A948C]">{k.keyPrefix}</span>
                      </div>
                      <span className="font-mono text-[#5A5650]">{k.requestsCount} calls</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-[#5A5650]">Sign in to generate and manage your developer API keys.</p>
          )}
        </div>

        {/* Code Example — Warm Black Terminal Block */}
        <div className="rounded-3xl bg-[#1A1A18] text-[#FFFBF5] overflow-hidden shadow-lg">
          <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-mono text-[#FFC53D]">
              <Terminal className="w-4 h-4" />
              POST /api/v1/agent
            </span>
            <button
              onClick={() => copyText(curlExample)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E5DFD5] hover:text-[#FFC53D] transition-colors"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy cURL
            </button>
          </div>
          <pre className="p-5 text-xs font-mono text-[#E5DFD5] overflow-x-auto leading-relaxed">
            {curlExample}
          </pre>
        </div>
      </main>
      <Footer />
    </div>
  );
}
