import NotFound from "./NotFound";
import { renderToStaticMarkup } from "react-dom/server";
import AboutPage, { aboutMeta } from "./AboutPage";
import FeaturesPage from "./FeaturesPage";
import BenchmarksPage from "./BenchmarksPage";
import ChangelogPage, { changelogMeta } from "./ChangelogPage";
import PackagesPage, { packagesMeta } from "./PackagesPage";
import HomePage from "./HomePage";
import Playground from "../components/Playground";
import SiteFooter from "../components/SiteFooter";
import { EXAMPLES } from "../examples";
import release from "../docs/release.json";
const noop = () => {};
export {aboutMeta, changelogMeta, packagesMeta};
export function renderAboutPage(){return renderToStaticMarkup(<AboutPage/>);}
export function renderStaticPages(){
 const install = `curl -fsSL https://raw.githubusercontent.com/ochre-sh/ochre/v${release.version}/install.sh | OCHRE_VERSION=v${release.version} sh`;
 const stock = EXAMPLES.find(e=>e.id==="team")!.code;
 const editor=<><noscript><p>Interactive execution requires JavaScript. The official CLI can also run this example. <a href="/docs/learn/five-minute-tour">Read the tour</a>.</p></noscript><Playground compact onExpand={noop} wasmReady={false} formatReady={false} activeId="team" code={stock} setCode={noop} examples={EXAMPLES} original={stock} result={null} isStriking={false} stop={noop} clear={noop} notice="" formatError={null} setFormatError={noop} execute={noop} handleSelectExample={noop} selectExample={noop} handleFormat={async()=>{}} tryCode={noop} actionNotice="" clipboard={async()=>{}} download={noop} share={noop}/></>;
 const home=<HomePage editor={editor} wasmReady={false} onTryCode={noop} onSelectExample={noop} onCopyInstall={noop} copied={false} installCommand={install}/>;
 return {
  missingPage:renderToStaticMarkup(<NotFound/>),
  missingDoc:renderToStaticMarkup(<NotFound docs/>),
  home:renderToStaticMarkup(home),
  features:renderToStaticMarkup(<FeaturesPage onNavigate={noop}/>),
  benchmarks:renderToStaticMarkup(<BenchmarksPage onNavigate={noop}/>),
  changelog:renderToStaticMarkup(<ChangelogPage/>),
  packages:renderToStaticMarkup(<PackagesPage/>),
  playground:renderToStaticMarkup(<main id="playground" className="container dedicated-playground"><h1>Run Ochre in your browser</h1><p>Run a sample or paste a single file from your coding agent. <a href="/docs/learn/alpha-9">Work with a coding agent</a></p>{editor}</main>),
  footer:renderToStaticMarkup(<SiteFooter/>)
 };
}
