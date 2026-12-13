export interface Operation {
  operationId: string
  operationPath: string
  method: string
  summary?: string | null
}

export interface ParameterDetails {
  name: string
  type: string
  value: unknown
}

export interface PayloadDetails {
  statusCode: string | null
  mediaType: string
  schema: Record<string, unknown> | null
  sample: unknown
  sampleUnavailableReason: string | null
}

export interface ResponsePayloadDetails extends PayloadDetails {
  starterTemplate: string | null
  templateUnavailableReason: string | null
}

export interface DocumentedResponseDetails {
  statusCode: string
  description: string | null
  payloads: ResponsePayloadDetails[]
  noContentTemplateUnavailableReason: string | null
}

export interface OperationDetails extends Operation {
  headers: ParameterDetails[]
  pathParams: ParameterDetails[]
  queryParams: ParameterDetails[]
  requestPayloads: PayloadDetails[]
  responsePayloads: ResponsePayloadDetails[]
  responses: DocumentedResponseDetails[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isParameter(value: unknown): value is ParameterDetails {
  return (
    isRecord(value) &&
    typeof value.name === 'string' &&
    typeof value.type === 'string' &&
    'value' in value
  )
}

function isPayload(value: unknown): value is PayloadDetails {
  return (
    isRecord(value) &&
    (value.statusCode === null || typeof value.statusCode === 'string') &&
    typeof value.mediaType === 'string' &&
    (value.schema === null || isRecord(value.schema)) &&
    'sample' in value &&
    (value.sampleUnavailableReason === null || typeof value.sampleUnavailableReason === 'string')
  )
}

function isResponsePayload(value: unknown): value is ResponsePayloadDetails {
  return (
    isPayload(value) &&
    'starterTemplate' in value &&
    (value.starterTemplate === null || typeof value.starterTemplate === 'string') &&
    'templateUnavailableReason' in value &&
    (value.templateUnavailableReason === null ||
      typeof value.templateUnavailableReason === 'string')
  )
}

function isDocumentedResponse(value: unknown): value is DocumentedResponseDetails {
  return (
    isRecord(value) &&
    typeof value.statusCode === 'string' &&
    (value.description === null || typeof value.description === 'string') &&
    Array.isArray(value.payloads) &&
    value.payloads.every(isResponsePayload) &&
    (value.noContentTemplateUnavailableReason === null ||
      typeof value.noContentTemplateUnavailableReason === 'string')
  )
}

export function isOperationDetails(value: unknown): value is OperationDetails {
  return (
    isRecord(value) &&
    typeof value.operationId === 'string' &&
    typeof value.operationPath === 'string' &&
    typeof value.method === 'string' &&
    (value.summary === undefined || value.summary === null || typeof value.summary === 'string') &&
    Array.isArray(value.headers) &&
    value.headers.every(isParameter) &&
    Array.isArray(value.pathParams) &&
    value.pathParams.every(isParameter) &&
    Array.isArray(value.queryParams) &&
    value.queryParams.every(isParameter) &&
    Array.isArray(value.requestPayloads) &&
    value.requestPayloads.every(isPayload) &&
    Array.isArray(value.responsePayloads) &&
    value.responsePayloads.every(isResponsePayload) &&
    Array.isArray(value.responses) &&
    value.responses.every(isDocumentedResponse)
  )
}

export function isOperationList(value: unknown): value is Operation[] {
  return (
    Array.isArray(value) &&
    value.every((item: unknown) => {
      if (typeof item !== 'object' || item === null) return false
      const operation = item as Record<string, unknown>
      return (
        typeof operation.operationId === 'string' &&
        typeof operation.operationPath === 'string' &&
        typeof operation.method === 'string' &&
        (operation.summary === undefined ||
          operation.summary === null ||
          typeof operation.summary === 'string')
      )
    })
  )
}
