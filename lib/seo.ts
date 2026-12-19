import type { Metadata } from "next";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://graphitirt.com").replace(/\/+$/, "");
export const SITE_NAME = "Graphiti Research Technologies";
export const BRAND_SHORT = "Graphiti";
export const OG_IMAGE_PATH = "/assets/img/og-image.png"; // 1200x630 share card, logo kept inside the centre square for square-cropped previews
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;
export const LOGO_PATH = "/assets/img/graphiti-logo.png";

export type RouteKey =
  | "home"
  | "qual"
  | "mmm"
  | "multimodal"
  | "footfall"
  | "about";

export interface RouteSeo {
  key: RouteKey;
  path: string;
  navLabel: string;
  title: string;
  description: string;
  keywords: string[];
  priority: number;
  changeFrequency: "weekly" | "monthly";
  serviceName?: string;
  serviceType?: string;
  relatedUrl?: string;
}

export const ROUTES_SEO: Record<RouteKey, RouteSeo> = {
  home: {
    key: "home",
    path: "/",
    navLabel: "Home",
    title: "Graphiti Research Technologies — AI-Native Market Research",
    description:
      "AI-native market research built around your business question: qual at scale, agentic AI MMM, multimodal studies, and anonymous in-store footfall tracking.",
    keywords: [
      "AI-native market research",
      "Graphiti Research Technologies",
      "qualitative research at scale",
      "marketing mix modelling",
      "multimodal market research",
      "anonymous footfall tracking",
      "market research India",
    ],
    priority: 1.0,
    changeFrequency: "weekly",
  },
  qual: {
    key: "qual",
    path: "/qual-at-scale/",
    navLabel: "Qual at scale",
    title: "Qual at Scale & Quick Qual · Graphiti Research Technologies",
    description:
      "Run hundreds of multilingual AI voice interviews with Kiki, or 20–50 quick qual interviews in days—six-stage analysis checked by researchers, linked to verbatims.",
    keywords: [
      "qualitative research at scale",
      "AI voice interviewer",
      "Kiki AI interviewer",
      "quick qual",
      "Qualisense",
      "multilingual qualitative interviews",
      "verbatims evidence matrix",
    ],
    priority: 0.9,
    changeFrequency: "monthly",
    serviceName: "Qual at scale and quick qual",
    serviceType: "AI-enabled qualitative market research",
    relatedUrl: "https://quali-sense.ai",
  },
  mmm: {
    key: "mmm",
    path: "/mmm/",
    navLabel: "MMM",
    title: "Agentic AI Marketing Mix Modelling (MMM) · Graphiti",
    description:
      "Agentic AI marketing mix modelling across distribution, SKU, price, promotions, and media—thousands of models tested with first read in days, readout in weeks.",
    keywords: [
      "marketing mix modelling",
      "MMM",
      "agentic AI modelling",
      "FMCG share drivers",
      "SKU level regression modelling",
      "media mix optimization",
      "price and distribution elasticity",
    ],
    priority: 0.9,
    changeFrequency: "monthly",
    serviceName: "Agentic AI Marketing Mix Modelling (MMM)",
    serviceType: "Marketing mix modelling and econometrics",
  },
  multimodal: {
    key: "multimodal",
    path: "/multimodal-research/",
    navLabel: "Multimodal research",
    title: "Multimodal Market Research · Graphiti Research Technologies",
    description:
      "Combine quant studies, AI and human qual, observed in-store and digital behaviour, and modelling in one study—with custom instruments built when none exist.",
    keywords: [
      "multimodal market research",
      "multi-method consumer research",
      "say-do gap research",
      "observed consumer behaviour",
      "consent-based tracking app research",
      "usage and attitude studies",
    ],
    priority: 0.9,
    changeFrequency: "monthly",
    serviceName: "Multimodal market research",
    serviceType: "Multi-method market and consumer research",
  },
  footfall: {
    key: "footfall",
    path: "/footfall-tracking/",
    navLabel: "Footfall tracking",
    title: "Anonymous In-Store Footfall Tracking · Graphiti",
    description:
      "Measure pass-by traffic, entrants, conversion, dwell time, and store zones from anonymised mobile signals. No cameras, no facial recognition, no personal IDs.",
    keywords: [
      "anonymous footfall tracking",
      "in-store footfall analytics",
      "privacy-first retail analytics",
      "no camera footfall counter",
      "store conversion and dwell time",
      "zonal retail analytics",
      "Gnetra",
    ],
    priority: 0.9,
    changeFrequency: "monthly",
    serviceName: "Anonymous in-store footfall tracking",
    serviceType: "Privacy-first physical retail footfall measurement",
    relatedUrl: "https://gnetra.com",
  },
  about: {
    key: "about",
    path: "/about/",
    navLabel: "About us",
    title: "About Graphiti Research Technologies · Researchers & Engineers",
    description:
      "A Gurgaon-based market research company pairing senior researchers with an in-house AI and software team to design studies and build research technology.",
    keywords: [
      "Graphiti Research Technologies",
      "market research agency Gurgaon",
      "researchers and software engineers",
      "AI market research company India",
      "QSR market research partner",
      "FMCG market research",
    ],
    priority: 0.8,
    changeFrequency: "monthly",
  },
};

