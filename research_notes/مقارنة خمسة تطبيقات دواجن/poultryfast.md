# PoultryFast (Pakistan): competitor profile for Fallous

Identification: "PoultryFast" is one product. It is "PoultryFast: Poultry Farm App" on Google Play (package `com.poultryfast.app`), "PoultryFast – Profit, Feed, FCR & AI" on the App Store (id6793447336), and a web app at app.poultryfast.com. The website poultryfast.com links all three. No unrelated product with the same name turned up in searches. Research date: 2 Dec 2026. Store dates written as "Sep 21" and similar belong to 2026, since the listing copyright is 2026 and the earliest listed version is 1.1.2.

## 1. Who makes it, market, launch, platforms, installs, ratings, last update

### Takeaway
PoultryFast is a very new Pakistani app (first App Store version 21 Sep 2026) made by Techloset Solutions, a software house in Faisalabad. It runs on Android, iOS and the web. There is no public evidence of traction yet: the App Store has no ratings, and the Google Play numbers could not be retrieved.

### Cited Findings
- The maker is Techloset Solutions, Faisalabad, Punjab, Pakistan. Quote: "PoultryFast is a product of Techloset Solutions, a software house in Faisalabad, Punjab." — [poultryfast.com/about](https://poultryfast.com/about); [poultryfast.com](https://poultryfast.com)
- The App Store seller is the individual developer account "Rana Naveed Sarwar". Category: Business. Price: Free. No in-app purchases are listed. Size 60.3 MB. Requires iOS/iPadOS 15.1 or later. Marked "Designed for iPad" and runs on Apple-silicon Macs. Age rating 4+. — [App Store](https://apps.apple.com/app/id6793447336)
- App Store ratings: none ("not enough ratings or reviews to display an overview"). — [App Store](https://apps.apple.com/app/id6793447336)
- The App Store version history starts at 1.1.2 on 21 Sep 2026. The latest is 1.1.34, released about 29 Nov 2026 ("3 days ago" when fetched on 2 Dec 2026). That is about 25 releases in roughly 10 weeks. — [App Store](https://apps.apple.com/app/id6793447336)
- Platforms: Android (Google Play), iPhone (App Store), and a web app with no install. Chrome and Edge can install the web app as a desktop app. — [poultryfast.com](https://poultryfast.com)
- Market: the site describes itself as "poultry farm management software for Pakistani poultry farms". Money is in rupees, feed is counted in bags, and the site is in English, Urdu and Roman Urdu. — [poultryfast.com](https://poultryfast.com)
- Origin story: the team says it was built "sitting with Pakistani broiler farmers" and that the founders ran a farm themselves. No founder names, launch date, team size or user counts are given. — [poultryfast.com/about](https://poultryfast.com/about)
- Social accounts exist on Instagram, Facebook, TikTok, YouTube (@poultryfast) and LinkedIn. — [poultryfast.com](https://poultryfast.com)

### Inferences
- The "1.1.x" numbering and the 3-month free trial point to a launch around Sep 2026. Most users are probably still in the free trial, so paid conversion is untested.
- The release pace (about one build every 3 days) shows a small, fast-moving team that adds features farmers ask for. The site gives one example: a feed discount added at a farmer's request.
- Recent releases add egg, layer, diesel, payroll and asset features. The product is widening into a full farm ERP or digital khata, beyond broiler batches.

### Gaps
- Google Play install count, rating, review count, release date and last-update date: the Play page came back truncated twice (hl=en and gl=PK), and AppBrain returned 403. Not verified.
- YouTube channel stats and video content: the fetch failed with a header-overflow error.

## 2. Full feature list and how it works

### Takeaway
PoultryFast is a broad, ledger-first broiler (and now layer) app. Its main features are per-house daily logs with day/night mortality and feed bags, FCR and EPEF, feed purchase and stock in bags, sales by live weight (rate × kg), udhaar (debt ledgers for buyers and vendors), per-flock P&L with cost per chick placed, owner/admin/worker roles, multi-farm support, partial offline sync, and a WhatsApp AI "munshi" (bookkeeper) that takes voice notes and bill photos. The sources show no breed reference curves, no age-based vaccine schedule details, no medicine withdrawal periods, no Excel export, and no Arabic or French.

### Cited Findings
**Flocks and houses**
- Chick arrival is entered in 3 steps: hatchery and arrival date, birds per house, then the hatchery bill. Hatchery, grade, goal weight, cycle length and the free-chick % are recorded. Free or bonus chicks are marked as such. — [broiler-farm-app](https://poultryfast.com/broiler-farm-app); [features](https://poultryfast.com/features)
- Each house (shed) is tracked separately. Live stock = opening − mortality − sold. Closed cycles are read-only ("Closed cycles stay read-only, never lost"). — [features](https://poultryfast.com/features)
- Flock closing handles leftover stock, and there are "Feed left" and "Diesel left" screens (v1.1.22, Oct 2026). — [App Store version history](https://apps.apple.com/app/id6793447336)

**Daily log, mortality, weights**
- There is one daily log per house per day. It covers day and night mortality, day and night feed bags, feed received, diesel, and average weight in grams. Culls are recorded as birds removed alive. — [broiler-farm-app](https://poultryfast.com/broiler-farm-app)
- The App Store wording is "simple morning and evening entries per house, with a calendar view of missed days". — [App Store](https://apps.apple.com/app/id6793447336)
- Each house gets a colour and status badge scored on its mortality and FCR against target. — [broiler-farm-app](https://poultryfast.com/broiler-farm-app)

**FCR, EPEF, growth**
- FCR is calculated automatically from daily logs and can be shown as kg per bag. With no target set, the defaults are: 1.57 or better is "Excellent" and under 1.67 is "On track". — [features](https://poultryfast.com/features); [broiler-farm-app](https://poultryfast.com/broiler-farm-app)
- EPEF = weight × survival ÷ (FCR × days). Bands: 400 or more Excellent, 350 Very good, 300 Good, 250 Below par. The bands cannot be changed per farm. — [features](https://poultryfast.com/features); [broiler-farm-app](https://poultryfast.com/broiler-farm-app)
- Growth targets: the app stores a goal weight per cycle. The App Store text says "comparison with target growth curves", but the site names no breed curve (Cobb, Ross or Hubbard) or source. The only breed reference is a cited Ross 308 day-35 FCR of 1.399 (Aviagen, 2022) on a marketing page. — [App Store](https://apps.apple.com/app/id6793447336); [poultry-software-pakistan](https://poultryfast.com/poultry-software-pakistan)
- A free FCR calculator and a profit ("munafa") calculator are on the website. — [poultryfast.com](https://poultryfast.com)

**Feed**
- A feed purchase is entered as bags × rate − mill rent/deduction − discount (% allowed) + tax, with a bill photo and a paid or on-khata flag. Bags returned to the mill count as returns. Consumption comes from the "bags used" field in the daily log. Home shows "feed purchased" and "feed left" tiles. — [features](https://poultryfast.com/features); [broiler-farm-app](https://poultryfast.com/broiler-farm-app)
- Feed is counted in bags and kg. The sources make no mention of feed types or stages (starter, grower, finisher). — [App Store](https://apps.apple.com/app/id6793447336); [broiler-farm-app](https://poultryfast.com/broiler-farm-app)

**Health**
- Vaccines: a per-flock calendar keyed to cycle day. Reminders are "seeded the day the chicks arrive" and fire on the scheduled morning. The specific schedule is not published. — [features](https://poultryfast.com/features); [broiler-farm-app](https://poultryfast.com/broiler-farm-app)
- Medicine: entered as one bill total with no itemisation or quantity, plus a bill photo. Later versions added medicine units (litre, kg, gram; v1.1.34), medicine returns (v1.1.25) and delivery costs on medicine bills (v1.1.28). The sources mention no withdrawal periods. — [features](https://poultryfast.com/features); [App Store](https://apps.apple.com/app/id6793447336)
- "Disease Watch": upload a photo of a sick bird and get care steps. Health cases are recorded too. A "doctor portal" page exists. — [features](https://poultryfast.com/features); [poultryfast.com](https://poultryfast.com)

**Sales, debts, costing**
- There are three sale modes: chicks at rate per kg × total kg (live weight), bag sales, and "baradha" (whole-house or truck-load) sales. Each slip also counts chicks, so live stock stays correct after partial sales. Truck weights can be saved, and sales can be split by house (v1.1.27). — [features](https://poultryfast.com/features); [App Store](https://apps.apple.com/app/id6793447336)
- A "Should I sell today?" check compares standing stock kg × today's rate with the break-even cost per kg. — [broiler-farm-app](https://poultryfast.com/broiler-farm-app)
- Udhaar: customers "to collect" and vendors "to pay", with partial payments, the age of each balance, opening balances for old udhaar, party khata set-offs, separate ledgers and employee statements. — [features](https://poultryfast.com/features); [poultryfast.com](https://poultryfast.com); [App Store](https://apps.apple.com/app/id6793447336)
- Profit is sales minus spending per flock. The close-out lists chicks, feed, medicine and costs as inputs and sales as outputs, each with per-chick and per-kg figures. Cost per chick is "per-chick-placed". The App Store also lists "profit per chick". — [poultryfast.com](https://poultryfast.com); [broiler-farm-app](https://poultryfast.com/broiler-farm-app); [App Store](https://apps.apple.com/app/id6793447336)
- Other costs: diesel (split between farm and brooder, with diesel use by house), payroll and usual salaries, assets management, a Companies screen, and cost per egg for layers. — [App Store version history](https://apps.apple.com/app/id6793447336)

**Reports and dashboards**
- Home KPI tiles: chicks left, mortality %, deaths today, estimated average FCR, average weight, feed purchased, feed left, EPEF, and cycle day ("3 days over"). — [features](https://poultryfast.com/features); [poultryfast.com](https://poultryfast.com)
- Reports: where the money went, comparisons of houses, flocks across cycles, and farms. The full-cycle P&L exports as PDF and can be shared on WhatsApp. Daily-spend PDFs and the business logo on PDFs were added in v1.1.24, along with new charts. The site says "Every list exports too" but never names Excel. — [features](https://poultryfast.com/features); [broiler-farm-app](https://poultryfast.com/broiler-farm-app); [App Store](https://apps.apple.com/app/id6793447336)

**Team, offline, AI, languages**
- Team members are added by phone number as owner, admin or worker. A worker "can log the day but never sees the money". One person can hold a different role in each business. Multiple farms are supported. — [poultryfast.com](https://poultryfast.com); [features](https://poultryfast.com/features)
- Offline: sales, feed, medicine, expenses, payments and the daily log can be recorded offline in the mobile apps. Entries queue in order and sync with no duplicates ("never twice"). Photos, new health cases and the whole web app need a connection. — [poultryfast.com](https://poultryfast.com); [poultry-software-pakistan](https://poultryfast.com/poultry-software-pakistan)
- WhatsApp AI munshi: takes voice notes in Urdu, Punjabi or English (also Roman Urdu text), bill photos and register photos. It records sales, feed and medicine, answers questions from the books ("is flock ka feed kitna laga?"), sends PDF reports in the chat, asks before saving, and supports undo. It opens from inside the app, and the login phone number identifies the user. Example: a voice note saying "300 bags, rate 10,000, rent 25,000" gets the reply "300 × Rs 10,000 − Rs 25,000 rent = Rs 2,975,000. Save it?" and is saved after the user says "haan kar do" ("yes, do it"). The AI model or provider is not disclosed. — [whatsapp-ai](https://poultryfast.com/whatsapp-ai)
- Languages: the App Store lists English only, but the app description claims Urdu and English, and v1.1.27 notes "full Urdu". Punjabi works for voice. No Arabic or French. Currency: PKR only. — [App Store](https://apps.apple.com/app/id6793447336); [whatsapp-ai](https://poultryfast.com/whatsapp-ai)
- Layers: a separate plan covers eggs by grade, stock by age, peti and tray counts, egg gifts, and cost per egg. — [features](https://poultryfast.com/features); [App Store](https://apps.apple.com/app/id6793447336)

### Inferences
- Partial sales are handled for stock: each sale slip carries a chick count. Nothing published shows a weighted-average cost per remaining bird. "Cost per chick placed" divides by birds placed, not birds alive or sold, so dead birds raise the effective cost per sold bird without being shown as a separate line. This is an inference from the wording.
- Deaths reduce stock and feed into FCR and EPEF but have no explicit costing treatment. The site never explains how mortality affects cost. Fallous can stand out by showing the "cost of dead birds" clearly.
- Feed is one undifferentiated stock counted in bags. Fallous's separate stocks for Démarrage, Croissance and Finition go deeper on feed.

### Gaps
- No published vaccine schedule by age, breed growth-curve data or source, or withdrawal-period handling.
- No confirmation of an Excel or CSV export format.
- The exact FCR formula is not given. It is probably feed kg ÷ live kg, per the FAQ wording, but whether the live kg includes the weight of dead birds is not stated.

## 3. Pricing model

### Takeaway
PoultryFast uses a free trial and then a per-farm subscription with a cap on houses. Payment is by Pakistani mobile wallet or bank transfer with manual activation over WhatsApp. There is no card, no auto-renewal, and after the trial the data stays readable but locked for new entries. The model closely matches Fallous's offline-licence approach.

### Cited Findings
- Free trial: Rs 0 for 3 months, the whole app on every device, unlimited farms and houses, 150 AI credits a month. "No card. Nothing is charged when it ends." — [pricing](https://poultryfast.com/pricing)
- Broiler Premium: Rs 2,500 per farm per month (launch offer, normally Rs 4,000). Includes 2 houses per farm, then Rs 1,250 per month for each extra house. Unlimited flocks. 750 AI credits a month. — [pricing](https://poultryfast.com/pricing)
- Layer Premium: Rs 2,500 per farm per month (launch offer, normally Rs 4,000). 25,000 birds per farm, 1 farm, 750 AI credits a month. — [pricing](https://poultryfast.com/pricing)
- Enterprise: custom price for more than 10 farms, with dedicated support. — [pricing](https://poultryfast.com/pricing)
- What is paywalled: after the trial, "your data stays readable and exportable to PDF, but you need a plan to record anything new". — [pricing](https://poultryfast.com/pricing)
- Payment: JazzCash, Easypaisa or bank transfer. The user sends a screenshot of the receipt on WhatsApp, and the plan activates "usually within the hour" (the homepage says "same day"). "Nothing is ever taken from your account automatically", and plans do not auto-renew. — [pricing](https://poultryfast.com/pricing); [poultryfast.com](https://poultryfast.com)
- Their own comparison puts XSoft Poultry Farm Management System at Rs 5,999 a month plus an Rs 18,000 setup fee (competitor price checked on 23 Nov 2026). — [poultry-software-pakistan](https://poultryfast.com/poultry-software-pakistan)
- Store listings show "Free" with no in-app purchases on iOS, so payment happens outside the stores. — [App Store](https://apps.apple.com/app/id6793447336)

### Inferences
- Rs 2,500 is roughly USD 9 a month per farm. A 4-house broiler farm would pay Rs 5,000 a month (about USD 18).
- Taking payment outside the store over WhatsApp works the same way as Fallous's planned offline keys for Algeria (CCP or BaridiMob, then a key), so that approach has a precedent.

### Gaps
- What one AI credit counts as (a message, a voice note, a report) is undefined. Refund terms are not stated. Extra-house pricing on the layer plan is unclear.

## 4. Onboarding and daily-entry UX

### Takeaway
The marketing claims a one-tap path from Home to a roughly 30-second daily log per house, and a 3-step chick-arrival setup. The WhatsApp voice-note channel is the main way around typing. No hands-on test or independent UX review was found.

### Cited Findings
- The daily log is "roughly 30-second" per house and opens from Home in one tap. — [features](https://poultryfast.com/features)
- Chick arrival is entered in 3 steps: hatchery and date, birds per house, hatchery bill. — [broiler-farm-app](https://poultryfast.com/broiler-farm-app)
- A calendar view flags missed days. — [App Store](https://apps.apple.com/app/id6793447336)
- Voice note or bill photo to WhatsApp, a confirmation question, then "haan kar do" saves the entry. — [whatsapp-ai](https://poultryfast.com/whatsapp-ai)
- Signup is by phone number, and no card is needed for the trial. — [poultryfast.com](https://poultryfast.com); [pricing](https://poultryfast.com/pricing)
- Release notes suggest some friction points: keyboard covering the Save and Cancel buttons (fixed in v1.1.34), keyboard trouble when adding products (v1.1.32), "simpler wording" (v1.1.24), "faster search" and performance work (v1.1.27). — [App Store](https://apps.apple.com/app/id6793447336)

### Inferences
- With one log per house per day covering day and night mortality and feed, a 4-house farm needs 4 separate entries a day. Fallous could offer a combined entry for all houses.
- Many accounting screens (payroll, diesel, assets, companies, set-offs) risk overloading a simple farmer. The steady "UI improvements" and "simpler wording" notes suggest the team knows this.

### Gaps
- No real tap count could be verified because the app was not installed or tested. No screenshots or captions were captured.

## 5. User reviews (praise and complaints)

### Takeaway
No independent user reviews were found anywhere: the App Store has zero ratings, Google Play could not be read, and searches turned up no Reddit, Facebook-group or press mentions. The product is too new to have a public reputation.

### Cited Findings
- App Store: "This app hasn't received enough ratings or reviews to display an overview." — [App Store](https://apps.apple.com/app/id6793447336)
- The website has no testimonials. — [poultryfast.com](https://poultryfast.com)
- A search for PoultryFast or munshi reviews returned only unrelated Pakistani poultry-cartel news (hatcheries fixing chick prices over WhatsApp). — [Tribune](https://tribune.com.pk/story/2543193/poultry-cartel-fined-rs150m-for-inflating-chick-prices-via-whatsapp)
- The team added v1.1.25 "rating prompt in Settings", so it is actively asking for reviews. — [App Store](https://apps.apple.com/app/id6793447336)

### Inferences
- Its own release notes stand in for complaints: repeated keyboard and layout fixes, bug-fix builds, and performance work.

### Gaps
- Google Play review counts and texts, YouTube comments and Facebook-page comments were not retrieved (blocked or truncated fetches). No user counts could be found.

## 6. Ideas worth copying and weaknesses to exploit

### Takeaway
The closest analogue to Fallous found so far is a broiler-first app for a South Asian market with a local language, voice entry, mobile-wallet payment and an owner/worker split. Its strongest ideas are the WhatsApp voice "munshi" with confirm-before-save and undo, the "should I sell today?" break-even check, and read-only access after expiry. Its weak spots are the cloud dependency of the web app and AI, no published vaccine schedule or breed curves, undifferentiated feed stock, opaque costing for mortality, and no Arabic or French.

### Cited Findings
- WhatsApp munshi: voice note or bill photo → structured entry → confirm question → save, with undo and PDF reports sent in the chat. — [whatsapp-ai](https://poultryfast.com/whatsapp-ai)
- "Should I sell today?" compares stock kg × today's rate with the break-even cost per kg. — [broiler-farm-app](https://poultryfast.com/broiler-farm-app)
- Workers log data but never see money. Each person can have a different role per business. — [poultryfast.com](https://poultryfast.com)
- Per-house colour and status badges against FCR and mortality targets. EPEF grading. A calendar that flags missed days. — [broiler-farm-app](https://poultryfast.com/broiler-farm-app); [App Store](https://apps.apple.com/app/id6793447336)
- After the trial, data stays readable and exportable to PDF, with no auto-charge. — [pricing](https://poultryfast.com/pricing)
- Free SEO tools on the website (FCR and profit calculators) and a blog (H9N2 bird flu, EPEF, stocking density) bring in visitors. — [poultryfast.com](https://poultryfast.com)
- Admitted limits: "New photos and health cases need a connection, and so does the web app." — [poultry-software-pakistan](https://poultryfast.com/poultry-software-pakistan)
- Medicine is a single bill total with no itemisation. Starter, grower and finisher feed stages are not mentioned. EPEF bands are fixed. — [features](https://poultryfast.com/features); [broiler-farm-app](https://poultryfast.com/broiler-farm-app)

### Inferences
- Worth copying for Fallous:
  - A confirm-before-save step and an undo for every Darija voice entry.
  - A "sell today?" break-even card.
  - Per-batch status badges.
  - A missed-day calendar.
  - Read-only access after the licence expires.
  - Sharing PDFs through WhatsApp.
  - Free calculator pages for SEO.
- Fallous's advantages:
  - Offline-first for all of the app, including its PWA. PoultryFast's web app needs a connection.
  - Separate Démarrage, Croissance and Finition feed stocks.
  - Vaccination reminders by bird age with a published schedule.
  - Clear costing of partial sales and mortality, such as a weighted-average cost per remaining bird.
  - Arabic, French and Darija.
  - No dependence on paid AI credits.
- PoultryFast is Pakistan-only (PKR, Urdu, JazzCash) and shows no sign of a move into the Maghreb. It is a model to study, not a direct rival in Algeria.

### Gaps
- Whether PoultryFast plans Arabic or MENA expansion: no evidence found.
