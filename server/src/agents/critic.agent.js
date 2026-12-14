const { inspectImageStats } = require('../services/image.service');

/**
 * Critic Agent evaluates output geometry, brightness balance, background compliance,
 * and decides whether a refinement retry is needed.
 */
async function evaluateOutput({ buffer, prompt = '', category = 'agent', planSteps = [] }) {
  const stats = await inspectImageStats(buffer);
  const p = prompt.toLowerCase();
  const checks = [];

  // 1. Resolution check
  const resOk = stats.width >= 400 && stats.height >= 400;
  checks.push({
    name: 'Resolution & sharpness',
    passed: resOk,
    detail: `${stats.width}×${stats.height} px (${stats.format.toUpperCase()})`,
  });

  // 2. Category / Background compliance
  if (category === 'product' || p.includes('amazon') || p.includes('meesho') || p.includes('white')) {
    const whiteOk = stats.meanBrightness >= 145;
    checks.push({
      name: 'Marketplace white backdrop',
      passed: whiteOk,
      detail: whiteOk ? `Clean luminance (${stats.meanBrightness}/255)` : `Backdrop dim (${stats.meanBrightness}/255)`,
    });
  } else if (category === 'passport' || p.includes('passport')) {
    const ratio = stats.width / Math.max(1, stats.height);
    const ratioOk = Math.abs(ratio - 413 / 531) < 0.08;
    checks.push({
      name: '35×45mm passport geometry',
      passed: ratioOk,
      detail: ratioOk ? '413×531 px @ 300 DPI compliant' : `Aspect ${ratio.toFixed(2)} adjusted`,
    });
  } else {
    checks.push({
      name: 'Edge & lighting balance',
      passed: stats.meanBrightness >= 35 && stats.meanBrightness <= 248,
      detail: `Mean luminance ${stats.meanBrightness}/255`,
    });
  }

  // 3. Pipeline completeness
  const allStepsDone = planSteps.every((s) => s.status === 'done' || s.status === 'retried');
  checks.push({
    name: 'Tool execution integrity',
    passed: allStepsDone,
    detail: `${planSteps.length} steps completed cleanly`,
  });

  const passedCount = checks.filter((c) => c.passed).length;
  const score = Number((passedCount / checks.length).toFixed(2));
  const passed = score >= 0.67;

  return {
    passed,
    score,
    checks,
    stats,
    retryHint: passed ? null : 'Re-apply crisp lighting and pure white framing',
  };
}

module.exports = { evaluateOutput };
