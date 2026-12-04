import { Suspense } from "react";
import { Simulation } from "./Simulation";
export const metadata={title:"Fictional application practice",robots:{index:false,follow:false}};
export default function Page(){return <Suspense fallback={<p>Loading practice…</p>}><Simulation/></Suspense>;}
