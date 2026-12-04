// The lowest price to sell without loss: what one live bird has cost so far
// (the same cost per bird as the engine: everything charged to the batch,
// spread on the birds still alive — the dead ones' cost stays on the living).
// Split into the chick and the expenses in the batch's own proportions (exact
// with average costing, also after partial sales). Per kg with the last
// weighing. Feed still in the store and farm bills not shared to the batch
// are not in it until they are given / shared.
export function breakEven(result) {
  if (!result || !(result.live > 0) || result.perBirdC == null) return null
  const chicksC = result.costByCategory?.chicks || 0
  const share = result.productionCostC > 0 ? chicksC / result.productionCostC : 0
  const chickPartC = result.perBirdC * share
  const last = [...(result.growth || [])].reverse().find((g) => g.avgG > 0)
  const avgKg = last ? Math.round(last.avgG) / 1000 : null
  return {
    live: result.live,
    perBirdC: result.perBirdC,
    chickPartC,
    costsPartC: result.perBirdC - chickPartC,
    avgKg,
    weighedOn: last?.date || null,
    perKgC: avgKg ? result.perBirdC / avgKg : null,
  }
}
