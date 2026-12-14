const { getGeminiModel, isGeminiConfigured } = require('../config/gemini');
const { ORCHESTRATOR_SYSTEM_PROMPT } = require('./prompts');
const { executeTool } = require('./tools');
const { evaluateOutput } = require('./critic.agent');

/**
 * Deterministic Hinglish + English fallback planner when GEMINI_API_KEY isn't configured.
 */
function buildHeuristicPlan(prompt = '') {
  const p = prompt.toLowerCase();
  const steps = [];
  let category = 'agent';
  let summary = '';

  if (p.includes('passport') || p.includes('visa') || p.includes('35x45')) {
    category = 'passport';
    const bgColor = p.includes('blue') || p.includes('neela') ? 'passport-blue' : 'white';
    steps.push(
      { tool: 'removeBackground', label: 'Isolate portrait subject', params: {} },
      { tool: 'changeBackground', label: `Apply ${bgColor === 'white' ? 'pure white' : 'passport blue'} backdrop`, params: { color: bgColor } },
      { tool: 'applyFilter', label: 'Balance skin tone & lighting', params: { filterName: 'portrait' } },
      { tool: 'resizeImage', label: 'Crop & scale to 35×45mm (413×531 @ 300 DPI)', params: { preset: 'passport', fit: 'cover' } }
    );
    summary = 'Passport photo ready: background removed, lighting balanced, and framed to 35×45mm @ 300 DPI.';
  } else if (p.includes('diwali') || p.includes('festival') || p.includes('holi') || p.includes('offer') || p.includes('sale') || p.includes('poster')) {
    category = 'product';
    const title = p.includes('diwali')
      ? 'HAPPY DIWALI SALE'
      : p.includes('holi')
        ? 'FESTIVE HOLI OFFER'
        : 'FESTIVE SPECIAL OFFER';
    steps.push(
      { tool: 'removeBackground', label: 'Cut out subject cleanly', params: {} },
      { tool: 'generateBackground', label: 'Render warm festive gold backdrop', params: { prompt: 'diwali festival gold' } },
      { tool: 'applyFilter', label: 'Apply warm festive color grade', params: { filterName: 'festival' } },
      { tool: 'resizeImage', label: 'Format to 1080×1080 social square', params: { preset: 'instagram' } },
      { tool: 'addText', label: `Add "${title}" headline`, params: { text: title, subtitle: 'Flat 30% Off · Shop Now', badge: 'LIMITED OFFER', color: '#FEF3C7', position: 'bottom' } }
    );
    summary = 'Festival poster bana diya: subject isolated, warm gold backdrop added, graded, and titled for WhatsApp & Instagram.';
  } else if (p.includes('amazon') || p.includes('meesho') || p.includes('flipkart') || p.includes('product') || p.includes('ecommerce') || p.includes('catalog')) {
    category = 'product';
    steps.push(
      { tool: 'removeBackground', label: 'Remove product background', params: {} },
      { tool: 'applyFilter', label: 'Enhance product clarity & color', params: { filterName: 'ecommerce' } },
      { tool: 'addShadow', label: 'Add grounded studio contact shadow', params: { bgColor: '#FFFFFF' } },
      { tool: 'resizeImage', label: 'Resize to 1000×1000 pure white marketplace spec', params: { preset: 'amazon' } }
    );
    summary = 'Marketplace ready: background stripped, studio shadow grounded, and exported to 1000×1000 pure white spec.';
  } else if (p.includes('thumbnail') || p.includes('youtube') || p.includes('yt')) {
    category = 'thumbnail';
    steps.push(
      { tool: 'removeBackground', label: 'Isolate creator subject', params: {} },
      { tool: 'changeBackground', label: 'Apply high-contrast studio backdrop', params: { color: 'dark-studio' } },
      { tool: 'applyFilter', label: 'Boost contrast & punchy color', params: { filterName: 'vivid' } },
      { tool: 'resizeImage', label: 'Frame to 1280×720 YouTube 16:9', params: { preset: 'youtube', fit: 'cover' } },
      { tool: 'addText', label: 'Place bold thumbnail title', params: { text: 'WATCH BEFORE YOU BUY', badge: '2026 GUIDE', color: '#FFFFFF', position: 'bottom' } }
    );
    summary = 'YouTube thumbnail ready at 1280×720 with vivid grading and bold display headline.';
  } else if (p.includes('linkedin') || p.includes('headshot') || p.includes('resume') || p.includes('profile') || p.includes('corporate')) {
    category = 'headshot';
    steps.push(
      { tool: 'removeBackground', label: 'Remove cluttered background', params: {} },
      { tool: 'changeBackground', label: 'Set neutral corporate studio backdrop', params: { color: 'dark-studio' } },
      { tool: 'applyFilter', label: 'Refine corporate portrait tone', params: { filterName: 'linkedin' } },
      { tool: 'resizeImage', label: 'Crop to 800×800 LinkedIn headshot', params: { preset: 'linkedin', fit: 'cover' } }
    );
    summary = 'LinkedIn headshot ready: studio backdrop applied, portrait tone refined, and cropped to 800×800.';
  } else {
    // General composable Hinglish/English parser
    if (p.includes('remove') || p.includes('hata') || p.includes('cut') || p.includes('bg') || p.includes('background') || p.includes('transparent')) {
      steps.push({ tool: 'removeBackground', label: 'Remove background', params: {} });
    }
    if (p.includes('white') || p.includes('safed')) {
      steps.push({ tool: 'changeBackground', label: 'Set pure white background', params: { color: 'white' } });
    } else if (p.includes('blue') || p.includes('neela')) {
      steps.push({ tool: 'changeBackground', label: 'Set blue studio background', params: { color: 'passport-blue' } });
    } else if (p.includes('dark') || p.includes('black')) {
      steps.push({ tool: 'changeBackground', label: 'Set dark studio backdrop', params: { color: 'dark-studio' } });
    }
    if (p.includes('shadow')) {
      steps.push({ tool: 'addShadow', label: 'Add realistic contact shadow', params: { bgColor: '#FFFFFF' } });
    }
    if (p.includes('bw') || p.includes('black and white') || p.includes('monochrome')) {
      steps.push({ tool: 'applyFilter', label: 'Convert to monochrome studio grade', params: { filterName: 'bw' } });
    } else if (p.includes('warm') || p.includes('golden')) {
      steps.push({ tool: 'applyFilter', label: 'Apply warm color grade', params: { filterName: 'warm' } });
    } else {
      steps.push({ tool: 'applyFilter', label: 'Studio auto-enhance color & clarity', params: { filterName: 'studio' } });
    }
    if (p.includes('upscale') || p.includes('hd') || p.includes('4k') || p.includes('clear') || p.includes('saaf')) {
      steps.push({ tool: 'upscaleImage', label: 'Upscale 2× resolution', params: { factor: 2 } });
    }
    if (p.includes('insta')) {
      steps.push({ tool: 'resizeImage', label: 'Resize to 1080×1080 Instagram', params: { preset: 'instagram' } });
    }
    if (steps.length === 1) {
      steps.unshift({ tool: 'removeBackground', label: 'Isolate primary subject', params: {} });
      steps.push({ tool: 'changeBackground', label: 'Place on neutral studio backdrop', params: { color: 'studio' } });
    }
    summary = `Completed ${steps.length} automated studio steps for "${prompt}".`;
  }

  return { summary, category, steps, planner: 'zeiss-hinglish-planner' };
}

