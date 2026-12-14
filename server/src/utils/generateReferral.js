const crypto = require('crypto');

function generateReferral(name = 'ZEISS') {
  const prefix = name
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase()
    .slice(0, 5)
    .padEnd(3, 'Z');
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `ZS-${prefix}-${suffix}`;
}

module.exports = { generateReferral };
