"use client";

import Script from "next/script";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

const FORMSPREE_ID = "xqpqrlob";
const FORMSPREE_ENDPOINT = `https://formspree.io/f/${FORMSPREE_ID}`;
const FORMSPREE_SDK_URL = "https://unpkg.com/@formspree/ajax@1";
const FALLBACK_EMAIL_PARTS = ["admin", "graphitirt.com"] as const;

function getFallbackEmail(): string {
  return FALLBACK_EMAIL_PARTS.join("@");
}

type FormspreeQueueFn = ((...args: unknown[]) => void) & { q?: unknown[][] };

declare global {
  interface Window {
    formspree?: FormspreeQueueFn;
  }
}

export default function LeadModal() {
  const router = useRouter();
  const pathname = usePathname();
  const routerRef = useRef(router);
  routerRef.current = router;
  const sdkReadyRef = useRef(false);
  const closeRef = useRef<((restoreFocus?: boolean) => void) | null>(null);

  useEffect(() => {
    closeRef.current?.(false);
  }, [pathname]);

  useEffect(() => {
    const _root = document.getElementById("lead");
    const _form = document.getElementById("lead-form") as HTMLFormElement | null;
    if (!_root || !_form) return;
    const root = _root;
    const form = _form;

    const steps = root.querySelectorAll<HTMLElement>(".lead__step");
    const dots = root.querySelectorAll<HTMLElement>(".lead__dot");
    const emailIn = document.getElementById("lead-email") as HTMLInputElement;
    const companyIn = document.getElementById("lead-company") as HTMLInputElement;
    const phoneIn = document.getElementById("lead-phone") as HTMLInputElement;
    const productIn = document.getElementById("lead-product-input") as HTMLInputElement;
    const messageIn = document.getElementById("lead-message-input") as HTMLInputElement;
    const pageIn = document.getElementById("lead-page-input") as HTMLInputElement;
    const subjectIn = document.getElementById("lead-subject-input") as HTMLInputElement;
    const nextBtn = document.getElementById("lead-next") as HTMLButtonElement;
    const emailHint = document.getElementById("lead-email-hint") as HTMLElement;
    const submitBtn = document.getElementById("lead-submit") as HTMLButtonElement;
    const mailtoBtn = document.getElementById("lead-mailto") as HTMLAnchorElement;
    const errorBox = document.getElementById("lead-error") as HTMLElement;
    if (
      !emailIn ||
      !companyIn ||
      !phoneIn ||
      !productIn ||
      !messageIn ||
      !pageIn ||
      !subjectIn ||
      !nextBtn ||
      !emailHint ||
      !submitBtn ||
      !mailtoBtn ||
      !errorBox
    ) {
      return;
    }

    const state: { product: string; lastFocus: Element | null } = { product: "", lastFocus: null };
    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    function activeStepKey(): string {
      return root.querySelector<HTMLElement>(".lead__step.is-active")?.getAttribute("data-step") || "1";
    }

    function show(step: number | "done") {
      const key = String(step);
      steps.forEach((s) => {
        s.classList.toggle("is-active", s.getAttribute("data-step") === key);
      });
      const n = step === "done" ? 3 : Number(step);
      dots.forEach((d, i) => {
        d.classList.toggle("is-on", i < n);
      });
      root.setAttribute("aria-labelledby", `lead-title-${key}`);
      const first = root.querySelector<HTMLElement>(".lead__step.is-active button, .lead__step.is-active input");
      if (first) first.focus();
    }

    function resetSubmitButton() {
      submitBtn.disabled = false;
      submitBtn.removeAttribute("aria-busy");
      submitBtn.textContent = "Submit";
    }

    function open() {
      state.lastFocus = document.activeElement;
      state.product = "";
      errorBox.hidden = true;
      mailtoBtn.hidden = true;
      submitBtn.hidden = false;
      resetSubmitButton();
      root.hidden = false;
      root.classList.add("is-open");
      document.body.style.overflow = "hidden";
      window.dispatchEvent(new Event("graphiti:lenis-stop"));
      show(1);
    }

    function close(restoreFocus = true) {
      if (!root.classList.contains("is-open") && root.hidden) return;
      root.classList.remove("is-open");
      root.hidden = true;
      document.body.style.overflow = "";
      window.dispatchEvent(new Event("graphiti:lenis-start"));
      if (restoreFocus) {
        const last = state.lastFocus as HTMLElement | null;
        if (last && last.focus) last.focus();
      }
    }

    closeRef.current = close;

    function validEmail() {
      return EMAIL_RE.test(emailIn.value.trim());
    }

    function syncEmail() {
      const ok = validEmail();
      nextBtn.disabled = !ok;
      emailHint.hidden = ok;
    }

    function messageText() {
      const phone = phoneIn.value.trim() || "[phone number]";
      let text =
        "Hi, I am interested in " +
        state.product +
        ". Please mail me at " +
        emailIn.value.trim() +
        " or call me at " +
        phone +
        ".";
      if (companyIn.value.trim()) text += "\n\nCompany: " + companyIn.value.trim();
      return text;
    }

    function syncHiddenFields() {
      productIn.value = state.product;
      messageIn.value = messageText();
      pageIn.value = window.location.pathname;
      subjectIn.value = "Website enquiry: " + state.product;
    }

    function completeSubmission() {
      form.reset();
      resetSubmitButton();
      close(false);
      routerRef.current.push("/thank-you/");
    }

    function showFailure() {
      const fallbackEmail = getFallbackEmail();
      const fallback = document.getElementById("lead-fallback-email");
      if (fallback) fallback.textContent = fallbackEmail;
      const subject = encodeURIComponent("Enquiry: " + state.product);
      mailtoBtn.href =
        "mailto:" +
        fallbackEmail +
        "?subject=" +
        subject +
        "&body=" +
        encodeURIComponent(messageText());
      errorBox.hidden = false;
      mailtoBtn.hidden = false;
      submitBtn.hidden = false;
      resetSubmitButton();
    }

    function submitWithFetchFallback() {
      if (submitBtn.disabled) return;
      errorBox.hidden = true;
      submitBtn.disabled = true;
      submitBtn.setAttribute("aria-busy", "true");
      submitBtn.textContent = "Sending…";
      fetch(FORMSPREE_ENDPOINT, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new FormData(form),
      })
        .then((res) => {
          if (!res.ok) throw new Error("Formspree " + res.status);
          completeSubmission();
        })
        .catch(() => {
          showFailure();
        });
    }

    // Initialize Formspree AJAX SDK (Formshield-compatible) once per form element.
    const formspree: FormspreeQueueFn =
      window.formspree ||
      function (...args: unknown[]) {
        (formspree.q = formspree.q || []).push(args);
      };
    window.formspree = formspree;

    if (!form.dataset.fsInit) {
      form.dataset.fsInit = "true";
      formspree("initForm", {
        formElement: form,
        formId: FORMSPREE_ID,
        onSubmit: () => {
          errorBox.hidden = true;
          mailtoBtn.hidden = true;
          submitBtn.disabled = true;
          submitBtn.setAttribute("aria-busy", "true");
          submitBtn.textContent = "Sending…";
        },
        onSuccess: () => {
          completeSubmission();
        },
        onError: () => {
          showFailure();
        },
        onFailure: () => {
          showFailure();
        },
      });
    }

    const onClose = () => close(true);
    const onBackdrop = (e: MouseEvent) => {
      if (e.target === root) close(true);
    };
    const onKey = (e: KeyboardEvent) => {
      if (!root.classList.contains("is-open")) return;
      if (e.key === "Escape") {
        close(true);
        return;
      }
      if (e.key === "Tab") {
        const focusables = Array.from(
          root.querySelectorAll<HTMLElement>(
            ".lead__close, .lead__step.is-active button:not([disabled]):not([hidden]), .lead__step.is-active a:not([hidden]), .lead__step.is-active input:not([type='hidden']):not([hidden])"
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    const onEmail = () => syncEmail();
    const onNext = () => {
      if (!validEmail()) return;
      const out = document.getElementById("lead-email-out");
      if (out) out.textContent = emailIn.value.trim();
      show(3);
    };
    const onFormSubmit = (e: SubmitEvent) => {
      const activeStep = activeStepKey();
      if (activeStep === "2") {
        e.preventDefault();
        onNext();
        return;
      }
      if (activeStep !== "3" || !state.product || !validEmail()) {
        e.preventDefault();
        return;
      }
      syncHiddenFields();
      const isFormspreeReady =
        sdkReadyRef.current || (typeof window.formspree === "function" && !window.formspree.q);
      // Prevent full-page native navigation if @formspree/ajax@1 hasn't finished loading or is blocked.
      if (!isFormspreeReady) {
        e.preventDefault();
        submitWithFetchFallback();
      }
    };
    const onMailto = () => {
      const doneText = document.getElementById("lead-done-text");
      if (doneText) {
        doneText.textContent =
          "Your email app should have opened with the message ready. Press send and we’ll be in touch.";
      }
      show("done");
    };

    const closeBtns = Array.from(root.querySelectorAll<HTMLElement>("[data-lead-close]"));
    const productBtns = Array.from(root.querySelectorAll<HTMLElement>("[data-product]"));
    const backBtns = Array.from(root.querySelectorAll<HTMLElement>("[data-lead-back]"));

    const productHandlers = productBtns.map((b) => {
      const handler = () => {
        state.product = b.getAttribute("data-product") || "";
        const p = document.getElementById("lead-product");
        if (p) p.textContent = state.product;
        show(2);
        syncEmail();
      };
      b.addEventListener("click", handler);
      return { el: b, handler };
    });

    const backHandlers = backBtns.map((b) => {
      const handler = () => {
        show(activeStepKey() === "3" ? 2 : 1);
      };
      b.addEventListener("click", handler);
      return { el: b, handler };
    });

    const onDocClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && t.closest("[data-open-lead]")) {
        e.preventDefault();
        open();
      }
    };

    document.addEventListener("click", onDocClick);
    closeBtns.forEach((b) => b.addEventListener("click", onClose));
    root.addEventListener("click", onBackdrop);
    document.addEventListener("keydown", onKey);
    emailIn.addEventListener("input", onEmail);
    nextBtn.addEventListener("click", onNext);
    form.addEventListener("submit", onFormSubmit, true);
    mailtoBtn.addEventListener("click", onMailto);

    return () => {
      closeRef.current = null;
      if (root.classList.contains("is-open")) {
        close(false);
      }
      document.removeEventListener("click", onDocClick);
      closeBtns.forEach((b) => b.removeEventListener("click", onClose));
      productHandlers.forEach(({ el, handler }) => el.removeEventListener("click", handler));
      backHandlers.forEach(({ el, handler }) => el.removeEventListener("click", handler));
      root.removeEventListener("click", onBackdrop);
      document.removeEventListener("keydown", onKey);
      emailIn.removeEventListener("input", onEmail);
      nextBtn.removeEventListener("click", onNext);
      form.removeEventListener("submit", onFormSubmit, true);
      mailtoBtn.removeEventListener("click", onMailto);
    };
  }, []);

  return (
    <>
      <Script
        src={FORMSPREE_SDK_URL}
        strategy="afterInteractive"
        onLoad={() => {
          sdkReadyRef.current = true;
        }}
        onError={() => {
          sdkReadyRef.current = false;
        }}
      />
      <div className="lead" id="lead" role="dialog" aria-modal="true" aria-labelledby="lead-title-1" hidden>
        <form
          className="lead__box"
          id="lead-form"
          action={FORMSPREE_ENDPOINT}
          method="POST"
          data-lead-form
        >
          <div className="lead__top">
            <div className="lead__dots" aria-hidden="true">
              <span className="lead__dot is-on"></span>
              <span className="lead__dot"></span>
              <span className="lead__dot"></span>
            </div>
            <button type="button" className="lead__close" data-lead-close aria-label="Close">
              ×
            </button>
          </div>

          <section className="lead__step is-active" data-step="1">
            <h2 className="lead__title" id="lead-title-1">Which product are you interested in?</h2>
            <div className="lead__options">
              <button type="button" className="lead__option lead__option--tan" data-product="Qual at scale">
                <span>Qual at scale</span>
                <span aria-hidden="true">→</span>
              </button>
              <button type="button" className="lead__option lead__option--sand" data-product="MMM">
                <span>MMM</span>
                <span aria-hidden="true">→</span>
              </button>
              <button type="button" className="lead__option lead__option--stone" data-product="Multimodal research">
                <span>Multimodal research</span>
                <span aria-hidden="true">→</span>
              </button>
              <button type="button" className="lead__option lead__option--stone" data-product="Footfall tracking">
                <span>Footfall tracking</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </section>

          <section className="lead__step" data-step="2">
            <h2 className="lead__title" id="lead-title-2">Where can we reach you?</h2>
            <label className="lead__field">
              Email ID
              <input
                className="lead__input"
                type="email"
                id="lead-email"
                name="email"
                placeholder="you@company.com"
                autoComplete="email"
                required
                data-fs-field
              />
            </label>
            <label className="lead__field">
              Company name <small>(optional)</small>
              <input
                className="lead__input"
                type="text"
                id="lead-company"
                name="company"
                autoComplete="organization"
                data-fs-field
              />
            </label>
            <div className="lead__actions">
              <button type="button" className="lead__btn lead__btn--back" data-lead-back>
                Back
              </button>
              <button type="button" className="lead__btn" id="lead-next" disabled>
                Next
              </button>
              <span className="lead__hint" id="lead-email-hint">
                Email is required
              </span>
            </div>
          </section>

          <section className="lead__step" data-step="3">
            <h2 className="lead__title" id="lead-title-3">Your message</h2>
            <div className="lead__message">
              Hi, I am interested in <b id="lead-product"></b>. Please mail me at <b id="lead-email-out"></b> or call me at{" "}
              <input
                className="lead__phone"
                type="tel"
                id="lead-phone"
                name="phone"
                placeholder="phone number"
                aria-label="Phone number"
                autoComplete="tel"
                data-fs-field
              />
              .
            </div>
            <input type="hidden" id="lead-product-input" name="product" data-fs-field />
            <input type="hidden" id="lead-message-input" name="message" data-fs-field />
            <input type="hidden" id="lead-page-input" name="page" data-fs-field />
            <input type="hidden" id="lead-subject-input" name="_subject" data-fs-field />
            <input type="text" name="_gotcha" hidden />
            <p className="lead__error" id="lead-error" role="alert" aria-live="assertive" hidden>
              We couldn’t send this just now. Please email us at <b id="lead-fallback-email"></b>, or use the button below to open your email app with the message ready.
            </p>
            <div className="lead__actions">
              <button type="button" className="lead__btn lead__btn--back" data-lead-back>
                Back
              </button>
              <button type="submit" className="lead__btn" id="lead-submit" data-fs-submit-btn>
                Submit
              </button>
              <a className="lead__btn" id="lead-mailto" href="#" hidden>
                Send by email
              </a>
            </div>
          </section>

          <section className="lead__step" data-step="done">
            <h2 className="lead__title" id="lead-title-done">Thank you.</h2>
            <p id="lead-done-text">We’ve got your message and will get back to you soon.</p>
            <div className="lead__actions">
              <button type="button" className="lead__btn" data-lead-close>
                Close
              </button>
            </div>
          </section>
        </form>
      </div>
    </>
  );
}
