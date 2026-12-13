import {assessFunding,calculateFundingGap,label,type FundingView} from "./model";
import type {CatalogueOffering} from "../catalogue/model";

export const features={
  budget:"funding_gap_estimate", costs:"total_cost_comparison",
  funding:"funding_comparison", residence:"residence_comparison",
} as const;
export type View=keyof typeof features;
export const views=Object.keys(features) as View[];
export const housing=["accommodation","deposit","meals","transport"] as const;
export const study=["tuition","registration","books","device","historical_debt","living"] as const;
export const categories=[...study,...housing];
export type Category=typeof categories[number];
export const chargeNames:Record<Category,string>={
  tuition:"Tuition",registration:"Registration",books:"Books",device:"Device",historical_debt:"Prior debt",
  living:"Other living costs",accommodation:"Rent",deposit:"Deposit",meals:"Meals",transport:"Transport"
};
export type Course=Pick<CatalogueOffering,"id"|"programmeId"|"institutionId"|"name"|"institutionName"|"campus"|"studyField"|"intakeYear"|"fees">&{checked:string|null};
type Charge={amount:string;months:string;monthly:boolean;included:boolean};
export type Award={
  fund:string;name:string;component:Category;amount:string;monthly:boolean;months:string;
  state:"pending"|"confirmed"|"loan";overlap:"unknown"|"exclusive"|"permitted";verified:boolean;
};
export type Option={
  course:string;residence:string;eligible:string;place:string;accredited:string;
  charges:Record<Category,Charge>;awards:Award[];
};
export const newAward=(fund=""):Award=>({fund,name:"",component:"tuition",amount:"",monthly:false,months:"",
  state:"pending",overlap:"unknown",verified:false});
export function blank(course="",fund=""):Option{
  return {course,residence:"",eligible:"unknown",place:"unknown",accredited:"unknown",
    charges:Object.fromEntries(categories.map(k=>[k,{amount:"",months:"",monthly:false,included:false}])) as Option["charges"],
    awards:fund?[newAward(fund)]:[]};
}
export function example(){
  const o=blank();
  for(const key of categories)o.charges[key].amount="0";
  o.charges.tuition.amount="60000";
  o.residence="Example House";
  o.eligible="yes";o.accredited="yes";
  Object.assign(o.charges.accommodation,{amount:"3000",monthly:true,months:"10"});
  o.awards.push({...newAward(),name:"Example tuition award",amount:"40000",state:"confirmed",verified:true});
  return o;
}

