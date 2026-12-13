// A new random key for each transfer review; retain it when retrying the same request.
// If the same request is sent twice with this key, the server moves the money only once.
export const newIdempotencyKey = (): string => crypto.randomUUID();
