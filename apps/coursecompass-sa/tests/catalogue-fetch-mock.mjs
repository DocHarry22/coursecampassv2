import {studyRoutes} from "../lib/catalogue/study-routes.ts";
import fs from 'node:fs';
const offerings=['pilot','gauteng-engineering'].flatMap(name=>JSON.parse(fs.readFileSync(new URL(`../lib/catalogue/${name}.json`,import.meta.url),'utf8'))).concat(studyRoutes).sort((a,b)=>a.name.localeCompare(b.name));
let fail=false;
export function failNextCatalogueRequest(){fail=true;}
globalThis.fetch=async(input)=>{
 if(fail){fail=false;return Response.json({ok:false,error:{message:'The catalogue is temporarily unavailable.'}},{status:503});}
 const params=new URL(input,'https://fixture.test').searchParams;
 const rows=offerings.filter(row=>!params.get('institution')||row.institutionId===params.get('institution'));
 const size=Number(params.get('pageSize')||100);const totalPages=Math.max(1,Math.ceil(rows.length/size));const page=Math.min(Number(params.get('page')||1),totalPages);
 return Response.json({ok:true,data:{offerings:rows.slice((page-1)*size,page*size),total:rows.length,page,pageSize:size,totalPages,nextPage:page<totalPages?page+1:null}});
};
