import { z } from "zod";
export const CONSENT_VERSION="assisted-2026-12-13-v2";
export const choiceSchema=z.object({code:z.string().trim().min(1).max(100),title:z.string().trim().min(1).max(240),campus:z.string().trim().min(1).max(120),intake:z.string().trim().min(1).max(40)}).strict();
export const answerSchema=z.object({householdDefinition:z.string().trim().max(500).default(""),incomePeriod:z.enum(["", "monthly", "annual"]).default(""),incomeBasis:z.enum(["", "gross", "net"]).default(""),incomeAmount:z.string().regex(/^(?:|\d{1,10}(?:\.\d{1,2})?)$/).default(""),incomeConfirmed:z.boolean().default(false),residencePreference:z.enum(["", "yes", "no", "undecided"]).default("")}).strict();
export const fillKeys=["givenNames","surname","contactEmail","mobile","addressLine","city","postalCode","schoolName","schoolYear","programmeCode","campus","intake","householdIncome"] as const;
export type FillKey=typeof fillKeys[number];
export const fieldLabels:Record<FillKey,string>={givenNames:"Legal given names",surname:"Surname",contactEmail:"Personal email",mobile:"Mobile number",addressLine:"Street address",city:"Town or city",postalCode:"Postal code",schoolName:"School name",schoolYear:"School completion year",programmeCode:"Programme code",campus:"Campus",intake:"Intake",householdIncome:"Household income (rand)"};
export type Snapshot={profile:Record<string,unknown>;profileVersion:string;academic:unknown;choices:z.infer<typeof choiceSchema>[];answers:z.infer<typeof answerSchema>;choiceConfirmed:boolean;resultConfirmed:boolean};
export function availableValues(s:Snapshot):Partial<Record<FillKey,string>> {
 const out:Partial<Record<FillKey,string>>={};
 for(const k of fillKeys.slice(0,9))if(typeof s.profile[k]==="string"&&s.profile[k])out[k]=s.profile[k] as string;
 if(s.choiceConfirmed&&s.choices.length===1){out.programmeCode=s.choices[0].code;out.campus=s.choices[0].campus;out.intake=s.choices[0].intake;}
 if(s.answers.incomeConfirmed&&s.answers.householdDefinition&&s.answers.incomePeriod&&s.answers.incomeBasis&&s.answers.incomeAmount)out.householdIncome=s.answers.incomeAmount;
 return out;
}
export function simulationAdapter(origin:string,kind:"course"|"funding"){
 return {id:`simulation-${kind}-v1`,version:1,policy:"simulation_only",recipient:`Kalahari Demonstration ${kind==="course"?"Institute":"Bursary"} (fictional)`,url:`${origin}/applications/simulation?kind=${kind}`,fingerprint:`cc-simulation-${kind}-v1`,fields:(kind==="course"?fillKeys.filter(k=>k!=="householdIncome"):fillKeys.filter(k=>!["programmeCode","campus","intake"].includes(k))).map(key=>({key,selector:`[data-cc-field="${key}"]`,label:fieldLabels[key]}))};
}
export function safeContext(url:string,expected:string){try{const a=new URL(url),b=new URL(expected);return !a.username&&!a.password&&a.origin===b.origin&&a.pathname===b.pathname&&a.search===b.search&&!a.hash;}catch{return false;}}

export const PAIR_MS=10*60_000;
export const GRANT_MS=5*60_000;
export const mobilePath="/applications/assistant?view=mobile";
export const browserPath="/applications/assistant?view=pair";
export const isMobileSession=(hash:string)=>hash.startsWith("mobile:");
export function practiceTarget(origin:string,kind:"course"|"funding",mobile:boolean){
 const adapter=simulationAdapter(origin,kind);
 return mobile?{...adapter,id:"mobile-"+adapter.id,url:origin+mobilePath,fingerprint:"mobile-"+adapter.fingerprint}:adapter;
}
export const deviceExpiry=(created:string)=>new Date(Date.parse(created)+PAIR_MS).toISOString();
