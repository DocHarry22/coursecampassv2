import { redirect } from "next/navigation";
import { buildCoursesUrl,parseCourseSearchParams } from "@/lib/courses/course-service";
export default async function ProgrammesPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  const params = new URLSearchParams();
  for (const [key,value] of Object.entries(await searchParams)) if(typeof value==="string") params.set(key,value);
  redirect(buildCoursesUrl(parseCourseSearchParams(params)));
}
