import { Suspense } from "react";
import { headers } from "next/headers";
import { verifyOAuthQueryParams } from "@better-auth/oauth-provider";
import { Banner } from "@/components/banner";
import { getAuth, MCP_SCOPE } from "@/server/auth/auth";
import { requireUser } from "@/server/auth/session";
import { ConsentButtons } from "./consent-buttons";

type Params = Record<string, string | string[] | undefined>;

const SCOPE_LABELS: Record<string, string> = {
  [MCP_SCOPE]:
    "Consulter vos véhicules, interventions, échéances et coûts (lecture seule)",
  offline_access: "Rester connecté sans vous redemander l'autorisation",
};

async function Consent({ searchParams }: { searchParams: Promise<Params> }) {
  await requireUser();
  const params = await searchParams;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") query.set(key, value);
  }
  const invalid = (
    <Banner tone="late" role="alert" title="Demande invalide">
      Le lien d&apos;autorisation est invalide ou expiré. Relancez la connexion
      depuis claude.ai.
    </Banner>
  );
  const clientId = query.get("client_id");
  if (!clientId) return invalid;
  const secret = process.env.AUTH_SECRET ?? "";
  if (!(await verifyOAuthQueryParams(query.toString(), secret))) return invalid;

  let clientName: string;
  try {
    const client = await getAuth().api.getOAuthClientPublic({
      query: { client_id: clientId },
      headers: await headers(),
    });
    clientName = client.client_name ?? clientId;
  } catch {
    return invalid;
  }
  const scopes = (query.get("scope") ?? "").split(" ").filter(Boolean);

  return (
    <>
      {/* Client name as plain text only: never render its logo_uri. */}
      <p>
        <strong data-testid="consent-client">{clientName}</strong> demande
        l&apos;accès à votre carnet CareCar :
      </p>
      <ul className="list-disc pl-5">
        {scopes.map((scope) => (
          <li key={scope}>{SCOPE_LABELS[scope] ?? scope}</li>
        ))}
      </ul>
      <ConsentButtons scope={scopes.join(" ")} />
    </>
  );
}

export default function ConsentPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-4 px-4 py-10">
      <h1 className="text-title">Autoriser l&apos;accès</h1>
      <Suspense fallback={<p>Chargement…</p>}>
        <Consent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
