import { describe, expect, it } from "vitest";
import { startCallbackServer } from "./login.js";

async function callback(query: string) {
  const { port, waitForCode } = await startCallbackServer("state-1");
  const result = waitForCode.catch((err: Error) => err.message);
  const res = await fetch(`http://127.0.0.1:${port}/callback?${query}`);
  return { page: await res.text(), result: await result };
}

describe("login callback page", () => {
  it("says connected and gives the code when access is granted", async () => {
    const { page, result } = await callback("code=abc&state=state-1");
    expect(page).toContain("Connected!");
    expect(result).toBe("abc");
  });

  describe("regressions", () => {
    it.each(["error=access_denied&state=state-1", "code=abc&state=other"])(
      "MAD-418: does not say connected for %s",
      async (query) => {
        const { page, result } = await callback(query);
        expect(page).toContain("Not connected");
        expect(result).toBe("Authorization denied.");
      },
    );
  });
});
