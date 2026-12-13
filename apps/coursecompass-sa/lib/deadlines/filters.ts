import { categories, dates, day, states, type Listing } from "./model";
export const path="/application-deadlines";
export function readDates(q:URLSearchParams) {
  const v=(key:string)=>q.get(key)?.trim() || "";
  const category=Object.hasOwn(categories,v("category"))?v("category"):"";
  const state=Object.hasOwn(states,v("state"))?v("state"):"";
  const provider=/^[\p{L}\p{N} &'’.,()/–-]{1,160}$/u.test(v("provider"))?v("provider"):"";
  const intake=/^20\d\d$/.test(v("intake"))?v("intake"):"";
  const from=day.safeParse(v("from")).success?v("from"):"";
  const to=day.safeParse(v("to")).success?v("to"):"";
  const page=/^[1-9]\d{0,3}$/.test(v("page"))?v("page"):"";
  return {category,provider,intake,state,from,to,page};
}
export type Filters=ReturnType<typeof readDates>;
export function urlFor(filters:Partial<Filters>) {
  const p=new URLSearchParams();
  for (const [k,v] of Object.entries(filters)) if(v) p.set(k,v);
  return path+(p.size?"?"+p:"");
}
export function filterDates(list:Listing[], f:Filters) {
  return list.filter(r=>(!f.category||f.category===r.category) && (!f.intake||String(r.intake)===f.intake)
    && (!f.provider||f.provider===r.provider) && (!f.state||f.state===r.state)
    && ((!f.from&&!f.to) || (r.state!=="conflicting" && (!r.review || r.state==="closed")
      && dates(r).some(d=>(!f.from||d>=f.from)&&(!f.to||d<=f.to)))));
}
