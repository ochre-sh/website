/** Backwards-compatible aliases for previously shared /docs/<slug> links */
export const LEGACY_SLUG_REDIRECTS: Record<string, string> = {
  "guides/build-a-juice-point-quote-api": "/docs/guides/build-a-team-plan-quote-api",
  "build-a-juice-point-quote-api": "/docs/guides/build-a-team-plan-quote-api",
  "getting-started": "/docs/learn/installation-and-first-program",
  variables: "/docs/learn/variables-mutability-and-types",
  collections: "/docs/learn/collections",
  "control-flow": "/docs/learn/functions-and-control-flow",
  functions: "/docs/learn/functions-and-control-flow",
  "structs-enums": "/docs/learn/structs-and-enums",
  errors: "/docs/learn/option-and-result",
  concurrency: "/docs/learn/concurrency-and-channels",
  toolchain: "/docs/reference/cli",
  reference: "/docs/reference/stdlib",
  learn: "/docs/learn/what-is-ochre",
  guides: "/docs/guides/build-a-cli",
  internals: "/docs/internals/architecture",
};

export const DEFAULT_DOC_PATH = "/docs/learn/what-is-ochre";

/** Keep single-segment chapter links that the previous SPA resolved by slug. */
export function docRedirects(docs: Array<{ path: string; meta: { slug: string } }>): Record<string, string> {
  const redirects = Object.assign(Object.create(null) as Record<string, string>, LEGACY_SLUG_REDIRECTS);
  for (const doc of docs) {
    // Specification routes are new, not legacy slugs. Do not create alias collisions.
    if (doc.path === "/docs/specification" || doc.path.startsWith("/docs/specification/")) continue;
    if (!Object.hasOwn(redirects, doc.meta.slug)) redirects[doc.meta.slug] = doc.path;
  }
  return redirects;
}
