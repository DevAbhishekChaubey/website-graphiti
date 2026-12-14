/* Graphiti website — small, dependency-free behaviours. */
(function () {
  if (window.__graphitiMainInit) return;
  window.__graphitiMainInit = true;
  // Mobile navigation toggle
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    function closeNav() {
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    }
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    nav.addEventListener('click', function (e) {
      if (e.target && typeof e.target.closest === 'function' && e.target.closest('a')) {
        closeNav();
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        closeNav();
      }
    });
  }

  // Current year in the footer
  var year = document.querySelector('[data-year]');
  if (year) year.textContent = new Date().getFullYear();

  // Contact form — zero-dependency AJAX submit to Formspree.
  var form = document.querySelector('[data-contact-form]');
  if (form) {
    var status = form.querySelector('.form__status');
    var submitBtn = form.querySelector('[type="submit"]');
    var submitting = false;

    function clearFieldErrors() {
      var errors = form.querySelectorAll('[data-field-error]');
      for (var i = 0; i < errors.length; i++) errors[i].textContent = '';
      var invalid = form.querySelectorAll('[aria-invalid="true"]');
      for (var j = 0; j < invalid.length; j++) invalid[j].removeAttribute('aria-invalid');
    }

    function setStatus(message, type) {
      if (!status) return;
      status.classList.remove('form__status--success', 'form__status--error');
      if (type) status.classList.add('form__status--' + type);
      status.textContent = message;
    }

    function applyFieldErrors(errors) {
      var matched = false;
      for (var i = 0; i < errors.length; i++) {
        var field = errors[i] && errors[i].field;
        if (!field || !/^[\w-]+$/.test(field)) continue;
        var errorEl = form.querySelector('[data-field-error="' + field + '"]');
        var inputEl = form.querySelector('[name="' + field + '"]');
        if (errorEl) errorEl.textContent = errors[i].message || 'Invalid value';
        if (inputEl) inputEl.setAttribute('aria-invalid', 'true');
        matched = true;
      }
      return matched;
    }

    function finish() {
      submitting = false;
      if (submitBtn) submitBtn.disabled = false;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (submitting) return;
      var endpoint = form.getAttribute('action');
      if (!endpoint) {
        setStatus('The form is not connected yet. Please email us instead.', 'error');
        return;
      }
      submitting = true;
      clearFieldErrors();
      setStatus('Sending…');
      if (submitBtn) submitBtn.disabled = true;

      fetch(endpoint, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' }
      })
        .then(function (res) {
          return res.json()
            .catch(function () { return {}; })
            .then(function (data) { return { ok: res.ok, data: data }; });
        })
        .then(function (result) {
          finish();
          if (result.ok) {
            form.reset();
            setStatus('Thank you. We will be in touch soon.', 'success');
            // Relative path keeps the redirect working on the custom domain and the GitHub Pages subpath.
            if (window.location && typeof window.location.assign === 'function') {
              window.location.assign('thank-you.html');
            }
            return;
          }
          var list = result.data && Array.isArray(result.data.errors) ? result.data.errors : [];
          var hasFieldErrors = applyFieldErrors(list);
          setStatus(
            hasFieldErrors
              ? 'Please check the highlighted fields and try again.'
              : 'Something went wrong. Please email us instead.',
            'error'
          );
        })
        .catch(function () {
          finish();
          setStatus('Something went wrong. Please email us instead.', 'error');
        });
    });
  }
})();
