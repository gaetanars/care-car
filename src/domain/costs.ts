import type { Intervention, InterventionOp } from "./types";

/** Parts only (spec costs). */
export function operationCostCents(op: InterventionOp): number {
  return op.partLines.reduce((sum, line) => sum + line.amountCents, 0);
}

/** Operations' parts + labor, which is never split between operations (spec costs). */
export function interventionCostCents(intervention: Intervention): number {
  return intervention.ops.reduce(
    (sum, op) => sum + operationCostCents(op),
    intervention.laborCostCents,
  );
}
