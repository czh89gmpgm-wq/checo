// Saves everything on this device, under a single localStorage key.
const KEY = 'checo';
const APP = 'checo';

export function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch {
    return {};
  }
}

export function save(changes) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...load(), ...changes }));
    return true;
  } catch {
    return false;
  }
}

// Replaces everything saved, for example with the contents of a backup.
export function replaceAll(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

// What goes into a backup file.
export const backup = (data = load(), now = new Date()) => ({ app: APP, version: 1, saved: now.toISOString(), data });

// Reads the text of a backup file. Throws an error with a message for the screen if it is not one.
export function readBackup(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = null;
  }
  const data = parsed?.data;
  if (parsed?.app !== APP || !data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('This file is not a copy of this app\'s progress.');
  }
  return { saved: typeof parsed.saved === 'string' ? parsed.saved : '', data };
}
