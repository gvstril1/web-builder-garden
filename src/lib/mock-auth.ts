/*
 * MOCK AUTHENTICATION, prototype only.
 * Nothing here verifies a password or protects data: the session is a browser
 * record used to demonstrate the flow. Replace with server-verified sign-in
 * before connecting real systems. Passwords are never stored.
 */

const STORAGE_KEY = "energygrid.mock-session";
const MINUTE = 60_000;

export const SESSION_LENGTH_MS = 30 * MINUTE;
export const REMEMBERED_LENGTH_MS = 7 * 24 * 60 * MINUTE;
export const MOCK_DENIED_EMAIL = "denied@energygrid.demo";

export interface AdminSession {
  email: string;
  startedAt: number;
  expiresAt: number;
  remembered: boolean;
}

type SignInResult = { ok: true; session: AdminSession } | { ok: false; message: string };

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function save(session: AdminSession) {
  clearSession();
  const store = session.remembered ? localStorage : sessionStorage;
  store.setItem(STORAGE_KEY, JSON.stringify(session));
}

function isSession(value: unknown): value is AdminSession {
  return (
    typeof value === "object" &&
    value !== null &&
    "email" in value &&
    typeof value.email === "string" &&
    "startedAt" in value &&
    typeof value.startedAt === "number" &&
    "expiresAt" in value &&
    typeof value.expiresAt === "number" &&
    "remembered" in value &&
    typeof value.remembered === "boolean"
  );
}

export function clearSession() {
  sessionStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(STORAGE_KEY);
}

/** The current session, or null when there is none or it has expired. */
export function readSession(now = Date.now()): AdminSession | null {
  const raw = sessionStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const session: unknown = JSON.parse(raw);
    if (isSession(session) && session.expiresAt > now) return session;
  } catch {
    // Unreadable record: treat it as signed out.
  }
  clearSession();
  return null;
}

export function startSession(email: string, remembered: boolean, now = Date.now()): AdminSession {
  const session = {
    email,
    remembered,
    startedAt: now,
    expiresAt: now + (remembered ? REMEMBERED_LENGTH_MS : SESSION_LENGTH_MS),
  };
  save(session);
  return session;
}

export function extendSession(session: AdminSession, now = Date.now()): AdminSession {
  const length = session.remembered ? REMEMBERED_LENGTH_MS : SESSION_LENGTH_MS;
  const extended = { ...session, expiresAt: now + length };
  save(extended);
  return extended;
}

export async function mockSignIn(input: {
  email: string;
  password: string;
  remember: boolean;
}): Promise<SignInResult> {
  await pause(1400);
  if (input.email.toLowerCase() === MOCK_DENIED_EMAIL) {
    return {
      ok: false,
      message:
        "That email and password don't match an administrator account. Check both and try again.",
    };
  }
  return { ok: true, session: startSession(input.email, input.remember) };
}

export async function mockRequestReset() {
  await pause(1200);
}
