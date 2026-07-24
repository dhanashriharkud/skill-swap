const fs = require('fs');
const path = require('path');

/**
 * Minimal `.env` loader without extra dependencies.
 * - Only sets vars that are not already present in `process.env`.
 * - Ignores comments and blank lines.
 */
function loadEnv(envPath) {
  const filePath = envPath || path.join(process.cwd(), '.env');
  const exists = fs.existsSync(filePath);
  if (!exists) return;

  const raw = fs.readFileSync(filePath, 'utf8');
  const lines = raw.split(/\r?\n/);

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (!key) continue;
    // If the variable already exists AND is non-empty, keep it.
    // If it's empty (common when running from terminals), override from `.env`.
    const existing = process.env[key];
    if (existing != null && String(existing).length > 0) continue;
    const finalValue = value.replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1');
    process.env[key] = finalValue;
  }
}

module.exports = { loadEnv };

