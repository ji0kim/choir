export class HttpError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

// Setup problems, such as a missing secret, go to the server log only.
export function errorBody(error: unknown) {
  if (error instanceof HttpError) return { status: error.status, body: { error: error.message } }
  console.error(error)
  return { status: 500, body: { error: 'Something went wrong. Please try again later.' } }
}
