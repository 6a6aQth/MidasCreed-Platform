# MidasCreed Website & Platform — Context Doc

**Status:** Living document — single source of truth for this project
**Last updated:** 2026-07-13
**Maintainer:** Michael "Qeith" Lumanga

> **How to use this file:** This covers the MidasCreed website and its internal engagement platform as one project. When something changes, edit the relevant section in place. Pasting this into a fresh AI chat should give full context with no need to dig through old conversations.

---

## 1. Vision & Positioning

**One-liner:** midascreed.com is MidasCreed's public front door and internal sales engine — positioning the company as an AI consultancy, not a generalist tech house.

The site has two audiences and two zones:
- **Public zone** — who MidasCreed is, what it does, proof of real work. What a prospect checks before replying to a cold message.
- **Internal zone** (`/dashboard`, authenticated) — where Michael and Conrad log, track, and manage every prospect engagement from first contact through to paid client.

**Current positioning (live as of 2026-07-13):** MidasCreed is an AI consultancy based in Lilongwe, Malawi. The core offer is structured AI adoption — starting with an audit of a business's workflows, building one working automation, and managing it long-term. The four-track framework is the organizing principle for all service communication: Awareness → Enablement → Integration → Infrastructure.

---

## 2. Problem / Context

Two separate gaps drove this build:

1. **The public site was stale and contradictory.** It led with AR Experience and Web3 Exploration as core services, referenced a non-existent product (Aurum AI) in the nav, and carried "emerging technologies" positioning that contradicted the AI consultancy pivot.
2. **No structured way to track outreach.** Prospecting ran through per-client AI chats with no shared, queryable record — no way to see follow-up schedules, total revenue, or engagement history without manually reviewing isolated chats.

---

## 3. Users / Audience

- **Public site visitors** — prospects performing a legitimacy check, mostly Tier 2/3 (African Medium, International High-end), before responding to outreach.
- **Internal users** — exactly two: Michael ("Michaels") and Conrad. Hardcoded credentials, no public signup, no broader team management needed at this stage.

---

## 4. Key Decisions

### Stack
Next.js on Vercel, Neon (serverless Postgres), Prisma, NextAuth — consistent with MidasCreed's other projects (e.g. APADTwin).

### Auth
Two hardcoded users (Michaels / Conrad) via NextAuth Credentials provider. Passwords stored in environment variables. No password reset flow, no public registration — intentionally minimal.

### Public Site — AI Consultancy Repositioning (shipped 2026-07-13)

All changes below are live on `main`:

- **Hero copy:** `"AI Consultancy for Businesses Ready to Automate"` / subheading: `"We audit your operations, find where AI actually creates value, then build and manage the agents that do the work."`
- **Services section:** Renamed from "Enterprise AI Adoption" → **"The AI Adoption Framework"**. Four cards using the final framework copy (see below).
- **Header nav:** "What We Do" dropdown updated to four tracks. Aurum AI link removed from both desktop nav and mobile drawer.
- **Footer:** Tagline updated to `"AI Consultancy — from first automation to AI-native operations"`. Services list is now the four tracks only (Web & Systems Development removed). Phone `tel:` link corrected to `+265885535374`.
- **Metadata:** `app/layout.tsx` title, description, and keywords updated to AI-consultancy framing.
- **About page:** "Our Story" → "Who We Are" rewrite; "Our Mission" section removed; "Why Choose MidasCreed" → "Why Choose Us" with four new cards (No Hype / Built Into How You Work / Maintained Not Abandoned / Right-Sized).
- **Learn More page:** Matching rewrite — "Who We Are" copy, four-track services cards, updated "Why Choose Us" cards. Old Blockchain/AR/VR/Web3 content removed.
- **Blog:** Six old posts (Aurum, QUBE, TeleHealth, Empathic Voice, PayChangu, MCP) retired. Replaced with three placeholder posts: Framework, How We Work, Case Study — all marked "Full post coming soon."

### Public Site — Service Pages (shipped 2026-07-13)

Old service pages (`/services/ai`, `/services/ar`, `/services/web-design`, `/services/web3`) deleted. Four new pages created:

- `/services/awareness` — AI Audit & Awareness
- `/services/enablement` — AI Enablement
- `/services/integration` — AI Integration
- `/services/infrastructure` — AI Infrastructure

Each page uses the same structure as the old service pages: two-column hero (copy + image), "Projects We've Delivered" 3-card grid, CTA. All include `StarsBackground` and `ShootingStars` from `@/components/ui`. Content is placeholder — card text is labelled `[Placeholder]` pending real case study copy.

### The Four-Track Framework — Canonical Copy

