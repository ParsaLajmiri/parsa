import { existsSync, mkdirSync, readFileSync } from "fs";
import { createRequire } from "module";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { createHash, randomBytes, randomUUID, timingSafeEqual } from "crypto";

export type UserRole = "admin" | "user";

export type UserRecord = {
  id: string;
  name: string;
  phone: string;
  role: UserRole;
  createdAt: string;
};

export type ProductItem = {
  title: string;
  price: number;
  currency: string;
  source: string;
  url: string;
  imageUrl: string;
  quantity?: number;
};

export type OrderRecord = {
  id: string;
  phone: string;
  createdAt: string;
  paymentMethod: string;
  total: number;
  items: ProductItem[];
};

export type TicketRecord = {
  id: string;
  phone: string;
  subject: string;
  message: string;
  status: "open" | "answered";
  answer?: string;
  createdAt: string;
  updatedAt?: string;
};

export type SessionRecord = {
  token: string;
  userId: string;
  phone: string;
  role: UserRole;
  expiresAt: string;
  userAgent?: string;
  ip?: string;
  createdAt?: string;
  lastActivity?: string;
};

export type SessionMeta = {
  userAgent?: string;
  ip?: string;
};

export type DeviceRecord = {
  id: string;
  name: string;
  ip: string;
  current: boolean;
  createdAt: string;
  lastActivity: string;
  expiresAt: string;
};

export type BankCardRecord = {
  id: string;
  phone: string;
  brand: string;
  holder: string;
  last4: string;
  createdAt: string;
  lastUsedAt: string;
  useCount: number;
};

export type SourceRecord = {
  key: string;
  name: string;
  enabled: boolean;
  status: "connected" | "fallback";
};

type UserRow = UserRecord;
type SessionRow = SessionRecord;
type TicketRow = TicketRecord;
type SourceRow = {
  key: string;
  name: string;
  enabled: number;
  status: string;
};
type OtpRow = {
  codeHash: string;
  expiresAt: string;
  name: string;
  phone: string;
};
type WalletRow = {
  balance: number;
  phone: string;
};
type BankCardRow = BankCardRecord;
type ItemsRow = {
  itemsJson: string;
  phone: string;
};
type OrderRow = {
  createdAt: string;
  id: string;
  itemsJson: string;
  paymentMethod: string;
  phone: string;
  total: number;
};

type LegacyStoreData = {
  carts?: Record<string, ProductItem[]>;
  orders?: OrderRecord[];
  otps?: Array<OtpRow | (Omit<OtpRow, "codeHash"> & { code?: string })>;
  sessions?: SessionRecord[];
  tickets?: TicketRecord[];
  users?: UserRecord[];
  wallets?: Record<string, number>;
  wishlists?: Record<string, ProductItem[]>;
};

const require = createRequire(import.meta.url);
const { DatabaseSync } = require("node:sqlite") as {
  DatabaseSync: new (path: string) => {
    exec: (sql: string) => void;
    prepare: (sql: string) => {
      all: (...values: unknown[]) => unknown[];
      get: (...values: unknown[]) => unknown;
      run: (...values: unknown[]) => void;
    };
  };
};

const dataDirectory = join(dirname(fileURLToPath(import.meta.url)), "..", "data");
const databasePath = join(dataDirectory, "findora.sqlite");
const legacyDataPath = join(dataDirectory, "app-data.json");

mkdirSync(dirname(databasePath), { recursive: true });

