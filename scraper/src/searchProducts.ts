export type ProductSearchResult = {
  title: string;
  price: number;
  currency: string;
  source: string;
  url: string;
  imageUrl: string;
};

export type ProductSearchResponse = {
  query: string;
  results: ProductSearchResult[];
};

type SearchOptions = {
  enabledSources?: string[];
};

type JsonRecord = Record<string, unknown>;

type Provider = {
  key: string;
  search: (query: string) => Promise<ProductSearchResult[]>;
};

const requestHeaders = {
  accept: "application/json, text/plain, */*",
  "accept-language": "fa-IR,fa;q=0.9,en;q=0.7",
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36"
};

function asRecord(value: unknown): JsonRecord | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as JsonRecord) : null;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value.replace(/[^\d.]/g, ""));
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function normalizeToman(price: number) {
  const normalizedPrice = price > 10_000_000 ? price / 10 : price;
  return Math.round(normalizedPrice);
}

function searchUrl(baseUrl: string, query: string) {
  return `${baseUrl}${encodeURIComponent(query)}`;
}

function absoluteUrl(baseUrl: string, url: string, fallbackQuery: string) {
  if (!url) {
    return searchUrl(baseUrl, fallbackQuery);
  }

  if (url.startsWith("http")) {
    return url;
  }

  const origin = new URL(baseUrl).origin;
  return `${origin}${url.startsWith("/") ? url : `/${url}`}`;
}

function fallbackImage(query: string) {
  return `https://placehold.co/640x420/08111f/67e8f9?text=${encodeURIComponent(query)}`;
}

function normalizeSearchText(value: string) {
  return value
    .toLowerCase()
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/آ/g, "ا")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function queryAliases(query: string) {
  const normalizedQuery = normalizeSearchText(query);

  if (/\bps\s*5\b/.test(normalizedQuery) || normalizedQuery.includes("playstation") || normalizedQuery.includes("پلی استیشن")) {
    return [["ps5", "ps 5", "playstation 5", "play station 5", "پلی استیشن 5", "پلی استیشن۵"]];
  }

  if (normalizedQuery.includes("iphone") || normalizedQuery.includes("ایفون") || normalizedQuery.includes("آیفون")) {
    return [["iphone", "ایفون", "آیفون"]];
  }

  if (normalizedQuery.includes("samsung") || normalizedQuery.includes("سامسونگ")) {
    return [["samsung", "سامسونگ"]];
  }

  if (normalizedQuery.includes("macbook") || normalizedQuery.includes("مک بوک") || normalizedQuery.includes("مکبوک")) {
    return [["macbook", "مک بوک", "مکبوک"]];
  }

  return normalizedQuery
    .split(" ")
    .filter((token) => token.length > 1)
    .map((token) => [token]);
}

function isRelevantProduct(query: string, title: string) {
  const normalizedTitle = normalizeSearchText(title);
  const aliasGroups = queryAliases(query);

  if (aliasGroups.length === 0) {
    return true;
  }

  return aliasGroups.every((aliases) => aliases.some((alias) => normalizedTitle.includes(normalizeSearchText(alias))));
}

async function fetchJson(url: string) {
  const response = await fetch(url, {
    headers: requestHeaders,
    signal: AbortSignal.timeout(8000)
  });

  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }

  return response.json() as Promise<unknown>;
}

async function fetchText(url: string) {
  const response = await fetch(url, {
    headers: requestHeaders,
    signal: AbortSignal.timeout(8000)
  });

  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }

  return response.text();
}

function readDigikalaImage(product: JsonRecord) {
  const images = asRecord(product.images);
  const main = asRecord(images?.main);
  const urls = asArray(main?.url);
  return asString(urls[0]);
}

function readDigikalaPrice(product: JsonRecord) {
  const variant = asRecord(product.default_variant);
  const price = asRecord(variant?.price);
  return asNumber(price?.selling_price) ?? asNumber(price?.rrp_price);
}

async function searchDigikala(query: string): Promise<ProductSearchResult[]> {
  const data = asRecord(await fetchJson(`https://api.digikala.com/v1/search/?q=${encodeURIComponent(query)}`));
  const products = asArray(asRecord(data?.data)?.products);

  return products
    .slice(0, 12)
    .map((item) => {
      const product = asRecord(item);

      if (!product) {
        return null;
      }

      const title = asString(product.title_fa) || asString(product.title_en);
      const price = readDigikalaPrice(product);
      const urlData = asRecord(product.url);
      const url = asString(urlData?.uri);

      if (!title || !price || !isRelevantProduct(query, title)) {
        return null;
      }

      return {
        title,
        price: normalizeToman(price),
        currency: "تومان",
        source: "Digikala",
        url: url ? `https://www.digikala.com${url}` : searchUrl("https://www.digikala.com/search/?q=", query),
        imageUrl: readDigikalaImage(product) || fallbackImage(title)
      };
    })
    .filter((item): item is ProductSearchResult => Boolean(item));
}

function readTorobResults(data: JsonRecord | null) {
  return asArray(data?.results ?? data?.products ?? asRecord(data?.data)?.results ?? asRecord(data?.data)?.products);
}

