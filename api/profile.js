import { createJsonApiHandler } from "../src/lib/apiHandler.js";
import {
  FACTS,
  FAQS,
  KEY_DELIVERABLES,
  PROFILE,
  PROJECT_CATALOG,
  SERVICES,
  SITE_URL,
  STACK,
  TECH_CATEGORIES,
  WORK_EXPERIENCE,
} from "../src/data/portfolio.js";

/** Public canonical portfolio profile & AI discovery index endpoint. */
export default createJsonApiHandler(() => ({
  status: 200,
  body: {
    profile: PROFILE,
    facts: FACTS,
    experience: WORK_EXPERIENCE,
    projects: PROJECT_CATALOG.map((p) => ({
      id: p.id,
      name: p.name,
      role: p.role,
      year: p.year,
      company: p.company,
      location: p.location,
      blurb: p.blurb,
      tags: p.tags,
      url: p.url,
      liveUrl: p.link,
    })),
    services: SERVICES.map((s) => ({
      id: s.id,
      title: s.title,
      track: s.track,
      summary: s.body,
      tech: s.tech,
    })),
    skills: {
      categories: TECH_CATEGORIES,
      stack: STACK,
    },
    deliverables: KEY_DELIVERABLES,
    faqs: FAQS,
    discovery: {
      llmsTxt: `${SITE_URL}/llms.txt`,
      llmsFullTxt: `${SITE_URL}/llms-full.txt`,
      openApi: `${SITE_URL}/openapi.json`,
      sitemap: `${SITE_URL}/sitemap.xml`,
      endpoints: {
        profile: `${SITE_URL}/api/profile`,
        projects: `${SITE_URL}/api/projects`,
        blogs: `${SITE_URL}/api/blogs`,
        search: `${SITE_URL}/api/search`,
      },
    },
  },
}));