| Track | Headline | Description |
|---|---|---|
| AI Audit & Awareness | "For businesses figuring out where AI actually fits." | A short, practical session mapping operations and showing plainly where AI could help — and where it honestly wouldn't. |
| AI Enablement | "Already experimenting with AI tools informally?" | Get the right one properly set up inside how the team works, with real training so it sticks. |
| AI Integration | "For businesses with a specific, repetitive workflow worth automating." | We audit it, build a working AI agent, and manage it as an ongoing service. |
| AI Infrastructure | "For organizations with more complex, large-scale AI needs." | Private deployment, orchestration across systems. |

### Company Dropdown Positioning Fix
The `NavigationMenuViewport` wrapper was anchored `left-0` which caused the Company dropdown to overflow off the right side of the screen. Changed to `right-0` / `justify-end` so it opens toward the left from the trigger. Applied in `components/ui/navigation-menu.tsx`.

### Data Model — Prospect & Payment Tables
Most of an engagement is a fixed, one-time-each sequence on one `Prospect` record. `Payment` is a separate related table (clients can have multiple payments).

```
model Prospect {
  id, name, tier, sector, country, source, assignedTo
  fitScore (0-5, optional), signalScore (0-5, optional)
  firstContactDate, followUp1Date, followUp1Done
  followUp2Date, followUp2Done
  breakupDate, breakupDone
  replied (Boolean)
  meetingDateTime, meetingType (video/phone/in-person), meetingLocation, meetingDone
  outcome — "dead_lead" | "building_agent" | "active_client"
  agentDescription, notes
  payments (relation to Payment[])
}

model Payment {
  id, prospectId, type ("one_time" | "monthly_retainer"), amount, currency, invoiced, paid, date
}
```

Day offsets (4/7/11 days) are named constants in one place.

### Engagement Flow — Four Stages, Progressive Disclosure
- **Stage 1 — Engaging:** First Contact → Follow-up 1 → Follow-up 2 → Breakup
- **Stage 2 — Traction:** Triggered by `replied = true`. Meeting fields + "No meeting — mark Dead Lead" branch.
- **Stage 3 — Resolution:** Triggered once meeting is done. Outcome selector.
- **Stage 4 — Revenue & Payments:** Triggered on Building Agent or Active Client outcome.

### Breakup Does Not Auto-Close
Marking Breakup done stops the follow-up sequence but leaves outcome unset. Prospect is fully re-enterable if they later reply.

### Terminology
Outcome values: **Dead Lead**, **Building Agent**, **Active Client** — not "Won."

---

## 5. Roadmap / Current Phase

**Live (as of 2026-07-13):**
- Full AI consultancy repositioning on all public-facing pages
- Four-track service pages (placeholder content)
- Four-tab internal dashboard (Prospects, Payments, Reports, Proof Points)
- Auth (NextAuth, hardcoded credentials)
- Prospect lifecycle management (four-stage progressive disclosure)
- Multi-payment per client

**Still outstanding:**
- Service page placeholder content → real case study copy for all four tracks
- Blog placeholder posts → full written articles
- Overview page rebuilt as "Needs Attention" dashboard (follow-ups due, meetings, uninvoiced payments, agent builds past target date)
- Monthly Excel export
- `agentBuildStatus` and `agentTargetDate` fields (enable "past target date" dashboard alert)
- Server-side route gating and `robots.txt` exclusion for `/dashboard` — assumed but not verified

---

## 6. Open Questions

- [ ] Server-side gating for `/dashboard` routes — confirmed in code or only assumed?
- [ ] How should recurring monthly retainer payments be logged — manually add a row each month, or auto-generate? Not yet decided.
- [ ] Email/SMS notification layer beyond the in-app dashboard — deliberately deferred, not decided against.
- [ ] Day-offset constants (4/7/11) — stay as direct code edits for now; revisit only if changed often.
- [ ] `/members` page — still listed in the nav with hardcoded team members. Needs review/removal or real team content.
- [ ] Service page images — four hero images needed for Awareness, Enablement, Integration, Infrastructure pages (currently using `placeholder.svg`).
- [ ] Blog articles — three placeholder posts need full written content. No confirmed timeline.

---

## 7. Changelog

| Date | Change |
|---|---|
| 2026-07-09 | Context Doc created. Consolidating all decisions from the engagement-tracker build sessions: data model, four-stage progressive-disclosure flow, auto-calculated follow-up dates, breakup/re-entry behavior, outcome renaming, Stage 2 branching. |
| 2026-07-13 | Major update. Capsule 11.0 shipped: full AI consultancy repositioning across homepage, header, footer, about, learn-more, and blog pages. Aurum AI removed from nav. Four-track framework established as canonical service structure. Four new service pages created (`/services/awareness`, `/services/enablement`, `/services/integration`, `/services/infrastructure`) with placeholder content. Company dropdown overflow bug fixed in `navigation-menu.tsx`. Old service pages (`/ai`, `/ar`, `/web-design`, `/web3`) deleted. |
