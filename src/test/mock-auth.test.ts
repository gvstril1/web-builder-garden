import { beforeEach, describe, expect, it } from "vitest";

import { readSession, startSession } from "@/lib/mock-auth";

describe("admin session", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it("grants no session after it expires", () => {
    const session = startSession("admin@example.com", false, 1_000);

    expect(readSession(session.expiresAt - 1)?.email).toBe("admin@example.com");
    expect(readSession(session.expiresAt)).toBeNull();
  });

  it("survives closing the browser only with Remember me", () => {
    startSession("admin@example.com", false);
    sessionStorage.clear();
    expect(readSession()).toBeNull();

    startSession("admin@example.com", true);
    sessionStorage.clear();
    expect(readSession()?.email).toBe("admin@example.com");
  });
});
