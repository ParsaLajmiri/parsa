import { NextRequest, NextResponse } from "next/server";

import { existsSync, readFileSync } from "fs";
import { join, resolve } from "path";

type ProductSearchResult = {
  title: string;
  price: number;
  currency: string;
  source: string;
  url: string;
};

type AssistantRequest = {
  language?: "en" | "fa" | "ar";
  query?: string;
  messages?: Array<{
    role?: "user" | "assistant";
    text?: string;
  }>;
  results?: ProductSearchResult[];
};

const openaiModel = process.env.OPENAI_MODEL ?? "gpt-4.1-mini";

function readEnvValueFromFile(filePath: string, key: string) {
  if (!existsSync(filePath)) {
    return "";
  }

  const fileContent = readFileSync(filePath, "utf8");
  const match = fileContent.match(new RegExp(`^\\s*${key}\\s*=\\s*(.+)\\s*$`, "m"));
  return match?.[1]?.replace(/^["']|["']$/g, "").trim() ?? "";
}

function getOpenAiApiKey() {
  if (process.env.OPENAI_API_KEY) {
    return process.env.OPENAI_API_KEY;
  }

  const candidateFiles = [join(process.cwd(), ".env.local"), resolve(process.cwd(), "..", ".env.local")];

  for (const filePath of candidateFiles) {
    const value = readEnvValueFromFile(filePath, "OPENAI_API_KEY");

    if (value) {
      return value;
    }
  }

  return "";
}

function fallbackAnswer(query: string, results: ProductSearchResult[]) {
  const pricedResults = results.filter((product) => product.price > 0);

  if (pricedResults.length === 0) {
    return {
      answer: `فعلا برای «${query}» نتیجه قابل قیمت گذاری پیدا نکردم. اسم دقیق تر محصول، مدل یا برند را وارد کن.`,
      tips: ["مدل دقیق محصول را بنویس.", "اگر دنبال موبایل هستی ظرفیت حافظه یا مدل را هم اضافه کن."]
    };
  }

  const bestOffer = pricedResults[0];
  const highestOffer = pricedResults.reduce((highest, item) => (item.price > highest.price ? item : highest), bestOffer);
  const saving = Math.max(highestOffer.price - bestOffer.price, 0);

  return {
    answer: `برای «${query}» ${results.length} پیشنهاد پیدا کردم. بهترین قیمت نمونه ${bestOffer.price.toLocaleString("fa-IR")} ${bestOffer.currency} از ${bestOffer.source} است.`,
    tips: [
      saving > 0 ? `با انتخاب ارزان ترین پیشنهاد حدود ${saving.toLocaleString("fa-IR")} ${bestOffer.currency} صرفه جویی می کنی.` : "قیمت پیشنهادها خیلی نزدیک است.",
      "قبل از خرید، گارانتی و شرایط بازگشت کالا را بررسی کن.",
      "اگر خواستی مقایسه کنی، محصول را به سبد خرید اضافه کن."
    ]
  };
}

function extractJson(text: string) {
  const cleanText = text.trim().replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
  return JSON.parse(cleanText) as { answer?: string; tips?: string[] };
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as AssistantRequest;
  const query = body.query?.trim() ?? "";
  const results = Array.isArray(body.results) ? body.results.slice(0, 8) : [];
  const messages = Array.isArray(body.messages)
    ? body.messages
        .slice(-8)
        .map((message) => ({
          role: message.role === "assistant" ? "assistant" : "user",
          text: message.text?.trim() ?? ""
        }))
        .filter((message) => message.text)
    : [];
  const language = body.language ?? "fa";

  if (!query) {
    return NextResponse.json({ answer: "پیامت را بنویس تا راهنمایی کنم.", tips: [] }, { status: 400 });
  }

  const openaiApiKey = getOpenAiApiKey();

  if (!openaiApiKey) {
    const fallback = fallbackAnswer(query, results);
    return NextResponse.json({ ...fallback, usedFallback: true });
  }

  const productContext = results.map((product, index) => ({
    index: index + 1,
    title: product.title,
    price: product.price,
    currency: product.currency,
    source: product.source,
    url: product.url
  }));

  const prompt = `You are Findora, an AI shopping assistant. Reply in ${language}. Continue this chat naturally: ${JSON.stringify(messages)}. The latest user message is: "${query}". Use only these product search results when discussing prices and sources: ${JSON.stringify(productContext)}. If no relevant result exists, still answer as a helpful shopping assistant and ask one useful follow-up question. Return ONLY valid JSON with this shape: {"answer":"...","tips":["...","...","..."]}. Keep answer concise and useful.`;

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openaiApiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: openaiModel,
        input: prompt,
        temperature: 0.4,
        max_output_tokens: 450
      })
    });

    if (!response.ok) {
      throw new Error("OpenAI request failed");
    }

    const data = await response.json();
    const outputText =
      data.output_text ??
      data.output
        ?.flatMap((item: { content?: Array<{ text?: string }> }) => item.content ?? [])
        .map((content: { text?: string }) => content.text ?? "")
        .join("") ??
      "";
    const parsed = extractJson(outputText);
    const fallback = fallbackAnswer(query, results);

    return NextResponse.json({
      answer: parsed.answer ?? fallback.answer,
      tips: Array.isArray(parsed.tips) ? parsed.tips.slice(0, 3) : fallback.tips
    });
  } catch {
    const fallback = fallbackAnswer(query, results);
    return NextResponse.json({ ...fallback, usedFallback: true });
  }
}
