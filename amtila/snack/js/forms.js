// الخانات ديال الطلب والقواعد اللي كتشوف واش عامرين مزيان.

import { t } from './lang.js';
import { esc } from './util.js';

const PHONE = /^(?:\+212|00212|0)0?[5-8]\d{8}$/;
const needs = (text, length) => (value) => (value.trim().length < length ? text : '');

// كل قاعدة كترجع الرسالة اللي غادي تبان، ولا '' إلا كان كلشي مزيان.
const RULES = {
  name: needs(t.errName, 2),
  phone: (value) => {
    if (!value.trim()) return t.errPhone;
    return PHONE.test(value.replace(/[\s().-]/g, '')) ? '' : t.errPhoneBad;
  },
  address: needs(t.errAddress, 5),
};

export function field({ id, label, type = 'text', autocomplete = 'off', hint = '', optional = false, multiline = false, hidden = false }) {
  const attributes = `id="f-${id}" name="${id}" autocomplete="${autocomplete}" maxlength="${multiline ? 300 : 120}"
    aria-describedby="${hint ? `f-${id}-hint ` : ''}f-${id}-error" ${optional ? '' : 'required'} ${type === 'tel' ? 'dir="ltr"' : ''}`;
  return `
    <div class="field" id="field-${id}" ${hidden ? 'hidden' : ''}>
      <label for="f-${id}">${esc(label)}${optional ? ` <span>(${esc(t.optional)})</span>` : ''}</label>
      ${multiline ? `<textarea ${attributes} rows="3"></textarea>` : `<input ${attributes} type="${type}">`}
      ${hint ? `<p class="field-hint" id="f-${id}-hint">${esc(hint)}</p>` : ''}
      <p class="field-error" id="f-${id}-error"></p>
    </div>`;
}

export function setFieldError(input, text) {
  document.getElementById(`${input.id}-error`).textContent = text;
  if (text) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
}

/** كترجع true إلا كان كلشي عامر مزيان، ولا كتبين الأخطاء وكتمشي لأول واحد. */
export function checkForm(form) {
  let firstBad = null;
  for (const [name, rule] of Object.entries(RULES)) {
    const input = form.elements[name];
    if (input.closest('[hidden]')) continue;
    const text = rule(input.value);
    setFieldError(input, text);
    if (text) firstBad ??= input;
  }
  firstBad?.focus();
  return !firstBad;
}
