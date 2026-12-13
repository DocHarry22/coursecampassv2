"use client";
import {learnerStorage} from "@/lib/access/storage";
import {useState} from "react";
import type {SubjectMark} from "@/lib/coursecompass";

export function SaveMarks({subjects,stage}:{subjects:SubjectMark[];stage:string}){
  const [message,setMessage]=useState(""), [login,setLogin]=useState(false),[busy,setBusy]=useState(false);
  const [profiles,setProfiles]=useState<{id:string;label:string}[]>([]);
  const [selected,setSelected]=useState("");
  async function load(){
    try{
      const r=await fetch("/api/v1/me",{cache:"no-store"});
      if(r.status===401){setLogin(true);return;}
      if(!r.ok)throw Error();
      const rows=(await r.json()).data.profiles;
      setProfiles(rows);
      setMessage(rows.length?"Select a profile to update its marks.":"No saved profiles yet.");
    }catch{setMessage("Unable to load profiles. Please retry.");}
  }
  async function save(form:FormData){
    const examStage=stage==="grade-11"?"Grade 11 final marks":stage==="final-nsc"?"Final NSC results":"Grade 12 trial marks";
    const label=profiles.find(row=>row.id===selected)?.label??String(form.get("label")).trim();
    const payload={id:selected,label,subjects,examStage,grade:stage==="grade-11"?"Grade 11":"Grade 12"};
    setBusy(true);
    try{
      const r=await fetch("/api/v1/me/profiles",{method:selected?"PATCH":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      if(r.status===401){setLogin(true);setMessage("Sign in to save. Your marks can return to this tab for review.");return;}
      const b=await r.json();
      setMessage(r.ok?"Marks saved. Find them under Academic profiles.":b.error.message);
    }catch{setMessage("Unable to save. Please retry.");}finally{setBusy(false);}
  }
  return <form className="results-section no-print" onSubmit={e=>{e.preventDefault();void save(new FormData(e.currentTarget));}}><h2>Keep your marks</h2>
    <p>Save a new copy to your free account. Existing results stay unchanged.</p>
    <button type="button" className="pa-link" onClick={load}>Update existing marks</button>
    {profiles.length>0&&<label className="field">Save to<select value={selected} onChange={e=>setSelected(e.target.value)}><option value="">New profile</option>{profiles.map(p=><option value={p.id} key={p.id}>{p.label}</option>)}</select></label>}
    {selected?<p>This will replace the marks and exam stage on the selected profile.</p>:<label className="field">Profile name<input name="label" required maxLength={80} placeholder="e.g. Term 3 results"/></label>}
    <button disabled={busy} className="pa-action">{selected?"Update selected profile":"Save marks"}</button>
    <p role="status">{message}</p>
    {login&&<a className="pa-link" target="_top" href="/signin-with-chatgpt?return_to=%2Faps-calculator" onClick={()=>{
      learnerStorage(true).setItem("coursecompass:profile-prefill",JSON.stringify({subjects,examStage:stage==="grade-11"?"Grade 11 final marks":stage==="final-nsc"?"Final NSC results":"Grade 12 trial marks"}));
    }}>Sign in and return with my marks</a>}</form>;
}
