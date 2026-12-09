import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb, insertUser, type TestDb } from "@/server/data/test-db";

const holder = vi.hoisted(() => ({
  db: undefined as unknown,
  sub: undefined as string | undefined,
}));
vi.mock("@/server/db/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/server/db/client")>()),
  getDb: () => holder.db,
}));
// Token verification belongs to Better Auth (e2e covers the 401 challenge);
// here the verified claims are injected.
vi.mock("@better-auth/mcp", () => ({
  requireMcpAuth:
    (_auth: unknown, handler: (r: Request, c: unknown) => Response) =>
    (req: Request) =>
      handler(req, { sub: holder.sub }),
}));
vi.mock("@/server/auth/auth", () => ({
  getAuth: () => ({}),
  MCP_SCOPE: "carecar:read",
  mcpResourceUrl: () => "https://care.example.com/api/mcp",
}));

import { DELETE, GET, POST } from "./route";
import { revokeUser } from "@/server/data/users";
import { createVehicle } from "@/server/data/vehicles";

let db: TestDb;

const call = (headers: Record<string, string> = {}) =>
  new Request("https://care.example.com/api/mcp", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      host: "care.example.com",
      ...headers,
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "list_vehicles", arguments: {} },
    }),
  });

beforeEach(() => {
  db = createTestDb();
  holder.db = db;
  insertUser(db, "admin");
  insertUser(db, "a");
  createVehicle("a", {
    plate: "AA-123-AA",
    make: "Peugeot",
    model: "308",
    energy: "essence",
    firstRegistrationDate: "2020-01-01",
    vin: null,
  });
  holder.sub = "a";
});

describe("POST /api/mcp", () => {
  it("serves the tools to an allowed user, scoped to the token subject", async () => {
    const res = await POST(call());
    expect(res.status).toBe(200);
    const body = await res.text();
    expect(body).toContain("AA-123-AA");
  });

  it("serves another owner nothing of A's data", async () => {
    holder.sub = "admin";
    const res = await POST(call());
    expect(await res.text()).not.toContain("AA-123-AA");
  });

  it("answers 401 once the user is removed from the allow-list (§13.6)", async () => {
    revokeUser("admin", "a");
    expect((await POST(call())).status).toBe(401);
  });

  it("answers 401 for an unknown subject or a missing one", async () => {
    holder.sub = "ghost";
    expect((await POST(call())).status).toBe(401);
    holder.sub = undefined;
    expect((await POST(call())).status).toBe(401);
  });

  it("rejects a foreign Host or Origin", async () => {
    expect((await POST(call({ host: "evil.example.org" }))).status).toBe(403);
    expect(
      (await POST(call({ origin: "https://evil.example.org" }))).status,
    ).toBe(403);
  });

  it("is stateless: GET and DELETE answer 405", () => {
    expect(GET().status).toBe(405);
    expect(DELETE().status).toBe(405);
  });
});
