import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb, insertUser, type TestDb } from "@/server/data/test-db";

const holder = vi.hoisted(() => ({ db: undefined as unknown }));
vi.mock("@/server/db/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/server/db/client")>()),
  getDb: () => holder.db,
}));

import { listOperationTypes, seedCatalogue } from "@/server/data/catalogue";
import { createFluid } from "@/server/data/fluids";
import { createIntervention } from "@/server/data/interventions";
import { addReading, addReplacement } from "@/server/data/odometer";
import { addPartUrl, createPart, listParts } from "@/server/data/parts";
import {
  addPlanItem,
  archiveVehicle,
  createVehicle,
} from "@/server/data/vehicles";
import {
  getCostsTool,
  outputSchemas,
  getVehicleTool,
  listDueItemsTool,
  listVehiclesTool,
  searchInterventionsTool,
} from "./tools";

const vehicleInput = {
  plate: "AA-123-AA",
  make: "Peugeot",
  model: "308",
  energy: "essence" as const,
  firstRegistrationDate: "2020-01-01",
  vin: null,
};

let db: TestDb;
let a: string;
let b: string;
let va: number;
let vb: number;
let brakes: number;

function seedOwner(owner: string, plate: string) {
  const v = createVehicle(owner, { ...vehicleInput, plate });
  addReading(owner, v, { date: "2025-01-01", displayedKm: 40_000 });
  createIntervention(owner, v, {
    date: "2026-03-01",
    displayedKm: 60_000,
    provider: "Garage Dupont",
    laborCostCents: 5000,
    notes: "RAS",
    ops: [
      {
        operationTypeId: brakes,
        detail: "AV",
        lines: [
          { partId: null, label: "Plaquettes", quantity: 1, amountCents: 3000 },
        ],
      },
    ],
  });
  createFluid(owner, v, {
    type: "huile_moteur",
    quantityL: 4.5,
    manufacturerStandard: "5W30",
  });
  createPart(owner, v, {
    partType: "Filtre",
    brand: "Mann",
    reference: "W1",
    notes: null,
  });
  addPartUrl(owner, listParts(owner, v)[0]!.id, {
    url: "https://example.com/p",
    label: "Fournisseur",
  });
  addPlanItem(owner, v, {
    operationTypeId: brakes,
    intervalKm: 30_000,
    intervalMonths: 24,
  });
  return v;
}

beforeEach(() => {
  process.env.APP_URL = "https://care.example.com";
  db = createTestDb();
  holder.db = db;
  seedCatalogue();
  a = insertUser(db, "a");
  b = insertUser(db, "b");
  brakes = listOperationTypes().find((t) => t.name === "Freinage")!.id;
  va = seedOwner(a, "AA-123-AA");
  vb = seedOwner(b, "BB-456-BB");
});

describe("list_vehicles", () => {
  it("lists active and archived vehicles with current km and link", () => {
    const vc = createVehicle(a, { ...vehicleInput, plate: "CC-789-CC" });
    archiveVehicle(a, vc, { archivedAt: "2026-06-01", reason: "vendu" });
    const { vehicles } = listVehiclesTool(a);
    expect(vehicles.map((v) => [v.plate, v.archived])).toEqual([
      ["AA-123-AA", false],
      ["CC-789-CC", true],
    ]);
    expect(vehicles[0]).toMatchObject({
      currentKm: { displayedKm: 60_000, realKm: 60_000 },
      url: `https://care.example.com/vehicles/${va}`,
    });
    expect(vehicles[1]!.currentKm).toBeNull();
  });

  it("never shows another owner's vehicles", () => {
    expect(listVehiclesTool(a).vehicles.map((v) => v.id)).not.toContain(vb);
  });
});

