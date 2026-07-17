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
  stage?: "route" | "answer";
  query?: string;
  messages?: Array<{
    role?: "user" | "assistant";
    text?: string;
  }>;
  results?: ProductSearchResult[];
};

const openaiModel = process.env.OPENAI_MODEL ?? "gpt-5.4-mini";

type AssistantPayload = {
  answer: string;
  intent: "chat" | "product_search";
  searchQuery?: string;
  tips: string[];
};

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

function looksLikeProductRequest(query: string) {
  return /(خرید|قیمت|محصول|کالا|برند|پیشنهاد|مقایسه|گوشی|موبایل|لپ.?تاپ|هدفون|ایرفون|تلویزیون|ساعت|دوربین|عکاسی|لنز|آیفون|سامسونگ|شیائومی|iphone|samsung|xiaomi|macbook|laptop|phone|headphone|camera|lens|photography|buy|price|product|recommend|compare)/i.test(
    query
  );
}

function fallbackChatAnswer(query: string, language: "en" | "fa" | "ar"): AssistantPayload {
  const normalizedQuery = query.trim().toLowerCase();
  const isGreeting = /^(سلام|درود|hello|hi|hey|مرحبا|أهلا)[!.، ]*$/i.test(normalizedQuery);

  if (isGreeting) {
    const answers = {
      fa: "سلام! خوش اومدی 😊 چطور می‌تونم کمکت کنم؟ می‌تونی هر سؤالی بپرسی یا بگی دنبال چه محصولی هستی.",
      en: "Hi! Welcome 😊 How can I help? You can ask me anything or tell me what product you are looking for.",
      ar: "مرحباً! أهلاً بك 😊 كيف يمكنني مساعدتك؟ يمكنك سؤالي عن أي شيء أو إخباري بالمنتج الذي تبحث عنه."
    };
    return { answer: answers[language], intent: "chat", tips: [] };
  }

  const isHowAreYou = /(چطوری|خوبی|حالت چطوره|چه خبر|how are you|how's it going|كيف حالك|شلونك)/i.test(normalizedQuery);
  if (isHowAreYou) {
    const answers = {
      fa: "خوبم، ممنون که پرسیدی 😊 من آماده‌ام کمکت کنم؛ چه برای یک سؤال معمولی، چه برای پیدا کردن و مقایسه محصول.",
      en: "I’m doing well, thanks for asking 😊 I’m ready to help with a general question or finding and comparing products.",
      ar: "أنا بخير، شكراً لسؤالك 😊 أنا جاهز لمساعدتك في سؤال عام أو في العثور على المنتجات ومقارنتها."
    };
    return { answer: answers[language], intent: "chat", tips: [] };
  }

  const isThanks = /(ممنون|مرسی|سپاس|thanks|thank you|شكرا|شكرًا)/i.test(normalizedQuery);
  if (isThanks) {
    const answers = {
      fa: "خواهش می‌کنم 😊 هر وقت سؤال داشتی یا دنبال محصولی بودی، من اینجام.",
      en: "You’re welcome 😊 I’m here whenever you have a question or need help finding a product.",
      ar: "على الرحب والسعة 😊 أنا هنا متى احتجت إلى إجابة أو مساعدة في العثور على منتج."
    };
    return { answer: answers[language], intent: "chat", tips: [] };
  }

  const answers = {
    fa: "متوجه شدم. کمی بیشتر توضیح بده تا دقیق‌تر راهنمایی‌ات کنم.",
    en: "Got it. Tell me a little more so I can help you better.",
    ar: "فهمت. أخبرني بالمزيد حتى أساعدك بشكل أدق."
  };
  return { answer: answers[language], intent: "chat", tips: [] };
}

function fallbackAnswer(
  query: string,
  results: ProductSearchResult[],
  language: "en" | "fa" | "ar" = "fa"
): AssistantPayload {
  if (results.length === 0 && !looksLikeProductRequest(query)) {
    return fallbackChatAnswer(query, language);
  }

  const pricedResults = results.filter((product) => product.price > 0);

  if (pricedResults.length === 0) {
    return {
      answer: `فعلا برای «${query}» نتیجه قابل قیمت گذاری پیدا نکردم. اسم دقیق تر محصول، مدل یا برند را وارد کن.`,
      intent: "product_search",
      searchQuery: query,
      tips: ["مدل دقیق محصول را بنویس.", "اگر دنبال موبایل هستی ظرفیت حافظه یا مدل را هم اضافه کن."]
    };
  }

  const bestOffer = pricedResults[0];
  const highestOffer = pricedResults.reduce((highest, item) => (item.price > highest.price ? item : highest), bestOffer);
  const saving = Math.max(highestOffer.price - bestOffer.price, 0);

  return {
    answer: `برای «${query}» ${results.length} پیشنهاد پیدا کردم. بهترین قیمت نمونه ${bestOffer.price.toLocaleString("fa-IR")} ${bestOffer.currency} از ${bestOffer.source} است.`,
    intent: "product_search",
    searchQuery: query,
    tips: [
      saving > 0 ? `با انتخاب ارزان ترین پیشنهاد حدود ${saving.toLocaleString("fa-IR")} ${bestOffer.currency} صرفه جویی می کنی.` : "قیمت پیشنهادها خیلی نزدیک است.",
      "قبل از خرید، گارانتی و شرایط بازگشت کالا را بررسی کن.",
      "اگر خواستی مقایسه کنی، محصول را به سبد خرید اضافه کن."
    ]
  };
}

function extractJson(text: string) {
  const cleanText = text.trim().replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
  return JSON.parse(cleanText) as {
    answer?: string;
    intent?: "chat" | "product_search";
    searchQuery?: string;
    tips?: string[];
  };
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
  const stage = body.stage ?? "answer";

  if (!query) {
    return NextResponse.json({ answer: "پیامت را بنویس تا راهنمایی کنم.", tips: [] }, { status: 400 });
  }

  const openaiApiKey = getOpenAiApiKey();

  if (!openaiApiKey) {
    const fallback = fallbackAnswer(query, results, language);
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

  const languageName = language === "fa" ? "Persian" : language === "ar" ? "Arabic" : "English";
  const prompt = `You are Findora, a friendly general-purpose conversational assistant that can also search for products.
Reply naturally in ${languageName}. Continue the conversation using these recent messages: ${JSON.stringify(messages)}.
Latest user message: ${JSON.stringify(query)}.
Current stage: ${stage}.

Classify the latest message:
- "product_search" only when the user wants to find, buy, price-check, recommend, or compare a product.
- "chat" for greetings, casual conversation, general questions, thanks, jokes, explanations, and everything else.

If intent is "chat", answer the user directly and naturally. Never treat greetings such as "سلام" as products.
If intent is "product_search", set searchQuery to a concise product search phrase. ${
    stage === "route"
      ? "At this stage, do not invent products, prices, stores, or availability."
      : `Use only these product results for prices, stores, links, and availability: ${JSON.stringify(productContext)}. If the results are empty, explain that no matching offer was found and ask one useful follow-up question.`
  }

Return ONLY valid JSON:
{"intent":"chat|product_search","searchQuery":"only for product_search","answer":"natural response","tips":["optional short tip"]}
Keep the answer concise, warm, and useful.`;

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
    const fallback = fallbackAnswer(query, results, language);

    return NextResponse.json({
      answer: parsed.answer ?? fallback.answer,
      intent: parsed.intent === "product_search" ? "product_search" : parsed.intent === "chat" ? "chat" : fallback.intent,
      searchQuery: parsed.searchQuery?.trim() || fallback.searchQuery,
      tips: Array.isArray(parsed.tips) ? parsed.tips.slice(0, 3) : fallback.tips
    });
  } catch {
    const fallback = fallbackAnswer(query, results, language);
    return NextResponse.json({ ...fallback, usedFallback: true });
  }
}
