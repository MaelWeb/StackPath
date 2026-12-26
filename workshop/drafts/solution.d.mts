export interface Draft {
  ticket: string
  request: number
  status: string
  text: string
  preview: string
}
export function reduce(
  state: Draft,
  event: { ticket: string; request: number; type: string; text?: string },
): Draft
export function propose(ticket: { subject: string; order?: string }): {
  draft: string
  intent: string
  order: string | null
  missing: string[]
}
