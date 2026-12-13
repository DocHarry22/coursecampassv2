import {Pin,ExternalLink} from "lucide-react";
import {admissionScoreRules} from "@/lib/admission-rules";
import {feeBaselineLabel,feeLabel,type CatalogueOffering} from "@/lib/catalogue/model";
import {courseDate,subjectLabel} from "@/lib/catalogue/fit-form";
import {comparisonFit,verdict,type Selection,type Marks,type Kind} from "@/lib/catalogue/comparison";

function gap(text:string){
  const parts=text.match(/^(.+): ([0-9.]+)%; at least ([0-9.]+)% required\.$/);
  if(!parts)return text;
  const points=Number(parts[3])-Number(parts[2]);
  return parts[1][0].toUpperCase()+parts[1].slice(1)+" · "+parts[2]+"% is "+points+" percentage "+(points===1?"point":"points")+" below the "+parts[3]+"% minimum.";
}
const short=(o:CatalogueOffering)=>o.institutionId.toUpperCase()+" · "+o.campus+" · "+o.intakeYear;
function Source({url,label}:{url:string;label:string}){
  return <a href={url} target="_blank" rel="noreferrer">{label} <ExternalLink size={15} aria-hidden/></a>;
}
function Requirements({row}:{row:Selection}){
  const o=row.offering,c=o.requirements;
  const method=admissionScoreRules.find(m=>m.id===c.ruleId);
  return <>
    {c.ruleId===null?<p>{c.entry}</p>:<>
      <p><strong>{method?.scoreName} minimum {c.minimumAps}</strong> · {c.qualificationSystems.join(" / ")}</p>
      <ul>{c.subjects.map(s=><li key={s.subjectId}>{[s.subjectId,...s.alternativeSubjectIds??[]].map(subjectLabel).join(" or ")} ≥ {s.minimumPercentage}%</li>)}
        <li>{c.acceptedLanguages.join(" or ")} HL or FAL ≥ {c.languageMinimum}%</li>
        {c.requiresBachelorsEntry&&<li>Bachelor’s entry required</li>}
      </ul>
      {!row.hold && <p>{method?.summary}</p>}
    </>}
    {!!c.selectionNotes.length&&<details><summary>Selection conditions</summary>{c.selectionNotes.map(text=><p key={text}>{text}</p>)}</details>}
    <a href={"/courses/"+encodeURIComponent(o.id)+"#check-my-fit"}>Check one course free</a>
    <Source url={o.officialCourseUrl} label="Provider requirements"/>
  </>;
}

function Fit({row,marks}:{row:Selection;marks:Marks|null}){
  const fit=comparisonFit(row,marks);
  return <>
    <strong className="cp-verdict" data-state={fit?.status}>{verdict(fit)}</strong>
    {row.hold && <p>{row.hold}</p>}
    {fit && <>
      <p><strong>{fit.scoreName} · {fit.scoreComplete ? fit.score : "Incomplete"}</strong> · Minimum {row.offering.requirements.minimumAps}</p>
      {!!fit.requirementsNotMet.length&&<ul className="cp-gaps">{fit.requirementsNotMet.map(s=><li key={s}>{gap(s)}</li>)}</ul>}
      {!!fit.missingInformation.length&&<ul>{fit.missingInformation.map(s=><li key={s}>{s}</li>)}</ul>}
      <details open><summary>Mark breakdown</summary>
        {fit.breakdown.map(b=><div key={b.subjectId} className="cp-line"><span>{b.subjectName} · {b.mark}%</span>
          <strong>{b.included?b.points+" pts":"Excluded"}</strong></div>)}
        <p>{fit.calculationExplanation}</p>
        <a href={"/resources/methodology#"+row.offering.requirements.ruleId}>Score method and source</a>
      </details>
      <details><summary>Requirements met and notes</summary>
        {fit.requirementsMet.map(s=><p key={s}>{s}</p>)}
        {fit.warnings.map(s=><p key={s}>{s}</p>)}
      </details>
    </>}
  </>;
}

export function Results({kind,rows,marks}:{kind:Kind;rows:Selection[];marks:Marks|null}){
  const ref=rows[0].offering;
  const columns={gridTemplateColumns:"repeat("+rows.length+",minmax(0,1fr))"};
  function group(label:string,render:(row:Selection)=>React.ReactNode){
    return <div className="cp-group"><h3>{label}</h3>
      <div className="cp-grid" style={columns}>{rows.map((row,i)=>
        <article key={row.offering.id} data-pinned={i===0}>
          <strong className="cp-identifier">{i===0?"Reference · ":""}{short(row.offering)}</strong>
          <h4>{row.offering.name}</h4>{render(row)}
        </article>)}</div>
    </div>;
  }
  return <>
    <p>{kind==="courses"?"Each APS uses its own scale. Check the minimum for each course separately. ":""}Meeting minimums does not guarantee admission. Verify selection and availability with each provider.</p>
    <div className="cp-sticky"><Pin size={18} aria-hidden/><div><strong>Reference · {short(ref)}</strong><span>{ref.name} · {ref.studyMode}</span></div></div>
    {kind==="courses" && marks && group("Your results",row=><Fit row={row} marks={marks}/>)}
    {group("Campus and intake",({offering:o})=>{
      const differences=[o.campus!==ref.campus?"campus":"",o.institutionId!==ref.institutionId?"provider":"",
        o.studyMode!==ref.studyMode?"mode":"",o.intakeYear!==ref.intakeYear?"year":""].filter(Boolean);
      return <>
        <p>{o.institutionName} · {o.province}</p>
        <p><strong>{o.campus} · {o.studyMode} · {o.intakeYear}</strong></p>
        {o.id!==ref.id&&<p className="cp-difference">{differences.length?"Different "+differences.join(", "):"Same provider, campus, mode and year"}</p>}
        {o.confidence?.location==="provider context"&&<p>Provider location only. Confirm the teaching venue.</p>}
        <p>{o.application.status==="unknown"?"Application status unconfirmed":"Applications "+o.application.status} · Checked {courseDate(o.application.checkedOn)}</p>
        {o.application.closingDate&&<p>Recorded closing date · {courseDate(o.application.closingDate)}</p>}
        <Source url={o.application.informationUrl} label="Check application dates"/>
      </>;
    })}
    {group("Entry requirements",row=><>{row.hold && row.offering.requirements.ruleId!==null&&<p>Needs confirmation · {row.hold}</p>}<Requirements row={row}/></>)}
    {group("Fees and sources",({offering:o})=><>
      <p><strong>{o.fees.scenario?feeLabel(o):feeBaselineLabel(o)}</strong></p>
      {o.fees.scenario&&<><p>{feeBaselineLabel(o)}</p><p>{o.fees.scenario.assumption}</p></>}
      <p>{o.fees.scope}</p>
      <Source url={o.fees.sourceUrl} label="Provider fee information"/>
      <Source url={o.fees.quoteUrl} label="Check your quotation"/>
    </>)}
  </>;
}
