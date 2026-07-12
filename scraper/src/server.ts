import cors from "@fastify/cors";
import Fastify, { type FastifyReply, type FastifyRequest } from "fastify";
import { searchProducts } from "./searchProducts.js";
import { normalizePhone, store, type ProductItem, type SessionRecord } from "./store.js";

const app = Fastify({ logger: true, trustProxy: true });
const port = Number(process.env.PORT ?? 8000);
const host = process.env.HOST ?? "0.0.0.0";

type SearchQuery = {
  q?: string;
};

type PhoneParams = {
  phone: string;
};

type OtpRequestBody = {
  name?: string;
  phone?: string;
};

type OtpVerifyBody = {
  code?: string;
  phone?: string;
};

type AdminLoginBody = {
  password?: string;
  username?: string;
};

type WalletChargeBody = {
  amount?: number;
};

type TicketBody = {
  message?: string;
  phone?: string;
  subject?: string;
};

type OrderBody = {
  items?: ProductItem[];
  paymentMethod?: string;
  phone?: string;
};

type ItemsBody = {
  items?: ProductItem[];
};

type TicketAnswerBody = {
  answer?: string;
};

type SourceToggleBody = {
  enabled?: boolean;
};

await app.register(cors, {
  origin: true
});

function readBearerToken(request: FastifyRequest) {
  const header = request.headers.authorization ?? "";
  return header.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : "";
}

async function requireSession(request: FastifyRequest, reply: FastifyReply) {
  const session = await store.getSession(readBearerToken(request));

  if (!session) {
    reply.code(401).send({ error: "Authentication required" });
    return null;
  }

  return session;
}

async function requireAdmin(request: FastifyRequest, reply: FastifyReply) {
  const session = await requireSession(request, reply);

  if (!session) {
    return null;
  }

  if (session.role !== "admin") {
    reply.code(403).send({ error: "Admin access required" });
    return null;
  }

  return session;
}

function canAccessPhone(session: SessionRecord, rawPhone: string) {
  return session.role === "admin" || session.phone === normalizePhone(rawPhone);
}

function sessionMeta(request: FastifyRequest) {
  const forwardedFor = request.headers["x-forwarded-for"];
  const realIp = request.headers["x-real-ip"];
  const forwardedIp = Array.isArray(forwardedFor) ? forwardedFor[0] : forwardedFor;
  const directIp = Array.isArray(realIp) ? realIp[0] : realIp;

  return {
    userAgent: request.headers["user-agent"] ?? "",
    ip: (forwardedIp ?? directIp ?? request.ip).split(",")[0]?.trim()
  };
}

app.get("/health", async () => {
  return { status: "ok" };
});

app.get("/admin/summary", async (request, reply) => {
  const session = await requireAdmin(request, reply);
  if (!session) {
    return reply;
  }
  return store.getSummary();
});

app.get("/admin/users", async (request, reply) => {
  const session = await requireAdmin(request, reply);
  if (!session) {
    return reply;
  }
  return { users: await store.getUsers() };
});

app.get("/admin/sources", async (request, reply) => {
  const session = await requireAdmin(request, reply);
  if (!session) {
    return reply;
  }
  return { sources: await store.getSources() };
});

app.put<{ Body: SourceToggleBody; Params: { key: string } }>("/admin/sources/:key", async (request, reply) => {
  const session = await requireAdmin(request, reply);
  if (!session) {
    return reply;
  }
  const source = await store.setSourceEnabled(request.params.key, Boolean(request.body.enabled));
  if (!source) {
    return reply.code(404).send({ error: "Source not found" });
  }
  return { source };
});

app.post<{ Body: OtpRequestBody }>("/auth/request-otp", async (request, reply) => {
  const name = request.body.name?.trim();
  const phone = request.body.phone?.trim();

  if (!name || !phone) {
    return reply.code(400).send({ error: "name and phone are required" });
  }

  return store.requestOtp(name, phone);
});

app.post<{ Body: OtpVerifyBody }>("/auth/verify-otp", async (request, reply) => {
  const phone = request.body.phone?.trim();
  const code = request.body.code?.trim();

  if (!phone || !code) {
    return reply.code(400).send({ error: "phone and code are required" });
  }

  const user = await store.verifyOtp(phone, code, sessionMeta(request));

  if (!user) {
    return reply.code(401).send({ error: "Invalid or expired OTP" });
  }

  return user;
});

