import { expect, test } from "./fixtures";

test("MCP: no token → 401 with the resource metadata challenge", async ({
  request,
  baseURL,
}) => {
  const res = await request.post("/api/mcp", {
    headers: { accept: "application/json, text/event-stream" },
    data: { jsonrpc: "2.0", id: 1, method: "tools/list" },
  });
  expect(res.status()).toBe(401);
  expect(res.headers()["www-authenticate"]).toContain(
    `resource_metadata="${baseURL}/.well-known/oauth-protected-resource/api/mcp"`,
  );
});

test("MCP: GET and DELETE are not allowed (stateless)", async ({ request }) => {
  expect((await request.get("/api/mcp")).status()).toBe(405);
  expect((await request.delete("/api/mcp")).status()).toBe(405);
});

test("MCP: protected resource and authorization server metadata", async ({
  request,
  baseURL,
}) => {
  const resource = await request.get(
    "/.well-known/oauth-protected-resource/api/mcp",
  );
  expect(resource.status()).toBe(200);
  const rm = await resource.json();
  expect(rm.resource).toBe(`${baseURL}/api/mcp`);
  expect(rm.authorization_servers).toContain(`${baseURL}/api/auth`);

  const as = await request.get(
    "/.well-known/oauth-authorization-server/api/auth",
  );
  expect(as.status()).toBe(200);
  const meta = await as.json();
  expect(meta.client_id_metadata_document_supported).toBe(true);
  expect(meta.token_endpoint_auth_methods_supported).toContain("none");
  expect(meta.code_challenge_methods_supported).toContain("S256");
  expect(meta.registration_endpoint).toBeUndefined();
});

test("consent page renders for a signed-in user and refuses an unsigned request", async ({
  page,
  signedIn,
}) => {
  void signedIn;
  await page.goto("/oauth/consent?client_id=x&scope=carecar%3Aread");
  await expect(
    page.getByRole("heading", { name: "Autoriser l'accès" }),
  ).toBeVisible();
  await expect(page.getByText("Demande invalide")).toBeVisible();
  await expect(page.getByRole("button", { name: "Autoriser" })).toHaveCount(0);
});