async function planStepsWithOrchestrator(prompt) {
  if (isGeminiConfigured) {
    try {
      const model = getGeminiModel('gemini-2.0-flash', {
        systemInstruction: ORCHESTRATOR_SYSTEM_PROMPT,
      });
      const result = await model.generateContent(`User request: "${prompt}"`);
      const text = result.response.text().trim();
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (Array.isArray(parsed.steps) && parsed.steps.length > 0) {
          return {
            summary: parsed.summary || `Executed ${parsed.steps.length} studio steps.`,
            category: parsed.category || 'agent',
            steps: parsed.steps,
            planner: 'gemini-2.0-flash',
          };
        }
      }
    } catch (err) {
      console.warn('[Orchestrator] Gemini planning failed, using Hinglish fallback:', err.message);
    }
  }

  return buildHeuristicPlan(prompt);
}

async function runAgentPipeline({ buffer, prompt, options = {} }) {
  const plan = await planStepsWithOrchestrator(prompt);
  let workingBuffer = buffer;
  const executedSteps = [];
  const keepShadow = options.keepNaturalShadow;
  const qualityMode = options.qualityMode || 'balanced';

  for (const rawStep of plan.steps) {
    // Respect explicit Keep Natural Shadow = false on Product presets by swapping addShadow for pure white bg
    const step =
      rawStep.tool === 'addShadow' && keepShadow === false
        ? {
            tool: 'changeBackground',
            label: 'Apply clean pure white backdrop (no shadow)',
            params: { color: 'white' },
          }
        : rawStep.tool === 'removeBackground'
          ? {
              ...rawStep,
              params: {
                ...(rawStep.params || {}),
                qualityMode,
                keepNaturalShadow: false,
              },
            }
          : rawStep;

    try {
      const res = await executeTool(step, workingBuffer);
      workingBuffer = res.buffer;
      executedSteps.push({
        tool: step.tool,
        label: step.label || step.tool,
        params: step.params || {},
        status: 'done',
        detail: res.detail,
        durationMs: res.durationMs,
      });
    } catch (err) {
      executedSteps.push({
        tool: step.tool,
        label: step.label || step.tool,
        params: step.params || {},
        status: 'failed',
        detail: err.message,
        durationMs: 0,
      });
    }
  }

  // Critic Verification Step
  let critic = await evaluateOutput({
    buffer: workingBuffer,
    prompt,
    category: plan.category,
    planSteps: executedSteps,
  });

  // Single automatic refinement pass if Critic flags luminance/compliance
  if (!critic.passed && critic.retryHint) {
    const retryStep = {
      tool: 'applyFilter',
      label: 'Critic retry: rebalance exposure & sharpness',
      params: { filterName: 'ecommerce' },
    };
    const retryRes = await executeTool(retryStep, workingBuffer);
    workingBuffer = retryRes.buffer;
    executedSteps.push({
      ...retryStep,
      status: 'retried',
      detail: retryRes.detail,
      durationMs: retryRes.durationMs,
    });
    critic = await evaluateOutput({
      buffer: workingBuffer,
      prompt,
      category: plan.category,
      planSteps: executedSteps,
    });
  }

  return {
    buffer: workingBuffer,
    summary: plan.summary,
    category: plan.category,
    planner: plan.planner,
    steps: executedSteps,
    critic,
  };
}

module.exports = { runAgentPipeline, planStepsWithOrchestrator };
