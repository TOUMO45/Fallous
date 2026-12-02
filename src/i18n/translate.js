// Look up "a.b.c" in a nested dictionary and fill {name} placeholders.
// A missing key shows the key itself, so a gap is visible instead of silent.
export function translate(dict, key, params) {
  const value = key.split('.').reduce((node, part) => (node == null ? node : node[part]), dict)
  if (typeof value !== 'string') return key
  if (!params) return value
  return value.replace(/\{(\w+)\}/g, (m, name) => (params[name] == null ? m : String(params[name])))
}
