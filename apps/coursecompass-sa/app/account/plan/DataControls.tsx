"use client";
import {useState} from "react";

export function DataControls(){
  const [busy,setBusy]=useState(false),[message,setMessage]=useState("");
  return <section id="privacy">
    <h2>Account and privacy</h2>
    <div className="pa-tools">
      <a className="pa-link" href="/sharing/manage">Manage or revoke my shares</a>
      <a className="pa-link" href="/sharing/review">Plans shared with me</a>
      <a href="/api/v1/me/export" className="pa-link">Export my data</a>
      <a href="/application-profile" className="pa-link">Manage consent</a>
      <a href="/applications/assistant?view=pair" className="pa-link">Review or revoke helpers</a>
    </div>
    <p>You can revoke access even after a plan change. Closing your account ends incoming and outgoing access. Copies already saved by someone else cannot be recalled.</p>
    <details className="pa-line">
      <summary>Delete my CourseCompass account</summary>
      <p>This permanently removes your CourseCompass account, saved choices, applications and plan history. Published contributions may remain without your account details. Export your data first.</p>
      <form onSubmit={async e=>{
        e.preventDefault();
        const confirm=new FormData(e.currentTarget).get("confirm");
        if(confirm!=="DELETE MY ACCOUNT" || busy)return;
        setBusy(true);
        try{
          const response=await fetch("/api/v1/me",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({confirm})});
          if(!response.ok)throw Error();
          location.replace("/signout-with-chatgpt?return_to=%2F");
        }catch{setMessage("Deletion could not be confirmed. Check your account before trying again.");setBusy(false);}
      }}>
        <label>Type DELETE MY ACCOUNT to confirm <input required name="confirm" autoComplete="off" pattern="DELETE MY ACCOUNT"/></label>
        <button type="submit" disabled={busy} className="pa-action">Permanently delete account</button>
      </form>
      <p role="status">{message}</p>
    </details>
  </section>;
}
