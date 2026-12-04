# Test results — 3 December 2026

## Automated

| Suite | Command | Result |
|---|---|---|
| Unit, engine, data, UI, voice, reports, full journey | `npm test` | 47 files, **391 / 391 passed** |
| Firestore security rules (emulator) | `npm run test:rules` | **27 / 27 passed** |
| Voice parser corpus (typed Darija / French sentences) | part of `npm test` | **88 / 88 understood (100 %)** — see [voice-corpus-results.md](voice-corpus-results.md) |

`tests/journey.test.js` runs the whole cycle of requirements §21 through the same builders, store and
engine the app uses: batch 1000 × 100 DA → feed bought and issued → medicine, worker, litter, heating,
shared electricity (split to the centime) → deaths day 30 / night 20 → weighing → vaccination reminders
day 6 (day before) and day 7 (day of), then recorded → treatment with a withdrawal period → partial sale
(cost of sales at the average just before) → more costs on the birds left → sale of the rest → debt
collection (no new revenue) → feed left in the shed settled, worker paid (no new expense) → closing
(checklist passes, realised profit = net profit) → report (every summary number is the engine's) →
sending every record again duplicates nothing.

The 88 voice sentences (broiler work in Darija and French, with market amounts: «مليون» = 10 000 DA, «ألف» in centimes) were written by the builder, not recorded from farmers. They test the parser on
text; speech-to-text quality on real voices is not measured yet.

## Browser run on the Firebase emulators (phone size 375 × 812)

Done by hand in the browser on `npm run emulators` + `npm run dev:emulator`, accounts from
[emulator-test-accounts.md](emulator-test-accounts.md).

| Step | Result |
|---|---|
| Owner signs up by phone + PIN, creates the farm | OK — home opens directly (bug found and fixed, see below) |
| Owner creates batch «كوطة 01»: Cobb 500, 2 000 chicks × 95 DA | OK — 2 000 alive, 190 000 DA owed to the chick supplier |
| Owner makes a worker invite code | OK |
| Owner signs out; worker signs up on the same phone and joins with the code (typed in lower case) | OK after fix (bug found and fixed, see below) |
| Worker home, batch page, reports, `/money` typed by hand | No amount anywhere; no Money tab; no sale or expense buttons; batch tabs Summary / Daily / Growth / Health only |
| Worker saves the daily round: 5 day + 3 night deaths | OK — 1 992 alive, 8 dead |
| Worker signs out; owner signs in again without reloading; app in French | OK |
| Owner buys 20 bags of starter at 3 500 DA (French) | OK — stock 1 000 kg, 70 000 DA, 70,00 DA/kg |
| Batch report in French: PDF and Excel | PDF 557 KB; Excel with 10 French sheets, cost per bird 95,38 DA (190 000 ÷ 1 992) |

Screenshots: [screenshots/](screenshots/).

### Bugs the browser run found (both fixed with a failing test first)

1. **New farm stayed on «جارٍ التحميل…» until a reload.** The phone started reading the farm before the
   server had saved the membership; the server refused, and the refused reads were never tried again.
   Fix: `src/data/retryListen.js` retries a refused read a few times. Test: `tests/data/retryListen.test.js`.
2. **Sign-up or sign-in after a sign-out on the same phone failed («حدث خطأ»).** Sign-out wiped the cache
   and also threw away the Firebase app, which cannot be created twice. Fix: keep the app and sign-in,
   recreate only the data cache. Test: `tests/data/firebaseSignOut.test.js`.

## Final review (fresh reviewer, whole branch)

One critical and seven important findings, all fixed with a failing test first: undoing a sale, a feed
purchase or a new batch was refused by the server for the second half; signing out could lose saves not yet
sent (now warned); the closed-batch profit was readable by workers (moved to the money records); «3.500» and
«250.000» were read as 3,5 and 250 in money fields; costs paid before the chicks arrived were counted as
«after the birds left»; feed handed out before its purchase was entered was never priced; a reception date in
the future was accepted; invite codes could be reused and a removed member stayed on «loading». A new test
checks that every translation key used by the code exists in Arabic and French.

## 3 December 2026: redesign and voice rebuild

- New look from the owner's brand concept (chick logo, #F7C948 / #173D32 / #FFF9EF / #F28C45 / #64756D), home screen like the mockup, «المزيد» page.
- Expenses: one card per spending with its category's icon and colour, totals and filters; coloured category tiles in the form.
- Numbers in Arabic text keep their digit groups (a no-break space instead of a plain space: «1 485 000» no longer shows as «000 485 1»).
- Voice rebuilt on the behaviour of Kati3i's: Darija numbers, market centimes and millions, saves by itself when sure (with «تراجع»), one card for doubts, a new batch in one sentence, several records in one sentence.
- Vaccinations of days 7, 14 and 21 named «تلقيح 7 أيام (الأسبوع الأول)», «تلقيح 14 يومًا (الأسبوع الثاني)», «تلقيح 21 يومًا (الأسبوع الثالث)». No single national schedule with vaccine names was found, so the app names the week and leaves the vaccine to the vet.
- Arabic day counts: «يوم واحد، يومين، 5 أيام، 21 يومًا».

## 4 December 2026

- Voice: «500,000» written by the phone is 500 000 (5 000 DA when read in centimes); Google's added «دينار جزائري» is ignored; two feeds in one sentence give two purchases (tests built from the owner's own sentences).
- Batches: edit (count and price also correct the chick purchase), archive / restore, delete (cancels what belongs only to the batch, with the reason). Tried in the demo.
- «تقرير الخبير»: compares a batch with the farmer's best closed batch and prices each loss (12 tests on two built batches). Feed per kg is judged only on closed batches.
- PDF footers print in Latin letters (the PDF library garbled Arabic there).

## Not tested

- Real phones (Android Chrome install, background notifications), real speech recognition on farmers' voices.
- The real Firebase project: the rules are not published there yet.
