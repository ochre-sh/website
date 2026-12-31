import ControlIcon from "../components/ControlIcon";
export default function NotFound({ docs = false }: { docs?: boolean }) {
  return (
    <main className="missing-page container">
      <div>
        <span className="missing-code" aria-hidden="true">404</span>
        <h1>{docs ? "Documentation page not found" : "Page not found"}</h1>
        <p>{docs ? "This chapter may have moved. Check the docs index for its current location." : "We couldn’t find that address. Check the link or start from one of these pages."}</p>
        <div className="hero-ctas">
          <a className="button-gold" href={docs ? "/docs" : "/"}>{docs ? "Browse docs" : "Back home"} <span aria-hidden="true"><ControlIcon name="right"/></span></a>
          <a className="button-outline" href={docs ? "/" : "/docs"}>{docs ? "Back home" : "Browse docs"}</a>
        </div>
      </div>
    </main>
  );
}