describe("get_vehicle", () => {
  it("returns the sheet: fluids, parts with URLs, plan with due", () => {
    const r = getVehicleTool(a, { vehicleId: va });
    if (!r.ok) throw new Error(r.error);
    expect(r.data.fluids).toEqual([
      { type: "huile_moteur", quantityL: 4.5, manufacturerStandard: "5W30" },
    ]);
    expect(r.data.parts[0]!.urls).toEqual([
      { url: "https://example.com/p", label: "Fournisseur" },
    ]);
    const item = r.data.plan.find((p) => p.operationType === "Freinage")!;
    expect(item.due).not.toBeNull();
    expect(item.due!.lastRealization).toEqual({
      date: "2026-03-01",
      displayedKm: 60_000,
      realKm: 60_000,
    });
  });

  it("gives due km as displayed and real km after a counter change (§6.1)", () => {
    addReplacement(a, va, {
      date: "2026-04-01",
      oldCounterKm: 62_000,
      newCounterKm: 10,
    });
    addReading(a, va, { date: "2026-05-01", displayedKm: 1_000 });
    const r = getVehicleTool(a, { vehicleId: va });
    if (!r.ok) throw new Error(r.error);
    const due = r.data.plan.find((p) => p.operationType === "Freinage")!.due!;
    expect(due.dueKm).toEqual({ displayedKm: 90_000 - 61_990, realKm: 90_000 });
    expect(r.data.currentKm).toMatchObject({
      displayedKm: 1_000,
      realKm: 62_990,
    });
    expect(listDueItemsTool(a, {}).items.length).toBeGreaterThan(0);
  });

  it("gives an archived vehicle a plan without status (§6.3)", () => {
    archiveVehicle(a, va, { archivedAt: "2026-06-01", reason: null });
    const r = getVehicleTool(a, { vehicleId: va });
    if (!r.ok) throw new Error(r.error);
    expect(r.data.archived).toBe(true);
    expect(r.data.plan.every((p) => p.due === null)).toBe(true);
  });

  it("is not found for an unknown id or another owner's vehicle", () => {
    expect(getVehicleTool(a, { vehicleId: vb }).ok).toBe(false);
    expect(getVehicleTool(a, { vehicleId: 9999 }).ok).toBe(false);
  });
});

describe("list_due_items", () => {
  it("lists dues of the owner's active vehicles only", () => {
    const { items } = listDueItemsTool(a, {});
    expect(items.every((i) => i.vehicle.id === va)).toBe(true);
  });

  it("filters by status", () => {
    const all = listDueItemsTool(a, {}).items;
    const ok = listDueItemsTool(a, { status: "ok" }).items;
    expect(ok.every((i) => i.due.status === "ok")).toBe(true);
    expect(ok.length).toBeLessThanOrEqual(all.length);
  });

  it("skips archived vehicles", () => {
    archiveVehicle(a, va, { archivedAt: "2026-06-01", reason: null });
    expect(listDueItemsTool(a, {}).items).toEqual([]);
  });

  it("returns nothing for an owner without vehicles", () => {
    expect(listDueItemsTool("nobody", {}).items).toEqual([]);
  });
});

