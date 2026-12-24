// أدوات صغار كيستعملوهم الملفات الأخرى.

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** كترد النص آمن باش يتحط وسط HTML. */
export const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ESCAPES[char]);

/** بحال esc، وكل رقم كيتحط فـ dir="ltr" باش ما يتقلبش وسط العربية. */
export const rich = (value) => esc(value).replace(/(?<![#\w-])\d+(?:-\d+)*/g, '<bdi dir="ltr">$&</bdi>');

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
    // الذاكرة عامرة ولا محبوسة: السلة كتبقى خدامة حتى تسد الصفحة.
  }
}
