import type { SiteKind } from "@webfy/schema";
import { HttpError } from "../errors";

/** Upload sites have no builder document: editing, publishing and builder media are refused. */
export function assertBuilder(kind: SiteKind): void {
  if (kind !== "builder") throw new HttpError(409, "upload_site");
}
