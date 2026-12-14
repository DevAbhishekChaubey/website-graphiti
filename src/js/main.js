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

  // Contact form — submitted by the Formspree AJAX SDK loaded in contact.html.
  var form = document.querySelector('[data-contact-form]');
  if (form) {
    var status = form.querySelector('.form__status');
    // Queue-stub so init works whether the SDK has loaded yet or not.
    var formspree = window.formspree = window.formspree || function () {
      (window.formspree.q = window.formspree.q || []).push(arguments);
    };
    formspree('initForm', {
      formElement: form,
      formId: 'xqpqrlob',
      onSubmit: function () {
        status.classList.remove('form__status--success', 'form__status--error');
        status.textContent = 'Sending…';
      },
      onSuccess: function () {
        form.reset();
        status.classList.remove('form__status--error');
        status.classList.add('form__status--success');
        status.textContent = 'Thank you. We will be in touch soon.';
        // Relative path keeps the redirect working on the custom domain and the GitHub Pages subpath.
        if (window.location && typeof window.location.assign === 'function') {
          window.location.assign('thank-you.html');
        }
      },
      onError: function (context, error) {
        status.classList.remove('form__status--success');
        status.classList.add('form__status--error');
        var hasFieldErrors = error && typeof error.getAllFieldErrors === 'function' && error.getAllFieldErrors().length;
        status.textContent = hasFieldErrors
          ? 'Please check the highlighted fields and try again.'
          : 'Something went wrong. Please email us instead.';
      },
      onFailure: function () {
        status.classList.remove('form__status--success');
        status.classList.add('form__status--error');
        status.textContent = 'Something went wrong. Please email us instead.';
      }
    });
  }
})();
