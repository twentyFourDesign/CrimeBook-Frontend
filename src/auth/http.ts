/** The server answered and said no. `status` tells a rejected sign-in from any other failure. */
export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "ApiError";
  }
}

/** True only when the server refused the sign-in itself, not when the phone could not reach it. */
export function signInRejected(e: unknown) {
  return e instanceof ApiError && [401, 403, 404].includes(e.status);
}

const OFFLINE = "We couldn't reach CrimeBook. Check your internet connection and try again.";
const WAIT_MS = 15_000;

async function fetchWithin(url: string, init: RequestInit, ms: number) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: stop.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * fetch with a plain message when the phone can't reach the server. Requests that are safe to
 * send twice also stop waiting after 15 seconds and try once more, because a phone that has
 * just changed network can hang on its old connection for minutes.
 */
export async function send(url: string, init: RequestInit, safeToRepeat = init.method === undefined || init.method === "GET") {
  try {
    if (!safeToRepeat) return await fetch(url, init);
    try {
      return await fetchWithin(url, init, WAIT_MS);
    } catch {
      return await fetchWithin(url, init, WAIT_MS);
    }
  } catch {
    throw new Error(OFFLINE);
  }
}