app.post<{ Body: AdminLoginBody }>("/auth/admin-login", async (request, reply) => {
  const user = await store.adminLogin(request.body.username?.trim() ?? "", request.body.password ?? "", sessionMeta(request));

  if (!user) {
    return reply.code(401).send({ error: "Invalid admin credentials" });
  }

  return user;
});

app.get<{ Params: PhoneParams }>("/users/:phone", async (request, reply) => {
  const session = await requireSession(request, reply);
  if (!session) {
    return reply;
  }
  if (!canAccessPhone(session, request.params.phone)) {
    return reply.code(403).send({ error: "Access denied" });
  }
  const user = await store.getUser(request.params.phone);

  if (!user) {
    return reply.code(404).send({ error: "User not found" });
  }

  return { user };
});

app.get<{ Params: PhoneParams }>("/devices/:phone", async (request, reply) => {
  const session = await requireSession(request, reply);
  if (!session) {
    return reply;
  }
  if (!canAccessPhone(session, request.params.phone)) {
    return reply.code(403).send({ error: "Access denied" });
  }
  await store.updateSessionMeta(readBearerToken(request), sessionMeta(request));
  return { devices: await store.getDevices(request.params.phone, readBearerToken(request)) };
});

app.delete<{ Params: PhoneParams & { token: string } }>("/devices/:phone/:token", async (request, reply) => {
  const session = await requireSession(request, reply);
  if (!session) {
    return reply;
  }
  if (!canAccessPhone(session, request.params.phone)) {
    return reply.code(403).send({ error: "Access denied" });
  }
  await store.deleteDevice(request.params.phone, request.params.token);
  return { devices: await store.getDevices(request.params.phone, readBearerToken(request)) };
});

app.delete<{ Params: PhoneParams }>("/devices/:phone", async (request, reply) => {
  const session = await requireSession(request, reply);
  if (!session) {
    return reply;
  }
  if (!canAccessPhone(session, request.params.phone)) {
    return reply.code(403).send({ error: "Access denied" });
  }
  await store.deleteOtherDevices(request.params.phone, readBearerToken(request));
  return { devices: await store.getDevices(request.params.phone, readBearerToken(request)) };
});

app.get<{ Params: PhoneParams }>("/wallet/:phone", async (request, reply) => {
  const session = await requireSession(request, reply);
  if (!session) {
    return reply;
  }
  if (!canAccessPhone(session, request.params.phone)) {
    return reply.code(403).send({ error: "Access denied" });
  }
  return store.getWallet(request.params.phone);
});

app.get<{ Params: PhoneParams }>("/cards/:phone", async (request, reply) => {
  const session = await requireSession(request, reply);
  if (!session) {
    return reply;
  }
  if (!canAccessPhone(session, request.params.phone)) {
    return reply.code(403).send({ error: "Access denied" });
  }
  return { cards: await store.getCards(request.params.phone) };
});

app.delete<{ Params: PhoneParams & { id: string } }>("/cards/:phone/:id", async (request, reply) => {
  const session = await requireSession(request, reply);
  if (!session) {
    return reply;
  }
  if (!canAccessPhone(session, request.params.phone)) {
    return reply.code(403).send({ error: "Access denied" });
  }
  await store.deleteCard(request.params.phone, request.params.id);
  return { cards: await store.getCards(request.params.phone) };
});

app.post<{ Body: WalletChargeBody; Params: PhoneParams }>("/wallet/:phone/charge", async (request, reply) => {
  const session = await requireSession(request, reply);
  if (!session) {
    return reply;
  }
  if (!canAccessPhone(session, request.params.phone)) {
    return reply.code(403).send({ error: "Access denied" });
  }
  const amount = Number(request.body.amount ?? 0);

  if (!Number.isFinite(amount) || amount <= 0) {
    return reply.code(400).send({ error: "amount must be a positive number" });
  }

  return store.chargeWallet(request.params.phone, amount);
});

app.get<{ Querystring: { phone?: string } }>("/tickets", async (request, reply) => {
  const session = await requireSession(request, reply);
  if (!session) {
    return reply;
  }
  if (session.role !== "admin" && (!request.query.phone || !canAccessPhone(session, request.query.phone))) {
    return reply.code(403).send({ error: "Access denied" });
  }
  return { tickets: await store.getTickets(request.query.phone) };
});

