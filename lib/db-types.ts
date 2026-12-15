// Hand-maintained to match db/schema.sql (studio convention: Kysely, no codegen).
import type { Generated } from "kysely";

export interface AppMetaTable {
  key: string;
  value: string;
  updated_at: Generated<Date>;
}

export interface UsersTable {
  id: Generated<string>;
  email: string;
  display_name: string;
  password_hash: string;
  session_version: Generated<number>;
  created_at: Generated<Date>;
}

export interface LoginFailuresTable {
  id: Generated<string>;
  email: string;
  ip: string;
  created_at: Generated<Date>;
}

export type PhotoKind = "room" | "exterior";

export interface PhotosTable {
  id: Generated<string>;
  user_id: string;
  kind: PhotoKind;
  storage_key: string;
  width: number;
  height: number;
  bytes: number;
  created_at: Generated<Date>;
}

export interface Database {
  app_meta: AppMetaTable;
  users: UsersTable;
  login_failures: LoginFailuresTable;
  photos: PhotosTable;
}
