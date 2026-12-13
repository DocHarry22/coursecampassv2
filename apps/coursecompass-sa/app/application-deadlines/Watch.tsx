"use client";

import { useState } from "react";
import { Bell } from "lucide-react";

export function Watch({filters}:{filters:{fundingId:string;group:string;windowId:string}}) {
  const [state,setState]=useState<"idle"|"busy"|"saved"|"error">("idle");
  const [message,setMessage]=useState("");
  async function optIn() {
    setState("busy");
    setMessage("");
    try {
      const response=await fetch("/api/v1/me/funding-watches",{
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({filters}),
      });
      const result=await response.json();
      if(response.ok || result.error?.code==="WATCH_EXISTS") {
        setMessage(response.ok?"Watch saved.":"Already watching.");
        setState("saved");
        return;
      }
      setMessage(result.error?.message || "Could not save your watch.");
    } catch { setMessage("Connection lost. Check your connection and try again."); }
    setState("error");
  }
  return <div className="dates-watch">
    {state!=="saved" && <button type="button" data-funding={filters.fundingId} data-group={filters.group} data-window={filters.windowId}
      onClick={optIn} disabled={state==="busy"}><Bell size={16} aria-hidden />
      {state==="busy"?"Saving…":state==="error"?"Retry watch":"Watch this route · Free"}</button>}
    <span role="status">{message} {state==="saved" && <a href="/funding/tracker">Manage watches</a>}</span>
  </div>;
}