app.post<{ Body: TicketBody }>("/tickets", async (request, reply) => {
  const session = await requireSession(request, reply);
  if (!session) {
    return reply;
  }
  const phone = request.body.phone?.trim();
  const subject = request.body.subject?.trim();
  const message = request.body.message?.trim();

  if (!phone || !subject || !message) {
    return reply.code(400).send({ error: "phone, subject, and message are required" });
  }
  if (!canAccessPhone(session, phone)) {
    return reply.code(403).send({ error: "Access denied" });
  }

  return { ticket: await store.createTicket(phone, subject, message) };
});

app.patch<{ Body: TicketAnswerBody; Params: { id: string } }>("/tickets/:id/answer", async (request, reply) => {
  const session = await requireAdmin(request, reply);
  if (!session) {
    return reply;
  }
  const answer = request.body.answer?.trim();
  if (!answer) {
    return reply.code(400).send({ error: "answer is required" });
  }
  const ticket = await store.answerTicket(request.params.id, answer);
  if (!ticket) {
    return reply.code(404).send({ error: "Ticket not found" });
  }
  return { ticket };
});

app.get<{ Querystring: { phone?: string } }>("/orders", async (request, reply) => {
  const session = await requireSession(request, reply);
  if (!session) {
    return reply;
  }
  if (session.role !== "admin" && (!request.query.phone || !canAccessPhone(session, request.query.phone))) {
    return reply.code(403).send({ error: "Access denied" });
  }
  return { orders: await store.getOrders(request.query.phone) };
});

app.post<{ Body: OrderBody }>("/orders", async (request, reply) => {
  const session = await requireSession(request, reply);
  if (!session) {
    return reply;
  }
  const phone = request.body.phone?.trim();
  const paymentMethod = request.body.paymentMethod?.trim() ?? "gateway";
  const items = Array.isArray(request.body.items) ? request.body.items : [];

  if (!phone || items.length === 0) {
    return reply.code(400).send({ error: "phone and at least one item are required" });
  }
  if (!canAccessPhone(session, phone)) {
    return reply.code(403).send({ error: "Access denied" });
  }

  return { order: await store.createOrder(phone, paymentMethod, items) };
});

app.get<{ Params: PhoneParams }>("/cart/:phone", async (request, reply) => {
  const session = await requireSession(request, reply);
  if (!session) {
    return reply;
  }
  if (!canAccessPhone(session, request.params.phone)) {
    return reply.code(403).send({ error: "Access denied" });
  }
  return { items: await store.getCart(request.params.phone) };
});

app.put<{ Body: ItemsBody; Params: PhoneParams }>("/cart/:phone", async (request, reply) => {
  const session = await requireSession(request, reply);
  if (!session) {
    return reply;
  }
  if (!canAccessPhone(session, request.params.phone)) {
    return reply.code(403).send({ error: "Access denied" });
  }
  const items = Array.isArray(request.body.items) ? request.body.items : [];
  return { items: await store.saveCart(request.params.phone, items) };
});

app.get<{ Params: PhoneParams }>("/wishlist/:phone", async (request, reply) => {
  const session = await requireSession(request, reply);
  if (!session) {
    return reply;
  }
  if (!canAccessPhone(session, request.params.phone)) {
    return reply.code(403).send({ error: "Access denied" });
  }
  return { items: await store.getWishlist(request.params.phone) };
});

app.put<{ Body: ItemsBody; Params: PhoneParams }>("/wishlist/:phone", async (request, reply) => {
  const session = await requireSession(request, reply);
  if (!session) {
    return reply;
  }
  if (!canAccessPhone(session, request.params.phone)) {
    return reply.code(403).send({ error: "Access denied" });
  }
  const items = Array.isArray(request.body.items) ? request.body.items : [];
  return { items: await store.saveWishlist(request.params.phone, items) };
});

app.get<{ Querystring: SearchQuery }>("/search", async (request, reply) => {
  const query = request.query.q?.trim();

  if (!query) {
    return reply.code(400).send({ error: "Query parameter q is required" });
  }

  const enabledSources = (await store.getSources()).filter((source) => source.enabled).map((source) => source.key);
  return searchProducts(query, { enabledSources });
});

try {
  await app.listen({ port, host });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
