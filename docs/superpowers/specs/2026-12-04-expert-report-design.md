# «تقرير الخبير» — design (short)

**Why.** The owner wants the app to study her finished batches against each other, say where profit was
lost and what to change in her way of working, "like an expert with 20 years of broilers". Agreed on
2026-12-04 after an honest note: findings come from her own numbers; the advice is written as rules an
experienced breeder would apply, labelled as suggestions to check with a vet or poultry technician.

**Approach chosen.** Rules over her own data, no AI service (no internet, no cost, data stays on the
phone). Rejected: an AI writing free text (needs internet, costs per report, sends farm data out).

## What it does
1. **Facts per batch** (closed, or in progress with the numbers so far): mortality %, deaths by week
   and by day/night, FCR and cost per kg (from the existing performance engine), average sale age and
   weight, price per kg / per bird, cost shares (feed, chicks), medicine per bird, profit per bird
   received and margin, unpaid credit, cycle length, empty days before the next batch.
2. **Comparison** of every batch with the farmer's best and her average, per measure.
3. **Findings, each with money**, sorted by the money at stake:
   - mortality above her best → extra dead × her average net sale per bird;
   - deaths bunched in one week (week 1 → chicks / brooding heat; weeks 3–4 → vaccination period,
     ventilation, litter; last weeks → heat, density) or mostly at night (night heating, draughts);
   - FCR above her best → (FCR − best) × kg produced × feed cost per kg;
   - price below her best → (best − price) × kg sold;
   - feed bought dearer than her cheapest purchase → difference × kg;
   - chicks dearer than usual; medicine per bird above her best;
   - sold late while growth slowed (feed of the last week cost more than the weight it added, when
     weights were recorded); unpaid credit share; empty days too short (< 14, cleaning break) or long
     (> 30, lost cycles).
4. **What went well** (where the batch is her best).
5. **Data quality**: what was not recorded (days without a round, no weights, feed cost unknown),
   so the report says how sure it is.

## Limits stated on the page
Needs closed batches with complete records; with one batch only the general references are used and
it says so. A link between two numbers is not proof of the cause. General references (e.g. FCR) are
indicative only. Owner and viewers who see money only.

## Builder's calls
- General reference values (typical good results, used only as a soft reference next to her own best):
  mortality ≤ 5 %, FCR ≤ 1.9 at about 42–45 days, cleaning break 14–21 days. Marked «مرجع عام تقريبي».
- A finding needs a money impact of at least 1 % of the batch's sales, or a clear fact, to show.
- Page: «تقرير الخبير» from Reports and «المزيد»; batch picker; PDF like the batch report.
