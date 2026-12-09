import { oauthProviderClient } from "@better-auth/oauth-provider/client";
import { createAuthClient } from "better-auth/react";

// `oauthProviderClient` keeps `oauth_query` through the social sign-in so an
// interrupted authorization resumes afterwards (SPEC §15).
export const { signIn, signOut, oauth2 } = createAuthClient({
  plugins: [oauthProviderClient()],
});
