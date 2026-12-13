import {z} from "zod";

export const screens=["create","manage","review"] as const;
export type Screen=typeof screens[number];
export const headings={create:"Review a plan together",manage:"Manage my shares",review:"Plans shared with me"};
export const fields={campus:"Campus",intake:"Intake year",purpose:"Plan purpose",sources:"Official course links"};
export type Field=keyof typeof fields;
export const durations={1:"1 hour",24:"24 hours",168:"7 days"};
export const consentVersion="study-review-v1";
export const excluded="Marks, application references, identity and contact details, plan names, private notes, household finances and documents stay private.";
export const limits="Revoking access stops future views. It cannot retrieve a copy someone has already saved.";
export const options=z.object({
  planId:z.string().uuid(),revision:z.number().int().positive(),
  choices:z.array(z.string().min(1).max(150)).min(1).max(4),
  fields:z.array(z.enum(["campus","intake","purpose","sources"])).max(4),
  hours:z.union([z.literal(1),z.literal(24),z.literal(168)])
}).strict();
export type Options=z.infer<typeof options>;
export const reviewCode=z.string().trim().toLowerCase().regex(/^[a-f0-9]{32}$/);
const fingerprint=z.string().regex(/^[a-f0-9]{64}$/);
export const command=z.discriminatedUnion("action",[
  options.extend({action:z.literal("preview"),account:fingerprint}),
  options.extend({action:z.literal("approve"),account:fingerprint,code:reviewCode,proof:fingerprint,consent:z.literal(true)}),
  z.object({action:z.literal("code"),account:fingerprint,consent:z.literal(true)}).strict(),
  z.object({action:z.literal("cancel"),account:fingerprint}).strict(),
  z.object({action:z.literal("revoke"),account:fingerprint,id:z.string().uuid()}).strict(),
]);
const purpose=z.enum(["Preferred route","Backup route","Cost comparison"]);
const publicLink=z.string().url().refine(s=>{
  const u=new URL(s);
  return u.protocol==="https:"&&!u.username&&!u.password&&!u.search&&!u.hash;
});
export const snapshotSchema=z.object({
  purpose:purpose.optional(),
  courses:z.array(z.object({
    course:z.string().min(1),institution:z.string().min(1),campus:z.string().optional(),intake:z.number().int().optional(),
    source:publicLink.optional()
  }).strict()).min(1).max(4)
}).strict();
export type Snapshot=z.infer<typeof snapshotSchema>;
export const example:Snapshot={purpose:"Backup route",courses:[{course:"Water technology",institution:"River College",intake:2027}]};
export type Plan={id:string;revision:number;name:string;choices:{id:string;name:string;available:boolean}[]};
export type Shared={snapshot:Snapshot;expiresAt:string;createdAt:string;codeEnd:string};
export type Owned=Shared&{id:string;state:"Active"|"Revoked"|"Expired"|"Access ended"};
export type Data={account:string;now:string;plans?:Plan[];allowed?:boolean;owned?:Owned[];received?:Shared[];codeExpiry?:string|null};
export type Preview={snapshot:Snapshot;proof:string|null};
export const dateLabel=(iso:string)=>new Intl.DateTimeFormat("en-ZA",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Johannesburg"}).format(new Date(iso))+" SAST";
