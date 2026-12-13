import {z} from "zod";
import {canonicalSubjectId,getSubjectDefinition} from "@/lib/coursecompass";
import {MAX_PROFILE_SUBJECTS} from "@/lib/academic-profile-subjects";
import type {Marks} from "@/lib/catalogue/comparison";

export const MAX_PLANS=20;
export const planKinds=["preferred","backup","lower-cost"] as const;
export type PlanKind=typeof planKinds[number];
export type PlanChoice={id:string;name:string;institutionName:string;campus:string;intakeYear:number;available:boolean};
export type Plan={id:string;name:string;kind:PlanKind;revision:number;baseline:Marks|null;scenario:Marks|null;
  choices:PlanChoice[];createdAt:string;updatedAt:string};
export type StoredPlan=Omit<Plan,"choices"> & {choices:Omit<PlanChoice,"available">[]};
export const planName=z.string().trim().min(1).max(80).refine(value=>!/[\u0000-\u001f\u007f]/.test(value),"Use a name without control characters.");
const subject=z.object({subjectId:z.string().trim().min(1).max(100),mark:z.number().int().min(0).max(100),
  subjectName:z.string().trim().max(100).optional()}).strict();
export const marksSchema=z.object({
  subjects:z.array(subject).min(1).max(MAX_PROFILE_SUBJECTS),
  qualificationSystem:z.enum(["","NSC","IEB","Other"]).optional(),
  bachelorsEntry:z.boolean().optional(),
}).strict().superRefine((marks,ctx)=>{
  const ids=marks.subjects.map(s=>canonicalSubjectId(s.subjectId));
  if(new Set(ids).size!==ids.length)ctx.addIssue({code:"custom",message:"Choose each subject once.",path:["subjects"]});
  if(marks.subjects.some(s=>!getSubjectDefinition(s.subjectId)))ctx.addIssue({code:"custom",message:"Choose a recognised subject.",path:["subjects"]});
  if(ids.filter(id=>["mathematics","technical-mathematics","mathematical-literacy"].includes(id)).length>1)
    ctx.addIssue({code:"custom",message:"Choose only one Mathematics subject.",path:["subjects"]});
  const languageNames=marks.subjects.filter(s=>["home-language","first-additional-language"].includes(canonicalSubjectId(s.subjectId)))
    .map(s=>(s.subjectName??"").toLowerCase().replace(/ (home|first additional) language$/,"").trim())
    .filter(name=>name&&!/^(other|home language|first additional language)$/.test(name));
  if(new Set(languageNames).size!==languageNames.length)
    ctx.addIssue({code:"custom",message:"Choose different home and additional languages.",path:["subjects"]});
}).transform(marks=>({...marks,subjects:marks.subjects.map(s=>({...s,subjectId:canonicalSubjectId(s.subjectId)}))}));
export const planInput=z.object({name:planName,kind:z.enum(planKinds),
  offeringIds:z.array(z.string().trim().min(1).max(150)).min(1).max(4).refine(ids=>new Set(ids).size===ids.length,"Choose different intakes."),
  baseline:marksSchema.nullable().optional(),scenario:marksSchema.nullable().optional(),
}).strict();
export const planIdentity=z.object({id:z.string().uuid(),expectedRevision:z.number().int().min(1).max(Number.MAX_SAFE_INTEGER)}).strict();
export const updatePlanInput=planInput.extend(planIdentity.shape).strict();
export const renamePlanInput=planIdentity.extend({name:planName}).strict();
export const duplicatePlanInput=z.object({duplicateId:z.string().uuid(),expectedRevision:z.number().int().min(1).max(Number.MAX_SAFE_INTEGER),name:planName}).strict();
export const removePlanInput=planIdentity.extend({confirm:z.literal("REMOVE PLAN")}).strict();
