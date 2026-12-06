import { createJsonApiHandler } from "../src/lib/apiHandler.js";
import { PROJECT_CATALOG } from "../src/data/portfolio.js";

/** Public read-only endpoint for verified production projects. */
export default createJsonApiHandler((_request, url) => {
  const id = url.searchParams.get("id")?.trim().toLowerCase();
  const tag = url.searchParams.get("tag")?.trim().toLowerCase();
  const query = url.searchParams.get("q")?.trim().toLowerCase();

  if (id) {
    const project = PROJECT_CATALOG.find((p) => p.id.toLowerCase() === id);
    if (!project) {
      return {
        status: 404,
        body: { error: `Project '${id}' not found` },
      };
    }
    return {
      status: 200,
      body: { project },
    };
  }

  let projects = PROJECT_CATALOG;

  if (tag) {
    projects = projects.filter((p) =>
      p.tags.some((t) => t.toLowerCase().includes(tag)),
    );
  }

  if (query) {
    projects = projects.filter((p) =>
      [
        p.name,
        p.role,
        p.company,
        p.blurb,
        p.tags.join(" "),
        p.details.map((d) => `${d.title} ${d.desc}`).join(" "),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query),
    );
  }

  return {
    status: 200,
    body: {
      count: projects.length,
      projects,
    },
  };
});
