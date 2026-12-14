const fs = require('fs');
const path = require('path');
const { UPLOADS_DIR } = require('../config/localStore');

/**
 * Removes temporary ZIP archives older than 24 hours.
 */
function cleanupOldArchives() {
  const zipsDir = path.join(UPLOADS_DIR, 'zips');
  if (!fs.existsSync(zipsDir)) return 0;

  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  let removed = 0;
  for (const file of fs.readdirSync(zipsDir)) {
    const full = path.join(zipsDir, file);
    const stat = fs.statSync(full);
    if (stat.mtimeMs < cutoff) {
      fs.unlinkSync(full);
      removed++;
    }
  }
  return removed;
}

module.exports = { cleanupOldArchives };
