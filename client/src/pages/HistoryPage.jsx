import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, Trash2, ExternalLink, Search, Plus } from 'lucide-react';
import { toast } from 'sonner';
import StudioLayout from '../components/StudioLayout';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { imageService } from '../services/image.service';
import { useEditorStore } from '../store/editorStore';
import { triggerBlobDownload } from '../utils/helpers';

const TYPE_FILTERS = ['all', 'agent', 'bg-remove', 'product', 'passport', 'thumbnail', 'manual'];

export default function HistoryPage() {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [type, setType] = useState('all');
  const [search, setSearch] = useState('');

  const setCurrentImage = useEditorStore((s) => s.setCurrentImage);
  const navigate = useNavigate();

  const loadHistory = async () => {
    try {
      setLoading(true);
      const { images: list } = await imageService.getHistory({ type, search });
      setImages(list || []);
    } catch {
      toast.error('Failed to load creations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [type]);

  const handleOpenInStudio = (img) => {
    setCurrentImage(img);
    navigate('/dashboard');
  };

  const handleDelete = async (id) => {
    try {
      await imageService.deleteImage(id);
      setImages((prev) => prev.filter((i) => i._id !== id));
      toast.success('Deleted from creations');
    } catch {
      toast.error('Delete failed');
    }
  };

  const handleDownload = async (img) => {
    try {
      const blob = await imageService.downloadBlob(img._id, img.format || 'png');
      triggerBlobDownload(blob, `zeiss-${img._id}.${img.format || 'png'}`);
    } catch {
      toast.error('Download failed');
    }
  };

  return (
    <StudioLayout>
      <div className="p-6 lg:p-8 max-w-6xl mx-auto w-full space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-[#191817]">My Creations</h1>
            <p className="text-sm text-[#5A5650] mt-1">
              Every cutout, Hinglish edit, passport sheet, and studio export saved in one place.
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadHistory();
            }}
            className="flex gap-2 w-full sm:w-80"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#9A948C] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search prompts..."
                className="pl-10 h-10"
              />
            </div>
            <Button type="submit" variant="accent" size="sm" className="h-10">
              Search
            </Button>
          </form>
        </div>

        {/* Pill Filter Bar */}
        <div className="flex flex-wrap gap-2">
          {TYPE_FILTERS.map((t) => (
            <button
              key={t}
              onClick={() => setType(t)}
              className={`h-9 px-4 rounded-full text-xs font-semibold capitalize border transition-all ${
                type === t
                  ? 'bg-[#1A1A18] border-[#1A1A18] text-white'
                  : 'bg-white border-[#EDE6DA] text-[#5A5650] hover:border-[#191817] hover:text-[#191817]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="columns-1 sm:columns-2 lg:columns-3 gap-5 space-y-5">
            {[220, 280, 200, 260, 230, 250].map((h, i) => (
              <div
                key={i}
                style={{ height: h }}
                className="rounded-2xl skeleton-shimmer border border-[#EDE6DA] break-inside-avoid"
              />
            ))}
          </div>
        ) : images.length === 0 ? (
          <div className="rounded-3xl bg-white border-2 border-dashed border-[#FFC53D] py-16 px-6 text-center space-y-4">
            <svg width="96" height="72" viewBox="0 0 96 72" fill="none" className="mx-auto" aria-hidden="true">
              <rect x="12" y="10" width="72" height="52" rx="12" fill="#FFF3E6" stroke="#EDE6DA" strokeWidth="2" />
              <circle cx="34" cy="30" r="7" fill="#FFC53D" />
              <path d="M18 54L38 36L52 48L64 38L78 54H18Z" fill="#FF5C28" fillOpacity="0.35" />
            </svg>
            <div>
              <h3 className="font-display text-xl font-bold text-[#191817]">Your studio shelf is empty</h3>
              <p className="text-sm text-[#5A5650] mt-1">
                Upload your first product photo or selfie and watch it show up right here.
              </p>
            </div>
            <Button variant="primary" onClick={() => navigate('/dashboard')}>
              <Plus className="w-4 h-4" />
              Create your first photo
            </Button>
          </div>
        ) : (
          /* Masonry Layout with 16px rounded images & slide-up hover overlay */
          <div className="columns-1 sm:columns-2 lg:columns-3 gap-5 space-y-5">
            {images.map((img) => (
              <div
                key={img._id}
                className="group relative break-inside-avoid rounded-[16px] bg-white border border-[#EDE6DA] overflow-hidden studio-card-hover"
              >
                <div className="relative checkerboard overflow-hidden">
                  <img
                    src={img.processedUrl || img.originalUrl}
                    alt={img.prompt || img.type}
                    className="w-full h-auto object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 left-3">
                    <Badge tone={img.agentSteps?.length ? 'accent' : 'neutral'}>{img.type}</Badge>
                  </div>

                  {/* Slide-up Hover Overlay */}
                  <div className="absolute inset-x-0 bottom-0 p-3.5 bg-gradient-to-t from-[#1A1A18]/90 via-[#1A1A18]/65 to-transparent translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300 flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="primary"
                      className="flex-1 h-8"
                      onClick={() => handleOpenInStudio(img)}
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      className="h-8 px-3"
                      onClick={() => handleDownload(img)}
                      title="Download"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </Button>
                    <button
                      onClick={() => handleDelete(img._id)}
                      className="w-8 h-8 rounded-full bg-white/90 text-[#DC2626] hover:bg-[#FEE2E2] flex items-center justify-center transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="p-4 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[#191817] truncate">
                      {img.prompt || 'Manual studio edit'}
                    </div>
                    <div className="font-mono text-[10px] text-[#9A948C] mt-0.5">
                      {img.width || '—'}×{img.height || '—'} · {new Date(img.createdAt).toLocaleDateString('en-IN')}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </StudioLayout>
  );
}
