"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArticleEditor } from "./ArticleEditor";
import { ArticleView } from "./ArticleView";
import { Sidebar } from "./Sidebar";
import type { Article, ArticleIndexResponse, SaveArticleInput, SectionNode } from "@/lib/types";

const EMPTY_DRAFT: Article = {
  id: "",
  slug: "",
  title: "",
  description: "",
  tags: [],
  sectionPath: "internal-processes",
  sectionTitle: "Внутренние процессы",
  updatedAt: "",
  excerpt: "",
  content: "# Новая статья\n\n"
};

function articleUrl(id: string) {
  return `/api/articles/${id.split("/").map(encodeURIComponent).join("/")}`;
}

async function parseError(response: Response) {
  try {
    const data = (await response.json()) as { message?: string };
    return data.message || "Запрос не выполнен.";
  } catch {
    return "Запрос не выполнен.";
  }
}

export function KnowledgeBaseApp() {
  const [sections, setSections] = useState<SectionNode[]>([]);
  const [articles, setArticles] = useState<ArticleIndexResponse["articles"]>([]);
  const [currentArticle, setCurrentArticle] = useState<Article | null>(null);
  const [search, setSearch] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isNewArticle, setIsNewArticle] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [status, setStatus] = useState("Загрузка базы знаний...");

  const activeId = currentArticle?.id;

  const loadArticle = useCallback(async (id: string) => {
    const response = await fetch(articleUrl(id));

    if (!response.ok) {
      throw new Error(await parseError(response));
    }

    const data = (await response.json()) as { article: Article };
    setCurrentArticle(data.article);
    setIsEditing(false);
    setIsNewArticle(false);
    setStatus("");
  }, []);

  const loadIndex = useCallback(
    async (query: string, preferredArticleId?: string) => {
      const params = new URLSearchParams();
      if (query.trim()) {
        params.set("query", query.trim());
      }

      const response = await fetch(`/api/articles${params.size ? `?${params}` : ""}`);

      if (!response.ok) {
        throw new Error(await parseError(response));
      }

      const data = (await response.json()) as ArticleIndexResponse;
      setSections(data.sections);
      setArticles(data.articles);

      const nextId =
        preferredArticleId && data.articles.some((article) => article.id === preferredArticleId)
          ? preferredArticleId
          : data.articles[0]?.id;

      if (nextId && !isEditing) {
        await loadArticle(nextId);
      } else if (!nextId && !isEditing) {
        setCurrentArticle(null);
        setStatus(query.trim() ? "Поиск не дал результатов." : "");
      }
    },
    [isEditing, loadArticle]
  );

  useEffect(() => {
    const handle = window.setTimeout(() => {
      loadIndex(search, activeId).catch((error) => {
        setStatus(error instanceof Error ? error.message : "Не удалось загрузить базу знаний.");
      });
    }, 180);

    return () => window.clearTimeout(handle);
  }, [activeId, loadIndex, search]);

  const totalArticles = useMemo(() => articles.length, [articles]);

  async function handleSelectArticle(id: string) {
    try {
      await loadArticle(id);
      setIsSidebarOpen(false);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Не удалось открыть статью.");
    }
  }

  function handleCreateArticle() {
    setCurrentArticle(EMPTY_DRAFT);
    setIsEditing(true);
    setIsNewArticle(true);
    setIsSidebarOpen(false);
  }

  function handleCancelEdit() {
    setIsEditing(false);

    if (!isNewArticle) {
      return;
    }

    setIsNewArticle(false);

    const fallbackArticleId = articles[0]?.id;
    if (!fallbackArticleId) {
      setCurrentArticle(null);
      return;
    }

    loadArticle(fallbackArticleId).catch((error) => {
      setStatus(error instanceof Error ? error.message : "Не удалось открыть статью.");
    });
  }

  async function handleSave(payload: SaveArticleInput) {
    setIsSaving(true);

    try {
      const response = await fetch(payload.id ? articleUrl(payload.id) : "/api/articles", {
        method: payload.id ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(await parseError(response));
      }

      const data = (await response.json()) as { article: Article };
      setCurrentArticle(data.article);
      setIsEditing(false);
      setIsNewArticle(false);
      await loadIndex(search, data.article.id);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    if (!currentArticle || !window.confirm(`Удалить статью «${currentArticle.title}»?`)) {
      return;
    }

    const response = await fetch(articleUrl(currentArticle.id), { method: "DELETE" });

    if (!response.ok) {
      setStatus(await parseError(response));
      return;
    }

    setCurrentArticle(null);
    await loadIndex(search);
  }

  async function handleUploadImage(file: File, sectionPath: string) {
    const formData = new FormData();
    formData.set("file", file);
    formData.set("sectionPath", sectionPath);

    const response = await fetch("/api/images", {
      method: "POST",
      body: formData
    });

    if (!response.ok) {
      throw new Error(await parseError(response));
    }

    const data = (await response.json()) as { url: string };
    return data.url;
  }

  return (
    <div className="app-shell">
      <Sidebar
        sections={sections}
        activeArticleId={activeId}
        search={search}
        isOpen={isSidebarOpen}
        onSearchChange={setSearch}
        onSelectArticle={handleSelectArticle}
        onCreateArticle={handleCreateArticle}
        onClose={() => setIsSidebarOpen(false)}
      />

      <main className="main">
        <div className="main-inner">
          <div className="topbar">
            <button className="icon-button" type="button" aria-label="Открыть меню" onClick={() => setIsSidebarOpen(true)}>
              ☰
            </button>
            <span className="pill">{totalArticles} статей</span>
          </div>

          {currentArticle && isEditing ? (
            <ArticleEditor
              article={currentArticle}
              sections={sections}
              isNew={isNewArticle}
              isSaving={isSaving}
              onCancel={handleCancelEdit}
              onSave={handleSave}
              onUploadImage={handleUploadImage}
            />
          ) : currentArticle ? (
            <ArticleView article={currentArticle} onEdit={() => setIsEditing(true)} onDelete={handleDelete} />
          ) : (
            <section className="empty-state">
              <div>
                <h2>Статьи не найдены</h2>
                <p>{status || "Создайте первую инструкцию или измените поисковый запрос."}</p>
                <button className="primary-button" type="button" onClick={handleCreateArticle}>
                  + Статья
                </button>
              </div>
            </section>
          )}

          {status && currentArticle ? <p className="status-line">{status}</p> : null}
        </div>
      </main>
    </div>
  );
}
