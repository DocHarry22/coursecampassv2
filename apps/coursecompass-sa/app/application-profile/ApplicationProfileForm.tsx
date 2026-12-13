"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { emptyApplicationProfile, type ApplicationProfile } from "@/lib/applications/model";

export function ApplicationProfileForm({contactEmail,returnTo}:{contactEmail:string;returnTo:string}) {
  const errorSummary=useRef<HTMLDivElement>(null);
  const [p,setP]=useState<ApplicationProfile>(()=>({...emptyApplicationProfile(),contactEmail})),[loading,setLoading]=useState(true),[loadFailed,setLoadFailed]=useState(false),[busy,setBusy]=useState(false),[errors,setErrors]=useState<string[]>([]),[message,setMessage]=useState("");
  useEffect(()=>{if(errors.length)errorSummary.current?.focus();},[errors]);
  useEffect(() => {
    const controller = new AbortController();
    const timeout = AbortSignal.timeout(12000);
    async function loadProfile() {
      try {
        const response = await fetch("/api/v1/me/application-profile", {
          signal: AbortSignal.any([controller.signal, timeout]),
        });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error?.message ?? "Could not load your profile.");
        if (!controller.signal.aborted && body.data) setP(body.data.profile);
      } catch (error) {
        if (controller.signal.aborted) return;
        setErrors([timeout.aborted
          ? "Loading your profile took too long. Please try again."
          : error instanceof Error && !(error instanceof SyntaxError)
            ? error.message
            : "Could not load your profile."]);
        setLoadFailed(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void loadProfile();
    return () => controller.abort();
  }, []);
  function set<K extends keyof ApplicationProfile>(key:K,value:ApplicationProfile[K]) { setP(v=>({...v,[key]:value,...(key==="identityType"&&value==="provide_at_source"?{identityNumber:""}:{})}));setMessage(""); }
  async function save(complete:boolean) {
    setBusy(true);setErrors([]);setMessage("");
    try {const r=await fetch("/api/v1/me/application-profile",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({profile:p,complete})});const b=await r.json();if(!r.ok){setErrors(b.error?.details?.length?b.error.details:[b.error?.message??"Could not save your profile."]);return;}if(complete){window.location.assign(returnTo);return;}setMessage("Draft saved privately. Complete the required details when you are ready to continue.");}
    catch {setErrors(["Could not save your profile. Your entries remain here; please try again."]);} finally {setBusy(false);}
  }
  async function remove() {if(!window.confirm("Delete your saved application profile? You can create it again. Your companion snapshots and helper permissions will also be deleted. Guided preparation records remain in your tracker."))return;setBusy(true);try{const r=await fetch("/api/v1/me/application-profile",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({confirm:"DELETE PROFILE"})});if(!r.ok)throw Error();setP({...emptyApplicationProfile(),contactEmail});setMessage("Your private application profile was deleted.");}catch{setErrors(["Your profile could not be deleted. Please try again."]);}finally{setBusy(false);}}
  const input=(key:keyof ApplicationProfile,title:string,type="text",autoComplete?:string,optional=false)=><label key={key}>{title}{optional?<small>Optional</small>:null}<input type={type} autoComplete={autoComplete} value={String(p[key])} maxLength={key==="addressLine"?240:key==="schoolYear"?4:key==="identityNumber"?40:200} onChange={e=>set(key,e.target.value as never)}/></label>;
  const select=(key:keyof ApplicationProfile,title:string,options:[string,string][])=><label key={key}>{title}<select value={String(p[key])} onChange={e=>set(key,e.target.value as never)}><option value="">Choose…</option>{options.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>;
  return <div className="guided-page"><div className="section-shell guided-shell"><nav className="breadcrumb"><a href="/dashboard">Dashboard</a><span>/</span><span>Application profile</span></nav><p className="eyebrow">YOUR PRIVATE APPLICATION PROFILE</p><h1>Prepare your details once.</h1><p className="guided-intro">Keep the information you need for university and funding applications together. You will still review and enter it on each official website.</p><div className="guided-notice"><strong>Private by design</strong><p>Your profile is encrypted in storage and belongs to your signed-in account. Saving it does not share it with an institution. You can provide your ID number only on the official website if you prefer. Names and identity details are self-reported; CourseCompass does not verify them against government records.</p></div>
    {loading?<p role="status">Loading your saved profile…</p>:loadFailed?<div role="alert" className="error-summary"><p>{errors[0]}</p><button type="button" onClick={()=>window.location.reload()}>Retry loading my profile</button></div>:<form noValidate onSubmit={e=>{e.preventDefault();void save(true);}}>
      {errors.length?<div className="error-summary" role="alert" tabIndex={-1} ref={errorSummary}><strong>Please check these details</strong><ul>{errors.map((e,i)=><li key={i}>{e}</li>)}</ul></div>:null}
      <fieldset><legend>About you</legend><p>Use your full names exactly as on your ID or passport.</p><div className="guided-grid">{input("givenNames","Legal given names","text","given-name")}{input("surname","Surname","text","family-name")}{select("ageGroup","Age group",[["adult","18 or older"],["under18","Under 18 — guardian permission needed"]])}{input("dateOfBirth","Date of birth","date","bday")}{input("citizenship","Citizenship / nationality","text","country-name")}{select("identityType","Identity details",[["sa_id","South African ID"],["passport","Passport"],["provide_at_source","I will provide my ID/passport only to the institution"]])}{p.identityType&&p.identityType!=="provide_at_source"?input("identityNumber","ID or passport number","text",undefined,true):null}</div></fieldset>
      <fieldset><legend>How institutions can reach you</legend><p>Use an email and mobile number you control and check regularly. These contact details are self-reported and can differ from your sign-in email.</p><div className="guided-grid">{input("contactEmail","Personal email","email","email")}{input("mobile","Mobile number with country code","tel","tel")}{input("addressLine","Street / residential address","text","street-address")}{input("city","Town or city","text","address-level2")}{input("province","Province / region","text","address-level1",true)}{input("postalCode","Postal code","text","postal-code",true)}{input("country","Country of residence","text","country-name")}</div></fieldset>
      <fieldset><legend>School and previous study</legend><div className="guided-grid">{select("currentStage","Current stage",[["school","Currently at school"],["completed_school","Completed school"],["tertiary","Studying at a tertiary institution"],["working","Working / returning to study"]])}{input("schoolName","School name (required if still at school)")}{input("emisNumber","School EMIS number","text",undefined,true)}{select("qualificationSystem","School qualification / examination system",[["NSC","NSC"],["IEB","IEB NSC"],["SACAI","SACAI NSC"],["NCV","NC(V)"],["SC","Senior Certificate"],["international","International qualification"],["other","Other — confirm equivalence with institution"]])}{input("schoolYear","School completion year (actual or expected)","text")}{select("previousStudy","Previous tertiary study",[["none","No previous tertiary study"],["yes","Yes — including incomplete study"]])}</div>{p.previousStudy==="yes"?<label>Previous institutions, qualifications and existing student numbers<textarea maxLength={2000} value={p.previousStudyDetails} onChange={e=>set("previousStudyDetails",e.target.value)}/></label>:null}<p>Keep exact subjects and percentages in your <Link href="/aps-calculator">academic profile</Link>. CourseCompass will show saved marks in your application guide without changing them.</p></fieldset>
      {p.ageGroup==="under18"?<fieldset><legend>Parent or legal guardian permission</legend><p>Please ask a parent or legal guardian to review this profile and complete this section before saving. This records a permission declaration; it does not verify guardianship.</p><div className="guided-grid">{input("guardianName","Parent / guardian full name")}{input("guardianRelationship","Relationship to learner")}{input("guardianContact","Parent / guardian email or mobile")}</div><label className="guided-check"><input type="checkbox" checked={p.guardianConsent} onChange={e=>set("guardianConsent",e.target.checked)}/><span>As the parent or legal guardian named above, I permit CourseCompass to store this learner’s private application preparation details.</span></label></fieldset>:null}
      <fieldset><legend>Your permission</legend><label className="guided-check"><input type="checkbox" checked={p.consentToStore} onChange={e=>set("consentToStore",e.target.checked)}/><span>I permit CourseCompass to save these details for my application preparation. I understand that each institution receives information only when I enter and submit it on its own website. I can edit or delete this profile. <Link href="/privacy">Privacy notice</Link>.</span></label></fieldset>
      <div className="guided-actions"><button className="button button-primary" disabled={busy} type="submit">{busy?"Saving…":"Save and continue"}</button><button className="button button-secondary" disabled={busy} type="button" onClick={()=>save(false)}>Save draft</button><Link href="/courses">Continue browsing</Link></div><p role="status">{message}</p><details className="guided-delete"><summary>Delete my application profile</summary><p>This removes the saved personal details. Application preparation records can be removed separately from your tracker.</p><button type="button" className="button button-secondary" disabled={busy} onClick={remove}>Delete private profile</button></details>
    </form>}
  </div></div>;
}
