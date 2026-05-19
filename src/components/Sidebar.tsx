"use client";

import type { SectionNode } from "@/lib/types";
import { SearchBar } from "./SearchBar";

type SidebarProps = {
  sections: SectionNode[];
  activeArticleId?: string;
  search: string;
  isOpen: boolean;
  onSearchChange: (value: string) => void;
  onSelectArticle: (id: string) => void;
  onCreateArticle: () => void;
  onClose: () => void;
};

function SectionBranch({
  section,
  activeArticleId,
  onSelectArticle
}: {
  section: SectionNode;
  activeArticleId?: string;
  onSelectArticle: (id: string) => void;
}) {
  return (
    <div className="section-node">
      <div className="section-title">
        <span>{section.title}</span>
        <span className="section-count">{section.articleCount}</span>
      </div>

      {section.articles.length > 0 ? (
        <ul className="article-list">
          {section.articles.map((article) => (
            <li key={article.id}>
              <button
                className={`article-link${activeArticleId === article.id ? " active" : ""}`}
                type="button"
                onClick={() => onSelectArticle(article.id)}
              >
                <span className="article-link-title">{article.title}</span>
                <span className="article-link-meta">
                  {article.tags.length > 0 ? article.tags.join(", ") : article.sectionTitle}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {section.children.length > 0 ? (
        <div className="nested-section">
          {section.children.map((child) => (
            <SectionBranch
              key={child.path}
              section={child}
              activeArticleId={activeArticleId}
              onSelectArticle={onSelectArticle}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function Sidebar({
  sections,
  activeArticleId,
  search,
  isOpen,
  onSearchChange,
  onSelectArticle,
  onCreateArticle,
  onClose
}: SidebarProps) {
  return (
    <>
      {isOpen ? <button className="sidebar-backdrop" type="button" aria-label="Закрыть меню" onClick={onClose} /> : null}
      <aside className={`sidebar${isOpen ? " open" : ""}`}>
        <div className="sidebar-header">
          <div className="brand">
            <h1 className="brand-title">База знаний</h1>
            <span className="brand-subtitle">Инструкции и регламенты</span>
          </div>
          <button className="icon-button" type="button" aria-label="Закрыть меню" onClick={onClose}>
            ×
          </button>
        </div>

        <SearchBar value={search} onChange={onSearchChange} />

        <button className="primary-button" type="button" onClick={onCreateArticle}>
          + Статья
        </button>

        <div className="section-tree" aria-label="Разделы базы знаний">
          {sections.map((section) => (
            <SectionBranch
              key={section.path}
              section={section}
              activeArticleId={activeArticleId}
              onSelectArticle={onSelectArticle}
            />
          ))}
        </div>
      </aside>
    </>
  );
}
