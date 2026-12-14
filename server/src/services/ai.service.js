const sharp = require('sharp');
const {
  removeBackgroundLocal,
  upscaleImageLocal,
  changeBackground,
} = require('./image.service');

const REPLICATE_REMBG_VERSION =
  'fb8af171cfa1616ddcf1242c093f9c46bcada5ad4cf6f2fbe8b81b330ec5c003';
const REPLICATE_ESRGAN_VERSION =
  '42fed1c4974146d4d2414e2be2c5277c7fcf05fcc3a73abf41610695738c1d7b';

function getHFToken() {
  return process.env.HF_TOKEN?.trim() || '';
}

function getReplicateToken() {
  return process.env.REPLICATE_API_TOKEN?.trim() || '';
}

function isHFConfigured() {
  return Boolean(getHFToken());
}

function isReplicateConfigured() {
  return Boolean(getReplicateToken());
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runReplicatePrediction({ model, version, input, timeoutMs = 45000 }) {
  const token = getReplicateToken();
  if (!token) return null;

  const endpoint = model
    ? `https://api.replicate.com/v1/models/${model}/predictions`
    : 'https://api.replicate.com/v1/predictions';

  const body = model ? { input } : { version, input };

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Prefer: 'wait=45',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Replicate HTTP ${res.status}: ${errText.slice(0, 160)}`);
  }

  let prediction = await res.json();
  const startedAt = Date.now();

  while (
    prediction &&
    prediction.status !== 'succeeded' &&
    prediction.status !== 'failed' &&
    prediction.status !== 'canceled' &&
    Date.now() - startedAt < timeoutMs
  ) {
    await sleep(1500);
    const pollUrl = prediction.urls?.get || `https://api.replicate.com/v1/predictions/${prediction.id}`;
    const pollRes = await fetch(pollUrl, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!pollRes.ok) break;
    prediction = await pollRes.json();
  }

  if (prediction?.status !== 'succeeded' || !prediction?.output) {
    throw new Error(prediction?.error || `Replicate ended with status: ${prediction?.status}`);
  }

  const outputUrl = Array.isArray(prediction.output) ? prediction.output[0] : prediction.output;
  if (!outputUrl || typeof outputUrl !== 'string') {
    throw new Error('Replicate returned empty output URL');
  }

  const imgRes = await fetch(outputUrl);
  if (!imgRes.ok) {
    throw new Error(`Failed to fetch Replicate output (${imgRes.status})`);
  }
  return Buffer.from(await imgRes.arrayBuffer());
}

async function callHuggingFaceRmbg(buffer) {
  const token = getHFToken();
  if (!token) return null;

  const endpoints = [
    'https://router.huggingface.co/hf-inference/models/briaai/RMBG-1.4',
    'https://router.huggingface.co/hf-inference/models/briaai/RMBG-2.0',
  ];

  for (const url of endpoints) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'image/png',
        },
        body: buffer,
      });

      if (response.status === 503 && attempt === 0) {
        await sleep(3000);
        continue;
      }

      if (response.status === 403) {
        throw new Error('HF token missing "Make calls to Inference Providers" permission');
      }

      if (response.ok) {
        const contentType = response.headers.get('content-type') || '';
        if (contentType.startsWith('image/')) {
          const arrBuf = await response.arrayBuffer();
          return Buffer.from(arrBuf);
        }
      }
      break;
    }
  }

  return null;
}

async function removeBackground(buffer) {
  if (isHFConfigured()) {
    try {
      const hfOut = await callHuggingFaceRmbg(buffer);
      if (hfOut) {
        return { buffer: hfOut, provider: 'huggingface-rmbg-1.4' };
      }
    } catch (err) {
      console.warn(`bg-remove: hf failed (${err.message}), trying next provider`);
    }
  }

  if (isReplicateConfigured()) {
    try {
      const dataUrl = `data:image/png;base64,${buffer.toString('base64')}`;
      const repOut = await runReplicatePrediction({
        version: REPLICATE_REMBG_VERSION,
        input: { image: dataUrl },
      });
      if (repOut) {
        return { buffer: repOut, provider: 'replicate-rembg' };
      }
    } catch (err) {
      console.warn(`bg-remove: replicate failed (${err.message}), using local fallback`);
    }
  }

  const out = await removeBackgroundLocal(buffer);
  return { buffer: out, provider: 'zeiss-local-matte' };
}

async function upscaleImage(buffer, factor = 2) {
  if (isReplicateConfigured()) {
    try {
      const dataUrl = `data:image/png;base64,${buffer.toString('base64')}`;
      const repOut = await runReplicatePrediction({
        version: REPLICATE_ESRGAN_VERSION,
        input: { image: dataUrl, scale: Math.min(Number(factor) || 2, 4) },
      });
      if (repOut) {
        return { buffer: repOut, provider: 'replicate-esrgan' };
      }
    } catch (err) {
      console.warn(`upscale: replicate failed (${err.message}), using local fallback`);
    }
  }

  const out = await upscaleImageLocal(buffer, factor);
  return { buffer: out, provider: 'zeiss-lanczos3' };
}

async function generateBackground(buffer, prompt = 'studio') {
  if (isReplicateConfigured()) {
    try {
      const meta = await sharp(buffer).metadata();
      const width = meta.width || 1000;
      const height = meta.height || 1000;

      const bgBuffer = await runReplicatePrediction({
        model: 'black-forest-labs/flux-schnell',
        input: {
          prompt: `Clean commercial studio photography background, ${prompt}, soft natural lighting, no text, no watermark, empty center stage for product`,
          aspect_ratio: '1:1',
          num_outputs: 1,
          output_format: 'png',
        },
      });

      if (bgBuffer) {
        const fittedBg = await sharp(bgBuffer)
          .resize(width, height, { fit: 'cover' })
          .png()
          .toBuffer();

        const composited = await sharp(fittedBg)
          .composite([{ input: buffer, gravity: 'center' }])
          .png()
          .toBuffer();

        return { buffer: composited, provider: 'replicate-flux-schnell' };
      }
    } catch (err) {
      console.warn(`bg-gen: replicate failed (${err.message}), using studio backdrop`);
    }
  }

  const p = String(prompt || '').toLowerCase();
  let bgKey = 'studio';
  if (p.includes('diwali') || p.includes('festival') || p.includes('gold') || p.includes('holi')) {
    bgKey = 'festival';
  } else if (p.includes('white') || p.includes('amazon') || p.includes('meesho')) {
    bgKey = 'white';
  } else if (p.includes('dark') || p.includes('office') || p.includes('linkedin')) {
    bgKey = 'dark-studio';
  } else if (p.includes('blue') || p.includes('passport')) {
    bgKey = 'passport-blue';
  }
  const out = await changeBackground(buffer, bgKey);
  return { buffer: out, provider: 'zeiss-studio-backdrop' };
}

function logAIProvidersStatus() {
  const active = [];
  if (process.env.GEMINI_API_KEY?.trim()) active.push('gemini');
  if (isHFConfigured()) active.push('hf');
  if (isReplicateConfigured()) active.push('replicate');
  if (active.length) {
    console.log(`ai providers ready (${active.join(', ')})`);
  } else {
    console.warn('ai providers: no external keys set, using local fallbacks');
  }
}

module.exports = {
  removeBackground,
  upscaleImage,
  generateBackground,
  isHFConfigured,
  isReplicateConfigured,
  logAIProvidersStatus,
};
