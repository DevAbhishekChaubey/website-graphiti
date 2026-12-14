'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const MAIN_JS = fs.readFileSync(path.resolve(__dirname, '..', 'src', 'js', 'main.js'), 'utf8');

function createElement(attrs = {}) {
  const listeners = new Map();
  const classes = new Set();
  const attributes = new Map(Object.entries(attrs));

  return {
    textContent: '',
    disabled: false,
    resetCalled: 0,
    classList: {
      add(...items) {
        for (const cls of items) classes.add(cls);
      },
      remove(...items) {
        for (const cls of items) classes.delete(cls);
      },
      toggle(cls) {
        if (classes.has(cls)) {
          classes.delete(cls);
          return false;
        }
        classes.add(cls);
        return true;
      },
      contains(cls) {
        return classes.has(cls);
      },
    },
    setAttribute(name, value) {
      attributes.set(name, String(value));
    },
    getAttribute(name) {
      return attributes.has(name) ? attributes.get(name) : null;
    },
    removeAttribute(name) {
      attributes.delete(name);
    },
    addEventListener(type, fn) {
      listeners.set(type, fn);
    },
    dispatch(type, event = {}) {
      const fn = listeners.get(type);
      if (fn) return fn(event);
    },
    reset() {
      this.resetCalled += 1;
    },
  };
}

function runMainJs({ elements = {}, windowObj = {}, fetchImpl } = {}) {
  const selectors = { ...elements };
  const docListeners = new Map();
  const document = {
    querySelector(sel) {
      return selectors[sel] || null;
    },
    getElementById(id) {
      return selectors[`#${id}`] || null;
    },
    addEventListener(type, fn) {
      docListeners.set(type, fn);
    },
    dispatch(type, event = {}) {
      const fn = docListeners.get(type);
      if (fn) fn(event);
    },
  };

  class MockFormData {
    constructor(form) {
      this.form = form;
    }
  }

  const sandbox = {
    document,
    window: windowObj,
    Date,
    FormData: MockFormData,
    fetch: fetchImpl,
  };

  vm.runInNewContext(MAIN_JS, sandbox, { filename: 'src/js/main.js' });
  return { windowObj, document, MockFormData };
}

function createContactForm(action = 'https://formspree.io/f/xqpqrlob') {
  const status = createElement();
  const submitBtn = createElement({ type: 'submit' });
  const nameField = createElement({ name: 'name' });
  const emailField = createElement({ name: 'email' });
  const nameError = createElement({ 'data-field-error': 'name' });
  const emailError = createElement({ 'data-field-error': 'email' });
  const form = createElement(action ? { action } : {});

  const map = {
    '.form__status': status,
    '[type="submit"]': submitBtn,
    '[name="name"]': nameField,
    '[name="email"]': emailField,
    '[data-field-error="name"]': nameError,
    '[data-field-error="email"]': emailError,
  };
  form.querySelector = (sel) => map[sel] || null;
  form.querySelectorAll = (sel) => {
    if (sel === '[data-field-error]') return [nameError, emailError];
    if (sel === '[aria-invalid="true"]') {
      return [nameField, emailField].filter((el) => el.getAttribute('aria-invalid') === 'true');
    }
    return [];
  };

  return { form, status, submitBtn, nameField, emailField, nameError, emailError };
}

function flushPromises() {
  return new Promise((resolve) => setImmediate(resolve));
}

