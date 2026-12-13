export interface Specification {
  id: number
  name: string
  host: string
  basePath: string
  version: string
}

export interface SpecificationUploadResult {
  action: 'created' | 'updated'
  specification: Specification
}

export function isSpecification(value: unknown): value is Specification {
  if (typeof value !== 'object' || value === null) return false

  const record = value as Record<string, unknown>
  return (
    typeof record.id === 'number' &&
    Number.isSafeInteger(record.id) &&
    typeof record.name === 'string' &&
    typeof record.host === 'string' &&
    typeof record.basePath === 'string' &&
    typeof record.version === 'string'
  )
}
