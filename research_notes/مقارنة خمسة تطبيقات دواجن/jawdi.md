# Jawdi (poultry farm-management app): competitor profile for Fallous

Research date: 2 December 2026. Every finding below was read on that date.

**How it was identified (read first).** No poultry farm-management app called "Jawdi" or "جودي" was found for an Arabic market. I searched "Jawdi poultry app", "تطبيق جودي للدواجن", "جودي تطبيق إدارة مزارع الدجاج اللاحم", "\"Jawdi\" app play.google.com" and "\"Jawdi\" éleveurs volaille Sénégal". The Arabic searches returned only unrelated apps: Dawajen Online (an Egyptian marketplace), Poultry Project, FlockFarm, Pietiq and FPS-Farms. The only poultry management product found under the exact name **Jawdi** is **Jawdi Platform** (jawdi.app). It is a French-language SaaS for poultry farmers in Senegal and West Africa, built from the GitHub repo `abdoumalickcisse3/avicare-platform`, which was formerly called "AviCare". It matches on name and domain (broiler and layer batch management), but **not** on the "Arabic market" guess. Unrelated products with similar names that I excluded: "Jawadi" (a horse marketplace on Google Play), "Jawwy" (STC telecom and delivery apps) and "Jawdati" (the Algerian ARPCE network-quality app). If the brief meant a different Arabic app, it was not findable online under these spellings.

Because Jawdi is pre-launch, nearly all evidence comes from the developer's public landing page and public GitHub docs. There are **no store listings, ratings or public reviews**.

---

## 1. Maker, market, launch, platforms, installs, ratings, last update

### Takeaway
Jawdi is a solo-founder, pre-revenue pilot. Abdou Malick Cisse in Dakar, Senegal holds the copyright (© 2026). It runs as a web app plus a sideloaded Android APK, plus an iPhone build for testers, and it is not on Google Play or the App Store. Install counts and ratings therefore do not exist. The latest public dated activity is from late October 2026.

