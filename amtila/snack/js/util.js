// أدوات صغار كيستعملوهم الملفات الأخرى.

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** كترد النص آمن باش يتحط وسط HTML. */
export const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ESCAPES[char]);

/** memory هي localStorage (كتبقى)، ولا sessionStorage (كتمسح ملي تسد الصفحة). */
export function readStorage(key, memory = localStorage) {
  try {
    return JSON.parse(memory.getItem(key));
  } catch {
    return null;
  }
}

export function writeStorage(key, value, memory = localStorage) {
  try {
    memory.setItem(key, JSON.stringify(value));
  } catch {
    // الذاكرة عامرة ولا محبوسة: السلة كتبقى خدامة حتى تسد الصفحة.
  }
}
