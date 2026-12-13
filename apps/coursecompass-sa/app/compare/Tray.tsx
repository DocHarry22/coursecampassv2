"use client";
import {createContext,useContext,useEffect,useState,type ReactNode} from "react";
import {Columns2,Check,Plus} from "lucide-react";
import {learnerStorage} from "@/lib/access/storage";
import {selectIds,maxChoices,type TrayAccess} from "@/lib/catalogue/comparison";
import {destination} from "@/lib/access/directory";
import {learnerFeatures} from "@/lib/learner-features";
import "./tray.css";

type State={access:TrayAccess; ids:string[]; change:(ids:string[])=>void; ready:boolean; storageFailed:boolean};
const Context=createContext<State|null>(null);
export const useTray=()=>useContext(Context);
export function Tray({access,children}:{access:TrayAccess|null;children:ReactNode}){
  const [ids,setIds]=useState<string[]>([]);
  const [ready,setReady]=useState(false);
  const [storageFailed,fail]=useState(false);
  const key=access?.storageKey;
  useEffect(()=>{
    function restore(){
      if(key)try{
        const value=JSON.parse(learnerStorage(true).getItem(key)??"[]");
        if(Array.isArray(value))setIds([...new Set<string>(value.filter(id=>typeof id==="string"))].slice(0,maxChoices));
      }catch{fail(true);}
      setReady(true);
    }
    restore();
    window.addEventListener("pageshow",restore);
    return ()=>window.removeEventListener("pageshow",restore);
  },[key]);
  function change(next:string[]){
    setIds(next);
    if(key)try{learnerStorage(true).setItem(key,JSON.stringify(next));}catch{fail(true);}
  }
  return <Context.Provider value={access?{access,ids,change,ready,storageFailed}:null}>{children}</Context.Provider>;
}

export function TrayLinks(){
  const tray=useTray();
  if(!tray)return null;
  return <div className="cp-links"><span role="status"><Columns2 size={18} aria-hidden/> {tray.ids.length} of 4 selected</span>
    {tray.access.courses && <a href={destination("course_comparison")}>{learnerFeatures.course_comparison.title}</a>}
    {tray.access.intakes && <a href={destination("intake_comparison")}>{learnerFeatures.intake_comparison.title}</a>}
    {tray.storageFailed && <span>Tab storage is blocked. Pick your courses on the comparison page.</span>}
    {!tray.access.storageKey && <span>Preview selections stay on this page.</span>}
  </div>;
}
export function AddChoice({id,name}:{id:string;name:string}){
  const tray=useTray();
  if(!tray)return null;
  const {ids,change,access}=tray;
  const selected=ids.includes(id),full=!selected&&ids.length===maxChoices;
  if(full)return <a className="cp-add" href={destination(access.courses?"course_comparison":"intake_comparison")}>4 selected · Manage choices</a>;
  return <div className="cp-choice"><button className="cp-add" type="button" disabled={!tray.ready} aria-pressed={selected}
    aria-label={(selected?"Remove from comparison · ":"Add to comparison · ")+name} onClick={()=>change(selectIds(ids,id))}>
    {selected?<Check size={17} aria-hidden/>:<Plus size={17} aria-hidden/>}{selected?"Selected for comparison":"Add to comparison"}</button>
    {selected && <a href={destination(access.courses?"course_comparison":"intake_comparison")}>Compare ({ids.length})</a>}</div>;
}
