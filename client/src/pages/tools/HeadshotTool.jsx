import React, { useState } from 'react';
import { UserSquare2, Download } from 'lucide-react';
import { toast } from 'sonner';
import StudioLayout from '../../components/StudioLayout';
import UploadZone from '../../components/editor/UploadZone';
import BeforeAfterSlider from '../../components/editor/BeforeAfterSlider';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { agentService } from '../../services/agent.service';
import { useCreditStore } from '../../store/creditStore';
import { triggerUrlDownload } from '../../utils/helpers';

export default function HeadshotTool() {
  const [uploaded, setUploaded] = useState(null);
  const [result, setResult] = useState(null);
  const [processing, setProcessing] = useState(false);
  const setCredits = useCreditStore((s) => s.setCredits);

  const handleGenerate = async () => {
    if (!uploaded?._id) return;
    try {
      setProcessing(true);
      const res = await agentService.quickPrompt({ imageId: uploaded._id, chip: 'headshot' });
      setResult(res.image);
      if (typeof res.credits === 'number') setCredits(res.credits);
      toast.success('LinkedIn corporate headshot ready');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Headshot generation failed');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <StudioLayout>
      <div className="p-6 lg:p-8 max-w-5xl mx-auto w-full space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-full bg-[#E9F9F1] text-[#1DB87A] flex items-center justify-center">
                <UserSquare2 className="w-5 h-5" strokeWidth={1.8} />
              </span>
              <h1 className="font-display text-3xl font-bold text-[#191817]">Headshot Studio</h1>
            </div>
            <p className="text-sm text-[#5A5650] mt-1">
              Turn casual selfies into sharp 800×800 LinkedIn &amp; resume portraits.
            </p>
          </div>
          <Badge tone="success">800 × 800 · PORTRAIT</Badge>
        </div>

        {!uploaded ? (
          <UploadZone
            defaultSample="portrait"
            onUploaded={(img) => {
              setUploaded(img);
              setResult(null);
            }}
          />
        ) : (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 p-6 rounded-3xl bg-white border border-[#EDE6DA] space-y-4">
              <p className="text-sm text-[#5A5650] leading-relaxed">
                ZIESS cleans up your background, places a calm studio backdrop, balances skin tones, and exports at 800×800 px.
              </p>
              <Button variant="primary" size="lg" className="w-full" disabled={processing} onClick={handleGenerate}>
                {processing ? 'Building headshot...' : 'Generate Headshot (2 credits)'}
              </Button>
              {result && (
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={() => triggerUrlDownload(result.processedUrl, 'zeiss-linkedin-headshot.png')}
                >
                  <Download className="w-4 h-4" />
                  Download 800×800 PNG
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                className="w-full"
                onClick={() => {
                  setUploaded(null);
                  setResult(null);
                }}
              >
                Upload another selfie
              </Button>
            </div>

            <div className="lg:col-span-8 rounded-3xl bg-white border border-[#EDE6DA] min-h-[420px] flex items-center justify-center p-2">
              {processing ? (
                <div className="w-full max-w-md space-y-3 p-6">
                  <div className="h-64 rounded-2xl skeleton-shimmer" />
                  <div className="h-3 w-1/2 mx-auto rounded-full skeleton-shimmer" />
                </div>
              ) : (
                <BeforeAfterSlider
                  originalUrl={uploaded.originalUrl}
                  processedUrl={result?.processedUrl || uploaded.originalUrl}
                  width={result?.width || uploaded.width}
                  height={result?.height || uploaded.height}
                />
              )}
            </div>
          </div>
        )}
      </div>
    </StudioLayout>
  );
}
