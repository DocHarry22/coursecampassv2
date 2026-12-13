import Link from "next/link";
import { applicationPath, type TargetType } from "@/lib/applications/model";
export function ApplyLink({type,id,windowId="",children="Apply with guidance",className="button button-primary",nativeNavigation=false}:{type:TargetType;id:string;windowId?:string;children?:React.ReactNode;className?:string;nativeNavigation?:boolean}) {
  if(nativeNavigation) return <a target="_top" className={className} href={applicationPath({type,id,windowId}).replace("/apply?", "/api/v1/applications/open?")}>{children}</a>;
  return <Link className={className} href={applicationPath({type,id,windowId})}>{children}</Link>;
}
