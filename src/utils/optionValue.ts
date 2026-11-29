function slug(label: string): string {
  return label
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
}

export function optionValueFromLabel(label: string, position: number, takenValues: string[]): string {
  const base = slug(label) || `option-${String(position + 1)}`
  let candidate = base
  let suffix = 2
  while (takenValues.includes(candidate)) {
    candidate = `${base}-${String(suffix)}`
    suffix += 1
  }
  return candidate
}
