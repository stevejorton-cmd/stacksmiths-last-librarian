// Local progress saves: schema-versioned, recoverable, exportable.
// Never stores names, accounts, IDs, or anything typed by a student.

export const SAVE_KEY = 'stacksmiths.save';
export const BACKUP_KEY = 'stacksmiths.save.corrupt';
export const SCHEMA_VERSION = 2;
export const NEW_STORY_NOTICE = 'Stacksmiths has a new story! Your settings were kept, and this is a fresh start.';

/** Keys allowed at the top level of a save. Anything else is dropped. */
const ALLOWED = ['schema', 'track', 'step', 'shelves', 'sort', 'build', 'seed', 'stats', 'settings', 'flags', 'fights', 'teacher', 'resumeStep', 'pendingChoice', 'made', 'nameRoll'];

export function sanitizeSave(raw) {
  const out = {};
  for (const k of ALLOWED) if (raw && Object.prototype.hasOwnProperty.call(raw, k)) out[k] = raw[k];
  out.schema = SCHEMA_VERSION;
  return out;
}

/** Upgrade older saves. Add a case per schema bump. */
export function migrate(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('Save is not an object');
  const v = Number(raw.schema);
  if (!Number.isInteger(v) || v < 1) throw new Error('Save has no schema version');
  if (v > SCHEMA_VERSION) throw new Error(`Save is from a newer version (${v})`);
  if (v === 1) {
    // v1 was the two-wing mission. Its progress does not map onto the one-night
    // story, so only settings and teacher setup carry over.
    const out = { schema: SCHEMA_VERSION, step: 'title', flags: { fromV1: true } };
    if (raw.settings && typeof raw.settings === 'object') out.settings = raw.settings;
    if (raw.teacher && typeof raw.teacher === 'object') {
      const { auditSource, ...teacher } = raw.teacher;
      out.teacher = teacher;
    }
    return out;
  }
  return sanitizeSave(raw);
}

/**
 * Load from storage. Returns { data, notice }. A broken save is backed up,
 * not destroyed, and the student starts fresh with a plain-language notice.
 */
export function loadSave(storage) {
  let text;
  try {
    text = storage.getItem(SAVE_KEY);
  } catch {
    return { data: null, notice: 'This browser is not allowing saves, so progress will last only until the page closes.' };
  }
  if (!text) return { data: null, notice: null };
  try {
    const data = migrate(JSON.parse(text));
    return { data, notice: data.flags?.fromV1 ? NEW_STORY_NOTICE : null };
  } catch (e) {
    try { storage.setItem(BACKUP_KEY, text); } catch { /* ignore */ }
    try { storage.removeItem(SAVE_KEY); } catch { /* ignore */ }
    return { data: null, notice: 'Your saved progress could not be read, so this is a fresh start. A copy was kept in case a teacher needs it.' };
  }
}

export function writeSave(storage, data) {
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(sanitizeSave(data)));
    return true;
  } catch {
    return false;
  }
}

export function clearSave(storage) {
  try { storage.removeItem(SAVE_KEY); } catch { /* ignore */ }
}

export function exportSave(data) {
  return JSON.stringify({ app: 'stacksmiths', ...sanitizeSave(data) }, null, 2);
}

export function importSave(text) {
  const raw = JSON.parse(text);
  if (raw.app !== 'stacksmiths') throw new Error('This file is not a Stacksmiths progress file.');
  return migrate(raw);
}

/** In-memory storage for tests and for browsers that block localStorage. */
export function memoryStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}
