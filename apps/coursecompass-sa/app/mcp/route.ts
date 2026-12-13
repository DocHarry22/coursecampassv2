import { libraryOverview, runLibraryMaintenance } from "@/lib/resources/maintenance";
import { canReviewContributions } from "@/lib/resources/contribution-access";
import { getApiUser } from "@/lib/server-auth";
import { fundingAdminAllowed,fundingAdminOverview } from "@/lib/funding/admin";
import { runFundingMonitor } from "@/lib/funding/monitor";
import { can,getEffectiveAdminRole } from "@/lib/server-auth";
import {runAlerts} from "@/lib/alerts/job";
const tools=[
  {name:"alerts_dispatch_batch",description:"Review or process one batch of opted-in in-app updates from approved Site records. Defaults to dry run. Supply the returned next cursor for another batch.",inputSchema:{type:"object",properties:{dryRun:{type:"boolean"},after:{type:"integer",minimum:0}},additionalProperties:false}},
  { name: "library_monitor_overview", description: "Read aggregate resource library health and last check time. Requires global review permission.", inputSchema: { type: "object", properties: {}, additionalProperties: false } },
  { name: "library_monitor_run", description: "Check up to four registered public resource publishers. Purge expired private page copies under the retention rules. Returns aggregate progress only. No review or publication decisions. Requires global review permission.", inputSchema: { type: "object", properties: {}, additionalProperties: false } },
{name:"funding_monitor_overview",description:"Read CourseCompass funding source health, pending discoveries and review records. Requires global funding administration access.",inputSchema:{type:"object",properties:{},additionalProperties:false}},{name:"funding_monitor_run",description:"Check a bounded batch of official funding sources, queue changes/new links for review, and persist deduplicated opt-in in-app alerts. Does not publish or change eligibility. Requires a global editor or reviewer.",inputSchema:{type:"object",properties:{},additionalProperties:false}}];
export async function POST(request:Request){let body;try{body=await request.json();}catch{return Response.json({jsonrpc:"2.0",id:null,error:{code:-32700,message:"Parse error"}},{status:400});}const id=body.id??null;const result=(value:unknown)=>Response.json({jsonrpc:"2.0",id,result:value},{headers:{"Cache-Control":"no-store"}});
 if(body.method==="server/discover")return result({supportedVersions:["2026-07-28"],capabilities:{tools:{}}});
 if(body.method==="initialize")return result({protocolVersion:"2026-07-28",serverInfo:{name:"coursecompass-funding",version:"1.0.0"},capabilities:{tools:{}}});
 if(body.method==="tools/list")return result({tools});
 if(body.method!=="tools/call")return Response.json({jsonrpc:"2.0",id,error:{code:-32601,message:"Method not found"}});
 const user=await getApiUser();if(!fundingAdminAllowed(user)||!user)return result({isError:true,content:[{type:"text",text:"Funding administration access is required."}]});
 if(!tools.some(t=>t.name===body.params?.name))return result({isError:true,content:[{type:"text",text:"Unknown tool."}]});
 if(body.params.name==="alerts_dispatch_batch"){
   const args=body.params.arguments??{};
   if(user.preview||!can(getEffectiveAdminRole(user),"data.verify"))return result({isError:true,content:[{type:"text",text:"Global verification permission required."}]});
   if(typeof args!=="object"||Array.isArray(args)||Object.keys(args).some(k=>!["dryRun","after"].includes(k))||
     ("dryRun" in args&&typeof args.dryRun!=="boolean")||("after" in args&&(!Number.isSafeInteger(args.after)||args.after<0)))
     return result({isError:true,content:[{type:"text",text:"Invalid batch options."}]});
   try{
     const data=await runAlerts({dryRun:args.dryRun!==false,after:args.after??0});
     return result({content:[{type:"text",text:JSON.stringify(data)}]});
   }catch{return result({isError:true,content:[{type:"text",text:"Batch incomplete. Retry the same cursor."}]});}
 }
 if (body.params.name === "library_monitor_run" || body.params.name === "library_monitor_overview") {
   if (!canReviewContributions(user)) return result({isError:true, content:[{type:"text", text:"Global review permission required."}]});
   try {
     const data = body.params.name === "library_monitor_run" ? await runLibraryMaintenance(user.id) : await libraryOverview();
     return result({content:[{type:"text",text:JSON.stringify(data)}]});
   } catch {
     return result({isError:true,content:[{type:"text",text:"Library maintenance incomplete. Check Library operations."}]});
   }
 }
 try{if(body.params.name==="funding_monitor_run"&&!can(getEffectiveAdminRole(user),"content.write")&&!can(getEffectiveAdminRole(user),"data.verify"))throw new Error("Your role cannot run source monitoring.");let data;if(body.params.name==="funding_monitor_run")data=await runFundingMonitor();else{const overview=await fundingAdminOverview();data={counts:{records:overview.records.length,published:overview.records.filter(r=>r.status==="verified").length,pending:overview.records.filter(r=>r.status==="pending_verification").length},sources:overview.sources,discoveries:overview.discoveries,lastRun:overview.lastRun,reviewUrl:"/admin/funding"};}return result({content:[{type:"text",text:JSON.stringify(data)}]});}catch{return result({isError:true,content:[{type:"text",text:"The funding operation failed. Check source health in the funding administration page."}]});}}