export const ALL_ROUTES: RouteSeo[] = [
  ROUTES_SEO.home,
  ROUTES_SEO.qual,
  ROUTES_SEO.mmm,
  ROUTES_SEO.multimodal,
  ROUTES_SEO.footfall,
  ROUTES_SEO.about,
];

export const HOME_FAQS = [
  {
    question: "Why do customers really leave, and how many feel that way?",
    answer:
      "Qual at scale uses our multilingual AI voice interviewer (Kiki) to run hundreds of depth interviews at once, with six-stage researcher-reviewed analysis where every finding links back to verbatim quotes.",
  },
  {
    question: "Can we get a read on this concept by next week?",
    answer:
      "Quick qual delivers 20–50 depth interviews, moderated by AI or a senior researcher, with a readout within days of fieldwork.",
  },
  {
    question: "What actually moved our share last quarter?",
    answer:
      "MMM uses agentic AI to test thousands of regression models across distribution, SKU, price, promotions, seasonality, and media—delivering a first read in days and a full researcher-checked readout in about two weeks.",
  },
  {
    question: "How do you address the gap when shoppers say one thing in surveys and do another in store?",
    answer:
      "Our multimodal research pairs stated feedback with observed behaviour: Footfall tracking measures pass-by traffic, entrants, dwell time, and conversion anonymously from mobile signals with no cameras, alongside consent-based tracking apps we build for digital behaviour.",
  },
  {
    question: "What if standard research studies don’t answer all our questions?",
    answer:
      "We design custom multi-method studies around your business decision, combining quantitative surveys, AI or human qualitative interviews, observed behaviour, and modelling—and our in-house software team builds custom research instruments when none exist.",
  },
];

export function canonicalUrl(pathname: string): string {
  if (pathname === "/" || pathname === "") {
    return `${SITE_URL}/`;
  }
  const normalized = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return `${SITE_URL}${normalized.endsWith("/") ? normalized : `${normalized}/`}`;
}

