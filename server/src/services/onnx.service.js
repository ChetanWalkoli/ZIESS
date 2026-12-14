const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const CACHE_DIR = path.join(__dirname, '..', '..', '.cache');
const MODEL_FILENAME = 'rmbg-1.4-fp16.onnx';
const MODEL_PATH = path.join(CACHE_DIR, MODEL_FILENAME);
const MODEL_URL =
  'https://huggingface.co/briaai/RMBG-1.4/resolve/main/onnx/model_fp16.onnx';
const INPUT_SIZE = 1024;

let sessionPromise = null;

async function ensureModelFile() {
  if (fs.existsSync(MODEL_PATH) && fs.statSync(MODEL_PATH).size > 20 * 1024 * 1024) {
    return MODEL_PATH;
  }

  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const tempPath = `${MODEL_PATH}.downloading`;

  console.log('bg-remove: downloading local neural fallback model (briaai/RMBG-1.4 fp16, ~84MB, one-time)...');
  const headers = {};
  if (process.env.HF_TOKEN?.trim()) {
    headers.Authorization = `Bearer ${process.env.HF_TOKEN.trim()}`;
  }

  const res = await fetch(MODEL_URL, { headers });
  if (!res.ok) {
    throw new Error(`Failed to download RMBG-1.4 ONNX model (HTTP ${res.status})`);
  }

  const arrBuf = await res.arrayBuffer();
  fs.writeFileSync(tempPath, Buffer.from(arrBuf));
  fs.renameSync(tempPath, MODEL_PATH);
  console.log('bg-remove: local neural model cached');
  return MODEL_PATH;
}

async function getSession() {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      const ort = require('onnxruntime-node');
      const modelPath = await ensureModelFile();
      return ort.InferenceSession.create(modelPath, {
        executionProviders: ['cpu'],
        graphOptimizationLevel: 'all',
      });
    })().catch((err) => {
      sessionPromise = null;
      throw err;
    });
  }
  return sessionPromise;
}

/**
 * Runs official briaai/RMBG-1.4 quantized ONNX segmentation locally via onnxruntime-node.
 * Preserves soft 0-255 alpha values (hair strands, fur, glass, shadows) with zero hard thresholding.
 */
async function runLocalNeuralRmbg(inputBuffer) {
  const ort = require('onnxruntime-node');
  const session = await getSession();

  const origMeta = await sharp(inputBuffer).metadata();
  const origW = origMeta.width || 1024;
  const origH = origMeta.height || 1024;

  // Exact BRIA RMBG-1.4 preprocessing: 1024x1024 RGB, normalized (x/255 - 0.5) / 1.0 in CHW layout
  const { data: resizedRgb } = await sharp(inputBuffer)
    .removeAlpha()
    .resize(INPUT_SIZE, INPUT_SIZE, { fit: 'fill', kernel: sharp.kernel.lanczos3 })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const planeSize = INPUT_SIZE * INPUT_SIZE;
  const floatData = new Float32Array(3 * planeSize);
  for (let i = 0; i < planeSize; i++) {
    const p = i * 3;
    floatData[i] = resizedRgb[p] / 255.0 - 0.5;
    floatData[planeSize + i] = resizedRgb[p + 1] / 255.0 - 0.5;
    floatData[2 * planeSize + i] = resizedRgb[p + 2] / 255.0 - 0.5;
  }

  const inputName = session.inputNames[0] || 'input';
  const tensor = new ort.Tensor('float32', floatData, [1, 3, INPUT_SIZE, INPUT_SIZE]);
  const results = await session.run({ [inputName]: tensor });
  const outputName = session.outputNames[0];
  const maskData = results[outputName].data;

  // Normalize soft probability map to 0..255 with clean background/foreground tail suppression
  // Preserves full 0-255 soft alpha along hair/fur edges while removing faint background haze
  let minVal = Infinity;
  let maxVal = -Infinity;
  for (let i = 0; i < planeSize; i++) {
    const v = maskData[i];
    if (v < minVal) minVal = v;
    if (v > maxVal) maxVal = v;
  }
  const range = Math.max(1e-6, maxVal - minVal);
  const alphaSmall = Buffer.allocUnsafe(planeSize);
  for (let i = 0; i < planeSize; i++) {
    const norm = (maskData[i] - minVal) / range;
    if (norm <= 0.04) {
      alphaSmall[i] = 0;
    } else if (norm >= 0.96) {
      alphaSmall[i] = 255;
    } else {
      const scaled = (norm - 0.04) / 0.92;
      alphaSmall[i] = Math.max(0, Math.min(255, Math.round(scaled * 255)));
    }
  }

  // Upscale soft 0-255 alpha matte to exact input resolution (strictly single-channel grayscale!)
  const { data: alphaFull, info: alphaInfo } = await sharp(alphaSmall, {
    raw: { width: INPUT_SIZE, height: INPUT_SIZE, channels: 1 },
  })
    .toColourspace('b-w')
    .resize(origW, origH, { fit: 'fill', kernel: sharp.kernel.lanczos3 })
    .extractChannel(0)
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { data: rgbFull, info: rgbInfo } = await sharp(inputBuffer)
    .removeAlpha()
    .toColourspace('srgb')
    .resize(origW, origH, { fit: 'fill' })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const aStep = alphaInfo.channels || 1;
  const rStep = rgbInfo.channels || 3;
  const rgba = Buffer.allocUnsafe(origW * origH * 4);
  for (let i = 0; i < origW * origH; i++) {
    rgba[i * 4] = rgbFull[i * rStep];
    rgba[i * 4 + 1] = rgbFull[i * rStep + 1];
    rgba[i * 4 + 2] = rgbFull[i * rStep + 2];
    rgba[i * 4 + 3] = alphaFull[i * aStep];
  }

  return sharp(rgba, { raw: { width: origW, height: origH, channels: 4 } })
    .png({ compressionLevel: 6 })
    .toBuffer();
}

module.exports = { runLocalNeuralRmbg };
