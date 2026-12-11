import { requireMcpAuth } from "@better-auth/mcp";
import {
  createMcpHandler,
  hostHeaderValidationResponse,
  McpServer,
  originValidationResponse,
} from "@modelcontextprotocol/server";
import { MCP_SCOPE, getAuth, mcpResourceUrl } from "@/server/auth/auth";
import { isUserAllowed } from "@/server/data/users";
import { registerTools } from "./tools";

// Read-only MCP server (spec mcp-server). Stateless: POST only.

const unauthorized = () =>
  new Response(
    JSON.stringify({
      jsonrpc: "2.0",
      error: { code: -32001, message: "Unauthorized" },
      id: null,
    }),
    { status: 401, headers: { "Content-Type": "application/json" } },
  );

export async function POST(request: Request) {
  const hostname = new URL(mcpResourceUrl()).hostname;
  const rejected =
    hostHeaderValidationResponse(request, [hostname]) ??
    originValidationResponse(request, [hostname]);
  if (rejected) return rejected;

  const auth = getAuth();
  const protectedHandler = requireMcpAuth(
    auth,
    async (req, claims) => {
      const sub = claims.sub;
      // Allow-list rechecked on every call (spec access-control); the owner is always the token subject.
      if (!sub || !isUserAllowed(sub)) return unauthorized();
      const handler = createMcpHandler(() => {
        const server = new McpServer({ name: "care-car", version: "1.0.0" });
        registerTools(server, sub);
        return server;
      });
      return handler.fetch(req);
    },
    { resource: mcpResourceUrl(), requiredScopes: [MCP_SCOPE] },
  );
  return protectedHandler(request);
}

const methodNotAllowed = () =>
  new Response("Method not allowed.", {
    status: 405,
    headers: { Allow: "POST" },
  });
export const GET = methodNotAllowed;
export const DELETE = methodNotAllowed;
