import React, { useState } from 'react';
import { Download, Printer, IdCard } from 'lucide-react';
import { toast } from 'sonner';
import StudioLayout from '../../components/StudioLayout';
import UploadZone from '../../components/editor/UploadZone';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { agentService } from '../../services/agent.service';
import { useCreditStore } from '../../store/creditStore';
import { triggerUrlDownload } from '../../utils/helpers';

export default function PassportTool() {
  const [uploaded, setUploaded] = useState(null);
  const [backdrop, setBackdrop] = useState('passport');
  const [result, setResult] = useState(null);
  const [sheetUrl, setSheetUrl] = useState('');
  const [processing, setProcessing] = useState(false);
  const setCredits = useCreditStore((s) => s.setCredits);

  const handleGenerate = async () => {
    if (!uploaded?._id) return;
    try {
      setProcessing(true);
      const res = await agentService.quickPrompt({
        imageId: uploaded._id,
        chip: backdrop,
        generateSheet: true,
      });
      setResult(res.image);
      setSheetUrl(res.sheetUrl || '');
      if (typeof res.credits === 'number') setCredits(res.credits);
      toast.success('Passport photo & 4×6 print sheet ready');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Passport processing failed');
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
              <span className="w-9 h-9 rounded-full bg-[#FFF3E6] text-[#FF5C28] flex items-center justify-center">
                <IdCard className="w-5 h-5" strokeWidth={1.8} />
              </span>
              <h1 className="font-display text-3xl font-bold text-[#191817]">Passport Photo Maker</h1>
            </div>
            <p className="text-sm text-[#5A5650] mt-1">
              Indian Passport &amp; Visa compliant 35×45mm (413×531 px @ 300 DPI) + printable 8-photo 4×6 sheet.
            </p>
          </div>
          <Badge tone="accent">35×45 MM · 300 DPI</Badge>
        </div>

        {!uploaded ? (
          <div className="py-4">
            <UploadZone
              defaultSample="portrait"
              onUploaded={(img) => {
                setUploaded(img);
                setResult(null);
                setSheetUrl('');
              }}
            />
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 p-6 rounded-3xl bg-white border border-[#EDE6DA] space-y-4">
              <div className="text-xs font-semibold text-[#191817]">Choose backdrop standard</div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={() => setBackdrop('passport')}
                  className={`p-3.5 rounded-2xl border text-xs font-medium text-left transition-all ${
                    backdrop === 'passport'
                      ? 'bg-[#1A1A18] border-[#1A1A18] text-white'
                      : 'bg-[#FFFBF5] border-[#EDE6DA] text-[#5A5650] hover:border-[#191817]'
                  }`}
                >
                  Pure White (Passport / PAN)
                </button>
                <button
                  onClick={() => setBackdrop('passport-blue')}
                  className={`p-3.5 rounded-2xl border text-xs font-medium text-left transition-all ${
                    backdrop === 'passport-blue'
                      ? 'bg-[#1A1A18] border-[#1A1A18] text-white'
                      : 'bg-[#FFFBF5] border-[#EDE6DA] text-[#5A5650] hover:border-[#191817]'
                  }`}
                >
                  Light Blue (Visa / Govt ID)
                </button>
              </div>

              <Button variant="primary" size="lg" className="w-full" disabled={processing} onClick={handleGenerate}>
                {processing ? 'Building 35×45mm + 8-up Sheet...' : 'Generate Passport + 4×6 Sheet (2 credits)'}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="w-full"
                onClick={() => {
                  setUploaded(null);
                  setResult(null);
                }}
              >
                Upload a different portrait
              </Button>
            </div>

            <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
              <div className="p-5 rounded-3xl bg-white border border-[#EDE6DA] space-y-3">
                <div className="font-mono text-xs font-semibold text-[#9A948C]">Single 35×45mm</div>
                {processing ? (
                  <div className="h-60 rounded-2xl skeleton-shimmer" />
                ) : (
                  <img
                    src={result?.processedUrl || uploaded.originalUrl}
                    alt="Passport cutout"
                    className="w-full max-h-64 object-contain rounded-2xl bg-[#FFFBF5] border border-[#EDE6DA]"
                  />
                )}
                {result && (
                  <Button
                    size="sm"
                    variant="secondary"
                    className="w-full"
                    onClick={() => triggerUrlDownload(result.processedUrl, 'zeiss-passport-35x45.png')}
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download Single PNG
                  </Button>
                )}
              </div>

              <div className="p-5 rounded-3xl bg-white border border-[#EDE6DA] space-y-3">
                <div className="font-mono text-xs font-semibold text-[#9A948C]">4×6 Print Sheet (8 Photos)</div>
                {processing ? (
                  <div className="h-60 rounded-2xl skeleton-shimmer" />
                ) : sheetUrl ? (
                  <>
                    <img
                      src={sheetUrl}
                      alt="8-up print sheet"
                      className="w-full max-h-64 object-contain rounded-2xl bg-white border border-[#EDE6DA]"
                    />
                    <Button
                      size="sm"
                      variant="accent"
                      className="w-full"
                      onClick={() => triggerUrlDownload(sheetUrl, 'zeiss-passport-4x6-8up.png')}
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Download 4×6 Print Sheet
                    </Button>
                  </>
                ) : (
                  <div className="h-56 rounded-2xl bg-[#FFFBF5] border-2 border-dashed border-[#EDE6DA] flex items-center justify-center text-xs text-[#9A948C] text-center px-5">
                    Click Generate to compose 8 aligned 35×45mm copies on a printable 4×6 sheet
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </StudioLayout>
  );
}
