const { GoogleGenerativeAI } = require('@google/generative-ai');

const isGeminiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());

const genAI = isGeminiConfigured
  ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY.trim())
  : null;

function getGeminiModel(modelName = 'gemini-2.0-flash', config = {}) {
  if (!genAI) return null;
  return genAI.getGenerativeModel({ model: modelName, ...config });
}

module.exports = { genAI, getGeminiModel, isGeminiConfigured };
