// Lead-capture popup: product -> contact details -> message -> Formspree.
(function () {
  var cfg = window.GRAPHITI || {};
  var root = document.getElementById('lead');
  if (!root) return;

  var steps = root.querySelectorAll('.lead__step');
  var dots = root.querySelectorAll('.lead__dot');
  var emailIn = document.getElementById('lead-email');
  var companyIn = document.getElementById('lead-company');
  var phoneIn = document.getElementById('lead-phone');
  var nextBtn = document.getElementById('lead-next');
  var emailHint = document.getElementById('lead-email-hint');
  var submitBtn = document.getElementById('lead-submit');
  var mailtoBtn = document.getElementById('lead-mailto');
  var errorBox = document.getElementById('lead-error');
  var state = { product: '', lastFocus: null };
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function show(step) {
    steps.forEach(function (s) { s.classList.toggle('is-active', s.getAttribute('data-step') === String(step)); });
    var n = step === 'done' ? 3 : Number(step);
    dots.forEach(function (d, i) { d.classList.toggle('is-on', i < n); });
    var first = root.querySelector('.lead__step.is-active button, .lead__step.is-active input');
    if (first) first.focus();
  }

  function open() {
    state.lastFocus = document.activeElement;
    state.product = '';
    errorBox.hidden = true;
    mailtoBtn.hidden = true;
    submitBtn.hidden = false;
    submitBtn.textContent = 'Submit';
    root.hidden = false;
    root.classList.add('is-open');
    show(1);
  }

  function close() {
    root.classList.remove('is-open');
    root.hidden = true;
    if (state.lastFocus && state.lastFocus.focus) state.lastFocus.focus();
  }

  function validEmail() { return EMAIL_RE.test(emailIn.value.trim()); }
  function syncEmail() {
    var ok = validEmail();
    nextBtn.disabled = !ok;
    emailHint.hidden = ok;
  }

  function messageText() {
    var phone = phoneIn.value.trim() || '[phone number]';
    var text = 'Hi, I am interested in ' + state.product + '. Please mail me at ' + emailIn.value.trim() + ' or call me at ' + phone + '.';
    if (companyIn.value.trim()) text += '\n\nCompany: ' + companyIn.value.trim();
    return text;
  }

  function showFailure() {
    document.getElementById('lead-fallback-email').textContent = cfg.fallbackEmail || '';
    var subject = encodeURIComponent('Enquiry: ' + state.product);
    mailtoBtn.href = 'mailto:' + (cfg.fallbackEmail || '') + '?subject=' + subject + '&body=' + encodeURIComponent(messageText());
    errorBox.hidden = false;
    mailtoBtn.hidden = false;
    submitBtn.hidden = true;
  }

  function submit() {
    if (submitBtn.disabled) return;
    var endpoint = cfg.formspreeEndpoint || '';
    if (endpoint.indexOf('YOUR_FORM_ID') !== -1) {
      console.warn('Formspree endpoint not set. Edit js/config.js.');
      showFailure();
      return;
    }
    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending…';
    fetch(endpoint, {
      method: 'POST',
      headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        product: state.product,
        email: emailIn.value.trim(),
        company: companyIn.value.trim(),
        phone: phoneIn.value.trim(),
        message: messageText(),
        page: window.location.pathname,
        _subject: 'Website enquiry: ' + state.product,
        _gotcha: ''
      })
    }).then(function (res) {
      if (!res.ok) throw new Error('Formspree ' + res.status);
      show('done');
    }).catch(function () {
      showFailure();
    }).then(function () {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit';
    });
  }

  document.querySelectorAll('[data-open-lead]').forEach(function (b) { b.addEventListener('click', open); });
  root.querySelectorAll('[data-lead-close]').forEach(function (b) { b.addEventListener('click', close); });
  root.addEventListener('click', function (e) { if (e.target === root) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('is-open')) close(); });

  root.querySelectorAll('[data-product]').forEach(function (b) {
    b.addEventListener('click', function () {
      state.product = b.getAttribute('data-product');
      document.getElementById('lead-product').textContent = state.product;
      show(2);
      syncEmail();
    });
  });

  emailIn.addEventListener('input', syncEmail);
  nextBtn.addEventListener('click', function () {
    if (!validEmail()) return;
    document.getElementById('lead-email-out').textContent = emailIn.value.trim();
    show(3);
  });
  root.querySelectorAll('[data-lead-back]').forEach(function (b) {
    b.addEventListener('click', function () {
      var active = root.querySelector('.lead__step.is-active').getAttribute('data-step');
      show(active === '3' ? 2 : 1);
    });
  });
  submitBtn.addEventListener('click', submit);
  mailtoBtn.addEventListener('click', function () {
    document.getElementById('lead-done-text').textContent = 'Your email app should have opened with the message ready. Press send and we’ll be in touch.';
    show('done');
  });
})();
