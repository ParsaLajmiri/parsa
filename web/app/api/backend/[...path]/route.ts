import { NextRequest, NextResponse } from "next/server";

const backendUrl = process.env.SCRAPER_URL ?? "http://localhost:8000";

type RouteContext = {
  params: {
    path: string[];
  };
};

async function proxyRequest(request: NextRequest, context: RouteContext) {
  const path = context.params.path.join("/");
  const url = new URL(request.url);
  const targetUrl = `${backendUrl}/${path}${url.search}`;
  const body = request.method === "GET" || request.method === "HEAD" ? undefined : await request.text();
  const forwardedFor =
    request.headers.get("x-forwarded-for") ??
    request.headers.get("x-real-ip") ??
    "127.0.0.1";
  const userAgent = request.headers.get("user-agent") ?? "";

  try {
    const response = await fetch(targetUrl, {
      method: request.method,
      headers: {
        ...(request.headers.get("Authorization")
          ? { Authorization: request.headers.get("Authorization") as string }
          : {}),
        "Content-Type": request.headers.get("Content-Type") ?? "application/json",
        "User-Agent": userAgent,
        "X-Forwarded-For": forwardedFor,
        "X-Real-IP": forwardedFor
      },
      body,
      cache: "no-store"
    });
    const text = await response.text();

    return new NextResponse(text, {
      status: response.status,
      headers: {
        "Content-Type": response.headers.get("Content-Type") ?? "application/json"
      }
    });
  } catch {
    return NextResponse.json({ error: "Backend service is unavailable" }, { status: 503 });
  }
}

export async function GET(request: NextRequest, context: RouteContext) {
  return proxyRequest(request, context);
}

export async function POST(request: NextRequest, context: RouteContext) {
  return proxyRequest(request, context);
}

export async function PUT(request: NextRequest, context: RouteContext) {
  return proxyRequest(request, context);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  return proxyRequest(request, context);
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return proxyRequest(request, context);
}
