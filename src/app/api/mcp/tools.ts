import "server-only";
import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/server";
import { interventionCostCents } from "@/domain/costs";
import { sortDuesForDashboard } from "@/domain/dashboard";
import { displayedKmOf } from "@/domain/odometer";
import { listFluids } from "@/server/data/fluids";
import {
  getIntervention,
  listInterventions,
} from "@/server/data/interventions";
import { listParts } from "@/server/data/parts";
import { getVehicle, listVehicles, type Vehicle } from "@/server/data/vehicles";
import { loadAnalytics } from "@/app/analytics/load";
import { CATEGORIES } from "@/app/vehicles/labels";
import { today } from "@/app/vehicles/form-utils";
import { loadSummary } from "@/app/vehicles/summary";
import type { OdometerReplacement } from "@/domain/types";

// Read-only MCP tools (spec mcp-server). Each tool is a pure `(ownerId, args) → result`
// function: `ownerId` comes from the verified token, never from an argument.
// Names and descriptions are English (protocol surface), data is French.

const DUE_STATUSES = ["en_retard", "a_prevoir", "ok"] as const;

const isoDate = z.iso.date();
const vehicleIdArg = z.number().int().positive();

// ── Output building blocks ────────────────────────────────────────────────

const Money = z.object({ cents: z.number().int(), eur: z.number() });
type Money = z.infer<typeof Money>;
const money = (cents: number): Money => ({ cents, eur: cents / 100 });
const moneyOrNull = (cents: number | null) =>
  cents === null ? null : money(cents);

const appUrl = () => process.env.APP_URL ?? "";

const CurrentKm = z
  .object({
    date: z.string(),
    displayedKm: z.number().int(),
    realKm: z.number().int(),
  })
  .nullable();

const VehicleRef = z.object({
  id: z.number().int(),
  plate: z.string(),
  label: z.string(),
});

const KmPair = z.object({ displayedKm: z.number(), realKm: z.number() });

const Due = z.object({
  operationType: z.string(),
  status: z.enum(["a_renseigner", "en_retard", "a_prevoir", "ok"]).nullable(),
  effectiveDate: z.string().nullable(),
  dueDate: z.string().nullable(),
  projectedDate: z.string().nullable(),
  /** Displayed km (what the counter will show, spec odometer) and the real km behind it. */
  dueKm: KmPair.nullable(),
  lastRealization: z
    .object({ date: z.string(), displayedKm: z.number(), realKm: z.number() })
    .nullable(),
});

function vehicleSummaryOf(ownerId: string, vehicle: Vehicle) {
  const summary = loadSummary(ownerId, vehicle);
  const currentKm = summary.current
    ? {
        date: summary.current.date,
        realKm: summary.current.realKm,
        displayedKm: displayedKmOf(
          summary.current.date,
          summary.current.realKm,
          summary.replacements,
        ),
      }
    : null;
  return { ...summary, currentKm };
}

const label = (v: Pick<Vehicle, "make" | "model">) => `${v.make} ${v.model}`;
const vehicleUrl = (id: number) => `${appUrl()}/vehicles/${id}`;
const normalize = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

type ToolResult<T> = { ok: true; data: T } | { ok: false; error: string };
const NOT_FOUND = { ok: false, error: "Véhicule introuvable." } as const;

// ── list_vehicles ─────────────────────────────────────────────────────────

const listVehiclesOutput = z.object({
  vehicles: z.array(
    z.object({
      id: z.number().int(),
      plate: z.string(),
      make: z.string(),
      model: z.string(),
      energy: z.string(),
      firstRegistrationDate: z.string(),
      archived: z.boolean(),
      archivedAt: z.string().nullable(),
      currentKm: CurrentKm,
      url: z.string(),
    }),
  ),
});