describe('src/js/main.js', () => {
  it('toggles .is-open on #site-nav and syncs aria-expanded on .nav-toggle', () => {
    const toggle = createElement({ 'aria-expanded': 'false' });
    const nav = createElement();

    runMainJs({ elements: { '.nav-toggle': toggle, '#site-nav': nav } });

    toggle.dispatch('click');
    assert.equal(nav.classList.contains('is-open'), true);
    assert.equal(toggle.getAttribute('aria-expanded'), 'true');

    toggle.dispatch('click');
    assert.equal(nav.classList.contains('is-open'), false);
    assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  });

  it('closes #site-nav and resets aria-expanded when clicking a nav link or pressing Escape', () => {
    const toggle = createElement({ 'aria-expanded': 'false' });
    const nav = createElement();

    const { document } = runMainJs({ elements: { '.nav-toggle': toggle, '#site-nav': nav } });

    toggle.dispatch('click');
    assert.equal(nav.classList.contains('is-open'), true);
    assert.equal(toggle.getAttribute('aria-expanded'), 'true');

    // Non-link clicks inside nav should not close it
    nav.dispatch('click', { target: { closest: () => null } });
    assert.equal(nav.classList.contains('is-open'), true);

    // Clicking a link inside nav closes it (e.g. same-page index.html#contact)
    nav.dispatch('click', { target: { closest: (sel) => (sel === 'a' ? {} : null) } });
    assert.equal(nav.classList.contains('is-open'), false);
    assert.equal(toggle.getAttribute('aria-expanded'), 'false');

    // Pressing Escape closes an open mobile nav
    toggle.dispatch('click');
    assert.equal(nav.classList.contains('is-open'), true);
    document.dispatch('keydown', { key: 'Enter' });
    assert.equal(nav.classList.contains('is-open'), true);
    document.dispatch('keydown', { key: 'Escape' });
    assert.equal(nav.classList.contains('is-open'), false);
    assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  });

  it('sets [data-year] to the current year', () => {
    const yearEl = createElement();
    yearEl.textContent = '2020';

    runMainJs({ elements: { '[data-year]': yearEl } });
    assert.equal(yearEl.textContent, new Date().getFullYear());
  });

  it('shows an unconfigured message when the contact form has no action URL', async () => {
    const { form, status } = createContactForm('');
    let fetchCalls = 0;
    runMainJs({
      elements: { '[data-contact-form]': form },
      fetchImpl: () => { fetchCalls += 1; return Promise.resolve({ ok: true }); },
    });

    let prevented = false;
    form.dispatch('submit', { preventDefault: () => { prevented = true; } });
    await flushPromises();

    assert.equal(prevented, true);
    assert.equal(fetchCalls, 0);
    assert.equal(status.textContent, 'The form is not connected yet. Please email us instead.');
  });

  it('submits the contact form via fetch(), resets, and redirects to thank-you.html on 200 OK', async () => {
    const { form, status, submitBtn } = createContactForm('https://formspree.io/f/xqpqrlob');
    const redirects = [];
    const calls = [];
    let resolveFetch;
    const fetchImpl = (url, opts) => {
      calls.push({ url, opts });
      return new Promise((resolve) => { resolveFetch = resolve; });
    };

    const { MockFormData } = runMainJs({
      elements: { '[data-contact-form]': form },
      windowObj: { location: { assign: (url) => redirects.push(url) } },
      fetchImpl,
    });

    form.dispatch('submit', { preventDefault: () => {} });
    assert.equal(status.textContent, 'Sending…');
    assert.equal(submitBtn.disabled, true);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, 'https://formspree.io/f/xqpqrlob');
    assert.equal(calls[0].opts.method, 'POST');
    assert.equal(calls[0].opts.headers.Accept, 'application/json');
    assert.ok(calls[0].opts.body instanceof MockFormData);
    assert.deepEqual(redirects, []);

    resolveFetch({ ok: true, json: () => Promise.resolve({ ok: true }) });
    await flushPromises();

    assert.equal(form.resetCalled, 1);
    assert.equal(submitBtn.disabled, false);
    assert.equal(status.classList.contains('form__status--success'), true);
    assert.equal(status.classList.contains('form__status--error'), false);
    assert.equal(status.textContent, 'Thank you. We will be in touch soon.');
    assert.deepEqual(redirects, ['thank-you.html']);
  });

  it('renders per-field errors on 422, handles server/network errors, and does not redirect', async () => {
    const { form, status, submitBtn, emailField, emailError } = createContactForm('https://formspree.io/f/xqpqrlob');
    const redirects = [];
    let nextFetch;
    runMainJs({
      elements: { '[data-contact-form]': form },
      windowObj: { location: { assign: (url) => redirects.push(url) } },
      fetchImpl: () => nextFetch(),
    });

    // 1. Validation error (HTTP 422) with field error payload
    nextFetch = () => Promise.resolve({
      ok: false,
      json: () => Promise.resolve({ errors: [{ field: 'email', message: 'should be an email' }] }),
    });
    form.dispatch('submit', { preventDefault: () => {} });
    await flushPromises();

    assert.equal(status.classList.contains('form__status--error'), true);
    assert.equal(status.textContent, 'Please check the highlighted fields and try again.');
    assert.equal(emailError.textContent, 'should be an email');
    assert.equal(emailField.getAttribute('aria-invalid'), 'true');
    assert.equal(submitBtn.disabled, false);
    assert.deepEqual(redirects, []);

    // 2. Server error (HTTP 500) clears stale field errors and shows fallback message
    nextFetch = () => Promise.resolve({ ok: false, json: () => Promise.resolve({ error: 'Server error' }) });
    form.dispatch('submit', { preventDefault: () => {} });
    await flushPromises();

    assert.equal(emailError.textContent, '');
    assert.equal(emailField.getAttribute('aria-invalid'), null);
    assert.equal(status.classList.contains('form__status--error'), true);
    assert.equal(status.textContent, 'Something went wrong. Please email us instead.');
    assert.deepEqual(redirects, []);

    // 3. Network failure
    nextFetch = () => Promise.reject(new TypeError('Failed to fetch'));
    form.dispatch('submit', { preventDefault: () => {} });
    await flushPromises();

    assert.equal(status.classList.contains('form__status--error'), true);
    assert.equal(status.textContent, 'Something went wrong. Please email us instead.');
    assert.equal(submitBtn.disabled, false);
    assert.deepEqual(redirects, []);
  });

  it('runs cleanly when optional DOM elements are absent', () => {
    assert.doesNotThrow(() => runMainJs({ elements: {} }));
  });
});
