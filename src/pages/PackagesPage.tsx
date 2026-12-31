import ControlIcon from "../components/ControlIcon";
import { OchreCode } from "../ochreHighlight";
import release from "../docs/release.json";
import "./ecosystem.css";

const registry = "https://packages.ochrelang.org";
export const packagesMeta = { title: "Packages — Ochre", description: "Discover reusable Ochre packages, pin dependencies, and prepare your own library for publication." };

export default function PackagesPage() {
  return <article className="subpage ecosystem-page packages-page">
    <header className="subpage-hero">
      <p className="eyebrow">Ecosystem / Packages</p>
      <h1 className="subpage-title">Build on shared work.</h1>
      <p className="subpage-lead">Add a package yourself or ask your agent to explain why it needs one. Review the version and checksum in <code>ochre.lock</code> together. Run <code>ochre cache verify</code> to check the cached files against the lockfile.</p>
      <div className="hero-ctas"><a className="pill-white" href={registry}>Browse packages <ControlIcon name="diagonal"/></a><a className="pill-dark" href="/docs/guides/packages">Package guide <ControlIcon name="right"/></a></div>
    </header>
    <section className="eco-split">
      <div>
        <p className="eyebrow">01 · Install and import</p>
        <h2>From a title to a URL slug.</h2>
        <p>Try the public <a href={registry+"/package/slug"}>slug</a> package in a local project. It turns ASCII letters and digits into a lowercase URL segment. No account is required to install it.</p>
        <p className="eco-meta">Official v{release.version} CLI · not a browser example.</p>
      </div>
      <div className="eco-code-stack">
        <p>In a terminal</p>
        <OchreCode code={`ochre init journal
cd journal
ochre add slug`}/>
        <p>src/main.och</p>
        <OchreCode code={`import "@slug"
say(slug.make("Hello, Ochre!"))`}/>
        <p>Run with <code>ochre run</code>.</p>
      </div>
    </section>
    <section className="eco-split">
      <div><p className="eyebrow">02 · Manage dependencies</p><h2>Keep builds reproducible.</h2><p>Commit your manifest and lockfile together. Review dependency updates and run tests before committing changes.</p></div>
      <dl className="eco-command-list">
        <div><dt><code>ochre deps</code></dt><dd>Install locked dependencies.</dd></div>
        <div><dt><code>ochre update</code></dt><dd>Resolve compatible versions within the manifest’s ranges and refresh the lockfile.</dd></div>
        <div><dt><code>ochre remove slug</code></dt><dd>Remove the dependency after deleting imports.</dd></div>
      </dl>
    </section>
    <section className="eco-split">
      <div><p className="eyebrow">03 · Publish a library</p><h2>Share something useful.</h2><p>Give exported declarations clear names and check your archive before sharing. The registry workflow requires GitHub sign-in and publisher approval.</p></div>
      <div className="eco-code-stack"><OchreCode code="ochre publish --dry-run"/><p>Preview the archive without uploading. Read the guide for publisher approval, CLI login and permanent release versions.</p><a href="/docs/guides/packages">Publishing guide <ControlIcon name="right"/></a></div>
    </section>
    <aside className="eco-note"><h2>A growing ecosystem</h2><p>The directory is hosted separately. This page does not depend on live registry responses, and links to the directory for its current catalogue.</p><a href={registry}>Visit the package directory <ControlIcon name="diagonal"/></a></aside>
  </article>;
}
