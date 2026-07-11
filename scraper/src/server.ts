import cors from "@fastify/cors";
import Fastify from "fastify";
import { searchProducts } from "./searchProducts.js";

const app = Fastify({ logger: true });
const port = Number(process.env.PORT ?? 8000);
const host = process.env.HOST ?? "0.0.0.0";

type SearchQuery = {
  q?: string;
};

await app.register(cors, {
  origin: true
});

app.get("/health", async () => {
  return { status: "ok" };
});

app.get<{ Querystring: SearchQuery }>("/search", async (request, reply) => {
  const query = request.query.q?.trim();

  if (!query) {
    return reply.code(400).send({ error: "Query parameter q is required" });
  }

  return searchProducts(query);
});

try {
  await app.listen({ port, host });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}