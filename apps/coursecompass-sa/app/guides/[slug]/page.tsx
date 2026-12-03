import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

type GuideSection = {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
};

type Guide = {
  title: string;
  description: string;
  eyebrow: string;
  introduction: string;
  sections: GuideSection[];
  officialChecks: string[];
  related: Array<{ href: string; label: string }>;
};

const guides: Record<string, Guide> = {
  "aps-calculator-south-africa": {
    title: "APS Calculator South Africa: a practical guide",
    description:
      "Understand what an Admission Point Score is, why South African institutions calculate it differently and what to verify before applying.",
    eyebrow: "APS explained",
    introduction:
      "Your APS can help you compare your school results with a programme's entry guidance—but it is only one part of an admission decision.",
    sections: [
      {
        heading: "What APS means",
        paragraphs: [
          "APS stands for Admission Point Score. It turns selected school-subject results into points so that an institution can apply a consistent first academic check. The total may help you identify programmes worth investigating.",
          "There is no single APS method used by every South African institution. Point bands, the number of subjects counted, treatment of Life Orientation and language rules can differ. A general APS is therefore a planning tool, not a replacement for the institution's own calculation.",
        ],
      },
      {
        heading: "APS and programme requirements are different checks",
        paragraphs: [
          "A learner can meet an overall APS guideline and still miss a required subject. Engineering, science, health, computing and built-environment programmes may separately check Mathematics, Physical Sciences, languages or another named subject.",
          "The reverse can also happen: your key subjects may be promising while your total APS needs attention. A useful result should show both the total and each requirement instead of reducing the answer to eligible or not eligible.",
        ],
      },
      {
        heading: "How to calculate responsibly",
        paragraphs: [
          "Start with the latest complete set of results available to you. Keep the examination stage clear, because Grade 11, trial and final results can serve different planning or application purposes.",
        ],
        bullets: [
          "Choose the exact institution and programme you want to investigate.",
          "Find the official admission guide or prospectus for the relevant study cycle.",
          "Check which subjects the institution includes and whether Life Orientation is treated differently.",
          "Map each included percentage using that institution's published point bands.",
          "Check programme-specific subject and language requirements after calculating the total.",
          "Record the official source so you can recheck it before submitting an application.",
        ],
      },
      {
        heading: "How to read a CourseCompass result",
        paragraphs: [
          "CourseCompass is designed to separate options that appear to meet stored demonstration rules from those with a gap, an alternative pathway or missing information. A pending-verification label means the rule still needs to be checked against an official source.",
          "Treat every result as a conversation starter. Ask which subject created a gap, whether an extended programme or diploma exists, and what another institution calculates differently. Then confirm those possibilities officially.",
        ],
      },
      {
        heading: "APS mistakes to avoid",
        paragraphs: [
          "Do not mix one institution's point table with another institution's programme requirements. Do not assume that every subject counts, or that Mathematics and Mathematical Literacy are interchangeable. Most importantly, do not treat a minimum as an admission promise when selection and capacity may still apply.",
        ],
      },
    ],
    officialChecks: [
      "The institution's official admission guide or prospectus",
      "The exact faculty and programme page",
      "The official application portal for the relevant study cycle",
      "The admissions office when two official sources conflict",
    ],
    related: [
      { href: "/aps-calculator", label: "Use the APS calculator" },
      { href: "/guides/mathematics-vs-mathematical-literacy", label: "Mathematics vs Mathematical Literacy" },
      { href: "/programmes", label: "Explore programme pathways" },
    ],
  },
  "mathematics-vs-mathematical-literacy": {
    title: "Mathematics vs Mathematical Literacy",
    description:
      "Compare Mathematics and Mathematical Literacy in the South African NSC and understand how the choice can affect study pathways.",
    eyebrow: "Subject choice guide",
    introduction:
      "Both are recognised school subjects, but they develop different kinds of mathematical thinking and do not unlock the same programme options.",
    sections: [
      {
        heading: "The difference in focus",
        paragraphs: [
          "Mathematics develops abstract and symbolic problem-solving through areas such as algebra, functions, geometry, trigonometry, statistics and calculus-related foundations. It is commonly used as preparation for programmes that depend heavily on mathematical modelling.",
          "Mathematical Literacy focuses on using quantitative information in everyday and workplace contexts. It develops practical reasoning with information such as finance, measurement, maps, data and risk. It is not a lesser measure of a learner's intelligence; it is a different curriculum with different purposes.",
        ],
      },
      {
        heading: "Why the choice affects applications",
        paragraphs: [
          "Many engineering, physical science, mathematical science and some computing or built-environment programmes specify Mathematics. In those cases, Mathematical Literacy cannot simply be substituted, even when the learner has a strong result.",
          "Other programmes may accept either subject, apply different requirements to each or not name a mathematics subject at all. Rules vary by institution and programme, so broad advice should never replace the official programme requirement.",
        ],
      },
      {
        heading: "Choose with a pathway in mind",
        paragraphs: [
          "If you are still choosing subjects, work backwards from several careers and study routes rather than one dream programme. Include a university route, a diploma or higher-certificate route and a practical TVET or occupational route where relevant.",
        ],
        bullets: [
          "List careers and kinds of work you may want to explore.",
          "Find several qualifications connected to each career.",
          "Check the official subject requirements for each qualification.",
          "Discuss workload and support honestly with a teacher or subject adviser.",
          "Choose a route you can sustain while keeping important options open where possible.",
        ],
      },
      {
        heading: "If you already take Mathematical Literacy",
        paragraphs: [
          "You still have meaningful study and career options. Search programmes that explicitly accept Mathematical Literacy, as well as higher certificates, diplomas, TVET qualifications, occupational qualifications, learnerships and artisan pathways. Check the exact rule rather than assuming that an entire career sector is closed.",
          "If a desired programme requires Mathematics, ask the institution about recognised alternative or bridging routes. Availability and acceptance differ, so only the institution can confirm whether a route will lead into the target programme.",
        ],
      },
      {
        heading: "If you are considering changing subjects",
        paragraphs: [
          "Speak to your school early about curriculum rules, catch-up work and whether the change is realistic. Ask the target institution how it treats the resulting subject record. A change should be a planned academic decision, not a reaction to social pressure about which subject sounds more impressive.",
        ],
      },
    ],
    officialChecks: [
      "The Department of Basic Education's official curriculum information",
      "The exact institution and programme admission page",
      "Your school's subject-change process and academic support",
      "The institution's admissions office for alternative-route questions",
    ],
    related: [
      { href: "/career-matcher", label: "Match subjects to pathways" },
      { href: "/guides/aps-calculator-south-africa", label: "Understand APS calculations" },
      { href: "/programmes", label: "Explore programme types" },
    ],
  },
  "how-to-become-a-mining-engineer": {
    title: "How to become a mining engineer in South Africa",
    description:
      "Explore school subjects, study routes, professional checks and alternative pathways into South African mining engineering.",
    eyebrow: "Career route guide",
    introduction:
      "Mining engineers help plan and improve the safe, responsible extraction of mineral resources across technical, environmental and operational systems.",
    sections: [
      {
        heading: "What mining engineers do",
        paragraphs: [
          "The work can include mine design, rock and production planning, ventilation, equipment and systems decisions, safety, cost analysis, rehabilitation planning and coordination with geology, surveying, metallurgy and environmental teams.",
          "Some roles involve time underground or at surface operations; others combine field inspections with design, data analysis, reporting and meetings. The balance depends on the commodity, mine type, employer and career stage.",
        ],
      },
      {
        heading: "School subjects to protect",
        paragraphs: [
          "Mining engineering degree routes commonly require Mathematics and Physical Sciences, alongside language and overall admission requirements. Keep those subjects strong if the degree route interests you, but verify each programme because institutions calculate and select differently.",
          "Geography, Engineering Graphics and Design, information technology and practical projects can support useful ways of thinking, but a helpful subject is not automatically a formal requirement.",
        ],
      },
      {
        heading: "Study and training routes",
        paragraphs: [
          "A common professional route is an accredited university engineering degree followed by structured workplace development. Professional registration is a separate process governed by the relevant engineering authority; graduating does not automatically complete every registration step.",
          "Related diplomas can lead towards mining engineering technology, surveying, geology, mineral processing or technical operations. TVET, apprenticeship and occupational routes can lead into mine maintenance, electrical, mechanical, instrumentation, plant and artisan careers. These are valuable careers in their own right, not failed versions of a degree.",
        ],
      },
      {
        heading: "Build experience before you apply",
        paragraphs: [
          "Learn about the full mining value chain, including exploration, extraction, processing, water, energy, safety, communities and rehabilitation. Use open days, career talks and verified workplace-exposure opportunities to test whether the environment suits you.",
        ],
        bullets: [
          "Practise explaining technical ideas clearly in writing and conversation.",
          "Develop reliable study habits in Mathematics and Physical Sciences.",
          "Use spreadsheets, coding or design tools to strengthen systems thinking.",
          "Take safety and environmental responsibility seriously from the start.",
          "Compare degree, diploma and technical routes before deciding where to apply.",
        ],
      },
      {
        heading: "Plan more than one route",
        paragraphs: [
          "Build an application list that includes the target degree and realistic alternatives. A related engineering programme, diploma, extended route, geology or mineral-processing programme, or technical occupational path may connect to the same sector in a different role.",
          "CourseCompass career and programme records are demonstration material until attached sources are verified. Use them to discover questions, then confirm accreditation, entry requirements and application steps with the official bodies that own those decisions.",
        ],
      },
    ],
    officialChecks: [
      "The university's official programme page and prospectus",
      "The Engineering Council of South Africa's official accreditation and registration information",
      "SAQA or QCTO records for related occupational qualifications",
      "The employer or provider's official channel for workplace opportunities",
    ],
    related: [
      { href: "/career-matcher", label: "Check your career fit" },
      { href: "/learnerships/mining", label: "Explore mining workplace routes" },
      { href: "/bursaries/engineering", label: "Engineering bursary search guide" },
    ],
  },
  "how-to-become-a-water-treatment-process-controller": {
    title: "How to become a water treatment process controller",
    description:
      "Explore study, occupational and workplace routes into water treatment process control in South Africa.",
    eyebrow: "Water career guide",
    introduction:
      "Water treatment process controllers help run and monitor the systems that turn raw water into safe drinking water, or treat wastewater before it returns to the environment.",
    sections: [
      {
        heading: "What the work involves",
        paragraphs: [
          "A process controller may inspect plant conditions, monitor instruments, take samples, adjust processes within authorised procedures, record results, respond to alarms and coordinate with laboratory, mechanical, electrical and supervisory teams.",
          "The role carries public-health and environmental responsibility. Careful recordkeeping, safe chemical handling, hygiene, procedure-following and early reporting of abnormal conditions matter as much as practical confidence.",
        ],
      },
      {
        heading: "Useful school foundations",
        paragraphs: [
          "Mathematics or Mathematical Literacy, Physical Sciences, Life Sciences, geography and technical subjects can support parts of the work, but the formal entry requirement depends on the qualification or employer route. Check the exact opportunity rather than assuming one subject list applies everywhere.",
          "Communication is important because process controllers hand over shifts, complete operating records and explain problems to colleagues. Digital confidence also helps with plant monitoring and reporting systems.",
        ],
      },
      {
        heading: "Possible entry routes",
        paragraphs: [
          "Routes may include water and wastewater occupational qualifications, learnerships, workplace training, TVET engineering or process-related studies, and diplomas connected to water care, chemical processes, civil engineering or environmental technology. The best route depends on the role and the plant operator.",
          "Do not assume that completing a course automatically gives every authorisation or classification needed for a particular plant. Workplace experience, process-controller classification and employer or regulatory requirements may apply and should be checked officially.",
        ],
      },
      {
        heading: "Where process controllers work",
        paragraphs: [
          "Potential workplaces include municipalities, water boards, mines, industrial plants and specialist water-services operators. Drinking-water and wastewater plants solve different process problems, and work may involve shifts, protective equipment, outdoor areas, noise, odours or remote sites.",
          "Related roles include water quality technician, laboratory analyst, pump technician, instrument technician, wastewater process controller and water services supervisor. Further study and workplace experience can support movement between technical, laboratory and supervisory directions.",
        ],
      },
      {
        heading: "How to prepare",
        paragraphs: [
          "Learn the basic water cycle from catchment to treatment, distribution, use, collection, wastewater treatment and environmental return. Then investigate how chemistry, microbiology, pumps, valves, electricity and instrumentation keep a plant working.",
        ],
        bullets: [
          "Strengthen practical numeracy, science and accurate recordkeeping.",
          "Look for verified open days, job-shadowing or workplace-learning routes.",
          "Ask providers which qualification and workplace components are included.",
          "Treat health, safety and environmental procedures as core professional skills.",
          "Confirm plant-specific entry and classification requirements with the responsible authority or employer.",
        ],
      },
      {
        heading: "Why this career matters",
        paragraphs: [
          "Reliable water and wastewater services protect communities, local economies and ecosystems. Process control is practical infrastructure work with a direct public purpose. It can suit a learner who enjoys systems, science, careful routines, troubleshooting and responsibility for a shared resource.",
          "Any CourseCompass route or requirement shown for this career remains demonstration material until its official source is verified. Use the guide to map possibilities, then confirm the qualification and workplace rules before applying.",
        ],
      },
    ],
    officialChecks: [
      "Department of Water and Sanitation guidance relevant to process control",
      "The municipality, water board or employer's official recruitment information",
      "SAQA and QCTO records for the named qualification",
      "The college or training provider's official programme and accreditation information",
    ],
    related: [
      { href: "/career-matcher", label: "Check your career fit" },
      { href: "/learnerships", label: "Understand workplace-learning routes" },
      { href: "/programmes", label: "Explore study pathways" },
    ],
  },
};