export function listVehiclesTool(ownerId: string) {
  const all = [
    ...listVehicles(ownerId, { archived: false }),
    ...listVehicles(ownerId, { archived: true }),
  ];
  return {
    vehicles: all.map((v) => ({
      id: v.id,
      plate: v.plate,
      make: v.make,
      model: v.model,
      energy: v.energy,
      firstRegistrationDate: v.firstRegistrationDate,
      archived: v.archivedAt !== null,
      archivedAt: v.archivedAt,
      currentKm: vehicleSummaryOf(ownerId, v).currentKm,
      url: vehicleUrl(v.id),
    })),
  };
}

// ── get_vehicle ───────────────────────────────────────────────────────────

const getVehicleInput = z.object({ vehicleId: vehicleIdArg });
const getVehicleOutput = z.object({
  id: z.number().int(),
  plate: z.string(),
  make: z.string(),
  model: z.string(),
  energy: z.string(),
  firstRegistrationDate: z.string(),
  vin: z.string().nullable(),
  archived: z.boolean(),
  archivedAt: z.string().nullable(),
  currentKm: CurrentKm,
  kmPerDay: z.number().nullable(),
  fluids: z.array(
    z.object({
      type: z.string(),
      quantityL: z.number().nullable(),
      manufacturerStandard: z.string().nullable(),
    }),
  ),
  parts: z.array(
    z.object({
      partType: z.string(),
      brand: z.string(),
      reference: z.string(),
      notes: z.string().nullable(),
      urls: z.array(
        z.object({ url: z.string(), label: z.string().nullable() }),
      ),
    }),
  ),
  plan: z.array(
    z.object({
      operationType: z.string(),
      intervalKm: z.number().nullable(),
      intervalMonths: z.number().nullable(),
      /** Null for an archived vehicle (spec due-dates). */
      due: Due.nullable(),
    }),
  ),
  url: z.string(),
});

export function getVehicleTool(
  ownerId: string,
  { vehicleId }: z.infer<typeof getVehicleInput>,
): ToolResult<z.infer<typeof getVehicleOutput>> {
  const v = getVehicle(ownerId, vehicleId);
  if (!v) return NOT_FOUND;
  const summary = vehicleSummaryOf(ownerId, v);
  return {
    ok: true,
    data: {
      id: v.id,
      plate: v.plate,
      make: v.make,
      model: v.model,
      energy: v.energy,
      firstRegistrationDate: v.firstRegistrationDate,
      vin: v.vin,
      archived: v.archivedAt !== null,
      archivedAt: v.archivedAt,
      currentKm: summary.currentKm,
      kmPerDay: summary.kmPerDay,
      fluids: listFluids(ownerId, v.id).map((f) => ({
        type: f.type,
        quantityL: f.quantityL,
        manufacturerStandard: f.manufacturerStandard,
      })),
      parts: listParts(ownerId, v.id).map((p) => ({
        partType: p.partType,
        brand: p.brand,
        reference: p.reference,
        notes: p.notes,
        urls: p.urls.map((u) => ({ url: u.url, label: u.label })),
      })),
      plan: summary.planItems.map((item) => {
        const due = summary.dues.find(
          (d) => d.operationTypeId === item.operationTypeId,
        );
        return {
          operationType: item.operationTypeName,
          intervalKm: item.intervalKm,
          intervalMonths: item.intervalMonths,
          due: due
            ? dueOf(item.operationTypeName, due, summary.replacements)
            : null,
        };
      }),
      url: vehicleUrl(v.id),
    },
  };
}

function dueOf(
  operationType: string,
  d: ReturnType<typeof loadSummary>["dues"][number],
  replacements: OdometerReplacement[],
): z.infer<typeof Due> {
  return {
    operationType,
    status: d.status,
    effectiveDate: d.effectiveDate,
    dueDate: d.dueDate,
    projectedDate: d.projectedDate,
    dueKm:
      d.dueKm === null
        ? null
        : {
            displayedKm: displayedKmOf(today(), d.dueKm, replacements),
            realKm: d.dueKm,
          },
    lastRealization: d.lastRealization && {
      date: d.lastRealization.date,
      displayedKm: displayedKmOf(
        d.lastRealization.date,
        d.lastRealization.km,
        replacements,
      ),
      realKm: d.lastRealization.km,
    },
  };
}

