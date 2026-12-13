// Editorial inputs. Keep the exact provider URLs and leading zeroes in codes.
// A new intake needs new evidence, IDs and a separate immutable release marker.
import { offeringKeys, offeringSchema } from "./model";

export const STUDY_RELEASE = "study-routes-2027-v1";
const reviewedOn = "2026-12-12";
const table = "https://drupalwebprod-files.up.ac.za/Public/2026-03/UP_DESA_Application%20requirements%20tables_2027_web.pdf?VersionId=vw30gCBk2BMAXzOhFSBflmkFOHOMFOoa";
const campuses = "https://www.up.ac.za/media/shared/565/2026/up_infoguide-2026_v5-c.zp275925.pdf#page=6";
const ncr = "https://ncrtvet.com/";
const base = {catalogueVersion: 1, seedRelease: STUDY_RELEASE, reviewedOn, intakeYear: 2027, historicalIdentifiers: []};
const source = (kind:string, title:string, url:string, section:string, year=2027) =>
  ({kind, title, url, section, year, checkedOn:reviewedOn, accessMethod:"direct"});
const fees = (url:string) => ({
  year:2027, publishedEstimateCents:null, scenario:null, quoteUrl:url, sourceUrl:url,
  scope:"No programme-specific amount verified.", inclusions:"Confirm tuition, equipment, travel and accommodation separately."
});
const confidence = {
  qualification:"verified", intake:"verified", location:"provider context", mode:"verified",
  requirements:"verified", fees:"unknown", deadline:"verified", duration:"verified", code:"verified"
};
type Degree = {
  slug:string; name:string; code:string; pdf:string; field:"health-sciences"|"education"|"business-and-management";
  aps:number; english:number; maths?:number; science?:"physical-sciences"|"life-sciences"; description:string
};
const degrees: Degree[] = [
  {slug:"nursing",name:"Bachelor of Nursing Science",code:"10131002",pdf:"web-office/pdf/generator/study_programmes/67483",field:"health-sciences",
    aps:28,english:50,maths:50,science:"life-sciences",description:"Study general nursing and midwifery through classroom and clinical training. Check the Life Sciences requirement before shortlisting this degree."},
  {slug:"physiotherapy",name:"Bachelor of Physiotherapy",code:"10138103",pdf:"web-office/pdf/generator/study_programmes/67487",field:"health-sciences",
    aps:30,english:50,maths:50,science:"physical-sciences",description:"Explore how rehabilitation can help people regain movement and physical function after an injury."},
  {slug:"radiography",name:"Bachelor of Radiography in Diagnostics",code:"10137100",pdf:"career-services/pdf/generator/study_programmes/67490",field:"health-sciences",
    aps:30,english:50,maths:50,science:"physical-sciences",description:"Learn to make diagnostic images that help healthcare teams investigate illness and injury."},
  {slug:"foundation-teaching",name:"BEd in Foundation Phase Teaching",code:"09133013",pdf:"visitors/pdf/generator/study_programmes/67443",field:"education",
    aps:28,english:50,description:"Prepare to teach young learners from Grade R to Grade 3. Compare this route with Intermediate Phase teaching for older learners."},
  {slug:"intermediate-teaching",name:"BEd in Intermediate Phase Teaching",code:"09133014",pdf:"orientation/pdf/generator/study_programmes/67445",field:"education",
    aps:28,english:50,description:"Prepare to teach Grades 4 to 6 in multilingual classrooms. Compare the Foundation Phase route if you prefer the early years."},
  {slug:"business-management",name:"BCom specialising in Business Management",code:"07130068",pdf:"tukssport/pdf/generator/study_programmes/67449",field:"business-and-management",
    aps:30,english:60,maths:50,description:"Explore how people, operations and other business functions work together to run an organisation."},
  {slug:"economics",name:"BCom specialising in Economics",code:"07130052",pdf:"department-enrolment-and-student-administration/pdf/generator/study_programmes/67447",field:"business-and-management",
    aps:32,english:60,maths:60,description:"Study how economists use theory and evidence to evaluate choices about markets and economic policy."},
  {slug:"financial-management",name:"BCom specialising in Financial Management Sciences",code:"07130206",pdf:"department-enrolment-and-student-administration/pdf/generator/study_programmes/67454",field:"business-and-management",
    aps:32,english:60,maths:60,description:"Combine financial management with internal auditing and taxation to understand how organisations manage their money."},
  {slug:"human-resources",name:"BCom specialising in Human Resource Management",code:"07130144",pdf:"student-disciplinary-advisory-panel/pdf/generator/study_programmes/67450",field:"business-and-management",
    aps:30,english:60,maths:50,description:"Explore the people side of a business, including the relationship between employees and their organisation."},
  {slug:"marketing",name:"BCom specialising in Marketing Management",code:"07130162",pdf:"human-resources-department/pdf/generator/study_programmes/67452",field:"business-and-management",
    aps:30,english:60,maths:50,description:"Apply marketing principles in practical projects and explore how businesses reach their customers."},
];
const university = degrees.map(d => {
  const health = d.field === "health-sciences", teaching = d.field === "education";
  const campus = health ? "Prinshof" : teaching ? "Groenkloof" : "Hatfield";
  const url = "https://www.up.ac.za/"+d.pdf;
  return {...base, id:"cc-up-"+campus.toLowerCase()+"-"+d.slug+"-2027", programmeId:"cc-up-"+d.slug, name:d.name,
    institutionId:"up", institutionName:"University of Pretoria", campus, province:"Gauteng", city:"Pretoria",
    qualificationType:"bachelors-degree", durationYears:health || teaching ? 4 : 3, studyMode:"Full-time",
    studyField:d.field, description:d.description, officialProgrammeCode:d.code, officialCourseUrl:url, confidence,
    requirements:{ruleId:"up-aps-2027",minimumAps:d.aps,qualificationSystems:["NSC","IEB"],
      subjects:[...(d.maths ? [{subjectId:"mathematics",minimumPercentage:d.maths}] : []),
        ...(d.science ? [{subjectId:d.science,minimumPercentage:50}] : [])],
      acceptedLanguages:["English"],languageMinimum:d.english,requiresBachelorsEntry:true,
      selectionNotes:[health ? "Additional selection criteria apply. The marks check covers academic minimums only." : "Applicants are ranked. Meeting these minimums does not secure a place.",
        "The campus shown is the faculty base. Confirm teaching venues and placements with UP."]},
    application:{status:"closed", checkedOn:reviewedOn, closingDate:"2026-06-30", informationUrl:table,
      statusBasis:"The published faculty deadline has passed. No late applications or future dates assumed."},
    fees:fees("https://www.up.ac.za/student-fees"),
    sources:[source("requirements","Study@UP · "+d.name,url,"Pages 1–3 · programme code, duration, full-time study and 2027 NSC/IEB entry table."),
      source("applications","UP 2027 application requirements",table,"Faculty table · subject levels, APS and 30 June closing date."),
      source("identity","UP InfoGuide 2026",campuses,"Campuses and faculties · "+campus+" faculty base only.",2026)]
  };
});
const apprenticeships = ["Boilermaker","Welder"].map(trade => ({
  ...base, id:"cc-ncr-namaqualand-"+trade.toLowerCase()+"-2027", programmeId:"cc-ncr-"+trade.toLowerCase(),
  institutionId:"northern-cape-rural-tvet", institutionName:"Northern Cape Rural TVET College",
  campus:"Namaqualand", city:"Okiep", province:"Northern Cape", name:trade+" apprenticeship",
  studyMode:"Apprenticeship", qualificationType:"artisan-trade", durationYears:null, studyField:"artisan-trades",
  officialProgrammeCode:null, officialCourseUrl:ncr,
  description:"An NQF level 4 trade route leading to a national trade test. The college lists "+(trade==="Welder"?"welding":"boilermaking")+" training at Namaqualand. Confirm the assigned training and workplace sites with the college.",
  requirements:{ruleId:null, minimumAps:null,subjects:[],entry:"Matric with Mathematics and Science. Confirm accepted subjects and marks with the college.",
    selectionNotes:["The college lists these conditions for its artisan stream. Check individual placement and employer conditions separately."]},
  fees:fees(ncr), application:{status:"closed",checkedOn:reviewedOn,closingDate:null,informationUrl:ncr,
    statusBasis:"The college reported the 2027 intake closed. No programme-specific closing date was verified."},
  confidence:{...confidence,deadline:"unknown",duration:"unknown",code:"unknown",requirements:"provider context"},
  sources:[source("requirements","NCR TVET · Find Your Programme",ncr,"2027 programmes · Artisan Trades. See the apprenticeship list, entry subjects and trade test."),
    source("identity","NCR TVET · Our Campuses",ncr,"Namaqualand Campus (Okiep) · training location, not an individual placement."),
    source("applications","NCR TVET · Admissions",ncr,"2027 intake closure notice. No next intake inferred.")]
}));

