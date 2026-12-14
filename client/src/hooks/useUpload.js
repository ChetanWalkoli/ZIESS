import { useState } from 'react';
import { toast } from 'sonner';
import { imageService } from '../services/image.service';
import { useEditorStore } from '../store/editorStore';

export function useUpload() {
  const [uploading, setUploading] = useState(false);
  const setCurrentImage = useEditorStore((s) => s.setCurrentImage);

  const uploadFile = async (file) => {
    try {
      setUploading(true);
      const { image, diagnostics } = await imageService.uploadFile(file);
      setCurrentImage(image, diagnostics);
      toast.success('Photo loaded into studio');
      return image;
    } catch (err) {
      toast.error(err.response?.data?.error || 'Upload failed');
      return null;
    } finally {
      setUploading(false);
    }
  };

  const uploadUrl = async (url) => {
    try {
      setUploading(true);
      const { image, diagnostics } = await imageService.uploadUrl(url);
      setCurrentImage(image, diagnostics);
      toast.success('Image imported from URL');
      return image;
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not import image from URL');
      return null;
    } finally {
      setUploading(false);
    }
  };

  const uploadDataUrl = async (dataUrl) => {
    try {
      setUploading(true);
      const { image, diagnostics } = await imageService.uploadDataUrl(dataUrl);
      setCurrentImage(image, diagnostics);
      toast.success('Sample photo loaded');
      return image;
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not load image');
      return null;
    } finally {
      setUploading(false);
    }
  };

  return { uploading, uploadFile, uploadUrl, uploadDataUrl };
}