export function buildRootMetadata(): Metadata {
  const home = ROUTES_SEO.home;
  const ogImage = `${SITE_URL}${OG_IMAGE_PATH}`;

  return {
    metadataBase: new URL(SITE_URL),
    title: home.title,
    description: home.description,
    applicationName: SITE_NAME,
    keywords: home.keywords,
    authors: [{ name: SITE_NAME, url: SITE_URL }],
    creator: SITE_NAME,
    publisher: SITE_NAME,
    category: "Market Research",
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    icons: {
      icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
      shortcut: ["/favicon.svg"],
    },
    manifest: "/manifest.webmanifest",
    alternates: {
      canonical: canonicalUrl("/"),
      types: {
        "text/markdown": [
          { url: `${SITE_URL}/llms.txt`, title: "LLMs.txt — Graphiti Research Technologies" },
          { url: `${SITE_URL}/llms-full.txt`, title: "LLMs Full Reference — Graphiti Research Technologies" },
        ],
      },
    },
    openGraph: {
      type: "website",
      locale: "en_IN",
      url: canonicalUrl("/"),
      siteName: SITE_NAME,
      title: home.title,
      description: home.description,
      images: [
        {
          url: ogImage,
          width: OG_IMAGE_WIDTH,
          height: OG_IMAGE_HEIGHT,
          alt: SITE_NAME,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: home.title,
      description: home.description,
      images: [ogImage],
    },
  };
}

export function buildPageMetadata(routeKey: RouteKey): Metadata {
  const route = ROUTES_SEO[routeKey];
  const url = canonicalUrl(route.path);
  const ogImage = `${SITE_URL}${OG_IMAGE_PATH}`;

  return {
    title: route.title,
    description: route.description,
    keywords: route.keywords,
    alternates: {
      canonical: url,
      types: {
        "text/markdown": [
          { url: `${SITE_URL}/llms.txt`, title: "LLMs.txt — Graphiti Research Technologies" },
          { url: `${SITE_URL}/llms-full.txt`, title: "LLMs Full Reference — Graphiti Research Technologies" },
        ],
      },
    },
    openGraph: {
      type: "website",
      locale: "en_IN",
      url,
      siteName: SITE_NAME,
      title: route.title,
      description: route.description,
      images: [
        {
          url: ogImage,
          width: OG_IMAGE_WIDTH,
          height: OG_IMAGE_HEIGHT,
          alt: route.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: route.title,
      description: route.description,
      images: [ogImage],
    },
  };
}

export function buildGlobalJsonLd() {
  const orgId = `${SITE_URL}/#organization`;
  const siteId = `${SITE_URL}/#website`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": orgId,
        name: SITE_NAME,
        alternateName: BRAND_SHORT,
        url: `${SITE_URL}/`,
        logo: {
          "@type": "ImageObject",
          url: `${SITE_URL}${LOGO_PATH}`,
          width: 900,
          height: 175,
        },
        description:
          "AI-native market research company pairing researchers with an in-house AI and software team for qualitative research at scale, agentic AI marketing mix modelling, multimodal studies, and privacy-first in-store footfall tracking.",
        address: {
          "@type": "PostalAddress",
          addressLocality: "Gurgaon",
          addressRegion: "Haryana",
          addressCountry: "IN",
        },
        areaServed: "IN",
        knowsAbout: [
          "AI-native market research",
          "Qualitative research at scale",
          "Marketing mix modelling (MMM)",
          "Agentic AI econometric modelling",
          "Multimodal consumer research",
          "Privacy-first anonymous footfall tracking",
        ],
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Research and Technology Offerings",
          itemListElement: [
            ROUTES_SEO.qual,
            ROUTES_SEO.mmm,
            ROUTES_SEO.multimodal,
            ROUTES_SEO.footfall,
          ].map((route) => ({
            "@type": "Offer",
            itemOffered: {
              "@type": "Service",
              name: route.serviceName,
              url: canonicalUrl(route.path),
              description: route.description,
            },
          })),
        },
      },
      {
        "@type": "WebSite",
        "@id": siteId,
        name: SITE_NAME,
        url: `${SITE_URL}/`,
        description: ROUTES_SEO.home.description,
        inLanguage: "en",
        publisher: {
          "@id": orgId,
        },
      },
    ],
  };
}

export function buildFaqJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: HOME_FAQS.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function buildBreadcrumbJsonLd(routeKey: Exclude<RouteKey, "home">) {
  const route = ROUTES_SEO[routeKey];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: canonicalUrl("/"),
      },
      {
        "@type": "ListItem",
        position: 2,
        name: route.navLabel,
        item: canonicalUrl(route.path),
      },
    ],
  };
}

export function buildServiceJsonLd(routeKey: "qual" | "mmm" | "multimodal" | "footfall") {
  const route = ROUTES_SEO[routeKey];
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        name: route.serviceName,
        serviceType: route.serviceType,
        description: route.description,
        url: canonicalUrl(route.path),
        provider: {
          "@id": `${SITE_URL}/#organization`,
        },
        areaServed: "IN",
        ...(route.relatedUrl ? { isRelatedTo: route.relatedUrl } : {}),
      },
      buildBreadcrumbJsonLd(routeKey),
    ],
  };
}

export function buildAboutJsonLd() {
  const about = ROUTES_SEO.about;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "AboutPage",
        name: about.title,
        description: about.description,
        url: canonicalUrl(about.path),
        about: {
          "@id": `${SITE_URL}/#organization`,
        },
        relatedLink: ["https://quali-sense.ai", "https://gnetra.com"],
      },
      buildBreadcrumbJsonLd("about"),
    ],
  };
}
