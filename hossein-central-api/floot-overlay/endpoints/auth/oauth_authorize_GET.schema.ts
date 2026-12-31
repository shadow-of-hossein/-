import { z } from "zod";
import { oauthProviders } from "../../helpers/OAuthProvider";

export const schema = z.object({
  provider: z.enum(oauthProviders, {
    message: "Invalid OAuth provider",
  }),
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()).optional(),
});

export type InputType = z.infer<typeof schema>;

// This endpoint redirects, so no JSON response
export type OutputType = void;

export const getAuthOauthAuthorize = async (
  params: { provider: string; email?: string },
  init?: RequestInit
): Promise<void> => {
  const validatedInput = schema.parse(params);

  const url = new URL("/_api/auth/oauth_authorize", window.location.origin);
  url.searchParams.set("provider", validatedInput.provider);
  if (validatedInput.email) url.searchParams.set("email", validatedInput.email);

  const result = await fetch(url.toString(), {
    method: "GET",
    ...init,
    headers: {
      ...(init?.headers ?? {}),
    },
  });

  // This endpoint redirects, so we don't return JSON
  if (!result.ok) {
    throw new Error(`OAuth authorization failed: ${result.statusText}`);
  }
};
