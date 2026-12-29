export default function DocsSearchLabel({ mobile = false }: { mobile?: boolean }) {
  const onApple = /Mac|iPhone|iPad|iPod/.test(navigator.platform);
  return (
    <>
      <span className="docs-search-trigger-left">
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="10.5" cy="10.5" r="7.5" />
          <path d="m16 16 5 5" />
        </svg>
        {mobile ? "Search" : "Search docs"}
      </span>
      {!mobile && <kbd className="docs-kbd" aria-hidden="true">{onApple ? "⌘ K" : "Ctrl K"}</kbd>}
    </>
  );
}
