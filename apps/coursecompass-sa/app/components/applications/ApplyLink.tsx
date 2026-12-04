import Link from "next/link";
import { applicationPath, type TargetType } from "@/lib/applications/model";
export function ApplyLink({type,id,windowId="",children="Apply with guidance",className="button button-primary"}:{type:TargetType;id:string;windowId?:string;children?:React.ReactNode;className?:string}) {
  return <Link className={className} href={applicationPath({type,id,windowId})}>{children}</Link>;
}
