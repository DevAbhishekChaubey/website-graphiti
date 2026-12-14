import Link from "next/link";

export default function Footer() {
  return (
    <footer className="site-footer">
      <img src="/assets/img/graphiti-logo.png" alt="Graphiti Research Technologies" height={28} />
      <div className="site-footer__links">
        <Link href="/">Home</Link>
        <Link href="/qual-at-scale/">Qual at scale</Link>
        <Link href="/mmm/">MMM</Link>
        <Link href="/multimodal-research/">Multimodal research</Link>
        <Link href="/footfall-tracking/">Footfall tracking</Link>
        <Link href="/about/">About us</Link>
      </div>
      <span>© 2026 Graphiti Research Technologies · Gurgaon, India</span>
    </footer>
  );
}
