"use client";
import {useEffect,useRef,useState} from "react";
import {useTray} from "../Tray";
import {defaults,empty,fieldNames,project,renderReport,caveat,type Entry,type Field,type Input,type Draft} from "@/lib/catalogue/report";
import {tuition,range} from "@/lib/funding/budget";
type Source={entries:Entry[];date:string;stamp:string};
async function source():Promise<Source>{
  const response=await fetch("/api/v1/me/comparison-report",{cache:"no-store"});
  const b=await response.json();
  if(!response.ok||!b.data?.stamp)throw Error(b.error?.message??"Check your access again.");
  return b.data;
}
export function Report(){
  const tray=useTray();
  const [data,set]=useState<Source|null>(null),[version,retry]=useState(0),[error,fail]=useState("");
  useEffect(()=>{
    let active=true;
    source().then(d=>{if(active)set(d);}).catch(()=>{if(active)fail("Comparisons are unavailable. Check your connection and plan access.");});
    return ()=>{active=false;};
  },[version]);
  if(error)return <p role="alert">{error} <button onClick={()=>{fail("");retry(version+1);}}>Try again</button></p>;
  if(!data||!tray?.ready)return <p role="status">Checking comparison sources…</p>;
  return <Builder data={data} initial={tray.ids.filter(id=>data.entries.some(c=>c.id===id))}/>;
}
function Builder({data,initial}:{data:Source;initial:string[]}){
  const [ids,choose]=useState(initial),[inputs,edit]=useState<Record<string,Input>>({}),[fields,select]=useState<Field[]>(defaults);
  const [draft,show]=useState<Draft|null>(null),[error,fail]=useState(""),[busy,wait]=useState(false),[saved,done]=useState(false);
  const preview=useRef<HTMLDivElement>(null);
  function reset(){show(null);fail("");done(false);}
  const rows=ids.map(id=>({entry:data.entries.find(c=>c.id===id)!,input:inputs[id]??empty}));
  useEffect(()=>{if(draft)preview.current?.focus();},[draft]);
  async function build(download=false){
    wait(true);fail("");done(false);
    try{
      const output=project(rows,fields,data.date);
      const checked=await source();
      if(checked.stamp!==data.stamp)throw Error("The account, date or sources changed. Reload and review the new figures.");
      if(!preview.current||document.hidden)return;
      if(!download){show(output);return;}
      if(!draft||JSON.stringify(output)!==JSON.stringify(draft))throw Error("Preview your changes first.");
      const url=URL.createObjectURL(new Blob([renderReport(output)],{type:"text/html;charset=utf-8"})),a=document.createElement("a");
      a.href=url;a.download="CourseCompass-draft-"+output.date+".html";a.click();done(true);
      setTimeout(()=>URL.revokeObjectURL(url),15000);
    }catch(e){show(null);fail((e as Error).message);}
    finally{wait(false);}
  }
  return <div data-comparison-report="">
    <fieldset className="cp-panel rp-form" disabled={busy}>
      <h2>1. Pick programmes</h2>
      <p>Start with your comparison tray or choose here. Removing a row leaves your original tray unchanged.</p>
      <label>Add a programme<select disabled={ids.length===4} value="" onChange={e=>{if(e.target.value){reset();choose([...ids,e.target.value]);}}}>
        <option value="">Choose an option ({ids.length} of 4)</option>
        {data.entries.filter(c=>!ids.includes(c.id)).map(c=><option key={c.id} value={c.id}>{c.name} · {c.institutionName} · {c.campus} · {c.intakeYear}</option>)}
      </select></label>
      {!ids.length&&<p role="status">No programmes chosen yet.</p>}
      <p>Use rand for one year. Leave tuition blank to use the recorded fee if available. Include all non-tuition costs once. Count only tuition aid confirmed for this option. Enter 0 for none. Other blanks stay unknown.</p>
      <div className="rp-grid">{rows.map(({entry:c,input},n)=>{
        const fee=tuition(c,c.intakeYear);
        return <section key={c.id}><h3>{n+1}. {c.name}</h3><p>{c.institutionName} · {c.campus} · {c.intakeYear}</p>
          <p>{fee?fee.origin+" · "+range(fee.minCents,fee.maxCents):"Tuition unknown"}</p>
          {(["tuition","other","aid"] as const).map((k,j)=><label key={k}>{["Tuition override","Other annual costs","Confirmed tuition aid"][j]}
            <input type="text" autoComplete="off" inputMode="decimal" maxLength={12} value={input[k]} onChange={e=>{reset();edit({...inputs,[c.id]:{...input,[k]:e.target.value}});}}/></label>)}
          <button type="button" onClick={()=>{reset();choose(ids.filter(id=>id!==c.id));edit({...inputs,[c.id]:empty});}}>Remove option {n+1}</button>
        </section>;
      })}</div>
      <h2>2. Choose fields</h2>
      <p>Programme, institution, intake and date are always visible. Totals or source links can reveal other details. Check the preview before sharing.</p>
      <div className="cp-actions">{defaults.map(k=><label key={k}><input type="checkbox" checked={fields.includes(k)} onChange={()=>{reset();select(fields.includes(k)?fields.filter(v=>v!==k):[...fields,k]);}}/>{fieldNames[k]}</label>)}</div>
      <button className="cp-primary" type="button" disabled={ids.length<2||!fields.length} onClick={()=>build()}>Preview selected fields</button>
    </fieldset>
    {error&&<p role="alert">{error} <button onClick={()=>build()}>Try again</button> <button onClick={()=>location.reload()}>Reload choices</button></p>}
    <div ref={preview} tabIndex={-1}>
      {draft&&<section className="cp-panel"><h2>3. Draft · As of {draft.date}</h2><p>{caveat}</p>
        <div className="rp-grid">{draft.cards.map((c,i)=><article key={i}><h3>{c.title}</h3><p>{c.subtitle}</p>
          {c.lines.map((l,j)=><p key={j}><strong>{l.label}</strong><br/>{l.href?<><a href={l.href} target="_blank" rel="noreferrer">{l.text}</a><br/><small>{l.href}</small></>:l.text}</p>)}
        </article>)}</div>
        <button className="cp-primary" disabled={busy} onClick={()=>build(true)}>Download comparisons</button>
        <p role="status">{saved?"Draft prepared. ":""}Open the downloaded HTML file and choose Print or Save as PDF.</p>
      </section>}
    </div>
  </div>;
}
