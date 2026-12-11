import type { DueStatus } from "./types";

/** Status labels (glossary, spec due-dates). */
export const DUE_STATUS_LABELS: Record<DueStatus, string> = {
  a_renseigner: "À renseigner",
  en_retard: "En retard",
  a_prevoir: "À prévoir",
  ok: "OK",
};
