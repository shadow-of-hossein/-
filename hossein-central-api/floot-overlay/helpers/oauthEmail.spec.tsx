import { oauthEmail } from "./oauthEmail";

describe("oauthEmail", () => {
  it("normalizes whitespace and case", () => {
    expect(oauthEmail.normalize("  User.Name@Example.COM ")).toBe("user.name@example.com");
  });

  it("matches the Floot account email without case sensitivity", () => {
    expect(oauthEmail.matches("User@Example.com", "user@example.COM")).toBe(true);
  });

  it("rejects a different Floot account email", () => {
    expect(oauthEmail.matches("owner@example.com", "other@example.com")).toBe(false);
  });
});
