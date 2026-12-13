"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { FileUp, LockKeyhole } from "lucide-react";
import { fileConsent, headerBytes, height, pageBytes, pageMediaType, width } from "@/lib/resources/page-format";
import { preparePages } from "./render";

const levels = ["Grade R", ...Array.from({length:12}, (_,i) => "Grade " + (i+1)), "TVET", "University", "Occupational"];

export function SharePages() {
  const [pixels,setPixels] = useState<Uint8Array<ArrayBuffer>>();
  const [index,setIndex] = useState(0);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const [error,setError] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const pages = pixels ? pixels.length / pageBytes : 0;
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !pixels) return;
    const frame = ctx.createImageData(width,height);
    for (let i=0; i<width*height; i++) {
      const pair = pixels[index*pageBytes + (i >> 1)];
      const value = ((i%2) ? pair & 15 : pair >> 4)*17;
      frame.data[i*4] = frame.data[i*4+1] = frame.data[i*4+2] = value;
      frame.data[i*4+3] = 255;
    }
    ctx.putImageData(frame,0,0);
  },[index,pixels]);

  async function choose(file?:File) {
    setPixels(undefined);
    setIndex(0);
    setMessage("");
    setError("");
    if (!file) return;
    setBusy(true);
    setMessage("Checking the PDF on this device…");
    try {
      setPixels(await preparePages(file,setMessage));
      setMessage("Preview ready. Check every page before sending.");
    } catch (cause) {
      setMessage("");
      setError(cause instanceof Error && cause.name === "Error" ? cause.message : "Could not prepare this PDF. Try an unlocked, plain PDF in a current browser.");
    } finally { setBusy(false); }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pixels || busy) return;
    setError("");
    const details = Object.fromEntries(new FormData(event.currentTarget));
    const bytes = new TextEncoder().encode(JSON.stringify({...details, consent:fileConsent, attested:details.attested === "on"}));
    if (bytes.length > headerBytes) return setError("Shorten the description and try again.");
    const header = new Uint8Array(headerBytes).fill(32);
    header.set(bytes);
    setBusy(true);
    setMessage("Sending your page copy for private review…");
    try {
      const response = await fetch("/api/v1/me/resource-pages", {
        method: "POST", referrerPolicy: "no-referrer", body: new Blob([header,pixels],{type:pageMediaType}),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error?.message || "Unable to submit the pages.");
      window.location.assign("/resources/contributions?id="+result.data.id);
    } catch (cause) {
      setBusy(false);
      setMessage("");
      setError(cause instanceof Error ? cause.message : "Could not submit the pages. Try again.");
    }
  }

  return <form className="resource-contribution-form resource-detail-panel" onSubmit={submit}>
    <div className="page-picker">
      <FileUp aria-hidden="true" size={28}/>
      <label>Choose a PDF on your device
        <input type="file" accept=".pdf,application/pdf" disabled={busy} onChange={event=>void choose(event.target.files?.[0])}/>
      </label>
      <p>Up to 10 MB and 8 pages · 3 submissions per 24 hours</p>
    </div>
    <p><LockKeyhole size={16} aria-hidden="true"/> Your original stays on this device. Only greyscale page images and the details below are sent for review. Text selection, annotations and interactive links are lost.</p>
    <p role="status">{message}</p>
    {pixels ? <>
      <div className="page-proof">
        <canvas ref={canvas} width={width} height={height} aria-label={"Preview page "+(index+1)}/>
        <div className="resource-actions">
          <button type="button" className="button button-secondary" disabled={!index} onClick={()=>setIndex(index-1)}>Previous</button>
          <span aria-live="polite">{index+1} / {pages}</span>
          <button type="button" className="button button-secondary" disabled={index+1===pages} onClick={()=>setIndex(index+1)}>Next</button>
        </div>
      </div>
      <div className="resource-form-grid">
        <label className="resource-form-wide">Title<input name="title" minLength={5} maxLength={120} required/></label>
        <label>Resource type<select name="type"><option>Study guide</option><option>Workbook</option><option>Practice assessment</option></select></label>
        <label>Grade or study level<select name="level" required defaultValue=""><option value="">Choose level</option>{levels.map(level=><option key={level}>{level}</option>)}</select></label>
        <label>Subject or module<input name="subject" required minLength={2} maxLength={80}/></label>
        <label>Language<input name="language" required minLength={2} maxLength={50}/></label>
        <label className="resource-form-wide">What will learners practise?<textarea name="summary" rows={3} required minLength={20} maxLength={400}/></label>
      </div>
      <label className="resource-attestation"><input type="checkbox" name="attested" required/>
        <span>I am 18 or older. I checked all pages, own this work or have permission to share it, and allow CourseCompass to publish this copy for free viewing and download. It contains no personal information, restricted material or live assessments.</span>
      </label>
      <button className="button button-primary" disabled={busy} type="submit">Submit for review · {(pixels.length/1000000).toFixed(1)} MB</button>
    </> : null}
    {error ? <p className="resource-form-error" role="alert">{error}</p> : null}
  </form>;
}
