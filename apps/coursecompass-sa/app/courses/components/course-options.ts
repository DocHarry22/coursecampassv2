export const fieldOptions = [
  ["", "All Fields"], ["information-technology", "Information Technology"], ["engineering", "Engineering"], ["business-and-management", "Business and Management"], ["health-sciences", "Health Sciences"], ["education", "Education"], ["law", "Law"], ["natural-sciences", "Natural Sciences"], ["humanities", "Humanities"], ["agriculture", "Agriculture"], ["built-environment", "Built Environment"],
] as const;
export const qualificationOptions = [
  ["", "All Qualifications"], ["bachelors-degree", "Bachelor’s Degree"], ["diploma", "Diploma"], ["higher-certificate", "Higher Certificate"], ["advanced-diploma", "Advanced Diploma"], ["honours-degree", "Honours Degree"], ["masters-degree", "Master’s Degree"], ["doctorate", "Doctorate"], ["short-course", "Short Course"], ["professional-certification", "Professional Certification"],
] as const;
export const institutionOptions = [["", "All published institutions"],["nwu","North-West University"],["up","University of Pretoria"],["uj","University of Johannesburg"],["wits","University of the Witwatersrand"]] as const;
export const apsOptions = [["", "All Scores"], ["20", "Up to APS 20"], ["25", "Up to APS 25"], ["28", "Up to APS 28"], ["30", "Up to APS 30"], ["32", "Up to APS 32"], ["34", "Up to APS 34"], ["36", "Up to APS 36"], ["35","Up to APS 35"], ["40", "Up to APS 40"], ["42","Up to APS 42"], ["50","Up to APS 50"], ["56","Up to APS 56"]] as const;
export const modeOptions = [["", "All Modes"], ["full-time", "Full-time"], ["part-time", "Part-time"], ["online", "Online"], ["distance-learning", "Distance Learning"], ["hybrid", "Hybrid"]] as const;
export const durationOptions = [["", "Any Duration"], ["under-1", "Less than 1 year"], ["1", "1 year"], ["2", "2 years"], ["3", "3 years"], ["4", "4 years"], ["5-plus", "5 years or more"]] as const;
export const sortOptions = [["best-match", "Course Name A–Z"], ["lowest-aps", "Lowest listed APS (scales differ)"], ["lowest-fees", "Lowest fee scenario"], ["institution-name", "Institution Name A–Z"]] as const;

export const filterDefinitions = [
  { key: "institution", label: "Institution", options: institutionOptions },
  { key: "field", label: "Field", options: fieldOptions },
  { key: "qualification", label: "Qualification", options: qualificationOptions },
  { key: "aps", label: "APS Score", options: apsOptions },
  { key: "studyMode", label: "Study Mode", options: modeOptions },
  { key: "duration", label: "Duration", options: durationOptions },
] as const;

export function optionLabel(key: string, value: string): string {
  const definition = filterDefinitions.find((item) => item.key === key);
  return definition?.options.find(([option]) => option === value)?.[1] ?? value;
}
