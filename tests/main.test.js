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
    resetCalled: 0,
    classList: {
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
    addEventListener(type, fn) {
      listeners.set(type, fn);
    },
    dispatch(type, event = {}) {
      const fn = listeners.get(type);
      if (fn) fn(event);
    },
    reset() {
      this.resetCalled += 1;
    },
  };
}

function runMainJs({ elements = {}, fetchImpl } = {}) {
  const selectors = { ...elements };
  const document = {
    querySelector(sel) {
      return selectors[sel] || null;
    },
    getElementById(id) {
      return selectors[`#${id}`] || null;
    },
  };

  class FakeFormData {
    constructor(form) {
      this.form = form;
    }
  }

  const sandbox = {
    document,
    Date,
    FormData: FakeFormData,
    fetch: fetchImpl || (() => { throw new Error('Unexpected fetch call'); }),
  };

  vm.runInNewContext(MAIN_JS, sandbox, { filename: 'src/js/main.js' });
  return { FakeFormData };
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

  it('sets [data-year] to the current year', () => {
    const yearEl = createElement();
    yearEl.textContent = '2020';

    runMainJs({ elements: { '[data-year]': yearEl } });
    assert.equal(yearEl.textContent, new Date().getFullYear());
  });

  it('shows not-connected message and skips fetch when data-endpoint is empty', () => {
    const status = createElement();
    const form = createElement({ 'data-endpoint': '' });
    form.querySelector = (sel) => (sel === '.form__status' ? status : null);

    let fetchCalls = 0;
    runMainJs({
      elements: { '[data-contact-form]': form },
      fetchImpl: () => { fetchCalls += 1; },
    });

    let prevented = false;
    form.dispatch('submit', { preventDefault() { prevented = true; } });

    assert.equal(prevented, true);
    assert.equal(fetchCalls, 0);
    assert.equal(status.textContent, 'The form is not connected yet. Please email us instead.');
  });

  it('POSTs FormData, resets form, and shows success message when endpoint responds OK', async () => {
    const status = createElement();
    const form = createElement({ 'data-endpoint': 'https://example.test/contact' });
    form.querySelector = (sel) => (sel === '.form__status' ? status : null);

    const calls = [];
    const { FakeFormData } = runMainJs({
      elements: { '[data-contact-form]': form },
      fetchImpl: (url, opts) => {
        calls.push({ url, opts });
        return Promise.resolve({ ok: true });
      },
    });

    form.dispatch('submit', { preventDefault() {} });
    assert.equal(status.textContent, 'Sending…');

    await flushPromises();
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, 'https://example.test/contact');
    assert.equal(calls[0].opts.method, 'POST');
    assert.deepEqual({ ...calls[0].opts.headers }, { Accept: 'application/json' });
    assert.ok(calls[0].opts.body instanceof FakeFormData);
    assert.equal(calls[0].opts.body.form, form);
    assert.equal(form.resetCalled, 1);
    assert.equal(status.textContent, 'Thank you. We will be in touch soon.');
  });

  it('shows error message without resetting form when endpoint responds non-OK', async () => {
    const status = createElement();
    const form = createElement({ 'data-endpoint': 'https://example.test/contact' });
    form.querySelector = (sel) => (sel === '.form__status' ? status : null);

    runMainJs({
      elements: { '[data-contact-form]': form },
      fetchImpl: () => Promise.resolve({ ok: false, status: 500 }),
    });

    form.dispatch('submit', { preventDefault() {} });
    await flushPromises();

    assert.equal(form.resetCalled, 0);
    assert.equal(status.textContent, 'Something went wrong. Please email us instead.');
  });

  it('shows error message without resetting form on network rejection', async () => {
    const status = createElement();
    const form = createElement({ 'data-endpoint': 'https://example.test/contact' });
    form.querySelector = (sel) => (sel === '.form__status' ? status : null);

    runMainJs({
      elements: { '[data-contact-form]': form },
      fetchImpl: () => Promise.reject(new Error('Network down')),
    });

    form.dispatch('submit', { preventDefault() {} });
    await flushPromises();

    assert.equal(form.resetCalled, 0);
    assert.equal(status.textContent, 'Something went wrong. Please email us instead.');
  });

  it('runs cleanly when optional DOM elements are absent', () => {
    assert.doesNotThrow(() => runMainJs({ elements: {} }));
  });
});
