"use client";

import type { Article } from "@/lib/types";
import { MarkdownContent } from "./MarkdownContent";

type ArticleViewProps = {
  article: Article;
  onEdit: () => void;
  onDelete: () => void;
};

export function ArticleView({ article, onEdit, onDelete }: ArticleViewProps) {
  return (
    <article className="article-surface">
      <header className="article-header">
        <div className="article-header-row">
          <div>
            <h2 className="article-title">{article.title}</h2>
            {article.description ? <p className="article-description">{article.description}</p> : null}
          </div>
          <div className="button-row">
            <button className="text-button" type="button" onClick={onEdit}>
              Редактировать
            </button>
            <button className="danger-button" type="button" onClick={onDelete}>
              Удалить
            </button>
          </div>
        </div>

        <div className="meta-row">
          <span className="pill accent">{article.sectionTitle}</span>
          <span className="pill">Обновлено {article.updatedAt}</span>
          {article.tags.map((tag) => (
            <span className="pill" key={tag}>
              {tag}
            </span>
          ))}
        </div>
      </header>

      <MarkdownContent content={article.content} />
    </article>
  );
}
