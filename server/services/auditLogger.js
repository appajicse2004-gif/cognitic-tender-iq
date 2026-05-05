import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOG_FILE = path.join(__dirname, '..', 'data', 'audit_log.json');

/**
 * AuditLogger — Maintains a persistent audit trail of all system actions.
 */
export class AuditLogger {
  static _ensureFile() {
    const dir = path.dirname(LOG_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    if (!fs.existsSync(LOG_FILE)) fs.writeFileSync(LOG_FILE, '[]', 'utf-8');
  }

  static getAll() {
    this._ensureFile();
    try {
      return JSON.parse(fs.readFileSync(LOG_FILE, 'utf-8'));
    } catch { return []; }
  }

  static log(action, details = {}) {
    this._ensureFile();
    const entries = this.getAll();
    const entry = {
      id: `AUD-${Date.now()}`,
      time: new Date().toISOString().replace('T', ' ').substring(0, 19),
      action,
      details,
      timestamp: Date.now()
    };
    entries.push(entry);
    fs.writeFileSync(LOG_FILE, JSON.stringify(entries, null, 2), 'utf-8');
    return entry;
  }

  static clear() {
    this._ensureFile();
    fs.writeFileSync(LOG_FILE, '[]', 'utf-8');
  }
}
