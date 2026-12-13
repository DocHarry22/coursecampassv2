import { Download, ExternalLink, FileText } from "lucide-react";
import type { DocumentAsset } from "@/lib/resources/packs";
import { sourceHealth } from "@/lib/resources/health";
import type { Resource } from "@/lib/resources/catalogue";

export async function publisherIssues(resource: Resource) {
  const health = await sourceHealth([resource]).catch(() => null);
  return {
    unknown: !health,
    blocked: new Set(health?.filter(h => ["gone", "sign_in", "blocked", "unexpected"].includes(h.status)).map(h => h.url)),
    warnings: new Set(health?.filter(h => h.needsReview).map(h => h.url)),
  };
}
type Issues = Awaited<ReturnType<typeof publisherIssues>>;
const sizeNumber = new Intl.NumberFormat("en-ZA", { maximumFractionDigits: 1 });

export function PublisherDocuments({ assets, issues }: { assets: DocumentAsset[]; issues: Issues }) {
  return <>
    <ul className="resource-asset-list">
      {assets.map((asset, index) => {
        const size = asset.sizeBytes;
        const fileSize = size ? size >= 1_000_000
          ? `${sizeNumber.format(size / 1_000_000)} MB`
          : `${sizeNumber.format(size / 1000)} KB` : "Size unknown";
        const open = !issues.blocked.has(asset.url);
        const download = asset.downloadUrl && !issues.blocked.has(asset.downloadUrl) ? asset.downloadUrl : null;
        const warning = issues.warnings.has(asset.url) || (asset.downloadUrl && issues.warnings.has(asset.downloadUrl));
        return <li key={asset.url}>
          <div className="resource-asset-description">
            <span className="resource-card-icon"><FileText size={19} aria-hidden="true" /></span>
            <div>
              <h3 id={`asset-${index}`}>{asset.title}</h3>
              <p>{["PDF", asset.language, fileSize].filter(Boolean).join(" · ")}</p>
              {warning && <p className="resource-form-error">{!open && !download
                ? "Publisher file unavailable. Try the publisher index or report the link."
                : "A publisher link needs checking. Try the index if it fails."}</p>}
            </div>
          </div>
          <div className="resource-actions">
            {open && asset.url !== download && <a href={asset.url} target="_blank" rel="noreferrer"
              className={`button ${download ? "button-secondary" : "button-primary"}`} aria-describedby={`asset-${index}`}>
              <ExternalLink size={16} aria-hidden="true" />Open PDF</a>}
            {download && <a href={download} className="button button-primary" aria-describedby={`asset-${index}`}>
              <Download size={17} aria-hidden="true" />Download PDF</a>}
          </div>
        </li>;
      })}
    </ul>
    {assets.some(asset => !asset.downloadUrl) && <p className="resource-access-note">For files marked “Open PDF” only, use your browser’s download control where the publisher allows it.</p>}
    {issues.unknown && <p role="status">Link checks are temporarily unavailable. Confirm files with the publisher.</p>}
  </>;
}
