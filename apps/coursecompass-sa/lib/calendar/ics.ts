import type {Deadline} from "./model";

// RFC 5545 §§3.1, 3.3.11, 3.6.1. Fold at UTF-8 character boundaries.
function fold(line:string){
  const encoder=new TextEncoder();
  let bytes=0,result="";
  for(const c of line){
    const n=encoder.encode(c).length;
    if(bytes+n>75){result+="\r\n ";bytes=1;}
    result+=c;bytes+=n;
  }
  return result;
}
const escapeText=(s:string)=>s.replace(/\\/g,"\\\\").replace(/\r\n?|\n/g,"\\n").replace(/[,;]/g,"\\$&");
const utc=(date:Date)=>date.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z$/,"Z");
const compact=(date:string)=>date.replaceAll("-","");
export async function digest(value:string){
  const data=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));
  return Array.from(new Uint8Array(data),x=>x.toString(16).padStart(2,"0")).join("");
}
// Only canonical public events are accepted here. Never serialise the request or a saved plan.
export async function calendarFile(events:Deadline[],now:Date){
  const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//CourseCompass SA//Application dates//EN","CALSCALE:GREGORIAN"];
  for(const e of new Map(events.map(e=>[e.key,e])).values()){
    lines.push("BEGIN:VEVENT","UID:"+await digest("event:"+e.key)+"@coursecompass.sa","DTSTAMP:"+utc(now));
    if(e.at)lines.push("DTSTART:"+utc(new Date(e.at)));
    else{
      const end=new Date(e.date+"T00:00:00Z");end.setUTCDate(end.getUTCDate()+1);
      lines.push("DTSTART;VALUE=DATE:"+compact(e.date),"DTEND;VALUE=DATE:"+compact(end.toISOString().slice(0,10)));
    }
    lines.push("SUMMARY:"+escapeText(e.boundary+" · "+e.title+" · "+e.provider+" · "+e.intake),
      "DESCRIPTION:"+escapeText(e.category+" · "+e.applicant+" · "+(e.at?"Timed deadline":"Time not stated")+" · Source checked "+e.checked),
      "TRANSP:TRANSPARENT","END:VEVENT");
  }
  return [...lines,"END:VCALENDAR"].map(fold).join("\r\n")+"\r\n";
}
