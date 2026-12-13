export interface DraftCondition {
  id: string
  source: 'query' | 'path' | 'header' | 'body'
  field: string
  operator: 'equals' | 'contains' | 'matchesRegex' | 'exists'
  value: string
}

export interface ResponseVariant {
  id: string
  name: string
  statusCode: string
  mediaType: string
  isDefault: boolean
  conditions: DraftCondition[]
  template: string
}
