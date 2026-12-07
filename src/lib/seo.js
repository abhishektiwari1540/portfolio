import {
  FAQS,
  PROFILE,
  PROJECT_CATALOG,
  SERVICES,
  SITE_URL,
  STACK,
} from "../data/portfolio.js";

const PERSON_ID = `${SITE_URL}/#person`;
const WEBSITE_ID = `${SITE_URL}/#website`;

export const ROUTE_META = {
  "/": {
    label: "Home",
    title: "Abhishek Tiwari — Full Stack Developer",
    description:
      "Full stack developer with 3+ years of experience building court booking platforms, real-time WebSocket engines, bulk ID automation, and AI-integrated systems with React, Laravel, and Node.js.",
    ogTitle: "Abhishek Tiwari — Full Stack Developer",
    ogDescription:
      "Selected work, engineering services, technical blog, and public search API for full stack developer Abhishek Tiwari.",
  },
  "/about": {
    label: "About",
    title: "About — Abhishek Tiwari",
    description:
      "How Abhishek Tiwari works: architect the data, build the interface, automate the rest. 3+ years shipping production Laravel, React, Node.js, and MySQL platforms.",
    ogTitle: "About — Abhishek Tiwari",
    ogDescription:
      "3+ years experience across GoScopify, Owebest Technology, and Web Genesis — full stack architecture, approach, and deliverables.",
  },
  "/work": {
    label: "Work",
    title: "Work — Abhishek Tiwari",
    description:
      "Production case studies by Abhishek Tiwari: TennisKhelo, RichestLife, IDMitra, SafeGent, and GHP Jaipur.",
    ogTitle: "Work — Abhishek Tiwari",
    ogDescription:
      "Court booking platforms, Super Life Code energy portal, bulk ID card automation, security operations consoles, and enterprise systems.",
  },
  "/services": {
    label: "Services",
    title: "Services — Abhishek Tiwari",
    description:
      "Full stack web and mobile apps, RESTful APIs, WebSocket real-time engines, Razorpay/Stripe payments, admin dashboards, MySQL query surgery, and cloud DevOps.",
    ogTitle: "Services — Abhishek Tiwari",
    ogDescription:
      "Seven specialized full stack engineering services plus verified work history and technical skill matrix.",
  },
  "/contact": {
    label: "Contact",
    title: "Contact — Abhishek Tiwari",
    description:
      "Start a project with Abhishek Tiwari. Email abhishektiwari1540@gmail.com or connect on LinkedIn and GitHub.",
    ogTitle: "Contact — Abhishek Tiwari",
    ogDescription:
      "Available for full stack roles and freelance builds. Reply within a day.",
  },
  "/blog": {
    label: "Blog",
    title: "Daily AI Champion Blog & Search — Abhishek Tiwari",
    description:
      "Daily #1 AI-evaluated technical articles, architectural deep dives, and live search across projects, services, skills, and articles by Abhishek Tiwari.",
    ogTitle: "Daily AI Champion Blog Archive — Abhishek Tiwari",
    ogDescription:
      "Daily #1 winner technical articles and API-powered portfolio search by Abhishek Tiwari.",
  },
};

function normalizePath(pathname) {
  if (!pathname || pathname === "/") return "/";
  return pathname.replace(/\/+$/, "");
}

function buildCanonical(pathname) {
  const clean = normalizePath(pathname);
  return clean === "/" ? `${SITE_URL}/` : `${SITE_URL}${clean}`;
}

function buildPersonNode() {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": PERSON_ID,
    name: PROFILE.name,
    url: `${SITE_URL}/`,
    email: `mailto:${PROFILE.email}`,
    jobTitle: PROFILE.jobTitle,
    description: PROFILE.summary,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Jaipur",
      addressRegion: "Rajasthan",
      addressCountry: "IN",
    },
    knowsAbout: STACK.map((item) => item.name),
    sameAs: [PROFILE.linkedin, PROFILE.github],
  };
}

function buildWebsiteNode() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: `${PROFILE.name} — Portfolio`,
    url: `${SITE_URL}/`,
    publisher: { "@id": PERSON_ID },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/blog?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

function buildBreadcrumbNode(items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

function buildHeadTags({
  title,
  description,
  canonical,
  ogTitle,
  ogDescription,
  ogType = "website",
  ogImage = PROFILE.ogImage,
}) {
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:type", content: ogType },
      { property: "og:url", content: canonical },
      { property: "og:title", content: ogTitle || title },
      { property: "og:description", content: ogDescription || description },
      { property: "og:image", content: ogImage },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: ogTitle || title },
      { name: "twitter:description", content: ogDescription || description },
      { name: "twitter:image", content: ogImage },
    ],
    links: [{ rel: "canonical", href: canonical }],
  };
}

