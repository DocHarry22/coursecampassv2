import fs from 'node:fs';
const pilot=JSON.parse(fs.readFileSync(new URL('../lib/catalogue/pilot.json',import.meta.url),'utf8'));
let fail=false;
export function failNextCatalogueRequest(){fail=true;}
globalThis.fetch=async()=>{
 if(fail){fail=false;return Response.json({ok:false,error:{message:'The catalogue is temporarily unavailable.'}},{status:503});}
 return Response.json({ok:true,data:{offerings:pilot,total:pilot.length,page:1,pageSize:12,totalPages:1,nextPage:null}});
};
