import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { jwt } from "better-auth/plugins";
import { cimd } from "@better-auth/cimd";
import { fetchClientMetadataResource } from "@better-auth/cimd/node";
import { mcp } from "@better-auth/mcp";
import { authStore } from "@/server/data/auth-store";
import { isUserAllowed } from "@/server/data/users";

/** Canonical MCP resource (spec mcp-server): exactly the URL entered in claude.ai. */
export function mcpResourceUrl() {
  const base = process.env.APP_URL;
  if (base) return `${base}/api/mcp`;
  // `next build` prerenders pages without runtime env (Docker build): any valid
  // placeholder will do, it is never served. At runtime a missing APP_URL is fatal.
  if (process.env.NEXT_PHASE === "phase-production-build")
    return "http://localhost/api/mcp";
  throw new Error("APP_URL is required");
}

export const MCP_SCOPE = "carecar:read";

function build() {
  const { db, schema } = authStore();
  return betterAuth({
    baseURL: process.env.APP_URL,
    secret: process.env.AUTH_SECRET,
    database: drizzleAdapter(db, { provider: "sqlite", schema }),
    socialProviders: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID ?? "",
        clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
        // Unknown email → `?error=signup_disabled`: only the admin creates user rows (spec access-control).
        disableSignUp: true,
      },
    },
    account: {
      // No local sign-up exists (the admin pre-registers rows), so Google's verified email
      // is enough to link to a pre-registered row.
      accountLinking: {
        requireLocalEmailVerified: false,
        updateUserInfoOnLink: true,
      },
    },
    // The jwt plugin's session → JWT endpoint is not needed: only OAuth tokens are issued.
    disabledPaths: ["/token"],
    plugins: [
      jwt({ disableSettingJwtHeader: true }),
      mcp({
        loginPage: "/login",
        consentPage: "/oauth/consent",
        resource: mcpResourceUrl(),
        scopes: [MCP_SCOPE, "offline_access"],
        refreshTokenReuseInterval: 0,
      }),
      // Client ID Metadata Documents only: dynamic registration is deprecated by the MCP spec.
      cimd({ fetchClientMetadataResource, metadataProfile: "mcp-2026-07-28" }),
    ],
    onAPIError: { errorURL: `${process.env.APP_URL}/login` },
    databaseHooks: {
      session: {
        create: {
          before: async (newSession) => {
            if (!isUserAllowed(newSession.userId)) {
              throw new APIError("FORBIDDEN", { code: "not_allowed" });
            }
          },
        },
      },
    },
    user: {
      additionalFields: {
        role: { type: "string", defaultValue: "user", input: false },
        allowed: { type: "boolean", defaultValue: false, input: false },
      },
    },
    // 30 rolling days (spec access-control)
    session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
  });
}

let instance: ReturnType<typeof build> | undefined;

/** Lazy: env vars are only read at first request, not at build time. */
export function getAuth() {
  return (instance ??= build());
}
