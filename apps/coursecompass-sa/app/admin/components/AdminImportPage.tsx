"use client";

import { useMemo, useState } from "react";
import { AlertCircle, ArrowRight, Check, FileSpreadsheet, RotateCcw, UploadCloud } from "lucide-react";
import { Alert, Button, MenuItem, TextField } from "@mui/material";
import { adminResourceConfig, type AdminResourceName } from "@/lib/admin-domain";
import type { AdminActor } from "./AdminLayout";
import { adminFetch, useAdminData } from "./admin-client";
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from "./AdminPrimitives";

interface ImportJob { id: string; fileName: string; recordType: string; status: string; totalRows: number; validRows: number; invalidRows: number; createdAt: string }
interface ValidationRow { index: number; slug: string; name: string; issues: Array<{ row: number; field: string; message: string }> }
interface ValidationResult { status: string; total: number; valid: number; invalid: number; rows: ValidationRow[] }

const resources: AdminResourceName[] = ["institutions", "courses", "bursaries", "scholarships", "internships", "learnerships", "deadlines"];
const initialCsv = "name,institutionId,qualificationType,academicYear,officialCourseUrl\nBSc Data Science,uct,Degree,2027,https://example.edu/course";

function detectColumns(value: string) { return value.split(/\r?\n/)[0]?.split(",").map((column) => column.trim()).filter(Boolean) ?? []; }

