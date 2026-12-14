import React, { useState } from 'react';
import { Youtube, Download } from 'lucide-react';
import { toast } from 'sonner';
import StudioLayout from '../../components/StudioLayout';
import UploadZone from '../../components/editor/UploadZone';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { imageService } from '../../services/image.service';
import { triggerUrlDownload } from '../../utils/helpers';

export default function ThumbnailTool() {
  const [uploaded, setUploaded] = useState(null);
  const [title, setTitle] = useState('BEST BUDGET GEAR 2026');
  const [badge, setBadge] = useState('FULL REVIEW');
  const [preset, setPreset] = useState('youtube');
  const [result, setResult] = useState(null);
  const [processing, setProcessing] = useState(false);

  const handleBuild = async () => {
    if (!uploaded?._id) return;
    try {
      setProcessing(true);
      const res = await imageService.edit({
        imageId: uploaded._id,
        filter: 'vivid',
        preset,
        textOverlay: { text: title, badge, color: '#FFFFFF', position: 'bottom' },
        type: 'thumbnail',
      });
      setResult(res.image);
      toast.success('Thumbnail rendered');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not render thumbnail');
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
              <span className="w-9 h-9 rounded-full bg-[#FFF0F5] text-[#FF6B9D] flex items-center justify-center">
                <Youtube className="w-5 h-5" strokeWidth={1.8} />
              </span>
              <h1 className="font-display text-3xl font-bold text-[#191817]">Thumbnail Maker</h1>
            </div>
            <p className="text-sm text-[#5A5650] mt-1">
              Punchy 1280×720 YouTube and 1080×1080 Instagram cover graphics in seconds.
            </p>
          </div>
          <Badge tone="pink">1280 × 720 · CREATOR</Badge>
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
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#5A5650]">Headline text</label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#5A5650]">Corner sticker</label>
                <Input value={badge} onChange={(e) => setBadge(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'youtube', label: 'YouTube 16:9' },
                  { id: 'instagram', label: 'Instagram 1:1' },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setPreset(f.id)}
                    className={`h-9 rounded-full text-xs font-semibold border transition-all ${
                      preset === f.id
                        ? 'bg-[#1A1A18] border-[#1A1A18] text-white'
                        : 'bg-[#FFFBF5] border-[#EDE6DA] text-[#5A5650]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <Button variant="primary" size="lg" className="w-full" disabled={processing} onClick={handleBuild}>
                {processing ? 'Rendering...' : 'Render Thumbnail'}
              </Button>
              {result && (
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={() => triggerUrlDownload(result.processedUrl, `zeiss-thumbnail-${preset}.png`)}
                >
                  <Download className="w-4 h-4" />
                  Download PNG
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
                Upload new photo
              </Button>
            </div>

            <div className="lg:col-span-8 p-5 rounded-3xl bg-white border border-[#EDE6DA]">
              {processing ? (
                <div className="h-72 rounded-2xl skeleton-shimmer" />
              ) : (
                <img
                  src={result?.processedUrl || uploaded.originalUrl}
                  alt="Thumbnail preview"
                  className="w-full max-h-[460px] object-contain rounded-2xl bg-[#FFFBF5]"
                />
              )}
            </div>
          </div>
        )}
      </div>
    </StudioLayout>
  );
}