type GuidePageProps = {
  params: Promise<{ slug: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(guides).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: GuidePageProps): Promise<Metadata> {
  const { slug } = await params;
  const guide = guides[slug];

  if (!guide) {
    return { title: "Guide not found" };
  }

  return {
    title: guide.title,
    description: guide.description,
    alternates: { canonical: `/guides/${slug}` },
  };
}

export default async function GuidePage({ params }: GuidePageProps) {
  const { slug } = await params;
  const guide = guides[slug];

  if (!guide) {
    notFound();
  }

  return (
    <>
      <section className="content-hero">
        <div className="section-shell">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link><span aria-hidden="true">/</span>
            <span>Guides</span><span aria-hidden="true">/</span><span>{guide.title}</span>
          </nav>
          <div className="eyebrow"><span /> {guide.eyebrow}</div>
          <h1>{guide.title}</h1>
          <p>{guide.introduction}</p>
        </div>
      </section>

      <div className="section-shell article-layout">
        <article className="article-body">
          <div className="preview-notice" role="note">
            <strong>Official check required.</strong>
            <span>Source-sensitive requirements in this guide are general orientation only and remain pending verification for each institution, qualification or employer.</span>
          </div>

          {guide.sections.map((section) => (
            <section key={section.heading}>
              <h2>{section.heading}</h2>
              {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              {section.bullets ? (
                <ul>
                  {section.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}
                </ul>
              ) : null}
            </section>
          ))}
        </article>

        <aside className="article-aside">
          <div className="aside-card">
            <h2>Official sources to check</h2>
            <ul>
              {guide.officialChecks.map((source) => <li key={source}>{source}</li>)}
            </ul>
          </div>
          <div className="aside-card">
            <h2>Keep exploring</h2>
            {guide.related.map((link) => (
              <p key={link.href}>
                <Link className="text-link" href={link.href}>{link.label} <span aria-hidden="true">→</span></Link>
              </p>
            ))}
          </div>
          <div className="aside-card">
            <h2>Data status</h2>
            <p>Demonstration guidance. Admission and opportunity details must be verified with the organisation that owns the decision.</p>
            <Link className="text-link" href="/disclaimer">Read the disclaimer <span aria-hidden="true">→</span></Link>
          </div>
        </aside>
      </div>
    </>
  );
}
