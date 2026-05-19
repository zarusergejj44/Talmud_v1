import { NextResponse } from "next/server";
import { buildKnowledgeTree, listArticles, saveArticle } from "@/lib/content";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("query") ?? "";
  const articles = await listArticles(query);

  return NextResponse.json({
    articles,
    sections: buildKnowledgeTree(articles)
  });
}

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    const article = await saveArticle(payload);

    return NextResponse.json({ article }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Не удалось создать статью." },
      { status: 400 }
    );
  }
}