// Funding and residence comparisons share the first option's underlying study charges.
export function alternative(view:View,base:Option,other:Option):Option{
  if(view==="funding")return {...base,awards:other.awards};
  if(view==="residence")return {...base,residence:other.residence,eligible:other.eligible,place:other.place,
    accredited:other.accredited,charges:{...base.charges,...Object.fromEntries(housing.map(k=>[k,other.charges[k]]))}};
  return other;
}
export function annual(line:Pick<Charge,"amount"|"months"|"monthly">){
  const amount=line.amount.trim().replace(",",".");
  if(!/^\d{1,9}(\.\d{1,2})?$/.test(amount))return null;
  if(line.monthly&&!/^([1-9]|1[0-2])$/.test(line.months))return null;
  return Math.round(Number(amount)*100)*(line.monthly?Number(line.months):1);
}
export function tuition(course:Course|undefined,year:number){
  if(!course||course.intakeYear!==year)return null;
  const f=course.fees;
  if(f.year===year){
    if(f.publishedRange)return {...f.publishedRange,origin:"Published range"};
    if(f.publishedEstimateCents!==null)return {minCents:f.publishedEstimateCents,maxCents:f.publishedEstimateCents,origin:"Published estimate"};
  }
  return f.scenario?.year===year?{...f.scenario,origin:"Estimated"}:null;
}
const sourceId=(a:Award)=>a.fund||"letter-"+a.name.trim().toLowerCase().replace(/\s+/g," ");
export function budget(o:Option,year:number,courses:Course[],funds:FundingView[]){
  const course=courses.find(c=>c.id===o.course&&c.intakeYear===year);
  const fee=tuition(course,year);
  const lows:Record<string,number>={},highs:Record<string,number>={};
  const unknown:Category[]=[],skipped:Category[]=[];
  for(const k of categories){
    const line=o.charges[k];
    if(line.included&&(k==="registration"||k==="deposit"||k==="meals")){
      skipped.push(k);continue;
    }
    if(k==="tuition"&&!line.amount&&fee){
      lows[k]=fee.minCents;highs[k]=fee.maxCents;continue;
    }
    const value=annual(line);
    if(value===null){unknown.push(k);continue;}
    lows[k]=highs[k]=value;
  }
  const caps:Record<string,number>={};
  const allocations:{sharedCapId:string;component:string;amountCents:number;state:string}[]=[];
  const confirmed=o.awards.filter(a=>a.state==="confirmed"&&funds.find(f=>f.id===a.fund)?.fundingType!=="student_loan");
  const combined=new Set(confirmed.map(sourceId)).size>1;
  const unsafe=combined&&confirmed.some(a=>{
    const f=funds.find(f=>f.id===a.fund);
    return a.overlap!=="permitted" || f?.id==="cc-funding-assmang-brmo" || f?.id==="cc-funding-wits-wraf"
      || (f?.rules.governmentFundingExcluded&&confirmed.some(b=>b.fund!==a.fund&&
        (!b.fund||funds.find(x=>x.id===b.fund)?.origin==="external_public")));
  });
  const duplicate=new Set<string>();
  const rows=o.awards.map(a=>{
    const f=funds.find(x=>x.id===a.fund),id=sourceId(a),component=a.component;
    const state=f?.fundingType==="student_loan"?"loan":a.state;
    const amount=annual(a);
    const fit=f?assessFunding(f,{institutionId:course?.institutionId,programmeId:course?.programmeId,fieldId:course?.studyField}):null;
    const reasons:string[]=[];
    if(amount===null)reasons.push("Enter a valid amount and period.");
    if(a.fund&&!f)reasons.push("Provider details unavailable.");
    if(!a.fund&&!a.name.trim())reasons.push("Name the award.");
    if(f){
      if(f.fundingYear!==year)reasons.push("Funding year differs or is unknown.");
      if(f.coverage[component]!=="conditional")reasons.push("Coverage excluded or unconfirmed.");
      if(f.reviewDue||f.sourceChanged||f.publicationLevel!=="limited")reasons.push("Terms need review.");
      if(!course&&(f.institutionIds.length||f.approvedProgrammeIds))reasons.push("Select an eligible course first.");
      if(fit)reasons.push(...fit.gaps);
      if(f.rules.teachingOnly&&course&&course.studyField!=="education")reasons.push("Teaching qualifications only.");
      for(const l of f.limits){
        if(l.year!==year){reasons.push("Cap year differs or needs confirmation.");continue;}
        const key=l.kind.endsWith("_subcap")?id+":"+l.kind.slice(0,-7):id;
        if(key===id&&!["combined_maximum","overall_cap"].includes(l.kind)){reasons.push("Limit needs review.");continue;}
        caps[key]=Math.min(caps[key]??Number.MAX_SAFE_INTEGER,l.amountCents);
      }
    }
    if(state==="confirmed"){
      if(!a.verified)reasons.push("Confirm the letter terms for this option.");
      if(unsafe)reasons.push("Incompatible awards or missing co-funding terms. Compare separately.");
      if(["accommodation","deposit"].includes(component)&&(o.eligible!=="yes"||o.accredited!=="yes"||o.place!=="yes"))
        reasons.push("Confirm residence eligibility, recognition and placement before counting support.");
      if(!(component in lows))reasons.push("Cost is unknown or included elsewhere.");
      const key=id+":"+component;
      if(duplicate.has(key))reasons.push("Duplicate allocation excluded. Enter a single total per award and category.");
      if(!reasons.length&&amount!==null){
        duplicate.add(key);
        caps[id]??=Number.MAX_SAFE_INTEGER;
        allocations.push({sharedCapId:id,component,amountCents:amount,state});
      }
    }
    return {state,amount,reasons,fit,provider:f?.name};
  });
  const low=calculateFundingGap(lows,allocations,caps),high=calculateFundingGap(highs,allocations,caps);
  return {low,high,rows,unknown,skipped,course,fee,complete:unknown.length===0&&
    !rows.some(r=>r.state==="confirmed"&&r.reasons.length>0),unsafe};
}
export const money=(cents:number)=>(cents<0?"−R":"R")+(Math.abs(cents)/100).toLocaleString("en-US",{minimumFractionDigits:cents%100?2:0,maximumFractionDigits:2});
export const range=(a:number,b:number)=>a===b?money(a):money(a)+" – "+money(b);
export const capLabel=(l:FundingView["limits"][number])=>label(l.kind)+" · "+money(l.amountCents)+" · "+(l.year??"year unconfirmed");
