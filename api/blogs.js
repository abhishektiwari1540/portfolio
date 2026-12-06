import { createJsonApiHandler } from "../src/lib/apiHandler.js";
import { fetchBlogBySlug, fetchSyncedBlogs } from "../src/lib/blogSync.js";

/** Public read-only endpoint syncing Career Digest blogs with graceful fallback. */
export default createJsonApiHandler(async (_request, url) => {
  const slug = url.searchParams.get("slug")?.trim();
  const championOnly = url.searchParams.get("champion") === "1";

  if (slug) {
    const { source, blog } = await fetchBlogBySlug(slug);
    if (!blog) {
      return {
        status: 404,
        body: { error: `Article '${slug}' not found` },
      };
    }
    return {
      status: 200,
      body: { success: true, source, blog },
    };
  }

  const { source, champion, blogs } = await fetchSyncedBlogs();

  if (championOnly) {
    return {
      status: 200,
      body: { success: true, source, champion },
    };
  }

  return {
    status: 200,
    body: {
      success: true,
      source,
      champion,
      count: blogs.length,
      blogs,
    },
  };
});