async function searchTorob(query: string): Promise<ProductSearchResult[]> {
  const data = asRecord(
    await fetchJson(`https://api.torob.com/v4/base-product/search/?page=0&sort=popularity&size=12&query=${encodeURIComponent(query)}`)
  );
  const products = readTorobResults(data);

  return products
    .slice(0, 12)
    .map((item) => {
      const product = asRecord(item);

      if (!product) {
        return null;
      }

      const title = asString(product.name1) || asString(product.name2) || asString(product.name);
      const price = asNumber(product.price) ?? asNumber(product.price_text);
      const url = asString(product.web_client_absolute_url) || asString(product.url);
      const imageUrl = asString(product.image_url) || asString(product.picture_url);

      if (!title || !price || !isRelevantProduct(query, title)) {
        return null;
      }

      return {
        title,
        price: normalizeToman(price),
        currency: "تومان",
        source: "Torob",
        url: absoluteUrl("https://torob.com/search/?query=", url, query),
        imageUrl: imageUrl || fallbackImage(title)
      };
    })
    .filter((item): item is ProductSearchResult => Boolean(item));
}

function extractNextData(html: string) {
  const match = html.match(/<script[^>]+id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i);

  if (!match?.[1]) {
    return null;
  }

  try {
    return JSON.parse(match[1]) as unknown;
  } catch {
    return null;
  }
}

function collectProductLikeObjects(value: unknown, output: JsonRecord[], seen = new Set<unknown>()) {
  if (!value || typeof value !== "object" || seen.has(value)) {
    return;
  }

  seen.add(value);

  if (Array.isArray(value)) {
    for (const item of value) {
      collectProductLikeObjects(item, output, seen);
    }
    return;
  }

  const record = value as JsonRecord;
  const title = asString(record.title) || asString(record.name) || asString(record.fa_name) || asString(record.title_fa);
  const price =
    asNumber(record.price) ??
    asNumber(record.final_price) ??
    asNumber(record.sale_price) ??
    asNumber(record.selling_price) ??
    asNumber(asRecord(record.default_variant)?.price);

  if (title && price) {
    output.push(record);
  }

  for (const child of Object.values(record)) {
    collectProductLikeObjects(child, output, seen);
  }
}

function readNestedString(record: JsonRecord, keys: string[]) {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value) {
      return value;
    }
    if (Array.isArray(value) && typeof value[0] === "string") {
      return value[0];
    }
  }

  return "";
}

async function searchTechnolife(query: string): Promise<ProductSearchResult[]> {
  const searchBaseUrl = "https://www.technolife.ir/search/?keyword=";
  const html = await fetchText(searchUrl(searchBaseUrl, query));
  const data = extractNextData(html);

  if (!data) {
    return [technolifeSearchFallback(query)];
  }

  const productObjects: JsonRecord[] = [];
  collectProductLikeObjects(data, productObjects);

  const results = productObjects
    .slice(0, 24)
    .map((product) => {
      const title = asString(product.title) || asString(product.name) || asString(product.fa_name) || asString(product.title_fa);
      const price =
        asNumber(product.price) ??
        asNumber(product.final_price) ??
        asNumber(product.sale_price) ??
        asNumber(product.selling_price) ??
        asNumber(asRecord(product.default_variant)?.price);
      const url = readNestedString(product, ["url", "link", "path", "slug"]);
      const imageUrl = readNestedString(product, ["image", "image_url", "picture", "thumbnail", "cover"]);

      if (!title || !price || !isRelevantProduct(query, title)) {
        return null;
      }

      return {
        title,
        price: normalizeToman(price),
        currency: "تومان",
        source: "Technolife",
        url: absoluteUrl(searchBaseUrl, url, query),
        imageUrl: imageUrl || fallbackImage(title)
      };
    })
    .filter((item): item is ProductSearchResult => Boolean(item));

  return results.length ? results : [technolifeSearchFallback(query)];
}

function technolifeSearchFallback(query: string): ProductSearchResult {
  return {
    title: `مشاهده نتیجه‌های "${query}" در تکنولایف`,
    price: 0,
    currency: "تومان",
    source: "Technolife",
    url: searchUrl("https://www.technolife.ir/search/?keyword=", query),
    imageUrl: fallbackImage("Technolife")
  };
}

const providers: Provider[] = [
  { key: "digikala", search: searchDigikala },
  { key: "torob", search: searchTorob },
  { key: "technolife", search: searchTechnolife }
];

export async function searchProducts(query: string, options: SearchOptions = {}): Promise<ProductSearchResponse> {
  const enabledSources = new Set(options.enabledSources ?? providers.map((provider) => provider.key));
  const activeProviders = providers.filter((provider) => enabledSources.has(provider.key));
  const settledResults = await Promise.allSettled(activeProviders.map((provider) => provider.search(query)));
  const results = settledResults
    .flatMap((result) => (result.status === "fulfilled" ? result.value : []))
    .sort((first, second) => {
      if (first.price === 0) {
        return 1;
      }

      if (second.price === 0) {
        return -1;
      }

      return first.price - second.price;
    });

  return {
    query,
    results
  };
}
