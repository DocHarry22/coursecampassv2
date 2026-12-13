import Link from "next/link";
import {MonitorSmartphone} from "lucide-react";
import {PolicyTools} from "../PolicyTools";
import "../../applications/assistant/practice.css";
export const metadata={ alternates: { canonical: "/product/devices" },title:"Devices and application practice",description:"Check fictional practice, limited test tools and manual guidance for real applications."};
export const dynamic="force-dynamic";
const matrix=[
 ["Free web practice","Test only · no installation","Try fictional course and funding applications. Automated form checks cover selected fields and keeping existing answers. No pairing required."],
 ["Mobile web review","Limited test · phone browsers unverified","The CourseCompass practice tab pairs for 10 minutes. Review synthetic values and copy approved answers into a fictional form in that tab only. No browser or app transfer."],
 ["Chrome, Edge and Firefox","Test packages · installation unverified","Automated simulations cover the extension and the fictional CourseCompass page. A pairing confirms the session only. Preview the fields in the extension and approve each transfer. Check the result on the form."],
 ["Offline Android app","Practice build · physical device unverified","The separate Android 0.3.0 prototype is limited to its own fictional screen. Earlier Android 9 and 15 framework simulations are recorded. No emulator or phone result establishes browser integration."],
 ["Safari, iPhone and iPad","Unverified","There is conversion source only. No signed Safari extension or tested iOS pairing is available."],
 ["Real institutions and funders","Guided only","No provider is approved for automatic field transfer. Prepare your details here. Sign in, enter information and submit yourself on the official website."]
];
export default function Devices(){
 return <div className="cc-lab">
   <header><strong><MonitorSmartphone aria-hidden/>Application help · 13 December 2026</strong>
    <h1>Check supported devices</h1><p>Practise with fictional details or prepare a real application manually. You always control what happens next.</p></header>
   <nav aria-label="Practise without pairing"><Link href="/applications/simulation?kind=course">Practise a course form</Link><Link href="/applications/simulation?kind=funding">Practise a funding form</Link><Link href="/product?q=assistance">View plan access</Link></nav>
   <section><h2>What has been tested</h2>{matrix.map(([name,status,note])=><article key={name}><h3>{name}</h3><strong>{status}</strong><p>{note}</p></article>)}</section>
   <section><h2>Continue manually</h2><p>If your browser is unsupported, a transfer is interrupted or the form changes, open free practice and choose Continue manually. For real applications, select a course or funding opportunity and follow its official guidance. Never give a helper a password or verification code.</p>
     <nav aria-label="Real application guidance"><Link href="/courses">Browse courses</Link><Link href="/bursaries">Find funding</Link><Link href="/applications/assistant?view=pair">Cancel or revoke a session</Link></nav></section>
   <section><h2>Test extension packages</h2><p>Version 0.3.0 · Fictional forms only. Replace older test packages before pairing. Use a separate test browser profile and open the extension from the CourseCompass practice page. Approve only your own session. Check the ID in the popup. Each field approval works once for up to five minutes, within a ten-minute pairing.</p>
     <nav aria-label="Test packages"><a download href="/companion/coursecompass-companion.zip">Chrome or Edge ZIP</a><a download href="/companion/coursecompass-companion-firefox.zip">Firefox ZIP</a></nav></section>
   <PolicyTools only={["practice_application","paired_application_companion","mobile_application_companion","portal_assisted_fill"]}/>
 </div>;
}
