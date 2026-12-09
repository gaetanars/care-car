import { getAuth } from "@/server/auth/auth";

// OAuth discovery documents (RFC 9728 / RFC 8414): the Better Auth plugins answer
// them on their `onRequest` hook, whatever the path prefix, so we only forward.
export const GET = (request: Request) => getAuth().handler(request);
export const HEAD = GET;
