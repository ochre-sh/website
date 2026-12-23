export const siteLinks = {
  documentation: { label: "Documentation", href: "/docs" },
  playground: { label: "Playground", href: "/playground#playground" },
  packages: { label: "Packages", href: "/packages" },
  benchmarks: { label: "Benchmarks", href: "/benchmarks" },
  about: { label: "About", href: "/about" },
  features: { label: "Features", href: "/features" },
  changelog: { label: "Changelog", href: "/changelog" },
  github: { label: "GitHub", href: "https://github.com/ochre-sh/ochre" },
} as const;
export const mobileSiteLinks = Object.values(siteLinks);
export function currentSiteLink(href: string, pathname: string) {
  const path = pathname.replace(/\/+$/, "") || "/";
  const destination = href.split("#")[0];
  if (path === destination) return "page";
  if (destination === "/docs" && path.startsWith("/docs/")) return "location";
  return undefined;
}
