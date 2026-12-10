import type { CollectionName, Collections } from "./types";

/**
 * Storage: Upstash Redis over its REST API in production (no npm package needed),
 * a local JSON file in development when no Redis credentials are set.
 * Each collection is one Redis hash: key `sp:<collection>`, field = id, value = JSON.
 */
interface Store {
  all<C extends CollectionName>(c: C): Promise<Collections[C][]>;
  get<C extends CollectionName>(c: C, id: string): Promise<Collections[C] | null>;
  put<C extends CollectionName>(c: C, obj: Collections[C]): Promise<void>;
  del(c: CollectionName, id: string): Promise<void>;
}

const PREFIX = "sp:";

function redisEnv() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

async function redis(cmd: (string | number)[]): Promise<unknown> {
  const env = redisEnv()!;
  const res = await fetch(env.url, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.token}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
    cache: "no-store",
  });
  const data = (await res.json()) as { result?: unknown; error?: string };
  if (!res.ok || data.error) throw new Error(`Redis ${cmd[0]} failed: ${data.error ?? res.status}`);
  return data.result;
}

const redisStore: Store = {
  async all(c) {
    const flat = ((await redis(["HGETALL", PREFIX + c])) as string[] | null) ?? [];
    const out = [];
    for (let i = 1; i < flat.length; i += 2) out.push(JSON.parse(flat[i]));
    return out;
  },
  async get(c, id) {
    const v = (await redis(["HGET", PREFIX + c, id])) as string | null;
    return v ? JSON.parse(v) : null;
  },
  async put(c, obj) {
    await redis(["HSET", PREFIX + c, obj.id, JSON.stringify(obj)]);
  },
  async del(c, id) {
    await redis(["HDEL", PREFIX + c, id]);
  },
};

type FileDb = { [K in CollectionName]?: Record<string, Collections[K]> };

async function fileOps() {
  const fs = await import("node:fs/promises");
  const path = await import("node:path");
  const file = path.join(process.cwd(), ".data", "db.json");
  const read = async (): Promise<FileDb> => {
    try {
      return JSON.parse(await fs.readFile(file, "utf8"));
    } catch {
      return {};
    }
  };
  // atomic: write a temp file, then rename over the real one (readers never see half a file)
  const write = async (db: FileDb) => {
    await fs.mkdir(path.dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(db, null, 2), "utf8");
    // Windows: the rename fails for a moment if another program (antivirus, an editor) has the file open; retry briefly
    for (let i = 0; ; i++) {
      try {
        await fs.rename(tmp, file);
        return;
      } catch (e) {
        const code = (e as { code?: string }).code;
        if (i >= 20 || !["EPERM", "EBUSY", "EACCES"].includes(code ?? "")) { await fs.rm(tmp, { force: true }); throw e; }
        await new Promise((ok) => setTimeout(ok, 25 * (i + 1)));
      }
    }
  };
  return { read, write };
}

// one write at a time (read-modify-write must not interleave between requests)
let queue: Promise<unknown> = Promise.resolve();
function serial<T>(op: () => Promise<T>): Promise<T> {
  const next = queue.then(op, op);
  queue = next.catch(() => undefined);
  return next;
}

const fileStore: Store = {
  async all(c) {
    const db = await (await fileOps()).read();
    return Object.values(db[c] ?? {}) as never[];
  },
  async get(c, id) {
    const db = await (await fileOps()).read();
    return ((db[c] ?? {}) as Record<string, never>)[id] ?? null;
  },
  put(c, obj) {
    return serial(async () => {
      const ops = await fileOps();
      const db = await ops.read();
      const coll = (db[c] ?? {}) as Record<string, unknown>;
      coll[obj.id] = obj;
      (db as Record<string, unknown>)[c] = coll;
      await ops.write(db);
    });
  },
  del(c, id) {
    return serial(async () => {
      const ops = await fileOps();
      const db = await ops.read();
      const coll = (db[c] ?? {}) as Record<string, unknown>;
      delete coll[id];
      (db as Record<string, unknown>)[c] = coll;
      await ops.write(db);
    });
  },
};

export function store(): Store {
  if (redisEnv()) return redisStore;
  if (process.env.VERCEL) {
    throw new Error(
      "No database connected. In Vercel: Storage > Marketplace > Upstash for Redis > connect it to this project, then redeploy.",
    );
  }
  return fileStore;
}

export function storageName(): string {
  return redisEnv() ? "Upstash Redis" : "local file (.data/db.json)";
}
