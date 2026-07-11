import { NextRequest, NextResponse } from "next/server";

const scraperUrl = process.env.SCRAPER_URL ?? "http://localhost:8000";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q") ?? "";

  if (!query.trim()) {
    return NextResponse.json({ query, results: [] });
  }

  try {
    const response = await fetch(`${scraperUrl}/search?q=${encodeURIComponent(query)}`, {
      cache: "no-store"
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "Search service is unavailable", query, results: [] },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { error: "Search service is unavailable", query, results: [] },
      { status: 503 }
    );
  }
}
