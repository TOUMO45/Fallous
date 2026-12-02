# Poultrya: profile of a poultry farm-management ERP (researched 2 Dec 2026)

How I identified it: searches for "Poultrya" on Google Play, the App Store and the general web, and in Arabic ("بولتريا") and Urdu ("پولٹریا"), found no store app with that name. Search engines kept suggesting similar names (PoultryApp, Poultry Pro, PoultryPal, Dwagen), and none of those is Poultrya. The only product actually named "Poultrya" is the web ERP at poultrya.com, which describes itself as "a cloud-based poultry ERP for hatchery, broiler and layer operations". Because it is a poultry farm-management product with a Broiler module, it is the one profiled here. Almost every fact below comes from the vendor's own site, so it describes what the vendor claims, not what has been independently checked. Note also that the WebFetch tool summarises pages rather than returning them word for word, so exact wording should be re-checked on the live page before anyone quotes it.

## 1. Who makes it, market, launch date, platforms, installs, ratings, last update

### Takeaway
Poultrya is a young (V1.0, "© 2026") web-only ERP (an installable web app, with no Play Store or App Store listing) aimed at Pakistani poultry businesses, with English and Urdu. The site names no legal company, and because it is not in the app stores there are no install counts or store ratings.

### Cited Findings
- Footer: "© 2026 Poultrya", version "V1.0 · Autumn release". It calls itself "The first multi-species poultry ERP for hatchery, broiler and layer operations" — [poultrya.com](https://poultrya.com); [FAQ](https://poultrya.com/faq)
- The site lists sister platforms "from the same team": maveshiwala.com, pakpedigree.com, maveshibids.com, khetq.com and bushwala.com. These look like Pakistani livestock and agriculture marketplaces — [poultrya.com](https://poultrya.com)
- No company name, address or registered country is given. Contact is a form that opens WhatsApp. The WhatsApp number starts with +92 (Pakistan), and the FAQ says the platform was built with Pakistani farms in mind — [FAQ](https://poultrya.com/faq); [How it works](https://poultrya.com/how-it-works)
- Platforms: "no Play Store or App Store download". It is a web app installed from the browser on Android, iPhone/iPad or a computer, and opens full screen from the home screen — [Mobile app page](https://poultrya.com/mobile-app)
- Updates: when a new version is out, the app shows "update ready" on the next open, and unsent records are kept — [Mobile app page](https://poultrya.com/mobile-app)
- Data is hosted on DigitalOcean servers managed through Laravel Forge, outside Pakistan — [FAQ](https://poultrya.com/faq)
- Recent blog posts are dated 24 Oct 2026 (feed mill), 28 Oct 2026 (withdrawal period) and 5 Nov 2026 (hen-day vs hen-housed), so the site is being updated actively as of Nov 2026 — [How it works](https://poultrya.com/how-it-works) (blog dates as summarised from the site)
- A search for founders or a company behind Maveshiwala and PakPedigree found nothing — [web search, no relevant result](https://dailytimes.com.pk/?p=1348146) (unrelated results only)

### Inferences
- The tech stack is probably Laravel/PHP, since it is hosted through Laravel Forge.
- "Autumn release V1.0" plus blog posts from Oct–Nov 2026 suggest a public launch around autumn 2026. That is a guess, as no launch date is stated.
- It is a small team that also runs several Pakistani agri marketplaces, not an established ag-software vendor.

### Gaps
- Legal entity, founders, headcount, funding, number of customers: none are published.
- Install counts and ratings do not exist (no store listing). User numbers are unknown.

## 2. Full feature list

### Takeaway
Poultrya is a broad, ledger-backed ERP (hatchery, broiler, layer, feed mill, breeder and rearing, plus maintenance, sales and dispatch, analytics and an AI assistant). It is strongest on audit trail, withdrawal-period enforcement and stock-linked feed and medicine. It is weak on output: CSV only, PDF only through the browser's print dialog, no Excel or PDF reports. It sends no SMS, WhatsApp or push reminders, offers Urdu only through machine translation, has no voice data entry, and does not describe how it handles partial sales or mortality in costing.

### Cited Findings
**Flock/batch creation and bird count**
- Each flock is set up with cycle, shed, breed, hatch date, birds housed, placement weight, target harvest age and chick price. Chick cost posts to the ledger — [Broiler module](https://poultrya.com/features/broiler)
- Daily record fields: "deaths, birds left, body weight, water, light, ammonia and notes" (plus light hours and lux). Culls are logged as well. There is no day/night split of mortality — [Broiler module](https://poultrya.com/features/broiler); [How it works](https://poultrya.com/how-it-works)
- Mortality is shown per day and cumulatively. An alert fires if deaths rise after a medicine is given — [Broiler module](https://poultrya.com/features/broiler); [Health & biosecurity](https://poultrya.com/features/health-and-biosecurity)

**Feed: purchase, consumption, stock, FCR**
- "Feed issued from the store becomes the day's feed intake." Consumption is never typed separately, and the same issue figure drives FCR, the stock balance and flock cost — [Broiler module](https://poultrya.com/features/broiler)
- Feed rounds on the "stage programme" are a checklist only and do not issue feed. Feed purchase tracking is not described on the broiler page — [Broiler module](https://poultrya.com/features/broiler)
- Feed and stock tools are "included with every account". There is a feed-mill module with recipes and stock, and alerts for low feed stock and expiring feed or medicine lots — [Pricing](https://poultrya.com/pricing); [FAQ](https://poultrya.com/faq)
- FCR = feed used ÷ live weight gained (the guide's example: 32,800 kg ÷ 20,500 kg = 1.6). It uses feed issued to the flock plus the flock's own weights and counts. How dead birds are treated in FCR is not stated — [Broiler module](https://poultrya.com/features/broiler)
- EPEF appears on the executive dashboard from day 28 — [Broiler module](https://poultrya.com/features/broiler)

**Weights and growth curves**
- Body weight is entered on weighing days and "shown against the breed standard for the flock's age" — [Broiler module](https://poultrya.com/features/broiler)
- "Live Weighing" takes up to 500 individual bird weights and computes average, SD, CV% and uniformity (share of birds within ±10% of the average). The average is saved to the daily record. Weights are typed in, and there is no scale, sensor or controller integration — [Broiler module](https://poultrya.com/features/broiler); [FAQ](https://poultrya.com/faq)
- No breed standard (Cobb, Ross, etc.) or source for one is named. The guide tells users to use their strain's breeder guide — [Broiler module](https://poultrya.com/features/broiler)

**Vaccination, medicine, withdrawal**
- Vaccine schedules come from the vet or supplier, not from Poultrya. Broilers use "stage programmes" with a vaccine checklist on a stages calendar and a "Today" list. Marking a vaccine done creates a treatment record and deducts it from medicine stock — [Broiler module](https://poultrya.com/features/broiler); [Health & biosecurity](https://poultrya.com/features/health-and-biosecurity)
- A daily check at 08:00 flags overdue vaccinations, in the app only — [Health & biosecurity](https://poultrya.com/features/health-and-biosecurity)
- Medicine stock is kept in lots with expiry dates and issued oldest lot first. Treatment fields: medicine, dose, number of birds, route, reason, vet and withdrawal dates — [Health & biosecurity](https://poultrya.com/features/health-and-biosecurity)
- Withdrawal enforcement: "Each treatment record holds meat and egg withdrawal start and end dates". Sales orders for a flock still in withdrawal are blocked and the manager gets an alert — [Health & biosecurity](https://poultrya.com/features/health-and-biosecurity)
- Other alerts: repeat antibiotic use within 30 days, mortality rising after medication. There is a visitor log and a biosecurity log (category, severity, compliance) — [Health & biosecurity](https://poultrya.com/features/health-and-biosecurity)

**Expenses, sales, debts, costing**
- Ledger postings: chick cost at placement, feed as issued, stock issues, pay runs (labour by house) and sales payments. Free-form direct expense entry is not described — [Broiler module](https://poultrya.com/features/broiler)
- Harvest: cage weights are linked to a sales order. Settlement shows the farmer's net weight against the customer's, the difference %, disputes and the agreed price per kg. Harvest alerts cover underweight, overweight, order shortfall, delay and overstock. Sales are priced per kg, and per-head sales are not mentioned — [Broiler module](https://poultrya.com/features/broiler)
- The Sales & Dispatch add-on covers orders, fleet tracking, customer records and payments, and automatic inventory deduction — [poultrya.com](https://poultrya.com)
- Flock profit and loss is "built from the ledger as the cycle runs". The site advertises "cost per kg and profit per batch". Advanced Analytics adds budgets vs actuals and shed availability — [poultrya.com](https://poultrya.com); [Broiler module](https://poultrya.com/features/broiler)
- No bank or payment-gateway connection — [FAQ](https://poultrya.com/faq)

**Reports and exports**
- CSV export on about 20 screens. "Any screen can be printed from the browser" and saved as PDF from the print dialog. Poultrya does not generate PDF or Excel reports itself, and has no scheduled or emailed reports — [FAQ](https://poultrya.com/faq)

**Multi-farm, roles, audit**
- Multi-farm: each farm has its own GPS point, field-report link and QR code, and weather forecast. Integrated companies can run hatchery, rearing, broiler, layer and breeder modules together — [FAQ](https://poultrya.com/faq)
- Roles named: Administrator, Farm Manager, Shed Worker, Financial Controller, and Owner is mentioned. The homepage hero says "five user roles, owner to shed worker". Users see only the farms and screens their role allows — [How it works](https://poultrya.com/how-it-works); [poultrya.com](https://poultrya.com); [Mobile app page](https://poultrya.com/mobile-app)
- Audit log of who entered or changed each record. Locked records are corrected with adjustment entries, and owners and auditors can see both the original and the correction — [FAQ](https://poultrya.com/faq)
- Public field-report link or QR code per farm: anyone can report an issue without logging in (urgency, GPS, photos, voice notes). Managers move it from open to in progress to resolved — [How it works](https://poultrya.com/how-it-works)

**Offline mode**
- Broiler and layer daily records, text-only field reports and attendance can be entered offline and synced later "without duplicates". Stock, sales, payments and other money entries "are never queued offline" and need a connection. The first sign-in on a device needs a connection, and pages must be opened once while online to be readable offline — [Mobile app page](https://poultrya.com/mobile-app); [FAQ](https://poultrya.com/faq)

**Voice, AI, languages, currency**
- Voice: voice notes can be attached to field reports (online only). There is no voice data entry — [Mobile app page](https://poultrya.com/mobile-app)
- "Poultrya Assistant" answers 52 fixed questions from the company's own figures, "does not invent numbers" and does not write records. There is no free-form chatbot or forecasting. An optional, per-company AI photo check sends a bird photo to Anthropic's Claude and suggests up to three possible conditions with a vet disclaimer — [FAQ](https://poultrya.com/faq); [Health & biosecurity](https://poultrya.com/features/health-and-biosecurity)
- Languages: an EN/اردو toggle. The FAQ says in-app Urdu comes "through Google Translate", with right-to-left layout for Urdu and Arabic and other Google Translate languages working the same way. It is machine translation with no human-checked Urdu. There is no native Arabic or French — [FAQ](https://poultrya.com/faq)
- Currency: each company sets its own currency, timezone, weight unit (kg or lb) and financial year — [FAQ](https://poultrya.com/faq)
- Out of scope: no processing or slaughterhouse screens, lab results or certificates, automatic diagnosis or outbreak prediction — [FAQ](https://poultrya.com/faq); [Health & biosecurity](https://poultrya.com/features/health-and-biosecurity)

### Inferences
- Arabic and French would work only through Google Translate in the browser. For Algerian users, that means unreliable agricultural terms and no Darija.
- Because feed intake comes only from store issues, the feed figure is consistent but cannot be recorded quickly in the shed. A worker who just pours a sack cannot log it unless a store issue is made, and store issues need a connection. Offline feed logging is therefore effectively impossible (inferred from the offline rules).
- The costing method is ledger-based (accrual postings per flock). The site never explains how cost per bird or per kg changes after a partial sale or after deaths, which is the area Fallous handles explicitly.

### Gaps
- Exact formulas for cost per bird or per kg, partial-sale handling, and whether mortality is charged to the surviving birds: not published.
- Whether breed standard curves ship pre-loaded, and from which breeder guide: not stated.
- Debts and receivables beyond "customer records and payments" (for example supplier credit, ageing): not described.
- Whether vaccine schedules can be set by bird age (day N) rather than by stage: unclear.

## 3. Pricing model

### Takeaway
B2B subscription quoted by sales: "from $27 per module, per month" in USD, with Feed & stock and Health tools included. There is no self-serve sign-up, no free trial and no online checkout, and payment methods are not listed.

### Cited Findings
- "Starting from $27 per module, per month". "All prices in US dollars". Modules: Hatchery, Broiler ("Most used") and Layer. The "Choose" and "Ask about pricing" buttons lead to the contact page — [Pricing](https://poultrya.com/pricing)
- Feed & stock and Health tools are included with every account. Add-ons (Maintenance, Sales & Dispatch, Advanced Analytics, Assistant) have no published prices — [poultrya.com](https://poultrya.com); [Pricing](https://poultrya.com/pricing)
- No self-serve trial. Accounts are created by the Poultrya team, and a demo with a sample farm (4 houses, 2 broiler flocks, 1 layer flock) is available on request — [FAQ](https://poultrya.com/faq)
- No online checkout, and payment methods are not listed. Pricing is "per company and per module" — [FAQ](https://poultrya.com/faq)
- The marketing ROI example (labelled illustrative) models a 300,000-egg hatchery with about $3,200 gain per cycle against a $27/month fee — [poultrya.com](https://poultrya.com)

### Inferences
- $27/month per module (about $324/year) is priced for commercial or integrated operations, not small Algerian broiler farmers with one or two batches a year. A small farmer would pay all year even between batches.

### Gaps
- Annual discount, user or farm limits, add-on prices, PKR price, and how payment is actually collected: not published.

## 4. Onboarding and daily-entry UX

### Takeaway
Onboarding is done by the vendor's team (contact on WhatsApp, the team creates the account and switches on modules). Daily entry is a single phone form per shed (mortality, birds left, weight, water, light, ammonia, notes) that works offline. No tap counts, screenshots or videos are public, so how simple it really is cannot be confirmed.

### Cited Findings
- Onboarding steps: contact via the form or WhatsApp; the team creates the company account and first login, enables modules and quotes; the user sets currency, timezone, weight unit and financial year; loads the demo farm; then adds farms, sheds, flocks and staff with roles. Users are asked to prepare farm locations, sheds, current flocks (breed, hatch date, numbers), staff list, and feed and medicine stock beforehand — [FAQ](https://poultrya.com/faq)
- Daily entry (broiler): open the app, enter mortality, then birds, body weight, water, light hours and lux, ammonia and notes, then save. Feed is not typed (it comes from store issues). The entry works offline — [How it works](https://poultrya.com/how-it-works)
- The site says Poultrya is designed for farm operators, not IT staff, and that onboarding support is provided — [FAQ](https://poultrya.com/faq)

### Inferences
- The daily form has many fields (water, lux, ammonia), which suits integrators but is heavy for a small Algerian farmer who mainly wants deaths, feed sacks and money.
- Vendor-created accounts mean a slow start: a farmer cannot try it the same day.

### Gaps
- Number of taps or screens, defaults or pre-fill, and whether yesterday's values carry over: not documented. No YouTube demo was found.

## 5. User reviews (praise and complaints)

### Takeaway
No public user reviews of Poultrya were found anywhere: not on app stores (it isn't listed), Reddit, YouTube, Facebook, G2 or Capterra-style directories.

### Cited Findings
- No Play or App Store listing exists, so there are no store ratings or reviews — [Mobile app page](https://poultrya.com/mobile-app)
- Searches for Poultrya on review and directory sites and social platforms returned only other poultry ERPs (PoultryCare, PoultryOS, PoultryPlan) and nothing on Poultrya — [G2 poultry ERP alternatives](https://www.g2.com/products/poultry-farming-erp/competitors/alternatives); [SourceForge PoultryOS](https://sourceforge.net/software/product/PoultryOS/)
- The only search-indexed page from the domain was its own mobile-app page — [poultrya.com/mobile-app](https://poultrya.com/mobile-app)

### Inferences
- The product is too new or too small (V1.0, 2026, sales-led) to have a review footprint. Any statement about user sentiment would be speculation.

### Gaps
- Praise and complaints: none found. The searches covered English, Arabic (بولتريا) and Urdu (پولٹریا) queries plus review-directory queries. Facebook, Instagram and YouTube were not browsed directly with a logged-in account.

## 6. Distinctive ideas worth copying, and weaknesses to exploit

### Takeaway
Ideas worth copying: blocking sales while a flock is in a withdrawal period; a no-login field-report link or QR code per farm; Live Weighing with CV% and uniformity; correction-by-adjustment with an audit log; and an "assistant" that only answers from the user's own numbers. Weaknesses Fallous can exploit: no native Arabic, French or Darija; no voice entry; no real PDF or Excel reports; no SMS, WhatsApp or push reminders; money entries don't work offline; no self-serve or free tier; USD pricing per module; and no stated method for partial sales or mortality in costing.

### Cited Findings
- Withdrawal enforcement blocks sales orders and alerts the manager — [Health & biosecurity](https://poultrya.com/features/health-and-biosecurity)
- Public field-report link or QR code with GPS, photos and voice notes, and no login — [How it works](https://poultrya.com/how-it-works)
- Live Weighing for up to 500 birds with SD, CV% and ±10% uniformity — [Broiler module](https://poultrya.com/features/broiler)
- Locked records with adjustment entries, and an audit log showing originals — [FAQ](https://poultrya.com/faq)
- Alerts for "mortality rising after medication" and "repeat antibiotic within 30 days" — [Health & biosecurity](https://poultrya.com/features/health-and-biosecurity)
- Assistant with 52 fixed questions that "does not invent numbers", plus an optional Claude photo check with a vet disclaimer — [FAQ](https://poultrya.com/faq)
- Weaknesses as stated by the vendor: Urdu only through Google Translate; no SMS, WhatsApp, email or push alerts; no PDF or Excel report generation (CSV and browser print only); stock and money entries need a connection; no self-serve trial; USD $27 per module per month; no voice data entry — [FAQ](https://poultrya.com/faq); [Mobile app page](https://poultrya.com/mobile-app); [Pricing](https://poultrya.com/pricing)

### Inferences
- Fallous's planned features (offline-first for all entries including sales and debts, Darija voice entry, native Arabic and French PDF and Excel, vaccine reminders by bird age, explicit partial-sale and mortality costing, a free or cheap local plan) are each a gap that Poultrya, by its own description, leaves open.
- Cheap ideas for Fallous to take: (a) block or warn on a sale during a withdrawal period; (b) a uniformity and CV% calculator from a sample of weights; (c) an "alert if mortality rises within N days of a treatment" rule; (d) corrections through adjustment entries so the owner can see what a worker changed.
- Poultrya's feed-only-from-store-issue design gives consistent FCR. Fallous's separate feed stock and consumption by phase (Démarrage/Croissance/Finition) would need a similar "issue = consumption" link to avoid two figures that disagree.

### Gaps
- No hands-on trial was possible (accounts are created only by the vendor), so all of the above rests on the vendor's own claims about its features.