// ── list_due_items ────────────────────────────────────────────────────────

const listDueInput = z.object({
  status: z.enum(DUE_STATUSES).optional(),
});
const listDueOutput = z.object({
  items: z.array(
    z.object({
      vehicle: VehicleRef,
      due: Due,
      url: z.string(),
    }),
  ),
});

export function listDueItemsTool(
  ownerId: string,
  { status }: z.infer<typeof listDueInput>,
) {
  const rows = sortDuesForDashboard(
    listVehicles(ownerId, { archived: false }).flatMap((v) => {
      const { dues, planItems, replacements } = loadSummary(ownerId, v);
      return dues.map((due) => ({
        ...due,
        vehicle: v,
        replacements,
        name:
          planItems.find((i) => i.operationTypeId === due.operationTypeId)
            ?.operationTypeName ?? "",
      }));
    }),
  ).filter((r) => status === undefined || r.status === status);
  return {
    items: rows.map((r) => ({
      vehicle: {
        id: r.vehicle.id,
        plate: r.vehicle.plate,
        label: label(r.vehicle),
      },
      due: dueOf(r.name, r, r.replacements),
      url: vehicleUrl(r.vehicle.id),
    })),
  };
}

// ── search_interventions ──────────────────────────────────────────────────

const searchInput = z.object({
  vehicleId: vehicleIdArg.optional(),
  operationType: z.string().trim().min(1).max(100).optional(),
  from: isoDate.optional(),
  to: isoDate.optional(),
  provider: z.string().trim().min(1).max(100).optional(),
  limit: z.number().int().min(1).max(100).default(30),
});
const searchOutput = z.object({
  count: z.number().int(),
  returned: z.number().int(),
  totalCost: Money,
  interventions: z.array(
    z.object({
      id: z.number().int(),
      vehicle: VehicleRef,
      date: z.string(),
      displayedKm: z.number().int(),
      provider: z.string(),
      notes: z.string().nullable(),
      partsCost: Money,
      laborCost: Money,
      totalCost: Money,
      operations: z.array(
        z.object({
          name: z.string(),
          detail: z.string().nullable(),
          parts: z.array(
            z.object({
              description: z.string().nullable(),
              quantity: z.number(),
              amount: Money,
            }),
          ),
        }),
      ),
      invoiceCount: z.number().int(),
      url: z.string(),
    }),
  ),
});

export function searchInterventionsTool(
  ownerId: string,
  args: z.infer<typeof searchInput>,
): ToolResult<z.infer<typeof searchOutput>> {
  const vehicles = [
    ...listVehicles(ownerId, { archived: false }),
    ...listVehicles(ownerId, { archived: true }),
  ];
  if (
    args.vehicleId !== undefined &&
    !vehicles.some((v) => v.id === args.vehicleId)
  )
    return NOT_FOUND;
  const type = args.operationType ? normalize(args.operationType) : null;
  const provider = args.provider ? normalize(args.provider) : null;
  const matches = vehicles
    .filter((v) => args.vehicleId === undefined || v.id === args.vehicleId)
    .flatMap((v) =>
      listInterventions(ownerId, v.id)
        .filter(
          (i) =>
            (args.from === undefined || i.date >= args.from) &&
            (args.to === undefined || i.date <= args.to) &&
            (provider === null || normalize(i.provider).includes(provider)) &&
            (type === null ||
              i.ops.some((op) => normalize(op.name).includes(type))),
        )
        .map((i) => ({ vehicle: v, summary: i })),
    )
    .sort(
      (a, b) =>
        b.summary.date.localeCompare(a.summary.date) ||
        b.summary.id - a.summary.id,
    );
  const page = matches.slice(0, args.limit);
  const interventions = page.map(({ vehicle: v, summary }) => {
    // Matched rows were listed under this owner, so the detail always exists.
    const detail = getIntervention(ownerId, summary.id)!;
    const total = interventionCostCents(summary);
    return {
      id: summary.id,
      vehicle: { id: v.id, plate: v.plate, label: label(v) },
      date: summary.date,
      displayedKm: summary.displayedKm,
      provider: summary.provider,
      notes: detail.notes,
      partsCost: money(total - summary.laborCostCents),
      laborCost: money(summary.laborCostCents),
      totalCost: money(total),
      operations: detail.ops.map((op) => ({
        name: op.name,
        detail: op.detail,
        parts: op.lines.map((l) => ({
          description: l.partName ?? l.label,
          quantity: l.quantity,
          amount: money(l.amountCents),
        })),
      })),
      invoiceCount: summary.invoiceCount,
      url: `${vehicleUrl(v.id)}/interventions/${summary.id}`,
    };
  });
  return {
    ok: true,
    data: {
      count: matches.length,
      returned: interventions.length,
      totalCost: money(
        matches.reduce((s, m) => s + interventionCostCents(m.summary), 0),
      ),
      interventions,
    },
  };
}

