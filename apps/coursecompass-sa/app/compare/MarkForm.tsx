"use client";
import {useState} from "react";
import {defaultProfileSubjectIds,MAX_PROFILE_SUBJECTS} from "@/lib/academic-profile-subjects";
import {canonicalSubjectId,nscSubjects,type SubjectMark} from "@/lib/coursecompass";
import {parseFitMark,subjectLabel} from "@/lib/catalogue/fit-form";
import type {Marks} from "@/lib/catalogue/comparison";

const languages=["English","Afrikaans","Setswana","isiZulu","isiXhosa","Sepedi","Sesotho","Siswati","Tshivenda","Xitsonga","isiNdebele","Other"];
type Profile={label:string;subjects:SubjectMark[]};
const empty=()=>defaultProfileSubjectIds.map(subjectId=>({subjectId:subjectId as string,mark:"",language:""}));
const language=(id:string)=>id==="home-language"||id==="first-additional-language";
const sample=defaultProfileSubjectIds.map((subjectId,i)=>({subjectId,mark:[60,60,70,90,70,70,70][i],
  subjectName:i===0?"English Home Language":i===1?"Setswana First Additional Language":undefined}));

export function MarkForm({onApply,preview,profileUrl="/api/v1/compare/courses?profiles=1",summary="Check your marks against each course",applyLabel="Check course fit",fictionalMarks=sample,initialOpen=false}:{onApply:(value:Marks|null)=>void;preview:boolean;profileUrl?:string;summary?:string;applyLabel?:string;fictionalMarks?:SubjectMark[];initialOpen?:boolean}){
  const [rows,setRows]=useState(empty),[system,qualify]=useState("NSC"),[entry,confirm]=useState("");
  const [profiles,setProfiles]=useState<Profile[]|null>(null),[busy,wait]=useState(false);
  const [error,warn]=useState(""),[label,name]=useState("");
  function invalidate(){warn("");onApply(null);}
  function load(subjects:SubjectMark[],label:string,demo=false){
    invalidate();name(label);qualify(demo?"NSC":"");confirm(demo?"yes":"");
    setRows(subjects.map(s=>({subjectId:canonicalSubjectId(s.subjectId),mark:String(s.mark),
      language:languages.find(l=>s.subjectName?.toLowerCase().startsWith(l.toLowerCase()+" ")||l===s.subjectName)??""})));
  }
  async function fetchProfiles(){
    wait(true);warn("");
    try{
      const r=await fetch(profileUrl,{cache:"no-store"});
      if(!r.ok)throw Error();
      setProfiles((await r.json()).data.profiles);
    }catch{warn("Couldn’t open your saved marks. Retry or enter them here.");}
    finally{wait(false);}
  }
  function apply(){
    const subjects:SubjectMark[]=[];
    for(const row of rows){
      const parsed=parseFitMark(row.mark);
      if(parsed.error)return warn(parsed.error);
      if(parsed.mark===undefined)continue;
      if(subjects.some(s=>s.subjectId===row.subjectId))return warn("Choose each subject once.");
      subjects.push({subjectId:row.subjectId,mark:parsed.mark,...(language(row.subjectId)&&row.language?
        {subjectName:row.language+" "+subjectLabel(row.subjectId)}:{})});
    }
    if(!subjects.length)return warn("Enter at least one mark, open a saved profile or try the fictional example.");
    if(subjects.filter(s=>["mathematics","technical-mathematics","mathematical-literacy"].includes(s.subjectId)).length>1)
      return warn("Choose only one Mathematics subject.");
    const names=rows.filter(r=>language(r.subjectId)&&r.mark&&r.language&&r.language!=="Other").map(r=>r.language);
    if(new Set(names).size!==names.length)return warn("Choose different home and additional languages.");
    warn("");onApply({subjects,qualificationSystem:system,bachelorsEntry:entry?entry==="yes":undefined});
  }
  const extra=nscSubjects.find(s=>!rows.some(r=>r.subjectId===s.id));
  return <details className="cp-panel cp-marks" open={initialOpen}>
    <summary>{summary}</summary>
    <p>Only this page uses your entries. Nothing here changes your saved profile. Leaving clears the marks.</p>
    <div className="cp-actions">
      {!preview && <button type="button" disabled={busy} onClick={fetchProfiles}>{busy?"Loading…":"Use saved marks"}</button>}
      <button type="button" onClick={()=>load(fictionalMarks,"Fictional example",true)}>Try fictional marks</button>
      <button type="button" onClick={()=>{invalidate();setRows(empty());name("");confirm("");qualify("NSC");setProfiles(null);}}>Clear marks</button>
    </div>
    {profiles && <div className="cp-actions">{profiles.length?profiles.map((p,i)=><button type="button" key={i} onClick={()=>load(p.subjects,p.label)}>Use {p.label}</button>):<p role="status">No saved profiles. Enter your marks below.</p>}</div>}
    {label && <p role="status"><strong>{label}</strong> · Working copy. Check languages, certificate and qualification before comparing.</p>}
    <form onSubmit={e=>{e.preventDefault();apply();}} autoComplete="off">
      <div className="cp-fields">
        <label>School qualification<select value={system} onChange={e=>{invalidate();qualify(e.target.value);}}>
          <option value="">Confirm qualification</option><option>NSC</option><option>IEB</option><option>Other</option></select></label>
        <label>Bachelor’s entry on certificate<select value={entry} onChange={e=>{invalidate();confirm(e.target.value);}}>
          <option value="">Not confirmed</option><option value="yes">Yes</option><option value="no">No</option></select></label>
      </div>
      <p>Use whole percentages from 0 to 100. Leave unknown marks blank.</p>
      <div className="cp-fields">{rows.map((row,i)=>{
        const patch=(value:Partial<typeof row>)=>{invalidate();setRows(rows.map((r,j)=>i===j?{...r,...value}:r));};
        return <div className="cp-subject" key={i}>
          <div><select aria-label={"Subject "+(i+1)} value={row.subjectId} onChange={e=>patch({subjectId:e.target.value,mark:"",language:""})}>
            {!nscSubjects.some(s=>s.id===row.subjectId)&&<option value={row.subjectId}>{subjectLabel(row.subjectId)}</option>}
            {nscSubjects.map(s=><option key={s.id} value={s.id} disabled={rows.some((r,j)=>j!==i&&r.subjectId===s.id)}>{s.name}</option>)}</select>
          {language(row.subjectId)&&<select aria-label={subjectLabel(row.subjectId)+" name"} value={row.language} onChange={e=>patch({language:e.target.value})}>
            <option value="">Which language?</option>{languages.map(l=><option key={l}>{l}</option>)}</select>}</div>
          <label><span>Mark %</span><input aria-label={subjectLabel(row.subjectId)+" percentage"} type="number" step="1" min="0" max="100" inputMode="numeric" value={row.mark} onChange={e=>patch({mark:e.target.value})}/></label>
        </div>;
      })}</div>
      {error&&<p role="alert">{error}</p>}
      <div className="cp-actions">
        <button type="submit" className="cp-primary">{applyLabel}</button>
        {rows.length>defaultProfileSubjectIds.length&&<button type="button" onClick={()=>{invalidate();setRows(rows.slice(0,-1));}}>Remove last subject</button>}
        {extra && rows.length<MAX_PROFILE_SUBJECTS && <button type="button" onClick={()=>{invalidate();setRows([...rows,{subjectId:extra.id,mark:"",language:""}]);}}>Add subject</button>}
      </div>
    </form>
  </details>;
}