describe("search_interventions", () => {
  const base = { limit: 30 };

  it("finds by case-insensitive operation type and gives km, parts, labor, totals", () => {
    const r = searchInterventionsTool(a, {
      ...base,
      operationType: "FREINAGE",
    });
    if (!r.ok) throw new Error(r.error);
    expect(r.data.count).toBe(1);
    const i = r.data.interventions[0]!;
    expect(i).toMatchObject({
      date: "2026-03-01",
      displayedKm: 60_000,
      provider: "Garage Dupont",
      partsCost: { cents: 3000, eur: 30 },
      laborCost: { cents: 5000, eur: 50 },
      totalCost: { cents: 8000, eur: 80 },
      url: expect.stringContaining(`/vehicles/${va}/interventions/`),
    });
    expect(i.operations[0]!.parts[0]).toMatchObject({
      description: "Plaquettes",
    });
    expect(r.data.totalCost.cents).toBe(8000);
  });

  it("filters by vehicle, period and provider", () => {
    const f = (x: object) => {
      const r = searchInterventionsTool(a, { ...base, ...x });
      if (!r.ok) throw new Error(r.error);
      return r.data.count;
    };
    expect(f({ vehicleId: va })).toBe(1);
    expect(f({ from: "2026-03-02" })).toBe(0);
    expect(f({ to: "2026-02-28" })).toBe(0);
    expect(f({ from: "2026-03-01", to: "2026-03-01" })).toBe(1);
    expect(f({ provider: "dupont" })).toBe(1);
    expect(f({ provider: "autre" })).toBe(0);
    expect(f({ operationType: "vidange" })).toBe(0);
  });

  it("truncates to the limit but counts all, most recent first", () => {
    createIntervention(a, va, {
      date: "2026-05-01",
      displayedKm: 62_000,
      provider: "G",
      laborCostCents: 0,
      notes: null,
      ops: [{ operationTypeId: brakes, detail: null, lines: [] }],
    });
    const r = searchInterventionsTool(a, { limit: 1 });
    if (!r.ok) throw new Error(r.error);
    expect(r.data).toMatchObject({ count: 2, returned: 1 });
    expect(r.data.interventions[0]!.date).toBe("2026-05-01");
  });

  it("includes archived vehicles", () => {
    archiveVehicle(a, va, { archivedAt: "2026-06-01", reason: null });
    const r = searchInterventionsTool(a, base);
    if (!r.ok) throw new Error(r.error);
    expect(r.data.count).toBe(1);
  });

  it("isolates owners: B's vehicle is not found, B only sees its own", () => {
    expect(searchInterventionsTool(a, { ...base, vehicleId: vb }).ok).toBe(
      false,
    );
    const r = searchInterventionsTool(b, base);
    if (!r.ok) throw new Error(r.error);
    expect(r.data.interventions.map((i) => i.vehicle.id)).toEqual([vb]);
  });
});

describe("get_costs", () => {
  it("returns totals, per-type parts and the labor note (§6.7)", () => {
    const r = getCostsTool(a, { year: 2026 });
    if (!r.ok) throw new Error(r.error);
    expect(r.data.totals).toEqual({
      parts: { cents: 3000, eur: 30 },
      labor: { cents: 5000, eur: 50 },
      total: { cents: 8000, eur: 80 },
    });
    expect(r.data.period).toEqual({ from: "2026-01-01", to: "2026-12-31" });
    expect(r.data.byOperationType[0]!.parts.cents).toBe(3000);
    expect(r.data.note).toMatch(/non ventilée/);
  });

  it("hides labor under a category filter", () => {
    const r = getCostsTool(a, { category: "entretien" });
    if (!r.ok) throw new Error(r.error);
    expect(r.data.totals.labor).toBeNull();
  });

  it("isolates owners and refuses a vehicle the owner does not have", () => {
    expect(getCostsTool(a, { vehicleId: vb }).ok).toBe(false);
    const r = getCostsTool(a, {});
    if (!r.ok) throw new Error(r.error);
    expect(r.data.vehicles.map((v) => v.id)).toEqual([va]);
    expect(r.data.totals.total.cents).toBe(8000);
  });

  it("filters one vehicle", () => {
    const r = getCostsTool(a, { vehicleId: va });
    if (!r.ok) throw new Error(r.error);
    expect(r.data.vehicles).toHaveLength(1);
  });
});

describe("output schemas", () => {
  it("accept what the tools return", () => {
    const ok = <T>(r: { ok: true; data: T } | { ok: false; error: string }) => {
      if (!r.ok) throw new Error(r.error);
      return r.data;
    };
    outputSchemas.list_vehicles.parse(listVehiclesTool(a));
    outputSchemas.get_vehicle.parse(ok(getVehicleTool(a, { vehicleId: va })));
    outputSchemas.list_due_items.parse(listDueItemsTool(a, {}));
    outputSchemas.search_interventions.parse(
      ok(searchInterventionsTool(a, { limit: 30 })),
    );
    outputSchemas.get_costs.parse(ok(getCostsTool(a, {})));
  });
});