// ── get_costs ─────────────────────────────────────────────────────────────

const costsInput = z.object({
  vehicleId: vehicleIdArg.optional(),
  year: z.number().int().min(1900).max(2200).optional(),
  from: isoDate.optional(),
  to: isoDate.optional(),
  category: z.enum(CATEGORIES).optional(),
});
const Breakdown = z.object({
  parts: Money,
  labor: Money.nullable(),
  total: Money,
});
const costsOutput = z.object({
  note: z.string(),
  period: z.object({ from: z.string().nullable(), to: z.string().nullable() }),
  category: z.string().nullable(),
  vehicles: z.array(VehicleRef),
  totals: Breakdown,
  costPerKm: z.object({
    km: z.number(),
    perKm: z.object({ cents: z.number(), eur: z.number() }).nullable(),
  }),
  byVehicleYear: z.array(
    Breakdown.extend({ vehicleId: z.number().int(), year: z.number().int() }),
  ),
  byCategory: z.array(z.object({ category: z.string(), parts: Money })),
  byOperationType: z.array(
    z.object({
      operationTypeId: z.number().int(),
      name: z.string(),
      parts: Money,
    }),
  ),
  frequency: z.array(
    z.object({
      vehicleId: z.number().int(),
      operationType: z.string(),
      count: z.number().int(),
    }),
  ),
  kmPerYear: z.array(
    z.object({
      vehicleId: z.number().int(),
      year: z.number().int(),
      km: z.number(),
    }),
  ),
});

const COSTS_NOTE =
  "Main-d'œuvre (MO) non ventilée entre les opérations : les montants par type d'opération et par catégorie portent sur les pièces seules. Avec un filtre de catégorie, la MO est masquée (null).";

const breakdown = (b: {
  parts: number;
  labor: number | null;
  total: number;
}) => ({
  parts: money(b.parts),
  labor: moneyOrNull(b.labor),
  total: money(b.total),
});

export function getCostsTool(
  ownerId: string,
  args: z.infer<typeof costsInput>,
): ToolResult<z.infer<typeof costsOutput>> {
  if (args.vehicleId !== undefined && !getVehicle(ownerId, args.vehicleId))
    return NOT_FOUND;
  const { filters, vehicles, result } = loadAnalytics(
    ownerId,
    {
      vehicle: args.vehicleId?.toString(),
      year: args.year?.toString(),
      from: args.from,
      to: args.to,
      category: args.category,
    },
    null,
  );
  return {
    ok: true,
    data: {
      note: COSTS_NOTE,
      period: { from: filters.from, to: filters.to },
      category: filters.category,
      vehicles: vehicles
        .filter((v) => filters.vehicleId === null || v.id === filters.vehicleId)
        .map((v) => ({ id: v.id, plate: v.plate, label: label(v) })),
      totals: breakdown(result.totals),
      costPerKm: {
        km: result.costPerKm.km,
        perKm: moneyOrNull(result.costPerKm.centsPerKm),
      },
      byVehicleYear: result.byVehicleYear.map((r) => ({
        vehicleId: r.vehicleId,
        year: r.year,
        ...breakdown(r),
      })),
      byCategory: result.byCategory.map((c) => ({
        category: c.category,
        parts: money(c.partsCents),
      })),
      byOperationType: result.byOperationType.map((o) => ({
        operationTypeId: o.operationTypeId,
        name: o.name,
        parts: money(o.partsCents),
      })),
      frequency: result.frequency.map((f) => ({
        vehicleId: f.vehicleId,
        operationType: f.name,
        count: f.count,
      })),
      kmPerYear: result.kmPerYear,
    },
  };
}

