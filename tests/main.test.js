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

function runMainJs({ elements = {}, windowObj = {} } = {}) {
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

  const sandbox = {
    document,
    window: windowObj,
    Date,
  };

  vm.runInNewContext(MAIN_JS, sandbox, { filename: 'src/js/main.js' });
  return { windowObj, document };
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

  it('queues Formspree initForm and handles onSubmit, onSuccess, onError, and onFailure', () => {
    const status = createElement();
    const form = createElement();
    form.querySelector = (sel) => (sel === '.form__status' ? status : null);

    const { windowObj } = runMainJs({ elements: { '[data-contact-form]': form } });

    assert.equal(typeof windowObj.formspree, 'function');
    assert.equal(windowObj.formspree.q.length, 1);
    const [cmd, config] = windowObj.formspree.q[0];
    assert.equal(cmd, 'initForm');
    assert.equal(config.formElement, form);
    assert.equal(config.formId, 'xqpqrlob');

    config.onSubmit();
    assert.equal(status.textContent, 'Sending…');

    config.onSuccess();
    assert.equal(form.resetCalled, 1);
    assert.equal(status.classList.contains('form__status--success'), true);
    assert.equal(status.classList.contains('form__status--error'), false);
    assert.equal(status.textContent, 'Thank you. We will be in touch soon.');

    config.onError({}, { getAllFieldErrors: () => [{ field: 'email' }] });
    assert.equal(status.classList.contains('form__status--error'), true);
    assert.equal(status.classList.contains('form__status--success'), false);
    assert.equal(status.textContent, 'Please check the highlighted fields and try again.');

    config.onError({}, { getAllFieldErrors: () => [] });
    assert.equal(status.textContent, 'Something went wrong. Please email us instead.');

    config.onError({}, null);
    assert.equal(status.textContent, 'Something went wrong. Please email us instead.');

    config.onFailure();
    assert.equal(status.classList.contains('form__status--error'), true);
    assert.equal(status.textContent, 'Something went wrong. Please email us instead.');
  });

  it('redirects to the thank you page only after a successful submission', () => {
    const status = createElement();
    const form = createElement();
    form.querySelector = (sel) => (sel === '.form__status' ? status : null);
    const redirects = [];
    const windowObj = { location: { assign: (url) => redirects.push(url) } };

    runMainJs({ elements: { '[data-contact-form]': form }, windowObj });
    const [, config] = windowObj.formspree.q[0];

    config.onSubmit();
    assert.deepEqual(redirects, []);

    config.onError({}, { getAllFieldErrors: () => [{ field: 'email' }] });
    assert.deepEqual(redirects, []);

    config.onFailure();
    assert.deepEqual(redirects, []);

    config.onSuccess();
    assert.deepEqual(redirects, ['thank-you.html']);
  });

  it('runs cleanly when optional DOM elements are absent', () => {
    assert.doesNotThrow(() => runMainJs({ elements: {} }));
  });
});
