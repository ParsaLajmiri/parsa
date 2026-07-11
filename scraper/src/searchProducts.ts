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

type JsonRecord = Record<string, unknown>;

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

function absoluteTorobUrl(url: string, query: string) {
  if (!url) {
    return searchUrl("https://torob.com/search/?query=", query);
  }

  if (url.startsWith("http")) {
    return url;
  }

  return `https://torob.com${url.startsWith("/") ? url : `/${url}`}`;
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

  if (
    /\bps\s*5\b/.test(normalizedQuery) ||
    normalizedQuery.includes("playstation") ||
    normalizedQuery.includes("پلی استیشن")
  ) {
    return ["ps5", "ps 5", "playstation 5", "play station 5", "پلی استیشن 5", "پلی استیشن۵"];
  }

  if (normalizedQuery.includes("iphone") || normalizedQuery.includes("ایفون") || normalizedQuery.includes("ایفون")) {
    return ["iphone", "ایفون", "اپل"];
  }

  if (normalizedQuery.includes("samsung") || normalizedQuery.includes("سامسونگ")) {
    return ["samsung", "سامسونگ"];
  }

  if (normalizedQuery.includes("macbook") || normalizedQuery.includes("مک بوک") || normalizedQuery.includes("مکبوک")) {
    return ["macbook", "مک بوک", "مکبوک"];
  }

  if (normalizedQuery.includes("phone") || normalizedQuery.includes("گوشی") || normalizedQuery.includes("موبایل")) {
    return ["phone", "گوشی", "موبایل"];
  }

  const tokens = normalizedQuery.split(" ").filter((token) => token.length > 1);
  return tokens.length > 0 ? tokens : [normalizedQuery];
}

function isRelevantProduct(query: string, title: string) {
  const normalizedTitle = normalizeSearchText(title);
  const aliases = queryAliases(query).map(normalizeSearchText);

  if (aliases.length === 0) {
    return true;
  }

  return aliases.some((alias) => normalizedTitle.includes(alias));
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
    .slice(0, 6)
    .map((item) => {
      const product = asRecord(item);

      if (!product) {
        return null;
      }

      const title = asString(product.title_fa) || asString(product.title_en);
      const price = readDigikalaPrice(product);
      const urlData = asRecord(product.url);
      const url = asString(urlData?.uri);

      if (!title || !price) {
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
    .filter((item): item is ProductSearchResult => Boolean(item))
    .filter((item) => isRelevantProduct(query, item.title));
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
    .slice(0, 6)
    .map((item) => {
      const product = asRecord(item);

      if (!product) {
        return null;
      }

      const title = asString(product.name1) || asString(product.name2) || asString(product.name);
      const price = asNumber(product.price) ?? asNumber(product.price_text);
      const url = asString(product.web_client_absolute_url) || asString(product.url);
      const imageUrl = asString(product.image_url) || asString(product.picture_url);

      if (!title || !price) {
        return null;
      }

      return {
        title,
        price: normalizeToman(price),
        currency: "تومان",
        source: "Torob",
        url: absoluteTorobUrl(url, query),
        imageUrl: imageUrl || fallbackImage(title)
      };
    })
    .filter((item): item is ProductSearchResult => Boolean(item))
    .filter((item) => isRelevantProduct(query, item.title));
}

function technolifeSearchFallback(query: string): ProductSearchResult {
  return {
    title: `Search "${query}" on Technolife`,
    price: 0,
    currency: "تومان",
    source: "Technolife",
    url: searchUrl("https://www.technolife.ir/search/?keyword=", query),
    imageUrl: fallbackImage("Technolife")
  };
}

export async function searchProducts(query: string): Promise<ProductSearchResponse> {
  const providers = [searchDigikala(query), searchTorob(query)];
  const settledResults = await Promise.allSettled(providers);
  const realResults = settledResults.flatMap((result) => (result.status === "fulfilled" ? result.value : []));
  const results = [...realResults, technolifeSearchFallback(query)]
    .filter((item) => item.price > 0 || item.source === "Technolife")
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
