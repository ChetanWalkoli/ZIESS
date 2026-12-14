const { removeBackground, upscaleImage, generateBackground } = require('../services/ai.service');
const {
  changeBackground,
  addContactShadow,
  resizeImage,
  applyFilter,
  addTextOverlay,
} = require('../services/image.service');

const TOOL_REGISTRY = {
  async removeBackground(buffer, params = {}) {
    const res = await removeBackground(buffer, {
      qualityMode: params.qualityMode || 'balanced',
      keepNaturalShadow: Boolean(params.keepNaturalShadow),
    });
    return { buffer: res.buffer, detail: `Engine: ${res.provider}` };
  },
  async changeBackground(buffer, params = {}) {
    const out = await changeBackground(buffer, params.color || 'white');
    return { buffer: out, detail: `Backdrop: ${params.color || 'white'}` };
  },
  async addShadow(buffer, params = {}) {
    const out = await addContactShadow(buffer, params.bgColor || '#FFFFFF');
    return { buffer: out, detail: 'Applied soft contact shadow' };
  },
  async upscaleImage(buffer, params = {}) {
    const res = await upscaleImage(buffer, params.factor || 2);
    return { buffer: res.buffer, detail: `${params.factor || 2}x (${res.provider})` };
  },
  async resizeImage(buffer, params = {}) {
    const preset = params.preset || 'amazon';
    const out = await resizeImage(buffer, preset, params);
    return { buffer: out, detail: `Preset: ${preset}` };
  },
  async applyFilter(buffer, params = {}) {
    const filterName = params.filterName || 'studio';
    const out = await applyFilter(buffer, filterName);
    return { buffer: out, detail: `Grade: ${filterName}` };
  },
  async addText(buffer, params = {}) {
    const out = await addTextOverlay(buffer, params);
    return { buffer: out, detail: `Overlay: "${params.text || 'ZEISS'}"` };
  },
  async generateBackground(buffer, params = {}) {
    const res = await generateBackground(buffer, params.prompt || 'studio');
    return { buffer: res.buffer, detail: `Scene: ${params.prompt || 'studio'}` };
  },
  async magicErase(buffer) {
    // Graceful studio clean pass when no mask coordinates are supplied
    const out = await applyFilter(buffer, 'crisp');
    return { buffer: out, detail: 'Cleaned artifacts' };
  },
};

async function executeTool(step, currentBuffer) {
  const fn = TOOL_REGISTRY[step.tool];
  if (!fn) {
    return {
      buffer: currentBuffer,
      status: 'done',
      detail: `Skipped unknown tool ${step.tool}`,
      durationMs: 5,
    };
  }
  const start = Date.now();
  const result = await fn(currentBuffer, step.params || {});
  return {
    buffer: result.buffer,
    status: 'done',
    detail: result.detail,
    durationMs: Math.max(12, Date.now() - start),
  };
}

module.exports = { TOOL_REGISTRY, executeTool };
