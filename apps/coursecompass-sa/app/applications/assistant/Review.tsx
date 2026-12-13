"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {fieldLabels,type FillKey} from "@/lib/applications/assisted/model";
import type {Readiness} from "@/lib/applications/assisted/review";
import {PdfPreparation} from "./PdfPreparation";
import "./review.css";
type Data=Partial<Readiness>&{values?:Record<string,string>;path?:string;choices?:{title:string;code:string;campus:string;intake:string}[];simulation?:boolean};
const labels={missing:"Missing information",confirm:"Needs confirmation",complete:"Completed"};
async function read(url:string){
  const r=await fetch(url,{cache:"no-store"}),b=await r.json();
  if(!r.ok)throw Error(b.error.message);
  return b.data as Data;
}
export function Review({view,id="",restart}:{view:"readiness"|"pack"|"pdf";id?:string;restart?:string}){
  const [data,set]=useState<Data|null>(null),[error,fail]=useState(""),[version,reload]=useState(0);
  const url="/api/v1/me/application-review?view="+view+"&id="+encodeURIComponent(id);
  useEffect(()=>{
    let seq=0;
    function hide(){seq++;set(null);}
    async function load(){
      hide();if(document.hidden)return;
      const n=seq;fail("");
      try{const b=await read(url);if(seq===n)set(b);}
      catch(e){if(seq===n)fail((e as Error).message);}
    }
    const timer=setTimeout(load,0);
    document.addEventListener("visibilitychange",load);
    window.addEventListener("pagehide",hide);window.addEventListener("pageshow",load);
    return ()=>{seq++;clearTimeout(timer);document.removeEventListener("visibilitychange",load);window.removeEventListener("pagehide",hide);window.removeEventListener("pageshow",load);};
  },[url,version]);
  async function recheck(){
    try{
      const now=await read(url);
      if(!now.values||JSON.stringify(now.values)!==JSON.stringify(data?.values))throw Error("Values changed. Check the latest pack before preparing a draft.");
      return true;
    }catch(e){set(null);fail((e as Error).message);return false;}
  }
  if(error)return <div className="guided-panel" role="alert">{error} <button className="pa-link" onClick={()=>reload(version+1)}>Try again</button> {restart&&<Link href={restart}>Review and rebuild</Link>} · <Link href="/application-profile">Check profile</Link></div>;
  if(!data)return <p role="status">Checking current details…</p>;
  if(data.simulation)return <p>Read-only plan preview. No private records, local files or downloads are available here.</p>;
  if(view==="pdf"&&data.values)return <PdfPreparation values={data.values} recheck={recheck}/>;
  if(view==="pack")return <section className="guided-panel"><h2>Review this pack</h2>
    <p>Current snapshot · Your helper cannot send real answers to a provider. You submit yourself.</p>
    <ul>{data.choices?.map((c,i)=><li key={i}>{c.title} · {c.code} · {c.campus} · {c.intake}</li>)}</ul>
    <details><summary>Show reusable answers</summary><dl>{Object.entries(data.values??{}).map(([k,v])=><div key={k}><dt>{fieldLabels[k as FillKey]}</dt><dd>{v}</dd></div>)}</dl></details>
    {data.path&&<Link href={data.path}>Review the guide and save a fresh pack</Link>}
  </section>;
  const rows=data.result??[];
  return <section className="guided-panel"><h2>Check readiness</h2>
    <p>Private review · Based on your profile, active packs and guided checklists. Completed items reflect your records. Only the provider can confirm requirements.</p>
    {data.limited&&<p>Showing the ten most recent packs and ten most recent guides.</p>}
    {rows.length===1&&<p>No saved guides or packs yet. <Link href="/courses">Find a course</Link> or <Link href="/bursaries">choose funding</Link> and open a guide.</p>}
    <div className="review-grid">{(["missing","confirm","complete"] as const).map(k=>{
      const items=rows.filter(row=>row[k].length);
      return <section key={k}><h3>{labels[k]} · {items.reduce((n,r)=>n+r[k].length,0)}</h3>
        {!items.length&&<p>No items recorded here.</p>}
        {items.map((r,i)=><div key={i}><Link href={r.path}>{r.title}</Link><ul>{r[k].map((v,j)=><li key={j}>{v}</li>)}</ul></div>)}</section>;
    })}</div>
    <button type="button" className="button button-secondary" onClick={()=>{set(null);reload(version+1);}}>Check again</button>
  </section>;
}