/** Build canonical SEO metadata, OpenGraph tags, and JSON-LD for standard routes. */
export function buildRouteSeo(pathname, overrides = {}) {
  const clean = normalizePath(pathname);
  const base = ROUTE_META[clean] ?? ROUTE_META["/"];
  const canonical = overrides.canonical || buildCanonical(clean);
  const title = overrides.title || base.title;
  const description = overrides.description || base.description;
  const ogTitle = overrides.ogTitle || base.ogTitle || title;
  const ogDescription =
    overrides.ogDescription || base.ogDescription || description;

  const jsonLd = [buildPersonNode()];

  if (clean === "/") {
    jsonLd.push(buildWebsiteNode());
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FAQS.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.answer,
        },
      })),
    });
    jsonLd.push(buildBreadcrumbNode([{ name: "Home", url: `${SITE_URL}/` }]));
  } else {
    jsonLd.push(
      buildBreadcrumbNode([
        { name: "Home", url: `${SITE_URL}/` },
        { name: base.label, url: canonical },
      ]),
    );
  }

  if (clean === "/about") {
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": "ProfilePage",
      url: canonical,
      mainEntity: { "@id": PERSON_ID },
    });
  } else if (clean === "/work") {
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: title,
      url: canonical,
      mainEntity: {
        "@type": "ItemList",
        itemListElement: PROJECT_CATALOG.map((project, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          item: {
            "@type": "SoftwareApplication",
            name: project.name,
            applicationCategory: project.role,
            description: project.blurb,
            url: project.link || project.url,
            author: { "@id": PERSON_ID },
          },
        })),
      },
    });
  } else if (clean === "/services") {
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": "Service",
      name: "Full Stack Web & API Engineering Services",
      provider: { "@id": PERSON_ID },
      areaServed: "Worldwide",
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Engineering Services",
        itemListElement: SERVICES.map((service) => ({
          "@type": "Offer",
          itemOffered: {
            "@type": "Service",
            name: service.title,
            description: service.body,
          },
        })),
      },
    });
  } else if (clean === "/contact") {
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": "ContactPage",
      url: canonical,
      mainEntity: { "@id": PERSON_ID },
    });
  } else if (clean === "/blog") {
    jsonLd.push(buildWebsiteNode());
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": "Blog",
      name: "Daily AI Champion Technical Blog Archive",
      url: canonical,
      author: { "@id": PERSON_ID },
    });
  }

  const robotsDirective =
    overrides.robots ||
    (clean.startsWith("/admin")
      ? "noindex, nofollow, noarchive"
      : "index, follow");

  if (clean.startsWith("/admin")) {
    return {
      title: `Admin Command Center — ${PROFILE.name}`,
      description: `Private site analytics and telemetry command center for ${PROFILE.name}.`,
      canonical: `${SITE_URL}/admin`,
      robots: robotsDirective,
      meta: [
        { title: `Admin Command Center — ${PROFILE.name}` },
        { name: "robots", content: robotsDirective },
        {
          name: "description",
          content: `Private site analytics and telemetry command center for ${PROFILE.name}.`,
        },
      ],
      links: [{ rel: "canonical", href: `${SITE_URL}/admin` }],
      jsonLd: [],
    };
  }

  const headTags = buildHeadTags({
    title,
    description,
    canonical,
    ogTitle,
    ogDescription,
  });

  return {
    title,
    description,
    canonical,
    robots: robotsDirective,
    ...headTags,
    jsonLd,
  };
}

/** Build canonical SEO metadata and BlogPosting JSON-LD for a blog article slug route. */
export function buildBlogArticleSeo(article) {
  const slug = article?.slug || "article";
  const canonical = `${SITE_URL}/blog/${encodeURIComponent(slug)}`;
  const title = article?.title
    ? `${article.title} — ${PROFILE.name}`
    : ROUTE_META["/blog"].title;
  const description =
    article?.metaDescription ||
    article?.tldrSummary ||
    article?.tldr_summary ||
    ROUTE_META["/blog"].description;
  const coverUrl = article?.coverUrl || article?.cover_url || PROFILE.ogImage;

  const headTags = buildHeadTags({
    title,
    description,
    canonical,
    ogTitle: title,
    ogDescription: description,
    ogType: "article",
    ogImage: coverUrl,
  });

  const jsonLd = [
    buildPersonNode(),
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: article?.title || title,
      description,
      image: coverUrl,
      url: canonical,
      mainEntityOfPage: canonical,
      datePublished: article?.publishedAt || article?.published_at,
      author: { "@id": PERSON_ID },
      publisher: { "@id": PERSON_ID },
    },
    buildBreadcrumbNode([
      { name: "Home", url: `${SITE_URL}/` },
      { name: "Blog", url: `${SITE_URL}/blog` },
      { name: article?.title || slug, url: canonical },
    ]),
  ];

  return {
    title,
    description,
    canonical,
    ...headTags,
    jsonLd,
  };
}

/** Convert SEO bundle into TanStack Router route head() return shape. */
export function toTanStackHead(seo) {
  return {
    meta: seo.meta,
    links: seo.links,
  };
}
