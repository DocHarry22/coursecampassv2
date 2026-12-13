import {PolicyTools} from "../PolicyTools";
import type { Metadata } from "next";
import { MarketingPage } from "@/app/components/public/MarketingPage";
import { catalogueAccess } from "@/lib/access/catalogue";
import { toolAction } from "@/lib/access/tool-actions";

export const metadata: Metadata = { alternates: { canonical: "/product/application-tracker" },
  title: "Application tracker",
  description: "Keep a private record of course applications and update your progress manually.",
};

export default async function ApplicationTrackerPage() {
  const access = await catalogueAccess();
  const { action, href } = toolAction(access, "manual_application_tracker");
  const signIn = action === "signin";
  const primary = href && !(access.simulation && signIn)
    ? { label: "Track applications free", href }
    : { label: "All tools", href: "/product" };
  return <MarketingPage toolGuide eyebrow="APPLICATION TRACKER" title="Keep track of your applications."
    description="Sign in for Free manual tasks. Complete your private profile for dashboard tracking, then update your progress after each step."
    primary={primary} secondary={{ label: "Plan deadlines with Pro", href: toolAction(access,"personal_deadline_calendar").action==="open"?"/calendar":"/product?goal=apply&q=calendar" }}
    features={[
      { title: "Practise an application", text: "Test only. Try a fictional form for free without signing in, pairing or installing anything.", href: "/applications/simulation?kind=course" },
      { title: "Check supported devices", text: "See what has been tested on the web and on mobile. CourseCompass leaves real provider forms for you to complete manually.", href: "/product/devices" },
      { title: "Track applications free", text: "Sign in to add private manual tasks, set due dates and mark them complete. These remain available after a downgrade.", href: "/calendar?view=tasks" },
      { title: "Plan deadlines with Pro", text: "Use the calendar or agenda to review separate course, funding and residence dates. Save a date to see changes next time.", href: "/product?goal=apply&q=calendar" },
      { title: "Check documents", text: "Open the provider evidence and tick off items for each supported intake. Check conditional items separately." },
      { title: "Set follow-ups", text: "Review your application timeline and set priorities, next actions and follow-up dates." },
      { title: "Download dates", text: "Select verified events for a one-off ICS file. Download again after a change. Private tasks and notes stay out." },
      { title: "Check readiness", text: "Review your saved checklists, confirm missing details and rebuild outdated packs. Compatible blank PDF fields are filled on this device only. You submit yourself.", href: "/applications/assistant?view=readiness" },
      { title: "Manage alerts", text: "Keep Free funding watches or preview saved searches, shortlist changes, reminders and a digest. Pro delivery is planned. In-app only.", href: "/alerts" },
      { title: "Record progress", text: "Add a course to your tracker and record changes in status." },
      { title: "Check dates", text: "Filter free public dates by intake, provider or category.", href: "/application-deadlines" },
      { title: "Track funding", text: "Track funding manually. You can also opt in to Free in-app watches on supported listings.", href: "/funding/tracker" },
    ]}
    note="You submit each application yourself through the institution or sponsor’s official channel."><PolicyTools only={["official_deadlines","official_apply","funding_watch","shortlist_change_monitor","personalised_reminders","saved_search_updates","change_digest","source_corrections","manual_application_tracker","private_application_profile","guided_application","practice_application","provider_document_checklists","application_timeline","calendar_export","personal_deadline_calendar","application_readiness_check","comparison_pack","reusable_preparation_packs","editable_pdf_drafts","paired_application_companion","mobile_application_companion","portal_assisted_fill"]}/></MarketingPage>;
}
