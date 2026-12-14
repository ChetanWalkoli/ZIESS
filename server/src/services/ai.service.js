const sharp = require('sharp');
const {
  prepareImageForAI,
  refineAlphaMatte,
  removeBackgroundLocal,
  upscaleImageLocal,
  changeBackground,
} = require('./image.service');
const { runLocalNeuralRmbg } = require('./onnx.service');

const REPLICATE_REMBG_VERSION =
  'fb8af171cfa1616ddcf1242c093f9c46bcada5ad4cf6f2fbe8b81b330ec5c003';
const REPLICATE_LUCATACO_VERSION =
  '95fcc2a26d3899cd6c2691c900465aaeff466285a65c14638cc5f36f34befaf1';
const REPLICATE_ESRGAN_VERSION =
  '42fed1c4974146d4d2414e2be2c5277c7fcf05fcc3a73abf41610695738c1d7b';

const HF_TIMEOUT_MS = 30000;
const REPLICATE_TIMEOUT_MS = 60000;
const BILLING_COOLDOWN_MS = 5 * 60 * 1000;

const providerCooldown = {
  hf: 0,
  replicate: 0,
};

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

async function fetchWithTimeout(url, options = {}, timeoutMs = 30000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function runReplicatePrediction({ model, version, input, timeoutMs = REPLICATE_TIMEOUT_MS }) {
  const token = getReplicateToken();
  if (!token) return null;

  const endpoint = model
    ? `https://api.replicate.com/v1/models/${model}/predictions`
    : 'https://api.replicate.com/v1/predictions';

  const body = model ? { input } : { version, input };

  const res = await fetchWithTimeout(
    endpoint,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Prefer: 'wait=60',
      },
      body: JSON.stringify(body),
    },
    timeoutMs
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Replicate HTTP ${res.status}: ${errText.slice(0, 140)}`);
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
    const pollRes = await fetchWithTimeout(
      pollUrl,
      { headers: { Authorization: `Bearer ${token}` } },
      15000
    );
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

  const imgRes = await fetchWithTimeout(outputUrl, {}, 25000);
  if (!imgRes.ok) {
    throw new Error(`Failed to fetch Replicate output (${imgRes.status})`);
  }
  return Buffer.from(await imgRes.arrayBuffer());
}

/**
 * Primary Model: briaai/RMBG-2.0 via Hugging Face Inference Providers (fal-ai route, 30s timeout)
 */
async function callHuggingFaceRmbg2(buffer) {
  const token = getHFToken();
  if (!token) {
    console.warn('HF_TOKEN missing or no Inference Provider permission. Go to huggingface.co/settings/tokens');
    return null;
  }

  // briaai/RMBG-2.0 is served on Hugging Face Inference Providers via fal-ai/bria/background/remove
  const url = 'https://router.huggingface.co/fal-ai/fal-ai/bria/background/remove';
  const dataUri = `data:image/png;base64,${buffer.toString('base64')}`;

  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await fetchWithTimeout(
      url,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ image_url: dataUri }),
      },
      HF_TIMEOUT_MS
    );

    if (response.status === 503 && attempt === 0) {
      await sleep(3000);
      continue;
    }

    if (response.status === 401 || response.status === 403) {
      console.error('HF_TOKEN missing or no Inference Provider permission. Go to huggingface.co/settings/tokens');
      throw new Error('HF_TOKEN missing or no Inference Provider permission');
    }

    if (response.status === 402) {
      throw new Error('HF RMBG-2.0 HTTP 402 (HF Inference Providers credits depleted)');
    }

    if (response.ok) {
      const contentType = response.headers.get('content-type') || '';
      if (contentType.startsWith('image/')) {
        return Buffer.from(await response.arrayBuffer());
      }
      const data = await response.json().catch(() => null);
      const outUrl = data?.image?.url || data?.output?.url || (typeof data?.image === 'string' ? data.image : null);
      if (outUrl) {
        const imgRes = await fetchWithTimeout(outUrl, {}, 25000);
        if (imgRes.ok) {
          return Buffer.from(await imgRes.arrayBuffer());
        }
      }
    }

    const errText = await response.text().catch(() => '');
    throw new Error(`HF RMBG-2.0 HTTP ${response.status}${errText ? `: ${errText.slice(0, 120)}` : ''}`);
  }

  return null;
}

/**
 * Full High-Quality BG Removal Pipeline:
 * 1. Prepare full-res image (fast=800, balanced=1500, high=2000px; never 300/512px)
 * 2. Primary: HF briaai/RMBG-2.0 (30s timeout)
 * 3. Fallback 1: Replicate cjwbw/rembg (60s timeout)
 * 4. Fallback 2: Replicate lucataco/remove-bg (60s timeout)
 * 5. Emergency Fallback: Local connected-component border flood-fill matte
 * 6. Post-Processing: Full-res mask alignment + 1px close + 1px soft feather + white fringe decontamination + optional natural shadow
 */
async function removeBackground(
  buffer,
  { qualityMode = 'balanced', keepNaturalShadow = false, forceFallback = false } = {}
) {
  const totalStart = Date.now();
  const prep = await prepareImageForAI(buffer, qualityMode);

  let rawCutout = null;
  let provider = '';

  // 1. Primary: HF briaai/RMBG-2.0
  const now = Date.now();
  if (!forceFallback && isHFConfigured() && now >= providerCooldown.hf) {
    try {
      const aiStart = Date.now();
      const hfOut = await callHuggingFaceRmbg2(prep.buffer);
      if (hfOut) {
        rawCutout = hfOut;
        provider = 'hf-briaai-rmbg-2.0';
        console.log(`bg-remove: model=${provider} ai=${Date.now() - aiStart}ms`);
      }
    } catch (err) {
      if (err.message.includes('HTTP 402')) {
        providerCooldown.hf = Date.now() + BILLING_COOLDOWN_MS;
      }
      console.warn(`bg-remove: primary hf failed (${err.message}), switching to fallback`);
    }
  } else if (!forceFallback && !isHFConfigured()) {
    console.warn('HF_TOKEN missing or no Inference Provider permission. Go to huggingface.co/settings/tokens');
  }

  // 2. Fallback 1 & 2: Replicate cjwbw/rembg -> lucataco/remove-bg
  if (!rawCutout && isReplicateConfigured() && Date.now() >= providerCooldown.replicate) {
    const dataUrl = `data:image/png;base64,${prep.buffer.toString('base64')}`;
    const replicateCandidates = [
      { name: 'replicate-cjwbw-rembg', version: REPLICATE_REMBG_VERSION },
      { name: 'replicate-lucataco-remove-bg', version: REPLICATE_LUCATACO_VERSION },
    ];
    for (const candidate of replicateCandidates) {
      try {
        const aiStart = Date.now();
        const repOut = await runReplicatePrediction({
          version: candidate.version,
          input: { image: dataUrl },
          timeoutMs: REPLICATE_TIMEOUT_MS,
        });
        if (repOut) {
          rawCutout = repOut;
          provider = candidate.name;
          console.log(`bg-remove: fallback=${provider} ai=${Date.now() - aiStart}ms`);
          break;
        }
      } catch (err) {
        console.warn(`bg-remove: ${candidate.name} failed (${err.message})`);
        if (err.message.includes('HTTP 402')) {
          providerCooldown.replicate = Date.now() + BILLING_COOLDOWN_MS;
          break;
        }
      }
    }
  }

  // 3. Neural Local Fallback: Official briaai/RMBG-1.4 ONNX via onnxruntime-node
  if (!rawCutout) {
    try {
      const aiStart = Date.now();
      rawCutout = await runLocalNeuralRmbg(prep.buffer);
      provider = 'onnx-briaai-rmbg-1.4';
      console.log(`bg-remove: neural-fallback=${provider} ai=${Date.now() - aiStart}ms`);
    } catch (err) {
      console.warn(`bg-remove: onnx-briaai-rmbg-1.4 failed (${err.message}), switching to emergency flood matte`);
    }
  }

  // 4. Last-resort Emergency Fallback: Connected-component local matte
  if (!rawCutout) {
    rawCutout = await removeBackgroundLocal(prep.buffer);
    provider = 'local-flood-matte';
    console.log(`bg-remove: emergency=${provider}`);
  }

  // 4. Edge Refinement + Full-Res RGB Preservation (for 'high' use original sharp buffer; else prepared)
  const rgbBase = qualityMode === 'high' ? buffer : prep.buffer;
  const refined = await refineAlphaMatte(rawCutout, rgbBase, { keepNaturalShadow });
  const totalMs = Date.now() - totalStart;

  console.log(
    `bg-remove done: provider=${provider} quality=${prep.qualityMode} in=${prep.origWidth}x${prep.origHeight} out=${refined.width}x${refined.height} refine=${refined.refineMs}ms total=${totalMs}ms`
  );

  return {
    buffer: refined.buffer,
    provider,
    width: refined.width,
    height: refined.height,
    processingMs: totalMs,
    refineMs: refined.refineMs,
    isLowLight: prep.isLowLight,
    meanBrightness: prep.meanBrightness,
    qualityMode: prep.qualityMode,
  };
}

async function upscaleImage(buffer, factor = 2) {
  if (isReplicateConfigured()) {
    try {
      const dataUrl = `data:image/png;base64,${buffer.toString('base64')}`;
      const repOut = await runReplicatePrediction({
        version: REPLICATE_ESRGAN_VERSION,
        input: { image: dataUrl, scale: Math.min(Number(factor) || 2, 4) },
        timeoutMs: REPLICATE_TIMEOUT_MS,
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
        timeoutMs: REPLICATE_TIMEOUT_MS,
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
  if (isHFConfigured()) active.push('hf-rmbg-2.0');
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
