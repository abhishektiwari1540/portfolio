import { createJsonApiHandler } from "../src/lib/apiHandler.js";
import { fetchSyncedBlogs } from "../src/lib/blogSync.js";
import { searchPortfolio } from "../src/lib/search.js";

/** Public search & AI-suggestion endpoint across portfolio data and synced blogs. */
export default createJsonApiHandler(async (_request, url) => {
  const query = url.searchParams.get("q") || "";
  const type = url.searchParams.get("type") || "all";
  const limit = url.searchParams.get("limit") || "10";

  const { source, blogs } = await fetchSyncedBlogs();
  const result = searchPortfolio({ query, type, limit, blogs });

  return {
    status: 200,
    body: {
      ...result,
      blogSource: source,
    },
  };
});
