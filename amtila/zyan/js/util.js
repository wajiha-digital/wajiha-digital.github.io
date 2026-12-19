// Small helpers shared by the other files.

export const money = (n) => n.toLocaleString('en-US') + ' MAD';

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Make text safe to place inside HTML. */
export const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ESCAPES[char]);

export function readStorage(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

export function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage is full or blocked: the in-memory state still works.
  }
}
