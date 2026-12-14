export function formatBytes(bytes = 0) {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export function triggerBlobDownload(blob, filename = 'zeiss-studio.png') {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function triggerUrlDownload(url, filename = 'zeiss-studio.png') {
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    triggerBlobDownload(blob, filename);
  } catch {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

export function formatInr(paiseOrRupees, isPaise = false) {
  const val = isPaise ? paiseOrRupees / 100 : paiseOrRupees;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(val);
}

/**
 * Generates a realistic synthetic sample product PNG data URL on the client
 * so first-time users can test the studio in 1 click without hunting for a file.
 */
export function generateSampleProductDataUrl(variant = 'watch') {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 900;
  const ctx = canvas.getContext('2d');

  // Soft studio backdrop (easy for border matte to isolate cleanly)
  ctx.fillStyle = '#E5E7EB';
  ctx.fillRect(0, 0, 900, 900);

  if (variant === 'portrait') {
    // Clean studio portrait silhouette/card for Passport & Headshot testing
    ctx.fillStyle = '#D6DCE5';
    ctx.fillRect(0, 0, 900, 900);
    // Shoulders / blazer
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.ellipse(450, 820, 260, 220, 0, Math.PI, 0);
    ctx.fill();
    // Shirt collar
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(395, 610);
    ctx.lineTo(450, 720);
    ctx.lineTo(505, 610);
    ctx.closePath();
    ctx.fill();
    // Neck
    ctx.fillStyle = '#D49B72';
    ctx.fillRect(410, 520, 80, 110);
    // Head
    ctx.fillStyle = '#DDA67D';
    ctx.beginPath();
    ctx.ellipse(450, 390, 128, 158, 0, 0, Math.PI * 2);
    ctx.fill();
    // Hair
    ctx.fillStyle = '#171717';
    ctx.beginPath();
    ctx.ellipse(450, 315, 134, 115, 0, Math.PI * 1.05, Math.PI * -0.05);
    ctx.fill();
    // Eyes
    ctx.fillStyle = '#1E1B18';
    ctx.beginPath();
    ctx.arc(405, 385, 11, 0, Math.PI * 2);
    ctx.arc(495, 385, 11, 0, Math.PI * 2);
    ctx.fill();
    // Subtle smile
    ctx.strokeStyle = '#8C4D36';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(450, 440, 36, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  } else {
    // Optical camera lens / watch product render
    // Strap
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(365, 140, 170, 620);
    // Outer bezel
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(450, 450, 195, 0, Math.PI * 2);
    ctx.fill();
    // Metallic rim
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(450, 450, 184, 0, Math.PI * 2);
    ctx.stroke();
    // Dial (warm espresso + marigold hand accent)
    const grad = ctx.createRadialGradient(420, 420, 30, 450, 450, 170);
    grad.addColorStop(0, '#3B2F2F');
    grad.addColorStop(1, '#1A1A18');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(450, 450, 168, 0, Math.PI * 2);
    ctx.fill();
    // Tick marks
    ctx.strokeStyle = '#F5EFE6';
    ctx.lineWidth = 5;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      ctx.beginPath();
      ctx.moveTo(450 + Math.cos(a) * 135, 450 + Math.sin(a) * 135);
      ctx.lineTo(450 + Math.cos(a) * 155, 450 + Math.sin(a) * 155);
      ctx.stroke();
    }
    // Hands
    ctx.strokeStyle = '#FFFBF5';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(450, 450);
    ctx.lineTo(450, 345);
    ctx.moveTo(450, 450);
    ctx.lineTo(525, 485);
    ctx.stroke();
    // Center marigold dot
    ctx.fillStyle = '#FF5C28';
    ctx.beginPath();
    ctx.arc(450, 450, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  return canvas.toDataURL('image/png');
}