### Cited Findings
- The landing page says the product is based in Dakar, Senegal and targets poultry farmers in West Africa. The site is in French, prices are in F CFA (XOF), and the contact is contact@jawdi.app with a WhatsApp link. No founders or team are named on the site. — [jawdi.app](https://jawdi.app)
- The README calls it "Plateforme SaaS multi-tenant de gestion d'élevage en Afrique de l'Ouest". Poultry is V1, with sheep, goats and cattle planned later. The licence is proprietary, "© 2026 Abdou Malick Cisse", all rights reserved. The repo shows about 1,077 commits on main, 1 star and 0 forks. It is a rebuild of an older project called `avicare-pro`. — [GitHub repo](https://github.com/abdoumalickcisse3/avicare-platform)
- Platforms:
  - Web app at app.jawdi.app.
  - Android APK downloaded straight from GitHub releases (`jawdi-1.0.0.apk`).
  - App Store and Google Play are both marked "bientôt" (coming soon). — [jawdi.app](https://jawdi.app)
- Android release "Jawdi Android 1.0.0" (tag `mobile-v1.0.0`, versionCode 2) is dated 29 October; the page shows no year, but the context makes it 2026. It is distributed as an APK "not through the Google Play Store", has no automatic updates, and push notifications are not yet working because the FCM key is missing. Its server is fixed to https://app.jawdi.app. — [GitHub release mobile-v1.0.0](https://github.com/abdoumalickcisse3/avicare-platform/releases/tag/mobile-v1.0.0)
- A tester changelog dated 12 Oct 2026 describes iPhone features, which implies an iOS tester build exists. It says push notifications are "untested on a real iPhone". — [testeurs-nouveautes-2026-10-12](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/testeurs-nouveautes-2026-10-12.html)
- Tech stack: Spring Boot 3.4 / Java 21 / PostgreSQL 16 / Redis on the backend, Next.js 16 + React 19 + MUI on the web, React Native (Expo/EAS) on mobile. — [GitHub repo](https://github.com/abdoumalickcisse3/avicare-platform)
- Version history: 0.1.0-setup on 2026-05-25, then 0.7.0-poultry-layer (2026-06-11), 0.8.0-health (2026-06-13) and 0.9.0-inventory (2026-06-15). Batch closure landed on 2026-09-02, followed by an "Audit C2" round on 2026-09-02/03. — [CHANGELOG](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/CHANGELOG.md)
- Go-to-market timeline:
  - Phase 0: five farms over two cycles, mid-Aug to mid-Nov 2026.
  - Phase 1 "Pack Preuve": 12–15 farms, mid-Nov to mid-Dec 2026.
  - Phase 2: first B2B2C partner, Dec 2026 to Feb 2027.
  - Phase 3: monetisation from Q1 2027, conditional. — [11-go-to-market.md](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/11-go-to-market.md)

### Inferences
- As of Dec 2026, Jawdi is probably in or just past "Phase 1" with a dozen or fewer pilot farms. Real usage is tiny.
- Senegal is the first market, so Jawdi does not overlap directly with Algeria today. Its French-first, CFA-denominated design is still the closest analogue to a francophone Maghreb product.

### Gaps
- There are no Google Play or App Store listings, so there are no install counts, ratings, "What's new" or store reviews.
- No press coverage or YouTube demos turned up. A search for "Jawdi" combined with Senegalese poultry returned nothing.
- The exact launch date of the web app was not found.

---

## 2. Feature list and how it works

### Takeaway
On paper, Jawdi is broader than most small-farmer apps. It covers broiler and layer batches, daily entries, weigh-ins against strain targets, FCR, feed formulas and stock, vaccination programmes by strain and age, treatments with withdrawal periods, orders, invoices, credit, a per-batch P&L, owner/manager/farmer/vet/buyer roles, offline sync, WhatsApp alerts and a voice "Jawdi IA". Several of these pieces are recent and unevenly finished.

### Cited Findings
**Batches and daily entry**
- Each batch ("lot") tracks headcount, day-by-day progress, growth against the strain target, FCR ("IC") and an estimated maturity date, for broilers and layers. Mortality is entered daily and shown on the dashboard. — [jawdi.app](https://jawdi.app)
- Daily entries cover mortality, feed, water, weight and observations. Sample weigh-ins compute ADG (GMQ), FCR (IC) and uniformity, and `GrowthAnalysisService` projects maturity. Sprint B1 is marked delivered. — [01-roadmap-v1.md](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/01-roadmap-v1.md)

**Strain curves**
- The roadmap names a strain catalogue (Cobb 500, Ross 308, ISA Brown). It does **not** state where the reference curve data comes from. — [01-roadmap-v1.md](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/01-roadmap-v1.md)
- The landing page says weigh-ins are plotted "against the strain's target curve". — [jawdi.app](https://jawdi.app)

**Mortality bug**
- The CHANGELOG records a bug fix: sales were wrongly counted as deaths on both server and mobile. Both now read the mortality event log. — [CHANGELOG](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/CHANGELOG.md)

**Feed and stock**
- 0.9.0 added stock items, movements (IN/OUT/ADJUSTMENT), purchase orders and feed formulas. Daily records can optionally decrement stock. — [CHANGELOG](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/CHANGELOG.md)
- Feed formulas are broken down by ingredient, with cost per 100 kg and low-stock alerts. — [jawdi.app](https://jawdi.app)
- Oct 2026 additions:
  - Catalogue items appear at zero stock, so alert thresholds can be set before any purchase.
  - Item names are in French (e.g. "Maïs concassé").
  - A "Répartir" button rescales formula shares to 100%.
  - Workers can record stock movements from the iPhone.
  - Per-batch consumption views. — [testeurs 2026-10-12](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/testeurs-nouveautes-2026-10-12.html)
- There is no Démarrage/Croissance/Finition phase model. Feed is modelled as farm-made formulas from ingredients, which suits West African "provenderie" practice. This is my reading of the formula feature, not a stated fact.

**Vaccination and health**
- 0.8.0 added a vaccination calendar with done, upcoming and late statuses, plus in-app alerts for late vaccines. Email and SMS were deferred. — [CHANGELOG](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/CHANGELOG.md)
- Since Oct 2026, a platform vaccination programme can be copied and edited: name, target breeds, and each step (vaccine, **age**, route, mandatory or optional). — [testeurs 2026-10-12](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/testeurs-nouveautes-2026-10-12.html)
- The landing page lists vaccine schedules by strain, overdue alerts, active treatments, **withdrawal periods for meat and eggs**, and vet visits. — [jawdi.app](https://jawdi.app)

**Sales, debts, finance**
- Orders run through a 5-state workflow (PENDING → CONFIRMED → IN_PROGRESS → DELIVERED, or CANCELLED). There are also deliveries, invoices and payments. Client credit uses **non-blocking** alerts on outstanding balances. Amounts are excl. VAT only. — [00-vision-strategique.md](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/00-vision-strategique.md)
- The landing page lists customer balances with credit limits and unpaid amounts. — [jawdi.app](https://jawdi.app)
- **Sale per head or per kg** was added after pilot feedback (doc dated 24 Sep 2026). How it works:
  - The pricing mode is chosen line by line in the cart.
  - "Au poids" pre-fills the weight as head count × the batch's last average weight, and the user can overwrite it with the scale reading.
  - The invoice shows the billed weight and keeps the head count in the label, e.g. "Poulet de chair (80 sujets)".
  - Head count always reduces the batch's live stock. — [pilote-maurice-reponse-retours](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/pilote-maurice-reponse-retours.html)
- Expenses are recorded by category (feed, chicks, vet/medicines, equipment), with revenue and margin per batch and per farm. — [jawdi.app](https://jawdi.app)

**Cost and profit method**
- Batch closure (2026-09-02) values the feed consumed at closure, records chick cost, and **freezes** the end-of-cycle report. Closed batches can be compared. — [CHANGELOG](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/CHANGELOG.md)
- Chick price was originally entered only at closure. Since Sep 2026 there is an optional "Prix par poussin (FCFA)" at batch creation, editable at any time. It feeds the farm financial dashboard before closure. — [pilote-maurice-reponse-retours](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/pilote-maurice-reponse-retours.html)
- The roadmap defines cost per bird and margin (B6). Its only example is "aliment 500 000 F + traitements 50 000 F = 550 000 F". It **does not specify** how mortality or partial sales enter cost per bird. — [01-roadmap-v1.md](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/01-roadmap-v1.md)

**Reports**
- Planned: PDF reports (batch, financial, health) and an Excel export. The vision document mentions A5 print formats "since paper is still used in Senegal". — [01-roadmap-v1.md](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/01-roadmap-v1.md); [00-vision-strategique.md](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/00-vision-strategique.md)
- The Sep 2026 audit mentions client-side **CSV and PDF** exports. Excel is not mentioned. — [CHANGELOG](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/CHANGELOG.md)

**Multi-farm and roles**
- Farm-level roles and their default permissions:
  - OWNER: `*` (everything).
  - MANAGER: poultry, health, commercial and inventory fully; finance and settings read-only.
  - FARMER: poultry and health read/write.
  - VETERINARIAN: health read/write, poultry read.
  - BUYER: commercial and finance read, and sees only their own orders.
- Permissions are stored per membership and can be overridden one by one. — [05-securite-rbac.md](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/05-securite-rbac.md)
- One account can belong to several farms with a different role on each. Members are invited by WhatsApp. **Open sign-up is closed**: new accounts are created by an existing farm adding a member. Login is by phone number or e-mail, with a selector for 16 countries. — [testeurs 2026-10-12](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/testeurs-nouveautes-2026-10-12.html)
- Planned plan quotas cap farms at 1, 3, 10 or unlimited. — [00-vision-strategique.md](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/00-vision-strategique.md)

**Offline sync**
- The app keeps a local offline queue. Re-sent entries are idempotent ("a mortality or weighing saved offline is counted once"). A sync banner shows "hors ligne / en attente / en échec", and a network drop no longer logs the user out. — [testeurs 2026-10-12](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/testeurs-nouveautes-2026-10-12.html); [release 1.0.0](https://github.com/abdoumalickcisse3/avicare-platform/releases/tag/mobile-v1.0.0)
- Conflicts are resolved last-write-wins by default. — [01-roadmap-v1.md](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/01-roadmap-v1.md)

**WhatsApp alerts**
- Low stock, abnormal mortality, overdue vaccination and late invoices are sent by WhatsApp, which the docs call "the main channel". Because of this, every account needs a phone number. — [release 1.0.0](https://github.com/abdoumalickcisse3/avicare-platform/releases/tag/mobile-v1.0.0); [testeurs 2026-10-12](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/testeurs-nouveautes-2026-10-12.html)

**Voice and AI ("Jawdi IA")**
- The strategy is dated 28 Jul 2026. Its stated principle is "Voix d'abord, texte ensuite". The flow:
  1. The user presses a big mic button.
  2. An LLM extracts only the intent and the entities.
  3. Deterministic services validate the entry (stock, RBAC, credit).
  4. A confirmation card is shown **and read aloud**.
  5. The user confirms with one tap.
  6. The entry is posted through the offline queue.
- If the request is ambiguous, Jawdi asks one clarification question at a time. Money and health actions always need human confirmation, and the LLM never produces amounts itself.
- French ships first. Wolof and Pulaar voice are a later phase, and local ASR is flagged as the main technical risk.
- The LLM provider is undecided. Phase 1 is a single end-to-end action: **recording a mortality**.
- Source: [12-assistant-ia-strategie.md](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/12-assistant-ia-strategie.md)
- By Oct 2026 the iPhone build had offline dictation (on-device recognition with network fallback), a speaker button on replies, and an assistant "with a face and a name". — [testeurs 2026-10-12](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/testeurs-nouveautes-2026-10-12.html)

**Languages and currency**
- V1 is French only. Wolof and English are planned for V2. Currency is XOF (FCFA), with multi-currency in the design. — [00-vision-strategique.md](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/00-vision-strategique.md)
- No Arabic support is mentioned anywhere.

**Layers**
- Egg collection, tray stock and flock attrition. — [jawdi.app](https://jawdi.app)

### Inferences
- The project documents contradict each other on progress. The roadmap marks health, stock, finance and mobile sprints as "non commencé", but the CHANGELOG and the Oct 2026 tester notes show them shipped. The roadmap is stale, so treat the CHANGELOG and tester notes as current.
- The partial-sales and mortality costing logic is not documented. Given the CHANGELOG bug where sales were counted as deaths, this area looks fragile. Fallous's explicit weighted-average or partial-sale costing could be a differentiator.
- I found no day/night mortality split. I found no feed-phase model (Démarrage/Croissance/Finition), only ingredient formulas.

### Gaps
- No source is given for the strain reference curves, and I could not confirm whether Cobb or Ross curves are actually loaded.
- The FCR formula is not documented, so it is unclear whether it is computed on live birds or on birds placed.
- The exact cost-per-bird formula is unknown.
- Whether the PDF exports are produced on mobile or only on the web is unknown.

---

## 3. Pricing model and payment methods

### Takeaway
Jawdi is free during the pilot, with all V1 modules active and no card required. Paid tiers are drafted at FCFA 15,000–45,000 a month but not published. Monetisation is planned mainly through B2B2C partners such as feed suppliers and vets, with farmers free or subsidised. Payment is by Wave or other mobile money, recorded manually at first.

### Cited Findings
- The landing page says "Gratuit pendant le pilote · Sans carte bancaire". Future prices are "indicative", and cooperatives and feed suppliers get a "tarif réseau". — [jawdi.app](https://jawdi.app)
- Indicative monthly bundles:

  | Bundle | Price (XOF/month) | Animal quota |
  |---|---|---|
  | Starter Volaille | 15,000 | 100 |
  | Pro Volaille | 25,000 | 3,000 |
  | Tabaski Edition (seasonal) | 20,000 | not stated |
  | Ferme Complète | 45,000 | 10,000 |

  ADR-019 (2026-10-29) reopens pricing only once there are "dix fermes avec au moins une saisie dans les trente derniers jours". — [00-vision-strategique.md](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/00-vision-strategique.md)
- Self-serve subscription was removed (ADR-009). Pilot farms get 6 months free, then −50% for life. On partner farms, the partner pays and the farmer is free or subsidised. — [11-go-to-market.md](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/11-go-to-market.md)
- Payment methods:
  - The go-to-market doc names Wave, recorded manually, with a gateway later if volume justifies it. — [11-go-to-market.md](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/11-go-to-market.md)
  - The vision doc lists Wave, Orange Money and Free Money, with payment proofs only in V1. — [00-vision-strategique.md](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/00-vision-strategique.md)
- Sales channels:
  - A WhatsApp Business number and a WhatsApp group for pilots.
  - A 3-minute voice demo sent over WhatsApp, with a Wolof version planned.
  - Referral: each pilot introduces 1–2 farmers.
  - Warm introductions to the pilots' feed suppliers. — [11-go-to-market.md](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/11-go-to-market.md)
- Running cost: about €8 a month for a Hetzner CX32 server. — [11-go-to-market.md](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/11-go-to-market.md)

### Inferences
- FCFA 15,000 is about €23 a month. If the price lands near that, it is high for smallholders, which probably explains the shift to partner-paid (B2B2C) sales. This is similar to Fallous's offline-licence-key approach in that neither relies on card payments.

### Gaps
- No final published price exists.
- It is unknown which features are paywalled per tier beyond the module and quota mapping.

---

## 4. Onboarding and daily-entry UX

### Takeaway
Onboarding is invitation-only, since open sign-up is closed, and uses phone-number login. The daily-entry design centres on a voice button plus a confirmation card. Tap counts are not published.

### Cited Findings
- New users must be added by an existing farm, get a WhatsApp invite, and a phone number is required. — [testeurs 2026-10-12](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/testeurs-nouveautes-2026-10-12.html)
- Voice entry goes from a big mic button to a confirmation card read aloud, then a single tap to validate. Mortality is the first action supported. — [12-assistant-ia-strategie.md](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/12-assistant-ia-strategie.md)
- Smaller UX fixes:
  - Decimal commas are accepted ("2,4 kg").
  - Forms rise above the iPhone keyboard.
  - Retry buttons appear on load errors.
  - A warning appears when a list exceeds 500 rows.
  - Dashboards use thin bars instead of tiles. — [testeurs 2026-10-12](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/testeurs-nouveautes-2026-10-12.html)
- The landing page counters ("minutes per entry", etc.) show zeros, which suggests they are placeholders. — [jawdi.app](https://jawdi.app)
- The founder's field survey of 17 Senegalese farmers (5–8 Feb 2026) found:
  - 13/17 cite feed among their top-3 problems.
  - 12/17 lost money for lack of tracking.
  - 11/17 keep records in a notebook or from memory.
  - 7/17 lack reliable internet at the farm. — [jawdi.app](https://jawdi.app)

### Inferences
- Taking open sign-up away and making the Android app a sideloaded APK with manual updates adds real friction for a farmer finding it alone. Fallous's installable PWA with no store can be "open the link and go".

### Gaps
- No measured tap count or screen flow for a manual (non-voice) daily mortality and feed entry.
- No screenshots were reviewed.

---

## 5. User reviews and feedback

### Takeaway
There are **no public user reviews**: no store listing, no YouTube, no Facebook. The only user feedback available is in the developer's own pilot-response document. It contains two concrete complaints from a pilot farmer and no recorded praise.

### Cited Findings
- **Complaint 1:** broilers are sold by weight, not per head. The farmer said, in French, "On ne vend pas les poulets de chair à l'unité" ("We don't sell broilers by the unit"). Jawdi responded by adding per-kg sale lines. — [pilote-maurice-reponse-retours](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/pilote-maurice-reponse-retours.html)
- **Complaint 2:** chick cost could only be entered at batch closure, 6–8 weeks later. The farmer wanted to enter it "dès la réception" ("as soon as the chicks arrive"). Jawdi responded by adding an optional price per chick at batch creation. — same source, dated 24 Sep 2026
- "Maurice" is either the pilot's first name or Mauritius (French "Maurice"); the source does not make it clear.
- Searches for "Jawdi" with Senegalese poultry terms returned no media coverage. — [WebSearch results, 2 Dec 2026, no hits]

### Inferences
- Both complaints point at exactly what Fallous already prioritises: sales by weight and cost of chicks from day one. This suggests these needs are universal across markets.

### Gaps
- No ratings, review counts or Arabic reviews exist, because the app is not on the stores and the target market is not Arabic-speaking.

---

## 6. Ideas worth copying and weaknesses to exploit

### Takeaway
Jawdi has thoughtful patterns for low-literacy, low-connectivity users that Fallous could copy. Its weaknesses are being pre-launch, sideloaded, French-only, focused on Senegal, with undocumented costing for partial sales.

### Cited Findings (ideas worth copying)
- **Voice entry with guardrails.** The LLM only extracts intent and entities. A deterministic validator checks the entry, a confirmation card is read aloud, and the user confirms with one tap. The entry is then queued offline. The LLM never produces money values. — [12-assistant-ia-strategie.md](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/12-assistant-ia-strategie.md)
- **WhatsApp as the alert channel** for abnormal mortality, low stock, overdue vaccines and late invoices. — [release 1.0.0](https://github.com/abdoumalickcisse3/avicare-platform/releases/tag/mobile-v1.0.0)
- **Weight pre-fill for per-kg sales.** Head count × last average weight, which the user can overwrite with the scale reading. Invoices keep the head count in the label. — [pilote-maurice](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/pilote-maurice-reponse-retours.html)
- **Idempotent offline re-sends** and a clear three-state sync banner. — [testeurs 2026-10-12](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/testeurs-nouveautes-2026-10-12.html)
- **Editable vaccination programmes**, copied from a platform template with age-based steps. — same source
- **Seasonal "Tabaski" bundle** tied to the feast-day demand peak. For Algeria, the equivalent would be the Ramadan and Eid demand spikes. — [00-vision](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/00-vision-strategique.md)
- **B2B2C distribution through feed suppliers and vets** who pay for or subsidise farmer accounts. — [11-go-to-market.md](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/11-go-to-market.md)
- **Freezing the closed-batch report** and comparing closed batches. — [CHANGELOG](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/CHANGELOG.md)

### Cited Findings (weaknesses)
- Not on any store. The Android APK is sideloaded, has no auto-update, and push notifications are not working. — [release 1.0.0](https://github.com/abdoumalickcisse3/avicare-platform/releases/tag/mobile-v1.0.0)
- French only, with no Arabic. Wolof voice is a later phase. — [00-vision](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/00-vision-strategique.md)
- Invite-only accounts. — [testeurs 2026-10-12](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/testeurs-nouveautes-2026-10-12.html)
- The cost per bird with mortality and partial sales is not documented. A sales-counted-as-deaths bug was found and fixed in Sep 2026. — [01-roadmap-v1.md](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/docs/01-roadmap-v1.md); [CHANGELOG](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/CHANGELOG.md)
- Excel export is not confirmed; only CSV and PDF are. — [CHANGELOG](https://raw.githubusercontent.com/abdoumalickcisse3/avicare-platform/main/CHANGELOG.md)
- No user base or reviews yet. — [jawdi.app](https://jawdi.app)

### Inferences
- The stack is heavy for a solo founder: Spring Boot, Next.js, React Native and Redis. Combined with a WhatsApp dependency and an LLM in the loop, running costs and complexity are higher than for an offline-first PWA. Fallous can compete on zero-install, a free tier and Darija voice.
- Jawdi is not a direct competitor in Algeria today. It is better used as a design reference, especially for its voice safeguards and B2B2C partner model.

### Gaps
- No user-validated evidence that the voice feature works for farmers.
- No pilot usage metrics.
