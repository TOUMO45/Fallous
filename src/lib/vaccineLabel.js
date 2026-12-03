// The name shown for a vaccination of the programme. Days 7, 14 and 21 (the
// default programme) have their own name; the name the farmer typed wins.
// The app never chooses the vaccine itself: that stays the vet's call.
export const NAMED_DAYS = [7, 14, 21]

export function vaccineLabel(t, item) {
  if (item?.title) return item.title
  const n = Number(item?.dayN)
  return NAMED_DAYS.includes(n) ? t(`vaccine.named.d${n}`) : t('vaccine.dayTitle', { n })
}
