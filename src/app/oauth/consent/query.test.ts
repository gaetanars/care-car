import { verifyOAuthQueryParams } from "@better-auth/oauth-provider";
import { makeSignature } from "better-auth/crypto";
import { describe, expect, it } from "vitest";
import { toSearchParams } from "./query";

const SECRET = "test-secret-at-least-32-characters-long";

/** Signs a query the way the OAuth provider does before redirecting to consent. */
async function signedQuery(): Promise<URLSearchParams> {
  const now = Date.now();
  const query = new URLSearchParams({
    response_type: "code",
    client_id: "https://claude.ai/oauth/mcp-oauth-client-metadata",
    redirect_uri: "https://claude.ai/api/mcp/auth_callback",
    code_challenge: "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
    code_challenge_method: "S256",
    state: "state",
    scope: "carecar:read offline_access",
    resource: "https://carecar.example/api/mcp",
    exp: String(Math.floor(now / 1000) + 600),
    ba_iat: String(now),
  });
  const names = [...new Set([...query.keys(), "ba_param"])].sort();
  for (const name of names) query.append("ba_param", name);

  const canonical = new URLSearchParams(
    [...query].sort(([ak, av], [bk, bv]) =>
      ak === bk ? (av < bv ? -1 : 1) : ak < bk ? -1 : 1,
    ),
  );
  query.append("sig", await makeSignature(canonical.toString(), SECRET));
  return query;
}

/** Mimics Next's `searchParams`: a repeated key becomes an array. */
function asSearchParamsProp(query: URLSearchParams) {
  return Object.fromEntries(
    [...new Set(query.keys())].map((key) => {
      const values = query.getAll(key);
      return [key, values.length > 1 ? values : values[0]];
    }),
  );
}

describe("toSearchParams", () => {
  it("keeps a signed OAuth request verifiable", async () => {
    const prop = asSearchParamsProp(await signedQuery());
    const query = toSearchParams(prop).toString();
    expect(await verifyOAuthQueryParams(query, SECRET)).toBe(true);
  });

  it("does not make a tampered request pass", async () => {
    const prop = asSearchParamsProp(await signedQuery());
    const query = toSearchParams({ ...prop, scope: "admin" }).toString();
    expect(await verifyOAuthQueryParams(query, SECRET)).toBe(false);
  });
});
