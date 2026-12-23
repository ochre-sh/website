import { useEffect, useState } from "react";

type Theme = "system" | "light" | "dark";
const key = "ochre-theme";
export default function ThemeControl() {
  const [choice, setChoice] = useState<Theme>(() => {
    try { const value = localStorage.getItem(key); if (value === "light" || value === "dark") return value; } catch {}
    return "system";
  });
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const theme = choice === "system" ? (media.matches ? "dark" : "light") : choice;
      document.documentElement.dataset.theme = theme;
      const meta = document.querySelector('meta[name="theme-color"]');
      meta?.setAttribute("content", theme === "dark" ? "#0D0D0B" : "#FAF8F2");
    };
    apply(); media.addEventListener("change", apply);
    try { localStorage.setItem(key, choice); } catch {}
    return () => media.removeEventListener("change", apply);
  }, [choice]);
  return <label className="theme-control"><span className="sr-only">Color theme</span>
    <select aria-label="Color theme" value={choice} onChange={e => setChoice(e.target.value as Theme)}>
      <option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option>
    </select>
  </label>;
}
