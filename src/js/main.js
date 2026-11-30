/* Graphiti website — small, dependency-free behaviours. */
(function () {
  // Mobile navigation toggle
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
    });
  }

  // Current year in the footer
  var year = document.querySelector('[data-year]');
  if (year) year.textContent = new Date().getFullYear();

  // Contact form.
  // TODO: set data-endpoint on the <form> to your form service URL
  // (e.g. Formspree, Basin, or your own API). Until then the form only shows a note.
  var form = document.querySelector('[data-contact-form]');
  if (form) {
    var status = form.querySelector('.form__status');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var endpoint = form.getAttribute('data-endpoint');
      if (!endpoint) {
        status.textContent = 'The form is not connected yet. Please email us instead.';
        return;
      }
      status.textContent = 'Sending…';
      fetch(endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
        .then(function (r) {
          if (!r.ok) throw new Error('Request failed');
          form.reset();
          status.textContent = 'Thank you. We will be in touch soon.';
        })
        .catch(function () {
          status.textContent = 'Something went wrong. Please email us instead.';
        });
    });
  }
})();
