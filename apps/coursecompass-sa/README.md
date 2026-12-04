# CourseCompass SA

CourseCompass is a guest-first South African academic and career-planning tool
for university, university of technology, TVET, occupational, learnership,
apprenticeship and artisan pathways. Learners can explore as guests or sign in
with ChatGPT to save and manage a longer-term plan.

## Published catalogue pilot (4 December 2026)

The main catalogue now uses six source-linked NWU Engineering offerings for the
2027 intake, backed by the shared D1 publication service. Requirements, historical
identifiers, fee estimates and application observations retain their own evidence.
See [catalogue operations](docs/CATALOGUE-OPERATIONS-2026-12-04.md) for the data
bootstrap, API, protected review workflow, weekly source monitor and rollback.

## Current release

The current release includes:

- a guest matcher whose marks and answers remain in the active page and are not
  persisted by CourseCompass;
- optional Sign in with ChatGPT accounts, without CourseCompass receiving or
  storing ChatGPT passwords;
- saved and editable academic profiles, favourites and application-planning records;
- a private profile-to-calculator handoff that keeps marks out of URLs;
- learner dashboard controls for JSON data export and confirmed account deletion;
- role-based learner, parent, counsellor, editor and administrator access;
- protected catalogue, verification, correction, user-management and audit tools;
- public catalogue overlays for administrator-published records with verified evidence;
- signed-in, source-supported correction submissions and editorial review;
- deterministic, source-linked APS methods for researched South African institutions;
- subject-by-subject APS explanations, exclusions and warnings;
- ranked career and programme pathway examples, including gaps and alternatives;
- searchable career, programme and institution directories;
- funding, learnership, deadline and study-guide content surfaces;
- versioned API endpoints, sitemap, robots and social-preview metadata.

Guest marks are not uploaded or stored by CourseCompass. Signed-in data is
stored only when a user creates or updates dashboard records. Learner marks and
matcher answers are not sent in analytics events.

## Data status

The admission-method catalogue combines verified, source-linked research with
records explicitly marked `pending_verification` or demonstration data. A
verified label applies only to the cited method, institution scope and academic
year. Programme thresholds, application windows, funding criteria and other
time-sensitive details still need ongoing checks against official sources.

CourseCompass provides guidance, not an admission, funding or employment
decision or guarantee.

## Architecture

- **Frontend:** React 19 with Next-style App Router pages running through
  Vinext and Vite. Public content is server rendered, while interactive matcher
  and dashboard experiences use client components.
- **Domain layer:** `lib/coursecompass.ts` contains portable typed catalogues,
  validation, exploratory APS calculation, programme eligibility, gap analysis
  and career matching. `lib/admission-rules.ts` contains researched,
  source-linked institution methods and representative programme assessments.
- **API:** Cloudflare-compatible route handlers under `app/api/v1` provide
  public calculation/matching endpoints plus authenticated account and
  role-protected administration endpoints.
- **Storage:** Cloudflare D1 stores accounts, academic profiles, favourites,
  application records, managed content, verification and correction records,
  audit logs and platform settings.
- **Authentication and roles:** Sign in with ChatGPT provides identity. Server
  checks enforce learner, parent, counsellor, editor and administrator roles;
  administrator/editor email allowlists are configured with runtime settings.
- **Hosting:** Vinext produces a Cloudflare Worker-compatible ESM build for
  OpenAI Sites.

## Local development

Prerequisite: Node.js 22.13 or newer.

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env.local` for optional local runtime settings. Hosted
runtime values are managed through Sites. The administrator and editor
allowlists use `COURSECOMPASS_ADMIN_EMAILS` and
`COURSECOMPASS_EDITOR_EMAILS` as comma-separated email addresses.

Emails in `COURSECOMPASS_ADMIN_EMAILS` are bootstrapped as Super Admins. A
Super Admin can then assign Admin, Content Admin, Data Reviewer, Community
Moderator, Support Admin, Institution Admin or Analyst access from `/admin/users`.
Institution Admin assignments also require an institution id. Set
`COURSECOMPASS_ADMIN_SEED_DATA=true` only for local demonstrations; the seeded
South African institution and analytics examples are visibly marked as mock
and omit unverified fees and deadlines.

## Validation

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

`npm test` runs domain and rendered-worker tests. Run `npm run build` first when
the rendered-worker test needs fresh `dist/` output.

## Versioned API

Public endpoints include:

- `GET /api/v1/health`
- `POST /api/v1/aps/calculate`
- `POST /api/v1/admission-rules`
- `POST /api/v1/corrections` (authenticated)
- `POST /api/v1/matches/programmes`
- `POST /api/v1/matches/careers`

Authenticated account endpoints under `/api/v1/me` manage dashboard summaries,
profiles, favourites, applications, export and account deletion. Protected
administration endpoints under `/api/v1/admin` remain available for backward
compatibility. The routed admin portal uses protected REST endpoints under
`/api/admin`, including dashboard aggregations, content CRUD, source
verification, imports, moderation, support, communications and read-only audit
history. Authentication, role permission and institution scope checks run on
the server for every request.

## Administrator portal

The protected `/admin` portal includes route families for content,
opportunities, applications, deadlines, data management, community, users,
communications, analytics, support and system operations. Lists use server-side
search and pagination, soft archival, CSV export and audit history. CSV imports
follow upload, column detection, mapping, validation, duplicate detection,
execution and rollback stages. Significant changes store before/after values,
module, result, correlation id, user agent and request IP when available.

Database changes are generated in `drizzle/`. Deployments apply migrations
automatically; for local schema work run `npm run db:generate` after editing
`db/schema.ts` and inspect the generated SQL before use.

The initial D1 schema is versioned under `drizzle/`. Runtime bootstrap mirrors
that schema for local previews and authenticated recovery; anonymous catalogue
reads do not run schema DDL.

Requests accept JSON only where applicable, are size-limited, do not log learner
marks or matcher answers, and return safe error messages. See the route handlers
for the input contracts imported from the domain layer.

## Adding verified data

Before changing any record to `verified`, record all of the following:

1. official source organisation and title;
2. direct official source URL;
3. applicable academic year;
4. date last verified;
5. exact structured requirement or date;
6. notes about faculty, campus or programme scope.

Official institution prospectuses, DHET, SAQA, NSFAS, SETAs, TVET colleges,
regulators and employer/provider pages should be preferred over third-party
education blogs. Do not paste large copyrighted prospectus passages.

## Privacy and legal status

The privacy and terms pages describe the current guest and signed-in data flows,
including D1 storage, role-based administration, export and deletion controls.
They remain drafts and require South African legal review, including POPIA,
retention, service-provider disclosures, child-data safeguards, contact details
and complaints handling, before they are treated as final production policies.

## Planned next phases

1. broaden and annually re-verify institution and programme coverage;
2. add opt-in reminders and richer application checklists;
3. establish legally reviewed retention, privacy and child-safeguarding policies;
4. add formal support contacts, authenticated rate limits and operational monitoring;
5. evaluate premium, payment, consent and sponsored-content layers only after
   the trust and legal foundations are complete.

## Additional universities

The [4 December engineering expansion](docs/CATALOGUE-EXPANSION-2026-12-04.md)
adds UP, UJ and Wits: 26 published offerings across four institutions. Institution
score methods, selection notes, fee ranges/unverified amounts and source-access
limits remain explicit.
