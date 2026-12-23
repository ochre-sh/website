import { useEffect, useRef, useState, type MouseEvent } from "react";
import ThemeControl from "./ThemeControl";
import BrandMark from "./BrandMark";
import release from "../docs/release.json";
import { currentSiteLink, mobileSiteLinks, siteLinks } from "../site-links";

const desktopLinks = [siteLinks.documentation, siteLinks.playground, siteLinks.packages, siteLinks.benchmarks, siteLinks.about];
const menuId = "mobile-site-navigation";

interface Props {
  pathname: string;
  copied: boolean;
  onCopyInstall: () => void;
  onNavigate: (path: string, focusDestination?: boolean) => void;
}

function isPlainClick(event: MouseEvent<HTMLAnchorElement>) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

export default function SiteNavigation({ pathname, copied, onCopyInstall, onNavigate }: Props) {
  const [open, setOpen] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const brand = useRef<HTMLAnchorElement>(null);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      // Do not intercept Escape in chapter navigation, search, or page controls.
      if (event.target instanceof Node && event.target !== document.body && !nav.current?.contains(event.target)) return;
      event.preventDefault();
      trigger.current?.focus();
      setOpen(false);
    };
    const onOutsideClick = (event: globalThis.MouseEvent) => {
      if (!(event.target instanceof Node) || nav.current?.contains(event.target)) return;
      if (panel.current?.contains(document.activeElement)) trigger.current?.focus();
      setOpen(false);
    };
    const onHistory = () => {
      if (panel.current?.contains(document.activeElement)) trigger.current?.focus();
      setOpen(false);
    };
    // Keep this aligned with the header's existing 820px breakpoint.
    const desktop = window.matchMedia("(width > 820px)");
    const onDesktop = () => {
      if (!desktop.matches) return;
      if (document.activeElement === trigger.current || panel.current?.contains(document.activeElement)) {
        brand.current?.focus();
      }
      setOpen(false);
    };
    document.addEventListener("keydown", onEscape);
    document.addEventListener("click", onOutsideClick);
    window.addEventListener("popstate", onHistory);
    desktop.addEventListener("change", onDesktop);
    return () => {
      document.removeEventListener("keydown", onEscape);
      document.removeEventListener("click", onOutsideClick);
      window.removeEventListener("popstate", onHistory);
      desktop.removeEventListener("change", onDesktop);
    };
  }, [open]);

  return (
    <nav className="container site-navigation" aria-label="Primary" ref={nav}>
      <div className="nav">
        <div className="nav-left">
          <a
            href="/"
            className="brand"
            ref={brand}
            aria-current={currentSiteLink("/", pathname)}
            onClick={(event) => {
              if (!isPlainClick(event)) return;
              event.preventDefault();
              setOpen(false);
              onNavigate("/");
            }}
          >
            <BrandMark/>
          </a>
          <div className="nav-links">
            {desktopLinks.map(({ href, label }) => {
              const current = currentSiteLink(href, pathname);
              return (
                <a
                  key={href}
                  href={href}
                  className={current ? "nav-active" : undefined}
                  aria-current={current}
                  onClick={(event) => {
                    if (!isPlainClick(event)) return;
                    event.preventDefault();
                    onNavigate(href, true);
                  }}
                >
                  {href === "/docs" ? "Docs" : label}
                </a>
              );
            })}
          </div>
        </div>
        <div className="nav-right">
          <ThemeControl onOpen={()=>setOpen(false)} />
          <a href={siteLinks.github.href} target="_blank" rel="noreferrer" className="nav-ghost nav-desktop-github">
            GitHub
          </a>
          <button type="button" className="pill-white nav-install" onClick={onCopyInstall}>
            {copied ? "✓ Copied" : "Install"}
          </button>
          <button
            type="button"
            className="mobile-nav-toggle"
            ref={trigger}
            aria-label="Site menu"
            aria-expanded={open}
            aria-controls={menuId}
            onClick={() => setOpen((previous) => !previous)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"
              strokeLinecap="round" aria-hidden="true" focusable="false">
              {open ? <path d="m6 6 12 12M18 6 6 18" /> : <path d="M4 6h16M4 12h16M4 18h16" />}
            </svg>
          </button>
        </div>
      </div>
      <div id={menuId} className="mobile-nav-panel" data-open={open} ref={panel} inert={!open}>
        <div className="mobile-nav-clip">
          <div className="mobile-nav-surface">
            <ul>
              {mobileSiteLinks.map(({ href, label }) => {
                const external = href === siteLinks.github.href;
                return (
                  <li key={href}>
                    <a
                      href={href}
                      aria-current={currentSiteLink(href, pathname)}
                      target={external ? "_blank" : undefined}
                      rel={external ? "noreferrer" : undefined}
                      onClick={(event) => {
                        if (!isPlainClick(event)) return;
                        setOpen(false);
                        if (external) {
                          trigger.current?.focus();
                          return;
                        }
                        event.preventDefault();
                        onNavigate(href, true);
                      }}
                    >
                      {label}
                    </a>
                  </li>
                );
              })}
            </ul>
            <p className="mobile-nav-version">Ochre v{release.version}</p>
          </div>
        </div>
      </div>
    </nav>
  );
}
