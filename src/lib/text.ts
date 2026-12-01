const NUL = /\u0000/g

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false
  const prototype: unknown = Object.getPrototypeOf(value)
  return prototype === Object.prototype || prototype === null
}

export function withoutNul<T>(value: T): T {
  if (typeof value === 'string') return value.replace(NUL, '') as T
  if (Array.isArray(value)) return value.map(withoutNul) as T
  if (isPlainObject(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, withoutNul(item)]),
    ) as T
  }
  return value
}
