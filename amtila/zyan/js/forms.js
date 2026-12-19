// Form fields and the rules that check them.

import { esc } from './util.js';

const PHONE = /^(?:\+212|00212|0)0?[5-8]\d{8}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/;

export const isEmail = (value) => EMAIL.test(value.trim());

// A rule returns the message to show, or '' when the value is fine.
const needs = (text, length = 2) => (value) => (value.trim().length < length ? text : '');

const RULES = {
  checkout: {
    name: needs('Enter your full name.'),
    phone: (value) => {
      if (!value.trim()) return 'Enter your phone number, so we can confirm the order.';
      return PHONE.test(value.replace(/[\s().-]/g, '')) ? '' : 'Enter a Moroccan number, like 0612345678.';
    },
    city: needs('Enter your city.'),
    address: needs('Enter your street, building and apartment.', 5),
  },
};

/** One labelled input with room for its error message. */
export function field({ id, label, type = 'text', value = '', autocomplete = 'off', hint = '', optional = false, multiline = false }) {
  const attributes = `id="f-${id}" name="${id}" autocomplete="${autocomplete}" maxlength="${multiline ? 300 : 120}"
    aria-describedby="${hint ? `f-${id}-hint ` : ''}f-${id}-error" ${optional ? '' : 'required'}`;
  const control = multiline
    ? `<textarea ${attributes} rows="3">${esc(value)}</textarea>`
    : `<input ${attributes} type="${type}" value="${esc(value)}">`;
  return `
    <div class="field">
      <label for="f-${id}">${label}${optional ? ' <span class="field-optional">(optional)</span>' : ''}</label>
      ${control}
      ${hint ? `<p class="field-hint" id="f-${id}-hint">${hint}</p>` : ''}
      <p class="field-error" id="f-${id}-error"></p>
    </div>`;
}

export function setFieldError(input, text) {
  document.getElementById(`${input.id}-error`).textContent = text;
  if (text) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
}

/** Returns the values, or null after showing the errors and moving to the first one. */
export function readForm(form) {
  const values = Object.fromEntries(new FormData(form));
  let firstBad = null;
  for (const [name, rule] of Object.entries(RULES[form.dataset.form])) {
    const input = form.elements[name];
    const text = rule(values[name] ?? '');
    setFieldError(input, text);
    if (text) firstBad ??= input;
  }
  firstBad?.focus();
  return firstBad ? null : values;
}
