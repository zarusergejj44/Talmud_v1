import { NextResponse } from "next/server";
import { deleteArticle, getArticle, saveArticle } from "@/lib/content";

type ArticleRouteContext = {
  params: Promise<{
    id: string[];
  }>;
};

async function articleIdFromContext(context: ArticleRouteContext) {
  const params = await context.params;
  return params.id.join("/");
}

export async function GET(_request: Request, context: ArticleRouteContext) {
  const article = await getArticle(await articleIdFromContext(context));

  if (!article) {
    return NextResponse.json({ message: "Статья не найдена." }, { status: 404 });
  }

  return NextResponse.json({ article });
}

export async function PUT(request: Request, context: ArticleRouteContext) {
  try {
    const id = await articleIdFromContext(context);
    const payload = await request.json();
    const article = await saveArticle({ ...payload, id });

    return NextResponse.json({ article });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Не удалось сохранить статью." },
      { status: 400 }
    );
  }
}

export async function DELETE(_request: Request, context: ArticleRouteContext) {
  const deleted = await deleteArticle(await articleIdFromContext(context));

  if (!deleted) {
    return NextResponse.json({ message: "Статья не найдена." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
