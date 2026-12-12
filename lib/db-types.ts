// Hand-maintained to match db/schema.sql (studio convention: Kysely, no codegen).
import type { Generated } from "kysely";

export interface AppMetaTable {
  key: string;
  value: string;
  updated_at: Generated<Date>;
}

export interface Database {
  app_meta: AppMetaTable;
}
