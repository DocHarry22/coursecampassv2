import { FeatureGate } from "@/app/components/access/FeatureGate";
import { catalogueAccess as pageAccess } from "@/lib/access/catalogue";
import { featuresFor,highlights } from "@/lib/access/registry";
import { isFeature } from "@/lib/access/policy";
import type { Metadata } from "next";
import { Building2, Check, ChevronDown } from "lucide-react";
import { learnerPlans } from "@/lib/pricing";
import { learnerFeatureTopics } from "@/lib/learner-features";
import {PlanFocus} from "./PlanFocus";
import "./pricing.css";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Compare four CourseCompass learner plans in South African rand or request a quote for your school or organisation.",
  alternates: { canonical: "/pricing" },
};

const featureStatusLabels = {
  available: "Available now",
  preview: "Preview",
  planned: "Planned",
  unavailable: "Temporarily unavailable",
} as const;

function FeatureCatalogue({access}:{access:Awaited<ReturnType<typeof pageAccess>>}) {
  const features = Object.entries(featuresFor(access.policy)).filter(([,f])=>!f.unassigned);

  return (
    <section className="pricing-comparison" aria-labelledby="compare-plans">
      <h2 id="compare-plans">Tools by plan and availability</h2>
      <p>Each higher plan includes the earlier plans. Counts show tools first listed here. Planned tools cannot be opened.</p>
      <p>Preview features have limited support. Register interest in a paid plan before subscriptions open.</p>
      <div className="pricing-feature-plans">
        {learnerPlans.map((plan, index) => {
          const planFeatures = features.filter(([, feature]) => feature.minimumPlan === plan.id);
          const previousPlan = learnerPlans[index - 1];
          const breakdown = Object.entries(featureStatusLabels).flatMap(([status, label]) => {
            const count = planFeatures.filter(([, f]) => f.status === status).length;
            return count ? [count + " " + label.toLowerCase() + (status === "preview" && count > 1 ? "s" : "")] : [];
          }).join(" · ");
          return (
            <details className="pricing-feature-plan" key={plan.id} open={plan.id === "free"}>
              <summary>
                <span>
                  <strong>{plan.name} features</strong>
                  <span>{previousPlan && "Includes " + previousPlan.name + " · "}{breakdown || "No additional tools"}</span>
                </span>
                <ChevronDown aria-hidden="true" size={19} />
              </summary>
              <div className="pricing-feature-groups" id={`features-${plan.id}`}>
                {Object.entries(learnerFeatureTopics).map(([topic, name]) => {
                  const group = planFeatures.filter(([, feature]) => feature.topic === topic);
                  if (!group.length) return null;
                  return (
                    <section className="pricing-feature-group" key={topic}>
                      <h3>{name}</h3>
                      <dl>
                        {group.map(([id, feature]) => (
                          <div className="pricing-feature" id={`feature-${id}`} key={id}>
                            <dt>
                              {feature.title}
                              <span className={`pricing-feature-status is-${feature.status}`}>{featureStatusLabels[feature.status]}</span>
                            </dt>
                            <dd>{feature.description}
                              {isFeature(id) && <div><FeatureGate compact access={access} id={id}/></div>}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </section>
                  );
                })}
              </div>
            </details>
          );
        })}
      </div>
    </section>
  );
}

export const dynamic="force-dynamic";
export default async function PricingPage() {
  const access=await pageAccess(), learnerFeatures=featuresFor(access.policy);
  return (
    <div className="pricing-page" data-policy={access.policy.version}>
      <PlanFocus />
      <section className="pricing-hero section-shell">
        <h1>Find your options for free.</h1>
        <p>Check courses, APS and funding now. See each tool’s availability and plan below. Paid plans are open for enquiries only. <a className="pa-link" href="/product">All tools</a></p>
      </section>

      <section className="section-shell pricing-content" aria-labelledby="learner-plans">
        <div className="pricing-section-heading">
          <h2 id="learner-plans">Learner plans</h2>
          <p>Launch prices in South African rand. Paid plans accept enquiries only. Access depends on an active entitlement.</p>
        </div>
        <div className="pricing-grid">
          {learnerPlans.map((plan, index) => (
            <article className={plan.id === "pro" ? "is-featured" : undefined} key={plan.id}>
              <h3>{plan.name}</h3>
              <p>{access.policy.version==="v44.0"||plan.id==="free"?plan.description:"Includes all lower plans and the additions listed below."}</p>
              <div className="pricing-price">
                <strong>R{plan.monthlyRand}</strong>
                <span>{plan.id === "free" ? "forever" : "/ month"}</span>
              </div>
              <ul>
                {index > 0 && <li><Check aria-hidden="true" size={17} /><span>Everything in {learnerPlans[index - 1].name}</span></li>}
                {highlights(access.policy,plan.id).map((id) => <li key={id}><Check aria-hidden="true" size={17} /><span>{learnerFeatures[id].title}{learnerFeatures[id].status!=="available" && " · "+featureStatusLabels[learnerFeatures[id].status]}</span></li>)}
              </ul>
              <a
                className={`button ${plan.id === "free" || plan.id === "pro" ? "button-primary" : "button-secondary"}`}
                href={plan.id === "free" ? "/courses" : `/contact?type=pricing&plan=${plan.id}`}
              >
                {plan.id === "free" ? "Explore courses for free" : `Register interest in ${plan.name}`}
              </a>
              <a className="pricing-feature-link" href={`#features-${plan.id}`}>See {plan.name} features</a>
            </article>
          ))}
        </div>

        <FeatureCatalogue access={access} />
      </section>

      <section className="section-shell pricing-organisation" aria-labelledby="organisation-pricing">
        <div>
          <Building2 aria-hidden="true" size={25} />
          <h2 id="organisation-pricing">Schools and organisations</h2>
          <p>Request a quote based on learner count and the support you need. We’ll confirm what can be included in your rollout.</p>
          <ul>
            <li>Learner access for a school, programme or sponsored group</li>
            <li>Counsellor and staff access scoped to the organisation</li>
            <li>Group onboarding and learner support</li>
            <li>Aggregate reporting on learner participation and planning progress</li>
          </ul>
        </div>
        <a className="button button-primary" href="/contact?type=school-partnership">Request a quote</a>
      </section>

      <section className="section-shell pricing-faq" aria-labelledby="pricing-faq-title">
        <h2 id="pricing-faq-title">Pricing questions</h2>
        <details><summary>What can I use without paying?</summary><p>You can browse the public catalogue and funding directory, check APS and published requirements, and use official application links at no cost. Sign in to save your own records.</p></details>
        <details><summary>Can I subscribe to a paid plan now?</summary><p>You can register interest through the enquiry form. There’s no payment due and no subscription starts when you enquire.</p></details>
        <details><summary>Will CourseCompass submit my applications?</summary><p>You make the final submission on the official portal. Any fees charged by institutions are separate.</p></details>
      </section>
    </div>
  );
}
