const CREDIT_PACKS = [
  {
    id: 'starter',
    name: 'Starter Pack',
    credits: 20,
    priceInr: 99,
    amountPaise: 9900,
    perCredit: '₹4.95',
    badge: '',
    features: [
      '20 studio credits (no expiry)',
      'Manual BG removal & filters',
      'Passport 35×45mm print sheets',
      'No watermark on exports',
    ],
  },
  {
    id: 'creator',
    name: 'Creator Pack',
    credits: 50,
    priceInr: 199,
    amountPaise: 19900,
    perCredit: '₹3.98',
    badge: 'Most Popular',
    features: [
      '50 studio credits (no expiry)',
      'Hinglish Agentic AI Mode (Orchestrator + Critic)',
      'YouTube & Instagram thumbnail studio',
      'Priority queue & HD PNG/WEBP export',
    ],
  },
  {
    id: 'seller',
    name: 'Seller Pro Pack',
    credits: 200,
    priceInr: 699,
    amountPaise: 69900,
    perCredit: '₹3.49',
    badge: 'Best Value',
    features: [
      '200 studio credits (no expiry)',
      'Batch processing up to 25 images + ZIP',
      'Amazon / Meesho 1000×1000 pure white BG',
      'Developer REST API key access',
    ],
  },
  {
    id: 'agency',
    name: 'Agency & Team',
    credits: 600,
    priceInr: 1799,
    amountPaise: 179900,
    perCredit: '₹2.99',
    badge: 'Team',
    features: [
      '600 studio credits (no expiry)',
      'High-volume batch & custom presets',
      'Full REST API with higher rate limits',
      'Priority WhatsApp & email support',
    ],
  },
];

const RESIZE_PRESETS = {
  amazon: { width: 1000, height: 1000, label: 'Amazon / Flipkart 1000×1000' },
  meesho: { width: 1000, height: 1000, label: 'Meesho Square 1000×1000' },
  passport: { width: 413, height: 531, label: 'Passport 35×45mm @ 300 DPI' },
  instagram: { width: 1080, height: 1080, label: 'Instagram Post 1080×1080' },
  instagram_story: { width: 1080, height: 1920, label: 'Instagram Story 1080×1920' },
  youtube: { width: 1280, height: 720, label: 'YouTube Thumbnail 1280×720' },
  linkedin: { width: 800, height: 800, label: 'LinkedIn Headshot 800×800' },
  whatsapp: { width: 800, height: 800, label: 'WhatsApp Catalog 800×800' },
};

const CREDIT_COSTS = {
  BG_REMOVE: 1,
  AGENT_RUN: 2,
  UPSCALE: 1,
  BATCH_ITEM: 1,
};

module.exports = { CREDIT_PACKS, RESIZE_PRESETS, CREDIT_COSTS };