export function reviewBatch(rows:unknown[]) {
  const ids = new Set<string>(), keys = new Set<string>();
  return rows.map(row => {
    const item = offeringSchema.parse(row);
    const hosts = item.institutionId === "up" ? ["www.up.ac.za","drupalwebprod-files.up.ac.za"] :
      item.institutionId === "northern-cape-rural-tvet" ? ["ncrtvet.com"] : [];
    const c = item.confidence;
    if (!c || (c.deadline==="verified") !== !!item.application.closingDate ||
        (c.code==="verified") !== !!item.officialProgrammeCode?.trim() ||
        (c.duration==="verified") !== !!item.durationYears ||
        (c.fees==="verified") !== (item.fees.publishedEstimateCents!==null || !!item.fees.publishedRange) ||
        item.fees.scenario || item.application.checkedOn !== item.reviewedOn ||
        !item.sources.some(s=>s.kind==="identity" && s.section.trim()) ||
        !item.sources.some(s=>s.kind==="applications" && s.url===item.application.informationUrl &&
          s.year===item.intakeYear && s.section.trim()) ||
        item.sources.some(s=>s.accessMethod!=="direct" || s.checkedOn!==item.reviewedOn) ||
        !item.sources.some(s=>s.kind==="requirements" && s.url===item.officialCourseUrl &&
        s.year===item.intakeYear && s.checkedOn===item.reviewedOn && s.accessMethod==="direct" && s.section.trim()) ||
        ![item.officialCourseUrl,item.application.informationUrl,item.fees.quoteUrl,item.fees.sourceUrl,...item.sources.map(s=>s.url)]
          .every(url=>hosts.includes(new URL(url).hostname))) throw Error("Missing official intake evidence for "+item.id);
    if(ids.has(item.id)) throw Error("Duplicate offering ID "+item.id);
    ids.add(item.id);
    for(const key of offeringKeys(item)){
      if(keys.has(key)) throw Error("Duplicate offering "+item.id);
      keys.add(key);
    }
    return {...item,seedRelease:STUDY_RELEASE};
  });
}
export const studyRoutes = reviewBatch([...university,...apprenticeships]);
