type OAuthStatePayload = {
  codeVerifier: string;
  expectedEmail: string | null;
};

export const oauthStatePayload = {
  encode(codeVerifier: string, expectedEmail?: string): string {
    const payload: OAuthStatePayload = {
      codeVerifier,
      expectedEmail: expectedEmail ? expectedEmail.trim().toLowerCase() : null,
    };
    return `v1.${Buffer.from(JSON.stringify(payload), "utf8").toString("base64url")}`;
  },

  decode(value: string): OAuthStatePayload {
    if (!value.startsWith("v1.")) {
      return { codeVerifier: value, expectedEmail: null };
    }

    const parsed: unknown = JSON.parse(
      Buffer.from(value.slice(3), "base64url").toString("utf8"),
    );
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Invalid OAuth state payload");
    }

    const payload = parsed as Record<string, unknown>;
    if (
      typeof payload.codeVerifier !== "string" ||
      !payload.codeVerifier ||
      (payload.expectedEmail !== null && typeof payload.expectedEmail !== "string")
    ) {
      throw new Error("Invalid OAuth state payload");
    }

    return {
      codeVerifier: payload.codeVerifier,
      expectedEmail: payload.expectedEmail as string | null,
    };
  },
};
