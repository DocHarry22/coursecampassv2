import { readDates, urlFor } from "@/lib/deadlines/filters";

export function GET(request:Request) {
  return new Response(null,{status:308,headers:{
    Location:urlFor(readDates(new URL(request.url).searchParams)),
  }});
}
