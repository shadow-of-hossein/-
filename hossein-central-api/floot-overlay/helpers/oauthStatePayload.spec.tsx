import { oauthStatePayload } from "./oauthStatePayload";

describe("oauthStatePayload", () => {
  it("round-trips the PKCE verifier and expected Floot email", () => {
    const encoded = oauthStatePayload.encode("pkce-verifier", "User@Example.com");
    expect(oauthStatePayload.decode(encoded)).toEqual({
      codeVerifier: "pkce-verifier",
      expectedEmail: "user@example.com",
    });
  });

  it("keeps legacy plain PKCE verifier values readable", () => {
    expect(oauthStatePayload.decode("legacy-verifier")).toEqual({
      codeVerifier: "legacy-verifier",
      expectedEmail: null,
    });
  });

  it("rejects malformed versioned payloads", () => {
    expect(() => oauthStatePayload.decode("v1.not-valid")).toThrow();
  });
});
