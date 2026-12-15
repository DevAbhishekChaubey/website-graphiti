"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const GRAPHITI = {
  formspreeEndpoint: "https://formspree.io/f/xqpqrlob",
  fallbackEmail: "admin@graphitirt.com",
};

export default function LeadModal() {
  const router = useRouter();
  useEffect(() => {
    const cfg = GRAPHITI;
    const _root = document.getElementById("lead");
    if (!_root) return;
    const root = _root as HTMLElement;

    const steps = root.querySelectorAll<HTMLElement>(".lead__step");
    const dots = root.querySelectorAll<HTMLElement>(".lead__dot");
    const emailIn = document.getElementById("lead-email") as HTMLInputElement;
    const companyIn = document.getElementById("lead-company") as HTMLInputElement;
    const phoneIn = document.getElementById("lead-phone") as HTMLInputElement;
    const nextBtn = document.getElementById("lead-next") as HTMLButtonElement;
    const emailHint = document.getElementById("lead-email-hint") as HTMLElement;
    const submitBtn = document.getElementById("lead-submit") as HTMLButtonElement;
    const mailtoBtn = document.getElementById("lead-mailto") as HTMLAnchorElement;
    const errorBox = document.getElementById("lead-error") as HTMLElement;
    if (!emailIn || !companyIn || !phoneIn || !nextBtn || !emailHint || !submitBtn || !mailtoBtn || !errorBox) return;

    const state: { product: string; lastFocus: Element | null } = { product: "", lastFocus: null };
    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    function show(step: number | "done") {
      steps.forEach(function (s) { s.classList.toggle("is-active", s.getAttribute("data-step") === String(step)); });
      const n = step === "done" ? 3 : Number(step);
      dots.forEach(function (d, i) { d.classList.toggle("is-on", i < n); });
      const first = root!.querySelector<HTMLElement>(".lead__step.is-active button, .lead__step.is-active input");
      if (first) first.focus();
    }

    function open() {
      state.lastFocus = document.activeElement;
      state.product = "";
      errorBox.hidden = true;
      mailtoBtn.hidden = true;
      submitBtn.hidden = false;
      submitBtn.disabled = false;
      submitBtn.removeAttribute("aria-busy");
      submitBtn.textContent = "Submit";
      root.hidden = false;
      root.classList.add("is-open");
      document.body.style.overflow = "hidden";
      window.dispatchEvent(new Event("graphiti:lenis-stop"));
      show(1);
    }

    function close() {
      root.classList.remove("is-open");
      root.hidden = true;
      document.body.style.overflow = "";
      window.dispatchEvent(new Event("graphiti:lenis-start"));
      const last = state.lastFocus as HTMLElement | null;
      if (last && last.focus) last.focus();
    }

    function validEmail() { return EMAIL_RE.test(emailIn.value.trim()); }
    function syncEmail() {
      const ok = validEmail();
      nextBtn.disabled = !ok;
      emailHint.hidden = ok;
    }

    function messageText() {
      const phone = phoneIn.value.trim() || "[phone number]";
      let text = "Hi, I am interested in " + state.product + ". Please mail me at " + emailIn.value.trim() + " or call me at " + phone + ".";
      if (companyIn.value.trim()) text += "\n\nCompany: " + companyIn.value.trim();
      return text;
    }

    function showFailure() {
      const fallback = document.getElementById("lead-fallback-email");
      if (fallback) fallback.textContent = cfg.fallbackEmail || "";
      const subject = encodeURIComponent("Enquiry: " + state.product);
      mailtoBtn.href = "mailto:" + (cfg.fallbackEmail || "") + "?subject=" + subject + "&body=" + encodeURIComponent(messageText());
      errorBox.hidden = false;
      mailtoBtn.hidden = false;
      submitBtn.hidden = false;
    }

    function submit() {
      if (submitBtn.disabled) return;
      const endpoint = cfg.formspreeEndpoint || "";
      if (endpoint.indexOf("YOUR_FORM_ID") !== -1) {
        console.warn("Formspree endpoint not set. Edit js/config.js.");
        showFailure();
        return;
      }
      errorBox.hidden = true;
      submitBtn.disabled = true;
      submitBtn.setAttribute("aria-busy", "true");
      submitBtn.textContent = "Sending…";
      fetch(endpoint, {
        method: "POST",
        headers: { "Accept": "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({
          product: state.product,
          email: emailIn.value.trim(),
          company: companyIn.value.trim(),
          phone: phoneIn.value.trim(),
          message: messageText(),
          page: window.location.pathname,
          _subject: "Website enquiry: " + state.product,
          _gotcha: ""
        })
      }).then(function (res) {
        if (!res.ok) throw new Error("Formspree " + res.status);
        close();
        router.push("/thank-you/");
      }).catch(function () {
        showFailure();
      }).then(function () {
        submitBtn.disabled = false;
        submitBtn.removeAttribute("aria-busy");
        submitBtn.textContent = "Submit";
      });
    }

    const onOpen = () => open();
    const onClose = () => close();
    const onBackdrop = (e: MouseEvent) => { if (e.target === root) close(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && root.classList.contains("is-open")) close(); };
    const onEmail = () => syncEmail();
    const onNext = () => { if (!validEmail()) return; const out = document.getElementById("lead-email-out"); if (out) out.textContent = emailIn.value.trim(); show(3); };
    const onSubmit = () => submit();
    const onMailto = () => { const doneText = document.getElementById("lead-done-text"); if (doneText) doneText.textContent = "Your email app should have opened with the message ready. Press send and we’ll be in touch."; show("done"); };

    const closeBtns = Array.from(root.querySelectorAll<HTMLElement>("[data-lead-close]"));
    const productBtns = Array.from(root.querySelectorAll<HTMLElement>("[data-product]"));
    const backBtns = Array.from(root.querySelectorAll<HTMLElement>("[data-lead-back]"));

    const onDocClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && t.closest("[data-open-lead]")) { e.preventDefault(); open(); }
    };
    document.addEventListener("click", onDocClick);
    closeBtns.forEach((b) => b.addEventListener("click", onClose));
    root.addEventListener("click", onBackdrop);
    document.addEventListener("keydown", onKey);
    productBtns.forEach((b) => {
      b.addEventListener("click", function () {
        state.product = b.getAttribute("data-product") || "";
        const p = document.getElementById("lead-product");
        if (p) p.textContent = state.product;
        show(2);
        syncEmail();
      });
    });
    emailIn.addEventListener("input", onEmail);
    nextBtn.addEventListener("click", onNext);
    backBtns.forEach((b) => {
      b.addEventListener("click", function () {
        const active = root.querySelector(".lead__step.is-active")?.getAttribute("data-step");
        show(active === "3" ? 2 : 1);
      });
    });
    submitBtn.addEventListener("click", onSubmit);
    mailtoBtn.addEventListener("click", onMailto);

    // expose config like before
    (window as any).GRAPHITI = cfg;

    return () => {
      document.removeEventListener("click", onDocClick);
      closeBtns.forEach((b) => b.removeEventListener("click", onClose));
      root.removeEventListener("click", onBackdrop);
      document.removeEventListener("keydown", onKey);
      emailIn.removeEventListener("input", onEmail);
      nextBtn.removeEventListener("click", onNext);
      submitBtn.removeEventListener("click", onSubmit);
      mailtoBtn.removeEventListener("click", onMailto);
    };
  }, []);

  return (
    <div className="lead" id="lead" role="dialog" aria-modal="true" aria-labelledby="lead-title-1" hidden>
      <div className="lead__box">
        <div className="lead__top">
          <div className="lead__dots" aria-hidden="true">
            <span className="lead__dot is-on"></span><span className="lead__dot"></span><span className="lead__dot"></span>
          </div>
          <button type="button" className="lead__close" data-lead-close aria-label="Close">×</button>
        </div>

        <section className="lead__step is-active" data-step="1">
          <h2 className="lead__title" id="lead-title-1">Which product are you interested in?</h2>
          <div className="lead__options">
            <button type="button" className="lead__option lead__option--tan" data-product="Qual at scale"><span>Qual at scale</span><span aria-hidden="true">→</span></button>
            <button type="button" className="lead__option lead__option--sand" data-product="MMM"><span>MMM</span><span aria-hidden="true">→</span></button>
            <button type="button" className="lead__option lead__option--stone" data-product="Multimodal research"><span>Multimodal research</span><span aria-hidden="true">→</span></button>
            <button type="button" className="lead__option lead__option--stone" data-product="Footfall tracking"><span>Footfall tracking</span><span aria-hidden="true">→</span></button>
          </div>
        </section>

        <section className="lead__step" data-step="2">
          <h2 className="lead__title">Where can we reach you?</h2>
          <label className="lead__field">Email ID
            <input className="lead__input" type="email" id="lead-email" placeholder="you@company.com" autoComplete="email" required />
          </label>
          <label className="lead__field">Company name <small>(optional)</small>
            <input className="lead__input" type="text" id="lead-company" autoComplete="organization" />
          </label>
          <div className="lead__actions">
            <button type="button" className="lead__btn lead__btn--back" data-lead-back>Back</button>
            <button type="button" className="lead__btn" id="lead-next" disabled>Next</button>
            <span className="lead__hint" id="lead-email-hint">Email is required</span>
          </div>
        </section>

        <section className="lead__step" data-step="3">
          <h2 className="lead__title">Your message</h2>
          <div className="lead__message">
            Hi, I am interested in <b id="lead-product"></b>. Please mail me at <b id="lead-email-out"></b> or call me at{" "}
            <input className="lead__phone" type="tel" id="lead-phone" placeholder="phone number" aria-label="Phone number" autoComplete="tel" />.
          </div>
          <p className="lead__error" id="lead-error" role="alert" aria-live="assertive" hidden>
            We couldn’t send this just now. Please email us at <b id="lead-fallback-email"></b>, or use the button below to open your email app with the message ready.
          </p>
          <div className="lead__actions">
            <button type="button" className="lead__btn lead__btn--back" data-lead-back>Back</button>
            <button type="button" className="lead__btn" id="lead-submit">Submit</button>
            <a className="lead__btn" id="lead-mailto" href="#" hidden>Send by email</a>
          </div>
        </section>

        <section className="lead__step" data-step="done">
          <h2 className="lead__title">Thank you.</h2>
          <p id="lead-done-text">We’ve got your message and will get back to you soon.</p>
          <div className="lead__actions"><button type="button" className="lead__btn" data-lead-close>Close</button></div>
        </section>
      </div>
    </div>
  );
}