const db = new DatabaseSync(databasePath);

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS otps (
    phone TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    codeHash TEXT NOT NULL,
    expiresAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    userId TEXT NOT NULL,
    phone TEXT NOT NULL,
    role TEXT NOT NULL,
    expiresAt TEXT NOT NULL,
    userAgent TEXT,
    ip TEXT,
    createdAt TEXT,
    lastActivity TEXT
  );

  CREATE TABLE IF NOT EXISTS wallets (
    phone TEXT PRIMARY KEY,
    balance REAL NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS bank_cards (
    id TEXT PRIMARY KEY,
    phone TEXT NOT NULL,
    brand TEXT NOT NULL,
    holder TEXT NOT NULL,
    last4 TEXT NOT NULL,
    createdAt TEXT NOT NULL,
    lastUsedAt TEXT NOT NULL,
    useCount INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS tickets (
    id TEXT PRIMARY KEY,
    phone TEXT NOT NULL,
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT NOT NULL,
    answer TEXT,
    createdAt TEXT NOT NULL,
    updatedAt TEXT
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    phone TEXT NOT NULL,
    createdAt TEXT NOT NULL,
    paymentMethod TEXT NOT NULL,
    total REAL NOT NULL,
    itemsJson TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS carts (
    phone TEXT PRIMARY KEY,
    itemsJson TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS wishlists (
    phone TEXT PRIMARY KEY,
    itemsJson TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sources (
    key TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    enabled INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL
  );
`);

function parseItems(value: string | null | undefined): ProductItem[] {
  if (!value) {
    return [];
  }

  try {
    const parsed = JSON.parse(value) as ProductItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function toOrder(row: OrderRow): OrderRecord {
  return {
    id: row.id,
    phone: row.phone,
    createdAt: row.createdAt,
    paymentMethod: row.paymentMethod,
    total: Number(row.total),
    items: parseItems(row.itemsJson)
  };
}

function normalizeRole(role: string): UserRole {
  return role === "admin" ? "admin" : "user";
}

function toUser(row: UserRow): UserRecord {
  return {
    ...row,
    role: normalizeRole(row.role)
  };
}

function toSession(row: SessionRow): SessionRecord {
  return {
    ...row,
    role: normalizeRole(row.role)
  };
}

function readDeviceName(userAgent = "") {
  const agent = userAgent.toLowerCase();
  const browser = agent.includes("firefox")
    ? "Firefox"
    : agent.includes("edg")
      ? "Edge"
      : agent.includes("chrome")
        ? "Chrome"
        : agent.includes("safari")
          ? "Safari"
          : "Browser";
  const platform = agent.includes("iphone")
    ? "iPhone"
    : agent.includes("android")
      ? "Android"
      : agent.includes("mac")
        ? "macOS"
        : agent.includes("windows")
          ? "Windows"
          : "Device";

  return `${platform} (${browser})`;
}

function createSession(user: UserRecord, meta: SessionMeta = {}) {
  const token = createToken();
  const now = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  run(
    "INSERT INTO sessions (token, userId, phone, role, expiresAt, userAgent, ip, createdAt, lastActivity) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    token,
    user.id,
    user.phone,
    user.role,
    expiresAt,
    meta.userAgent ?? "",
    meta.ip ?? "",
    now,
    now
  );

  return token;
}

function toTicket(row: TicketRow): TicketRecord {
  return {
    ...row,
    status: row.status === "answered" ? "answered" : "open"
  };
}

function toSource(row: SourceRow): SourceRecord {
  return {
    key: row.key,
    name: row.name,
    enabled: Boolean(row.enabled),
    status: row.status === "fallback" ? "fallback" : "connected"
  };
}

function getOne<T>(sql: string, ...values: unknown[]) {
  return db.prepare(sql).get(...values) as T | undefined;
}

function getAll<T>(sql: string, ...values: unknown[]) {
  return db.prepare(sql).all(...values) as T[];
}

function run(sql: string, ...values: unknown[]) {
  db.prepare(sql).run(...values);
}

function ensureColumn(table: string, column: string, definition: string) {
  const columns = getAll<{ name: string }>(`PRAGMA table_info(${table})`);
  if (!columns.some((item) => item.name === column)) {
    run(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

ensureColumn("sessions", "userAgent", "TEXT");
ensureColumn("sessions", "ip", "TEXT");
ensureColumn("sessions", "createdAt", "TEXT");
ensureColumn("sessions", "lastActivity", "TEXT");

function migrateLegacyData() {
  const marker = getOne<{ value: string }>("SELECT name AS value FROM sqlite_master WHERE type = 'table' AND name = 'meta'");
  if (!marker) {
    db.exec("CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)");
  }

  const migrated = getOne<{ value: string }>("SELECT value FROM meta WHERE key = ?", "legacyMigrated");
  if (migrated?.value === "true" || !existsSync(legacyDataPath)) {
    run("INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)", "legacyMigrated", "true");
    return;
  }

  try {
    const legacy = JSON.parse(readFileSync(legacyDataPath, "utf8")) as LegacyStoreData;

    for (const user of legacy.users ?? []) {
      run(
        "INSERT OR IGNORE INTO users (id, name, phone, role, createdAt) VALUES (?, ?, ?, ?, ?)",
        user.id,
        user.name,
        normalizePhone(user.phone),
        user.role,
        user.createdAt
      );
    }

    for (const [phone, balance] of Object.entries(legacy.wallets ?? {})) {
      run("INSERT OR REPLACE INTO wallets (phone, balance) VALUES (?, ?)", normalizePhone(phone), Number(balance) || 0);
    }

    for (const [phone, items] of Object.entries(legacy.carts ?? {})) {
      run("INSERT OR REPLACE INTO carts (phone, itemsJson) VALUES (?, ?)", normalizePhone(phone), JSON.stringify(items));
    }

    for (const [phone, items] of Object.entries(legacy.wishlists ?? {})) {
      run("INSERT OR REPLACE INTO wishlists (phone, itemsJson) VALUES (?, ?)", normalizePhone(phone), JSON.stringify(items));
    }

    for (const ticket of legacy.tickets ?? []) {
      run(
        "INSERT OR IGNORE INTO tickets (id, phone, subject, message, status, answer, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        ticket.id,
        normalizePhone(ticket.phone),
        ticket.subject,
        ticket.message,
        ticket.status,
        ticket.answer ?? null,
        ticket.createdAt,
        ticket.updatedAt ?? null
      );
    }

    for (const order of legacy.orders ?? []) {
      run(
        "INSERT OR IGNORE INTO orders (id, phone, createdAt, paymentMethod, total, itemsJson) VALUES (?, ?, ?, ?, ?, ?)",
        order.id,
        normalizePhone(order.phone),
        order.createdAt,
        order.paymentMethod,
        order.total,
        JSON.stringify(order.items)
      );
    }
  } catch {
    // If old demo data is corrupted, keep the SQLite database clean and usable.
  }

  run("INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)", "legacyMigrated", "true");
}

migrateLegacyData();

function seedSources() {
  const sources: SourceRecord[] = [
    { key: "digikala", name: "Digikala", enabled: true, status: "connected" },
    { key: "torob", name: "Torob", enabled: true, status: "connected" },
    { key: "technolife", name: "Technolife", enabled: true, status: "fallback" }
  ];

  for (const source of sources) {
    run(
      "INSERT OR IGNORE INTO sources (key, name, enabled, status) VALUES (?, ?, ?, ?)",
      source.key,
      source.name,
      source.enabled ? 1 : 0,
      source.status
    );
  }
}

seedSources();

export function normalizePhone(phone: string) {
  return phone.trim().replace(/\s+/g, "");
}

export function makeId(prefix: string) {
  return `${prefix}-${randomUUID().slice(0, 8).toUpperCase()}`;
}

function hashValue(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function compareHash(value: string, hash: string) {
  const first = Buffer.from(hashValue(value), "hex");
  const second = Buffer.from(hash, "hex");
  return first.length === second.length && timingSafeEqual(first, second);
}

function createToken() {
  return randomBytes(32).toString("base64url");
}

function publicUser(user: UserRecord) {
  return user;
}

function ensureWallet(phone: string) {
  run("INSERT OR IGNORE INTO wallets (phone, balance) VALUES (?, ?)", phone, 0);
}

function shouldTrackCard(paymentMethod: string) {
  const normalized = paymentMethod.toLowerCase();
  return normalized.includes("card") || normalized.includes("gateway") || paymentMethod.includes("کارت") || paymentMethod.includes("درگاه");
}

function recordCardUse(phone: string, paymentMethod: string) {
  if (!shouldTrackCard(paymentMethod)) {
    return;
  }

  const now = new Date().toISOString();
  const existing = getOne<BankCardRow>("SELECT * FROM bank_cards WHERE phone = ? AND last4 = ?", phone, "4242");

  if (existing) {
    run("UPDATE bank_cards SET lastUsedAt = ?, useCount = useCount + 1 WHERE id = ?", now, existing.id);
    return;
  }

  run(
    "INSERT INTO bank_cards (id, phone, brand, holder, last4, createdAt, lastUsedAt, useCount) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    makeId("CARD"),
    phone,
    "Findora Pay",
    "User card",
    "4242",
    now,
    now,
    1
  );
}

export const store = {
  getSummary: async () => {
    const users = getOne<{ count: number }>("SELECT COUNT(*) AS count FROM users")?.count ?? 0;
    const orders = getOne<{ count: number }>("SELECT COUNT(*) AS count FROM orders")?.count ?? 0;
    const tickets = getOne<{ count: number }>("SELECT COUNT(*) AS count FROM tickets")?.count ?? 0;
    const carts = getOne<{ count: number }>("SELECT COUNT(*) AS count FROM carts")?.count ?? 0;
    const walletTotal = getOne<{ total: number }>("SELECT COALESCE(SUM(balance), 0) AS total FROM wallets")?.total ?? 0;

    return { carts, orders, tickets, users, walletTotal };
  },
  getSources: async () => {
    return getAll<SourceRow>("SELECT key, name, enabled, status FROM sources ORDER BY name ASC").map(toSource);
  },
  setSourceEnabled: async (key: string, enabled: boolean) => {
    run("UPDATE sources SET enabled = ? WHERE key = ?", enabled ? 1 : 0, key);
    const source = getOne<SourceRow>("SELECT key, name, enabled, status FROM sources WHERE key = ?", key);
    return source ? toSource(source) : null;
  },
  requestOtp: async (name: string, rawPhone: string) => {
    const phone = normalizePhone(rawPhone);
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

    run(
      "INSERT OR REPLACE INTO otps (phone, name, codeHash, expiresAt) VALUES (?, ?, ?, ?)",
      phone,
      name,
      hashValue(code),
      expiresAt
    );

    return { code, expiresAt, phone };
  },
  verifyOtp: async (rawPhone: string, code: string, meta: SessionMeta = {}) => {
    const phone = normalizePhone(rawPhone);
    const isAdminPhone = phone === "09911014514";
    const otp = getOne<OtpRow>("SELECT phone, name, codeHash, expiresAt FROM otps WHERE phone = ?", phone);

    if (!otp || new Date(otp.expiresAt).getTime() < Date.now() || !compareHash(code, otp.codeHash)) {
      return null;
    }

    let user = getOne<UserRow>("SELECT id, name, phone, role, createdAt FROM users WHERE phone = ?", phone);

    if (!user) {
      user = {
        id: makeId("USR"),
        name: isAdminPhone ? "مدیر سایت" : otp.name,
        phone,
        role: isAdminPhone ? "admin" : "user",
        createdAt: new Date().toISOString()
      };
      run(
        "INSERT INTO users (id, name, phone, role, createdAt) VALUES (?, ?, ?, ?, ?)",
        user.id,
        user.name,
        user.phone,
        user.role,
        user.createdAt
      );
    } else if (isAdminPhone && user.role !== "admin") {
      run("UPDATE users SET role = ?, name = ? WHERE phone = ?", "admin", "مدیر سایت", phone);
      user = { ...user, name: "مدیر سایت", role: "admin" };
    }

    ensureWallet(phone);
    run("DELETE FROM otps WHERE phone = ?", phone);

    const token = createSession(toUser(user), meta);

    return { token, user: publicUser(toUser(user)) };
  },
  adminLogin: async (username: string, password: string, meta: SessionMeta = {}) => {
    if (username !== "admin" || password !== "123455") {
      return null;
    }

    const user: UserRecord = {
      id: "ADMIN-1",
      name: "Admin",
      phone: "admin",
      role: "admin",
      createdAt: new Date().toISOString()
    };

    run(
      "INSERT OR IGNORE INTO users (id, name, phone, role, createdAt) VALUES (?, ?, ?, ?, ?)",
      user.id,
      user.name,
      user.phone,
      user.role,
      user.createdAt
    );

    const token = createSession(user, meta);

    return { token, user };
  },
  getSession: async (token: string) => {
    if (!token) {
      return null;
    }

    const session = getOne<SessionRow>(
      "SELECT token, userId, phone, role, expiresAt, userAgent, ip, createdAt, lastActivity FROM sessions WHERE token = ?",
      token
    );

    if (!session || new Date(session.expiresAt).getTime() < Date.now()) {
      return null;
    }

    run("UPDATE sessions SET lastActivity = ? WHERE token = ?", new Date().toISOString(), token);
    return toSession(session);
  },
  deleteSession: async (token: string) => {
    run("DELETE FROM sessions WHERE token = ?", token);
    return { ok: true };
  },
  updateSessionMeta: async (token: string, meta: SessionMeta = {}) => {
    run(
      "UPDATE sessions SET userAgent = COALESCE(NULLIF(?, ''), userAgent), ip = COALESCE(NULLIF(?, ''), ip), lastActivity = ? WHERE token = ?",
      meta.userAgent ?? "",
      meta.ip ?? "",
      new Date().toISOString(),
      token
    );
    return { ok: true };
  },
  getUsers: async () => {
    return getAll<UserRow>("SELECT id, name, phone, role, createdAt FROM users ORDER BY createdAt DESC").map(toUser);
  },
  getDevices: async (rawPhone: string, currentToken: string) => {
    const phone = normalizePhone(rawPhone);
    const rows = getAll<SessionRow>(
      "SELECT token, userId, phone, role, expiresAt, userAgent, ip, createdAt, lastActivity FROM sessions WHERE phone = ? ORDER BY COALESCE(lastActivity, createdAt, expiresAt) DESC",
      phone
    ).filter((session) => new Date(session.expiresAt).getTime() >= Date.now());

    return rows.map<DeviceRecord>((session) => ({
      id: session.token,
      name: readDeviceName(session.userAgent),
      ip: session.ip || "127.0.0.1",
      current: session.token === currentToken,
      createdAt: session.createdAt || session.expiresAt,
      lastActivity: session.lastActivity || session.createdAt || session.expiresAt,
      expiresAt: session.expiresAt
    }));
  },
  deleteDevice: async (rawPhone: string, token: string) => {
    const phone = normalizePhone(rawPhone);
    run("DELETE FROM sessions WHERE phone = ? AND token = ?", phone, token);
    return { ok: true };
  },
  deleteOtherDevices: async (rawPhone: string, currentToken: string) => {
    const phone = normalizePhone(rawPhone);
    run("DELETE FROM sessions WHERE phone = ? AND token <> ?", phone, currentToken);
    return { ok: true };
  },
  answerTicket: async (ticketId: string, answer: string) => {
    const updatedAt = new Date().toISOString();
    run("UPDATE tickets SET answer = ?, status = ?, updatedAt = ? WHERE id = ?", answer, "answered", updatedAt, ticketId);
    const ticket = getOne<TicketRow>(
      "SELECT id, phone, subject, message, status, answer, createdAt, updatedAt FROM tickets WHERE id = ?",
      ticketId
    );
    return ticket ? toTicket(ticket) : null;
  },
  getUser: async (rawPhone: string) => {
    const phone = normalizePhone(rawPhone);
    const user = getOne<UserRow>("SELECT id, name, phone, role, createdAt FROM users WHERE phone = ?", phone);
    return user ? toUser(user) : null;
  },
  getWallet: async (rawPhone: string) => {
    const phone = normalizePhone(rawPhone);
    ensureWallet(phone);
    const wallet = getOne<WalletRow>("SELECT phone, balance FROM wallets WHERE phone = ?", phone);
    return { balance: wallet?.balance ?? 0, phone };
  },
  chargeWallet: async (rawPhone: string, amount: number) => {
    const phone = normalizePhone(rawPhone);
    ensureWallet(phone);
    run("UPDATE wallets SET balance = balance + ? WHERE phone = ?", Math.max(0, amount), phone);
    const wallet = getOne<WalletRow>("SELECT phone, balance FROM wallets WHERE phone = ?", phone);
    return { balance: wallet?.balance ?? 0, phone };
  },
  getCards: async (rawPhone: string) => {
    const phone = normalizePhone(rawPhone);
    return getAll<BankCardRow>(
      "SELECT id, phone, brand, holder, last4, createdAt, lastUsedAt, useCount FROM bank_cards WHERE phone = ? ORDER BY lastUsedAt DESC",
      phone
    );
  },
  deleteCard: async (rawPhone: string, cardId: string) => {
    const phone = normalizePhone(rawPhone);
    run("DELETE FROM bank_cards WHERE phone = ? AND id = ?", phone, cardId);
    return { ok: true };
  },
  getTickets: async (rawPhone?: string) => {
    const phone = rawPhone ? normalizePhone(rawPhone) : "";
    const rows = phone
      ? getAll<TicketRow>(
          "SELECT id, phone, subject, message, status, answer, createdAt, updatedAt FROM tickets WHERE phone = ? ORDER BY createdAt DESC",
          phone
        )
      : getAll<TicketRow>("SELECT id, phone, subject, message, status, answer, createdAt, updatedAt FROM tickets ORDER BY createdAt DESC");
    return rows.map(toTicket);
  },
  createTicket: async (rawPhone: string, subject: string, message: string) => {
    const phone = normalizePhone(rawPhone);
    const ticket: TicketRecord = {
      id: makeId("TCK"),
      phone,
      subject,
      message,
      status: "open",
      createdAt: new Date().toISOString()
    };

    run(
      "INSERT INTO tickets (id, phone, subject, message, status, answer, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      ticket.id,
      ticket.phone,
      ticket.subject,
      ticket.message,
      ticket.status,
      null,
      ticket.createdAt,
      null
    );

    return ticket;
  },
  getOrders: async (rawPhone?: string) => {
    const phone = rawPhone ? normalizePhone(rawPhone) : "";
    const rows = phone
      ? getAll<OrderRow>(
          "SELECT id, phone, createdAt, paymentMethod, total, itemsJson FROM orders WHERE phone = ? ORDER BY createdAt DESC",
          phone
        )
      : getAll<OrderRow>("SELECT id, phone, createdAt, paymentMethod, total, itemsJson FROM orders ORDER BY createdAt DESC");
    return rows.map(toOrder);
  },
  createOrder: async (rawPhone: string, paymentMethod: string, items: ProductItem[]) => {
    const phone = normalizePhone(rawPhone);
    const total = items.reduce((sum, item) => sum + item.price * (item.quantity ?? 1), 0);
    const order: OrderRecord = {
      id: makeId("ORD"),
      phone,
      createdAt: new Date().toISOString(),
      paymentMethod,
      total,
      items
    };

    run(
      "INSERT INTO orders (id, phone, createdAt, paymentMethod, total, itemsJson) VALUES (?, ?, ?, ?, ?, ?)",
      order.id,
      order.phone,
      order.createdAt,
      order.paymentMethod,
      order.total,
      JSON.stringify(order.items)
    );
    recordCardUse(phone, paymentMethod);

    return order;
  },
  getCart: async (rawPhone: string) => {
    const phone = normalizePhone(rawPhone);
    const row = getOne<ItemsRow>("SELECT phone, itemsJson FROM carts WHERE phone = ?", phone);
    return parseItems(row?.itemsJson);
  },
  saveCart: async (rawPhone: string, items: ProductItem[]) => {
    const phone = normalizePhone(rawPhone);
    run("INSERT OR REPLACE INTO carts (phone, itemsJson) VALUES (?, ?)", phone, JSON.stringify(items));
    return items;
  },
  getWishlist: async (rawPhone: string) => {
    const phone = normalizePhone(rawPhone);
    const row = getOne<ItemsRow>("SELECT phone, itemsJson FROM wishlists WHERE phone = ?", phone);
    return parseItems(row?.itemsJson);
  },
  saveWishlist: async (rawPhone: string, items: ProductItem[]) => {
    const phone = normalizePhone(rawPhone);
    run("INSERT OR REPLACE INTO wishlists (phone, itemsJson) VALUES (?, ?)", phone, JSON.stringify(items));
    return items;
  }
};
