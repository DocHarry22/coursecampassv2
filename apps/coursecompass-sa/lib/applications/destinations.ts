// Versioned, source-linked destinations. No learner data is placed in URLs.
// Only guided redirects are enabled; future transports belong behind the same flow.
export interface InstitutionDestination { name: string; url: string; informationUrl: string; kind: "portal" | "instructions"; steps?: string[] }
export const institutionDestinations: Record<string, InstitutionDestination> = {
  nwu: { name: "North-West University", url: "https://vssweb.nwu.ac.za/aaa-webclient/", informationUrl: "https://studies.nwu.ac.za/studies/apply", kind: "portal" },
  wits: { name: "University of the Witwatersrand", url: "https://www.wits.ac.za/applications/", informationUrl: "https://www.wits.ac.za/undergraduate/apply-to-wits/", kind: "portal", steps: ["Choose the first-time applicant route if you do not have a Wits person/student number. Existing applicants should use student self-service.", "Keep your institutional acknowledgement and person number; a temporary ID alone does not complete an application."] },
  up: { name: "University of Pretoria", url: "https://www.up.ac.za/online-application", informationUrl: "https://www.up.ac.za/online-application", kind: "instructions" },
  uj: { name: "University of Johannesburg", url: "https://www.uj.ac.za/admission-aid/new/", informationUrl: "https://www.uj.ac.za/admission-aid/undergraduate/important-information-before-you-apply/", kind: "instructions", steps: ["Use your own personal email and apply yourself on UJ's official website. Choose New Applicant or Returning/Internal Applicant as appropriate.", "Review your study choices carefully before submitting; follow UJ's current limits and amendment rules."] },
  uct: { name: "University of Cape Town", url: "https://applyonline.uct.ac.za/", informationUrl: "https://undergrad.uct.ac.za/students/applications-apply-undergraduate-qualifications/application-procedure", kind: "portal" },
  sun: { name: "Stellenbosch University", url: "https://student.sun.ac.za/applicant-portal", informationUrl: "https://www.su.ac.za/en/apply/undergrad", kind: "portal" },
  spu: { name: "Sol Plaatje University", url: "https://applications-prod.spu.ac.za/", informationUrl: "https://www.spu.ac.za/index.php/how-to-apply/", kind: "portal" },
  unisa: { name: "University of South Africa", url: "https://www.unisa.ac.za/sites/corporate/default/Apply-for-admission/Undergraduate-qualifications/Apply-for-admission", informationUrl: "https://www.unisa.ac.za/sites/corporate/default/Apply-for-admission/Undergraduate-qualifications/Apply-for-admission", kind: "instructions" },
  cput: { name: "Cape Peninsula University of Technology", url: "https://www.cput.ac.za/study-at-cput/undergraduate/apply/step-3", informationUrl: "https://www.cput.ac.za/study-at-cput/undergraduate/apply/step-3", kind: "instructions" },
  ukzn: { name: "University of KwaZulu-Natal", url: "https://applications.ukzn.ac.za/", informationUrl: "https://applications.ukzn.ac.za/ukzn-applications/", kind: "instructions", steps: ["UKZN routes depend on applicant type. Its official instructions direct first-time South African undergraduate applicants to CAO; other applicants must follow the relevant direct route."] },
  ufs: { name: "University of the Free State", url: "https://apply.ufs.ac.za/Application/Start", informationUrl: "https://www.ufs.ac.za/prospective", kind: "portal" },
  tut: { name: "Tshwane University of Technology", url: "https://applications-prod.tut.ac.za/", informationUrl: "https://www.tut.ac.za/?do=register", kind: "portal" },
  "northern-cape-urban-tvet": { name: "Northern Cape Urban TVET College", url: "https://www.ncutvet.edu.za/apply-online/", informationUrl: "https://www.ncutvet.edu.za/apply-online/", kind: "instructions" },
  "northern-cape-rural-tvet": { name: "Northern Cape Rural TVET College", url: "https://ncr.coltech.co.za/", informationUrl: "https://www.ncrtvet.com/", kind: "portal" },
};
export const commonApplicationSteps = [
  "Check the official intake, campus, qualification code and current opening status. A recorded academic match is guidance, not an admission or funding decision.",
  "Create or sign in to your own account on the official website. Keep passwords, PINs and one-time codes there.",
  "Use your preparation summary to enter your details and select the correct programme or funding route. This guided method does not transfer or autofill your profile.",
  "Upload the documents requested by the provider and review its declarations. Complete any required payment directly with the provider.",
  "Submit on the official website, keep the acknowledgement/reference, then return here to update your personal tracker.",
];
