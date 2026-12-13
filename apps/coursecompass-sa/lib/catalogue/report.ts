import {blank,budget,newAward,range,annual,categories,type Course} from "../funding/budget";
import {officialHttps} from "../applications/model";
export type Entry=Course&{refs:{title:string;url:string;checkedOn:string;kind:string}[]};
export type Input={tuition:string;other:string;aid:string};
export const empty:Input={tuition:"",other:"",aid:""};
export const fieldNames={campus:"Campus",fees:"Fee assumptions and total",support:"Confirmed tuition aid",gap:"Funding gap",sources:"Official references"};
export type Field=keyof typeof fieldNames;
export const defaults=Object.keys(fieldNames) as Field[];
export type Selection={entry:Entry;input:Input};
type Line={label:string;text:string;href?:string};
const valid=(s:string)=>!s||annual({amount:s,monthly:false,months:""})!==null;
export function project(rows:Selection[],fields:Field[],date:string){
  if(rows.length<2||rows.length>4||new Set(rows.map(r=>r.entry.id)).size!==rows.length)throw Error("Choose two to four different programmes.");
  if(!fields.length)throw Error("Choose at least one field for your report.");
  const cards=rows.map(({entry:c,input:i})=>{
    if(![i.tuition,i.other,i.aid].every(valid))throw Error("Use non-negative rand amounts with up to nine digits and two decimal places.");
    const o=blank(c.id);
    for(const k of categories)o.charges[k].amount="0";
    o.charges.tuition.amount=i.tuition;
    o.charges.living.amount=i.other;
    if(i.aid)o.awards.push({...newAward(),amount:i.aid,name:"Confirmed tuition support",state:"confirmed",verified:true});
    const {low,high,fee}=budget(o,c.intakeYear,[c],[]);
    const known=!!i.tuition||!!fee;
    const cost=known&&i.other?range(low.costCents,high.costCents):"Incomplete";
    const lines:Line[]=[];
    const add=(k:Field,label:string,text:string)=>{if(fields.includes(k))lines.push({label,text});};
    const format=(v:string)=>{const n=annual({amount:v,monthly:false,months:""});return n===null?"Unknown":range(n,n);};
    add("campus","Campus",c.campus);
    add("fees","Tuition",i.tuition?format(i.tuition)+" · your estimate":fee?range(fee.minCents,fee.maxCents)+" · "+fee.origin+" · checked "+(c.checked??"date unknown"):"Unknown");
    add("fees","Other annual costs",i.other?format(i.other)+" · your estimate":"Unknown");
    add("fees","Annual total",cost);
    add("support","Confirmed tuition aid",i.aid?format(i.aid)+" · entered by you":"Unknown");
    add("gap","Annual funding gap",cost!=="Incomplete"&&i.aid?range(low.shortfallCents,high.shortfallCents):"Incomplete");
    if(fields.includes("sources")){
      for(const s of c.refs){
        const href=officialHttps(s.url);
        if(href)lines.push({label:"Official "+s.kind+" · "+s.checkedOn,text:s.title,href});
      }
      if(!lines.some(l=>l.href))lines.push({label:"References",text:"Confirm with the provider."});
    }
    return {title:c.name,subtitle:c.institutionName+" · "+c.intakeYear,lines};
  });
  return {date,cards};
}
export type Draft=ReturnType<typeof project>;
export const caveat="Planning estimates in rand per study year. Tuition aid is capped at tuition. Unknown amounts stay incomplete. Confirm terms and fees with each provider.";
const escape=(s:string)=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
export function renderReport(d:Draft){
  const cards=d.cards.map(c=>"<article><h2>"+escape(c.title)+"</h2><p>"+escape(c.subtitle)+"</p><dl>"+c.lines.map(l=>{
    const url=l.href&&officialHttps(l.href);
    const text=escape(l.text);
    return "<dt>"+escape(l.label)+"</dt><dd>"+(url?'<a rel="noreferrer" href="'+escape(url)+'">'+text+'</a><small>'+escape(url)+'</small>':text)+"</dd>";
  }).join("")+"</dl></article>").join("");
  return '<!doctype html><html lang="en-ZA"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>CourseCompass · Draft comparison</title><style>body{max-width:58rem;margin:2rem auto;padding:0 5%;font:1rem/1.5 system-ui;color:#153359;overflow-wrap:anywhere}h1{line-height:1.1}header{border-bottom:4px solid #13766f}article{border-bottom:1px solid #a7bfd7}h2,dd{margin:1rem 0 .4rem}dt{font-weight:700}dd{margin:0 0 .6rem}small{display:block}a{color:#1054a0}@media print{article{break-inside:avoid}body{font-size:10pt;margin:0;padding:0}h2,dt{break-after:avoid}}</style><body><header><b>COURSECOMPASS SA · DRAFT</b><h1>Programme comparison</h1><p>As of '+escape(d.date)+' · South Africa</p><p>'+caveat+'</p></header>'+cards+'</body></html>';
}
