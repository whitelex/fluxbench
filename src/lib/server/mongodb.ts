import { MongoClient, type Collection, type Db, type ObjectId } from "mongodb";
import type {
  AppMode,
  CanvasDrawing,
  CanvasLabel,
  CircuitComponent,
  CircuitWire,
  EnvironmentState,
} from "@/lib/sim/types";

export interface UserDoc {
  _id?: ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  themePreference?: "dark" | "light" | null;
  /** Undefined on legacy/demo accounts = treated as verified */
  emailVerified?: boolean;
  verifyTokenHash?: string | null;
  verifyTokenExpiresAt?: Date | null;
  verifyLastSentAt?: Date | null;
  resetTokenHash?: string | null;
  resetTokenExpiresAt?: Date | null;
  resetLastSentAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface SimulationDoc {
  _id?: ObjectId;
  userId: string;
  name: string;
  description?: string;
  mode: AppMode;
  presetId?: string;
  components: CircuitComponent[];
  wires: CircuitWire[];
  drawings?: CanvasDrawing[];
  labels?: CanvasLabel[];
  firmwareCpp: string;
  firmwarePython: string;
  env?: Partial<EnvironmentState>;
  createdAt: Date;
  updatedAt: Date;
}

export interface ApiKeyDoc {
  _id?: ObjectId;
  userId: string;
  name: string;
  prefix: string;
  keyHash: string;
  createdAt: Date;
  lastUsedAt: Date | null;
}

declare global {
  // eslint-disable-next-line no-var
  var __fluxbenchMongoPromise: Promise<MongoClient> | undefined;
  // eslint-disable-next-line no-var
  var __fluxbenchIndexesPromise: Promise<void> | undefined;
}

/**
 * Connection string resolution order:
 * 1. FLUXBENCH_MONGODB_URI — injected by the Vercel Marketplace MongoDB Atlas integration
 * 2. MONGODB_URI — manual / self-hosted fallback
 */
function resolveMongoUri(): string | undefined {
  return process.env.FLUXBENCH_MONGODB_URI || process.env.MONGODB_URI;
}

function getMongoClientPromise(): Promise<MongoClient> {
  const uri = resolveMongoUri();
  if (!uri) {
    throw new Error(
      "No MongoDB connection string configured (set FLUXBENCH_MONGODB_URI or MONGODB_URI).",
    );
  }

  if (!globalThis.__fluxbenchMongoPromise) {
    const client = new MongoClient(uri, {
      appName: "fluxbench",
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 6000,
    });
    globalThis.__fluxbenchMongoPromise = client.connect().catch((err) => {
      globalThis.__fluxbenchMongoPromise = undefined;
      throw err;
    });
  }
  return globalThis.__fluxbenchMongoPromise;
}

export async function getDb(): Promise<Db> {
  const client = await getMongoClientPromise();
  const dbName = process.env.MONGODB_DB || "fluxbench";
  const db = client.db(dbName);
  await ensureIndexes(db);
  return db;
}

/** Idempotently creates required indexes once per server instance. */
function ensureIndexes(db: Db): Promise<void> {
  if (!globalThis.__fluxbenchIndexesPromise) {
    globalThis.__fluxbenchIndexesPromise = Promise.all([
      db.collection("users").createIndex({ email: 1 }, { unique: true, name: "email_unique" }),
      db
        .collection("users")
        .createIndex({ verifyTokenHash: 1 }, { sparse: true, name: "verifyTokenHash" }),
      db
        .collection("users")
        .createIndex({ resetTokenHash: 1 }, { sparse: true, name: "resetTokenHash" }),
      db
        .collection("rate_limits")
        .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0, name: "expiresAt_ttl" }),
      db
        .collection("simulations")
        .createIndex({ userId: 1, updatedAt: -1 }, { name: "user_updated" }),
      db
        .collection("api_keys")
        .createIndex({ keyHash: 1 }, { unique: true, name: "keyHash_unique" }),
      db.collection("api_keys").createIndex({ userId: 1 }, { name: "user" }),
    ])
      .then(() => undefined)
      .catch((err) => {
        globalThis.__fluxbenchIndexesPromise = undefined;
        console.error("[fluxbench] index creation failed", err);
      });
  }
  return globalThis.__fluxbenchIndexesPromise;
}

export async function getUsersCollection(): Promise<Collection<UserDoc>> {
  const db = await getDb();
  return db.collection<UserDoc>("users");
}

export async function getSimulationsCollection(): Promise<Collection<SimulationDoc>> {
  const db = await getDb();
  return db.collection<SimulationDoc>("simulations");
}

export async function getApiKeysCollection(): Promise<Collection<ApiKeyDoc>> {
  const db = await getDb();
  return db.collection<ApiKeyDoc>("api_keys");
}
