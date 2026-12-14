export const RESIZE_PRESETS = [
  { id: 'amazon', label: 'Amazon / Flipkart', dims: '1000 × 1000' },
  { id: 'meesho', label: 'Meesho Catalog', dims: '1000 × 1000' },
  { id: 'passport', label: 'Passport 35×45mm', dims: '413 × 531 @ 300 DPI' },
  { id: 'instagram', label: 'Instagram Post', dims: '1080 × 1080' },
  { id: 'youtube', label: 'YouTube Thumbnail', dims: '1280 × 720' },
  { id: 'linkedin', label: 'LinkedIn Headshot', dims: '800 × 800' },
  { id: 'whatsapp', label: 'WhatsApp Catalog', dims: '800 × 800' },
];

export const QUICK_AGENT_CHIPS = [
  { id: 'amazon', label: 'Amazon Ready', prompt: 'Make it Amazon ready with pure white background and studio shadow' },
  { id: 'passport', label: 'Passport Photo', prompt: 'Passport photo bana do 35x45mm pure white background' },
  { id: 'diwali', label: 'Diwali Poster', prompt: 'Diwali festival offer poster bana do with gold backdrop' },
  { id: 'meesho', label: 'Meesho Listing', prompt: 'Make it Meesho catalog ready with crisp studio lighting' },
  { id: 'thumbnail', label: 'YT Thumbnail', prompt: 'Make a punchy YouTube thumbnail 1280x720 with bold title' },
  { id: 'headshot', label: 'LinkedIn Headshot', prompt: 'Corporate LinkedIn headshot with dark studio backdrop' },
];

export const BACKDROP_PRESETS = [
  { id: 'white', label: 'Pure White', preview: '#FFFFFF', border: true },
  { id: 'studio', label: 'Studio Paper', preview: 'radial-gradient(circle, #F8FAFC, #CBD5E1)' },
  { id: 'passport-blue', label: 'Passport Blue', preview: '#2B6CB0' },
  { id: 'dark-studio', label: 'Slate Studio', preview: 'radial-gradient(circle, #334155, #0F172A)' },
  { id: 'festival', label: 'Festive Gold', preview: 'radial-gradient(circle, #7C2D12, #1C0A00)' },
  { id: '#F5F0E6', label: 'Warm Sand', preview: '#F5F0E6' },
  { id: '#0F172A', label: 'Midnight', preview: '#0F172A' },
  { id: '#DCFCE7', label: 'Mint Soft', preview: '#DCFCE7' },
];
