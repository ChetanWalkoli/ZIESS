import React, { useEffect, useRef, useState } from 'react';
import * as fabric from 'fabric';
import { Type, Pencil, Square, Circle, Trash2, Save, MousePointer, Undo2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../ui/button';
import { imageService } from '../../services/image.service';
import { useEditorStore } from '../../store/editorStore';

export default function EditorCanvas({ imageUrl }) {
  const canvasElRef = useRef(null);
  const fabricRef = useRef(null);
  const [mode, setMode] = useState('select');
  const [strokeColor, setStrokeColor] = useState('#FF5C28');
  const [saving, setSaving] = useState(false);

  const { currentImage, setProcessedResult } = useEditorStore();

  useEffect(() => {
    if (!canvasElRef.current) return;
    const canvas = new fabric.Canvas(canvasElRef.current, {
      width: 640,
      height: 480,
      backgroundColor: '#FFFBF5',
      preserveObjectStacking: true,
    });
    fabricRef.current = canvas;

    if (imageUrl) {
      fabric.FabricImage.fromURL(imageUrl, { crossOrigin: 'anonymous' })
        .then((img) => {
          const scale = Math.min(600 / (img.width || 600), 440 / (img.height || 440));
          img.scale(scale);
          img.set({
            left: (640 - (img.width || 0) * scale) / 2,
            top: (480 - (img.height || 0) * scale) / 2,
            selectable: false,
            evented: false,
          });
          canvas.add(img);
          canvas.sendObjectToBack(img);
          canvas.renderAll();
        })
        .catch(() => {
          toast.error('Could not load image onto canvas');
        });
    }

    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        const objs = canvas.getObjects();
        if (objs.length > 1) {
          canvas.remove(objs[objs.length - 1]);
          canvas.renderAll();
          toast('Undid last canvas layer');
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      canvas.dispose();
      fabricRef.current = null;
    };
  }, [imageUrl]);

  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    canvas.isDrawingMode = mode === 'draw';
    if (mode === 'draw') {
      const brush = new fabric.PencilBrush(canvas);
      brush.color = strokeColor;
      brush.width = 4;
      canvas.freeDrawingBrush = brush;
    }
  }, [mode, strokeColor]);

  const addText = () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    setMode('select');
    const text = new fabric.IText('FESTIVE 30% OFF', {
      left: 170,
      top: 56,
      fill: '#191817',
      fontFamily: 'Fraunces, Georgia, serif',
      fontSize: 36,
      fontWeight: '700',
    });
    canvas.add(text);
    canvas.setActiveObject(text);
    canvas.renderAll();
  };

  const addBadgeRect = () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    setMode('select');
    const rect = new fabric.Rect({
      left: 48,
      top: 48,
      width: 156,
      height: 44,
      rx: 22,
      ry: 22,
      fill: strokeColor,
    });
    canvas.add(rect);
    canvas.setActiveObject(rect);
    canvas.renderAll();
  };

  const addCircleSticker = () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    setMode('select');
    const circle = new fabric.Circle({
      left: 460,
      top: 60,
      radius: 42,
      fill: '#FFC53D',
    });
    canvas.add(circle);
    canvas.setActiveObject(circle);
    canvas.renderAll();
  };

  const undoLast = () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const objs = canvas.getObjects();
    if (objs.length > 1) {
      canvas.remove(objs[objs.length - 1]);
      canvas.renderAll();
    }
  };

  const removeSelected = () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const active = canvas.getActiveObjects();
    if (!active.length) return;
    active.forEach((obj) => canvas.remove(obj));
    canvas.discardActiveObject();
    canvas.renderAll();
  };

  const handleSaveCanvas = async () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    try {
      setSaving(true);
      canvas.discardActiveObject();
      canvas.renderAll();
      const dataUrl = canvas.toDataURL({ format: 'png', multiplier: 1.5 });
      const res = await imageService.edit({
        imageId: currentImage?._id,
        imageData: dataUrl,
        type: 'manual',
      });
      setProcessedResult({ image: res.image });
      toast.success('Canvas saved to studio');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save canvas');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-4 gap-3.5">
      <div className="flex flex-wrap items-center gap-1.5 px-3 py-2 rounded-full bg-white border border-[#EDE6DA] shadow-[0_8px_24px_rgba(25,24,23,0.06)]">
        <Button size="sm" variant={mode === 'select' ? 'accent' : 'ghost'} onClick={() => setMode('select')}>
          <MousePointer className="w-3.5 h-3.5" strokeWidth={1.75} />
          Select
        </Button>
        <Button size="sm" variant={mode === 'draw' ? 'accent' : 'ghost'} onClick={() => setMode('draw')}>
          <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
          Draw
        </Button>
        <Button size="sm" variant="ghost" onClick={addText}>
          <Type className="w-3.5 h-3.5" strokeWidth={1.75} />
          Text
        </Button>
        <Button size="sm" variant="ghost" onClick={addBadgeRect}>
          <Square className="w-3.5 h-3.5" strokeWidth={1.75} />
          Pill
        </Button>
        <Button size="sm" variant="ghost" onClick={addCircleSticker}>
          <Circle className="w-3.5 h-3.5" strokeWidth={1.75} />
          Sticker
        </Button>
        <label className="inline-flex items-center gap-1.5 px-2 text-xs text-[#5A5650] cursor-pointer">
          <span>Ink</span>
          <input
            type="color"
            value={strokeColor}
            onChange={(e) => setStrokeColor(e.target.value)}
            className="w-5 h-5 rounded-full border border-[#EDE6DA] bg-transparent cursor-pointer"
          />
        </label>
        <Button size="sm" variant="ghost" onClick={undoLast} title="Undo (Ctrl+Z)">
          <Undo2 className="w-3.5 h-3.5" strokeWidth={1.75} />
        </Button>
        <Button size="sm" variant="ghost" onClick={removeSelected} title="Delete selected">
          <Trash2 className="w-3.5 h-3.5 text-[#DC2626]" strokeWidth={1.75} />
        </Button>
        <div className="h-5 w-px bg-[#EDE6DA] mx-1" />
        <Button size="sm" variant="primary" disabled={saving} onClick={handleSaveCanvas}>
          <Save className="w-3.5 h-3.5" strokeWidth={2} />
          {saving ? 'Saving...' : 'Save Canvas'}
        </Button>
      </div>

      <div className="rounded-2xl overflow-hidden border border-[#EDE6DA] shadow-[0_18px_40px_rgba(25,24,23,0.08)] bg-[#FFFBF5]">
        <canvas ref={canvasElRef} />
      </div>
      <div className="text-[11px] font-mono text-[#9A948C]">
        Double-click text to edit · Press <kbd className="px-1.5 py-0.5 rounded bg-white border border-[#EDE6DA] text-[#191817]">Ctrl+Z</kbd> to undo
      </div>
    </div>
  );
}
