"use client";
import {useRef,useState} from "react";
import {fieldLabels,type FillKey} from "@/lib/applications/assisted/model";
import {checkTemplate,fillPdf} from "@/lib/applications/assisted/pdf";

export function PdfPreparation({values,recheck}:{values:Record<string,string>;recheck:()=>Promise<boolean>}){
  const [bytes,setBytes]=useState<Uint8Array|null>(null),[fields,setFields]=useState<{name:string;options:string[]|null}[]>([]);
  const [mapping,setMapping]=useState<Record<string,string>>({}),[consent,setConsent]=useState(false),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
  const input=useRef<HTMLInputElement>(null);
  const selected=Object.entries(mapping).filter(([,k])=>k&&values[k]);
  function clear(){
    setConsent(false);setMapping({});setBytes(null);setFields([]);setMessage("");
    if(input.current)input.current.value="";
  }
  async function choose(file?:File){
    clear();if(!file)return;
    setBusy(true);
    try{
      if(file.size>5*1024*1024)throw Error("Choose a PDF up to 5 MB.");
      const b=new Uint8Array(await file.arrayBuffer()),{fields:fs,skipped}=await checkTemplate(b);
      setFields(fs);setBytes(b);
      setMessage(fs.length+" blank fields available. "+skipped+" unsupported or completed fields left untouched. Complete these manually.");
    }catch(e){setMessage((e as Error).message);}
    finally{setBusy(false);}
  }
  async function download(){
    if(!bytes||!consent||!selected.length)return;
    setBusy(true);
    try{
      const b=await fillPdf(bytes,Object.fromEntries(selected.map(([f,k])=>[f,values[k]])));
      if(!await recheck()||!input.current||document.hidden)return;
      const url=URL.createObjectURL(new Blob([new Uint8Array(b)],{type:"application/pdf"})),a=document.createElement("a");
      a.href=url;a.download="coursecompass-draft-review-before-submitting.pdf";a.click();
      setTimeout(()=>URL.revokeObjectURL(url),10000);
      setMessage("Draft prepared. Check every field, finish the remaining answers and submit it yourself.");
    }catch{setMessage("This form could not be filled safely. Check field lengths and characters or complete it manually.");}
    finally{setBusy(false);setConsent(false);}
  }
  return <section className="guided-panel"><h2>Prepare a draft</h2>
    <p>Use a blank official PDF. Files and mappings stay in this browser. Existing answers remain in the file. Only blank text and exact dropdown options are supported. Sign and submit yourself.</p>
    <label>Official PDF template (up to 5 MB)<input ref={input} type="file" accept="application/pdf" disabled={busy} onChange={e=>void choose(e.target.files?.[0])}/></label>
    <p role="status">{message}</p>
    {fields.map(f=><label key={f.name}>{f.name}<select disabled={busy} value={Object.hasOwn(mapping,f.name)?mapping[f.name]:""} onChange={e=>{setConsent(false);setMapping({...mapping,[f.name]:e.target.value});}}>
      <option value="">Leave manual</option>{Object.entries(values).filter(([,v])=>!f.options||f.options.includes(v)).map(([k,v])=><option value={k} key={k}>{fieldLabels[k as FillKey]} · {v}</option>)}</select></label>)}
    {!!bytes&&<><h3>Review selected answers · {selected.length}</h3>
      <ul>{selected.map(([name,k])=><li key={name}>{name} · {values[k]}</li>)}</ul>
      <label className="guided-check"><input type="checkbox" disabled={busy||!selected.length} checked={consent} onChange={e=>setConsent(e.target.checked)}/>I checked this template and approve only these answers for this draft.</label>
      <div className="guided-actions"><button className="button button-primary" disabled={busy||!consent||!selected.length} onClick={download}>Download approved PDF draft</button>
      <button disabled={busy} type="button" className="button button-secondary" onClick={clear}>Clear file</button></div></>}
  </section>;
}
