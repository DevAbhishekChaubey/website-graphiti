import type { Metadata } from "next";
import Link from "next/link";
import { canonicalUrl } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Thank You · Graphiti Research Technologies",
  description: "Thank you for contacting Graphiti Research Technologies.",
  alternates: {
    canonical: canonicalUrl("/thank-you/"),
  },
  robots: {
    index: false,
    follow: true,
  },
};

export default function ThankYouPage() {
  return (
    <section className="thankyou">
      <div className="thankyou__inner">
        <p className="eyebrow--accent">Enquiry received</p>
        <div className="thankyou__mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="8.5" />
            <path d="M8.2 12.2l2.5 2.5 5.2-5.6" />
          </svg>
        </div>
        <h1 className="thankyou__title">Thank you for contacting us!</h1>
        <p className="thankyou__text">We will get back to you soon.</p>
        <div className="btn-row thankyou__actions">
          <Link href="/" className="btn btn--primary">Back to home<span className="btn__arrow" aria-hidden="true">→</span></Link>
        </div>
      </div>
    </section>
  );
}
