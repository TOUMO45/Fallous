// «ماذا لو بعت؟» — a projection from numbers the farmer types (expected price,
// weight, extra costs, future deaths). Never market prices from the app.
// The break-even price is what covers the cost carried by the birds left
// (plus the extra costs typed), per head or per kg of the stated weight kind.
export function simulate({ result, basis = 'head', expectedPriceC, expectedAvgKg, expectedDate, extraCostsC = 0, futureMortalityPct = 0 }) {
  const assumptions = ['sim.typedByYou']
  if (futureMortalityPct > 0) assumptions.push('sim.futureMortality')
  if (extraCostsC > 0) assumptions.push('sim.extraCosts')
  if (expectedDate) assumptions.push('sim.dateNote')
  const projectedBirds = Math.round((result.live || 0) * (1 - (Number(futureMortalityPct) || 0) / 100))
  const costC = result.poolC == null ? null : result.poolC + (Number(extraCostsC) || 0)
  const kg = Number(expectedAvgKg) > 0 ? projectedBirds * Number(expectedAvgKg) : null
  if (basis !== 'head' && kg == null) assumptions.push('sim.weightMissing')

  const breakEvenHeadC = costC != null && projectedBirds > 0 ? costC / projectedBirds : null
  const breakEvenKgC = costC != null && kg > 0 ? costC / kg : null
  let revenueC = null
  if (expectedPriceC > 0) revenueC = basis === 'head' ? expectedPriceC * projectedBirds : kg != null ? Math.round(expectedPriceC * kg) : null
  const profitC = revenueC != null && costC != null ? revenueC - costC : null
  return { projectedBirds, projectedKg: kg, costC, revenueC, profitC, breakEvenHeadC, breakEvenKgC, basis, assumptions }
}
