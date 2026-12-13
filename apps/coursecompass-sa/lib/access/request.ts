import {cache} from "react";
import {headers} from "next/headers";
import {readPreview} from "./preview";
import {currentPolicy} from "./revisions";
import {registry} from "./policy";

// React caches only within the current render. Route handlers resolve once per operation.
export const requestPolicy=cache(async()=>{
  try {
    const preview=await readPreview(await headers());
    if(preview && preview!=="expired" && preview.policy) return {policy:preview.policy};
    return {policy:await currentPolicy()};
  }catch{
    console.warn("Plan catalogue unavailable");
    return {policy:registry,degraded:true};
  }
});

