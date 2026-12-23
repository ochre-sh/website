/**
 * Exact approved ribbon and wordmark silhouette, prepared as web-sized assets.
 * Decorative artwork is hidden from AT; the underlying name stays real text.
 */
export default function BrandMark() {
  return <>
    <img className="brand-symbol" src="/brand/ochre-mark.png" alt="" width="32" height="32" decoding="async"/>
    <span className="brand-wordmark" aria-hidden="true"/>
    <span className="sr-only">ochre</span>
  </>;
}
