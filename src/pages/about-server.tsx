import { renderToStaticMarkup } from "react-dom/server";
import AboutPage from "./AboutPage";

export { aboutMeta } from "./AboutPage";

export function renderAboutPage() {
  return renderToStaticMarkup(<AboutPage />);
}