export const outputSchemas = {
  list_vehicles: listVehiclesOutput,
  get_vehicle: getVehicleOutput,
  list_due_items: listDueOutput,
  search_interventions: searchOutput,
  get_costs: costsOutput,
};

// ── Registration ──────────────────────────────────────────────────────────

const ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
} as const;

function respond<T extends Record<string, unknown>>(r: ToolResult<T> | T) {
  const result =
    "ok" in r && typeof r.ok === "boolean"
      ? (r as ToolResult<T>)
      : { ok: true as const, data: r as T };
  if (!result.ok)
    return {
      isError: true as const,
      content: [{ type: "text" as const, text: result.error }],
    };
  return {
    content: [{ type: "text" as const, text: JSON.stringify(result.data) }],
    structuredContent: result.data,
  };
}

/** Registers the five read-only tools, bound to the owner of the verified token. */
export function registerTools(server: McpServer, ownerId: string) {
  server.registerTool(
    "list_vehicles",
    {
      title: "List vehicles",
      description:
        "List all the user's vehicles (active and archived) with plate, make, model, energy and current mileage (displayed and real km).",
      outputSchema: listVehiclesOutput,
      annotations: ANNOTATIONS,
    },
    () => respond(listVehiclesTool(ownerId)),
  );
  server.registerTool(
    "get_vehicle",
    {
      title: "Get vehicle sheet",
      description:
        "Technical sheet of one vehicle: identity, current mileage, daily km projection, fluids (capacity, manufacturer standard), reference parts with supplier URLs, and the maintenance plan with due dates and statuses (en_retard, a_prevoir, ok, a_renseigner). An archived vehicle has no due status.",
      inputSchema: getVehicleInput,
      outputSchema: getVehicleOutput,
      annotations: ANNOTATIONS,
    },
    (args) => respond(getVehicleTool(ownerId, args)),
  );
  server.registerTool(
    "list_due_items",
    {
      title: "List due maintenance items",
      description:
        "Maintenance due items across all active vehicles, sorted like the dashboard (earliest first, late before upcoming on ties). Items still to be filled in (a_renseigner) are excluded. Optional status filter.",
      inputSchema: listDueInput,
      outputSchema: listDueOutput,
      annotations: ANNOTATIONS,
    },
    (args) => respond(listDueItemsTool(ownerId, args)),
  );
  server.registerTool(
    "search_interventions",
    {
      title: "Search interventions",
      description:
        "Search the maintenance history, most recent first. Filters: vehicle, operation type (accent-insensitive text, e.g. 'plaquettes'), date range (ISO YYYY-MM-DD), provider. Returns operations, parts, labor and totals in euros and cents, with the displayed odometer km at the time. Invoices are not exposed: use the returned links.",
      inputSchema: searchInput,
      outputSchema: searchOutput,
      annotations: ANNOTATIONS,
    },
    (args) => respond(searchInterventionsTool(ownerId, args)),
  );
  server.registerTool(
    "get_costs",
    {
      title: "Get maintenance costs",
      description:
        "Cost and frequency indicators: totals, per vehicle and year, per category, per operation type, cost per km, km travelled per year. Filters: vehicle, year or date range (from/to win over year), category (entretien, reparation, reglementaire). Amounts in euros and cents (TTC). Labor is not split between operations: per-type and per-category figures are parts only.",
      inputSchema: costsInput,
      outputSchema: costsOutput,
      annotations: ANNOTATIONS,
    },
    (args) => respond(getCostsTool(ownerId, args)),
  );
}