export default function AdminImportPage({ actor }: { actor: AdminActor }) {
  const [resource, setResource] = useState<AdminResourceName>("courses");
  const [fileName, setFileName] = useState("course-import.csv");
  const [csv, setCsv] = useState(initialCsv);
  const [columnMap, setColumnMap] = useState<Record<string, string>>(() => Object.fromEntries(detectColumns(initialCsv).map((column) => [column, column])));
  const [jobId, setJobId] = useState("");
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const history = useAdminData<{ items: ImportJob[] }>(actor.permissions.includes("data.import") ? "/api/admin/imports?pageSize=10" : null, 5_000);
  const columns = useMemo(() => detectColumns(csv), [csv]);

  function updateCsv(value: string) {
    const detected = detectColumns(value);
    setCsv(value);
    setColumnMap(Object.fromEntries(detected.map((column) => [column, columnMap[column] ?? column])));
    setJobId(""); setValidation(null);
  }

  async function chooseFile(file?: File) {
    if (!file) return;
    if (file.size > 2_000_000 || !/\.csv$/i.test(file.name)) { setMessage("Choose a CSV file smaller than 2 MB."); return; }
    const text = await file.text();
    setFileName(file.name); updateCsv(text);
  }

  async function upload() {
    setBusy(true); setMessage("");
    try {
      const job = await adminFetch<{ id: string }>("/api/admin/imports/upload", { method: "POST", body: JSON.stringify({ resource, fileName, csv, columnMap }) });
      setJobId(job.id); setMessage("CSV uploaded. Validate it before importing."); history.reload();
    } catch (error) { setMessage(error instanceof Error ? error.message : "The CSV could not be uploaded."); }
    finally { setBusy(false); }
  }

  async function validate() {
    if (!jobId) return; setBusy(true);
    try { const result = await adminFetch<ValidationResult>(`/api/admin/imports/${jobId}/validate`, { method: "POST", body: "{}" }); setValidation(result); setMessage(result.invalid ? `${result.invalid} rows need corrections.` : "Every row passed validation."); history.reload(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Validation failed."); }
    finally { setBusy(false); }
  }

  async function execute() {
    if (!jobId) return; setBusy(true);
    try { const result = await adminFetch<{ imported: number }>(`/api/admin/imports/${jobId}/execute`, { method: "POST", body: "{}" }); setMessage(`${result.imported} records imported into the verification queue.`); history.reload(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "The import could not be completed."); }
    finally { setBusy(false); }
  }

  async function rollback(id: string) {
    try { await adminFetch(`/api/admin/imports/${id}/rollback`, { method: "POST", body: "{}" }); setMessage("Imported records were archived and the job was rolled back."); history.reload(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Rollback failed."); }
  }

  return <section className="cc-admin-workspace cc-admin-import-page">
    <div className="cc-admin-workspace-hero"><div><span>Data management</span><h1>CSV import workflow</h1><p>Map, preview, validate and import up to 5,000 records with duplicate checks and rollback support.</p></div><StatusBadge status={validation?.status ?? (jobId ? "uploaded" : "ready to upload")} /></div>
    {message ? <Alert severity={/failed|could not|need corrections|choose/i.test(message) ? "warning" : "success"} sx={{ mb: 2 }}>{message}</Alert> : null}
    <div className="cc-admin-import-steps" aria-label="Import progress">{["Upload CSV", "Detect columns", "Map fields", "Preview records", "Validate", "Import", "Summary"].map((step, index) => <span className={index <= (validation ? 5 : jobId ? 3 : 0) ? "is-active" : ""} key={step}><i>{index < (validation ? 5 : jobId ? 3 : 0) ? <Check size={12} /> : index + 1}</i>{step}</span>)}</div>
    <div className="cc-admin-import-grid">
      <section className="cc-admin-panel"><h2><UploadCloud size={18} /> Upload and map</h2><div className="cc-admin-form-stack">
        <TextField label="Record type" onChange={(event) => setResource(event.target.value as AdminResourceName)} select value={resource}>{resources.map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}</TextField>
        <Button component="label" startIcon={<FileSpreadsheet size={17} />} variant="outlined">Choose CSV file<input accept=".csv,text/csv" hidden onChange={(event) => void chooseFile(event.target.files?.[0])} type="file" /></Button>
        <TextField label="File name" onChange={(event) => setFileName(event.target.value)} value={fileName} />
        <TextField label="CSV preview" minRows={8} multiline onChange={(event) => updateCsv(event.target.value)} value={csv} />
        <div><strong>Map detected columns</strong><div className="cc-admin-column-map">{columns.map((column) => <label key={column}><span>{column}</span><ArrowRight size={12} /><select aria-label={`Map ${column}`} onChange={(event) => setColumnMap((current) => ({ ...current, [column]: event.target.value }))} value={columnMap[column] ?? column}><option value="">Skip column</option>{adminResourceConfig[resource].fields.map((field) => <option key={field} value={field}>{field}</option>)}</select></label>)}</div></div>
        <Button disabled={busy || !csv.trim()} onClick={() => void upload()} startIcon={<UploadCloud size={16} />} variant="contained">{busy ? "Working…" : "Upload CSV"}</Button>
      </div></section>
      <section className="cc-admin-panel"><h2><Check size={18} /> Validation preview</h2>{!jobId ? <EmptyState detail="Upload a CSV to detect and validate its records." title="Waiting for a file" /> : !validation ? <div className="cc-admin-validation-ready"><FileSpreadsheet size={34} /><strong>{fileName}</strong><span>{columns.length} mapped columns detected</span><Button disabled={busy} onClick={() => void validate()} variant="contained">Validate records</Button></div> : <><div className="cc-admin-validation-summary"><span><strong>{validation.total}</strong>Total rows</span><span className="is-good"><strong>{validation.valid}</strong>Valid</span><span className={validation.invalid ? "is-bad" : "is-good"}><strong>{validation.invalid}</strong>Invalid</span></div><div className="cc-admin-validation-rows">{validation.rows.slice(0, 50).map((row) => <div className={row.issues.length ? "has-error" : ""} key={row.index}><span>{row.issues.length ? <AlertCircle size={15} /> : <Check size={15} />}</span><span><strong>{row.name || `Row ${row.index + 2}`}</strong><small>{row.slug}</small></span><span>{row.issues.length ? row.issues.map((issue) => issue.message).join(" · ") : "Ready to import"}</span></div>)}</div><Button disabled={busy || validation.valid === 0} onClick={() => void execute()} variant="contained">Import {validation.valid} valid records</Button></>}</section>
    </div>
    <section className="cc-admin-panel"><div className="cc-admin-section-heading"><h2>Import history</h2><span>Invalid rows can be corrected and uploaded again. Completed jobs may be rolled back by archiving their records.</span></div>{history.loading ? <LoadingSkeleton rows={4} /> : history.error ? <ErrorState message={history.error} retry={history.reload} /> : history.data?.items.length ? <div className="cc-admin-import-history">{history.data.items.map((job) => <div key={job.id}><span><strong>{job.fileName}</strong><small>{job.recordType} · {new Date(job.createdAt).toLocaleString("en-ZA")}</small></span><span>{job.validRows}/{job.totalRows} valid</span><StatusBadge status={job.status} />{job.status === "completed" ? <Button color="warning" onClick={() => void rollback(job.id)} size="small" startIcon={<RotateCcw size={14} />}>Rollback</Button> : <span />}</div>)}</div> : <EmptyState detail="Uploaded files will appear here." title="No import history" />}</section>
  </section>;
}

