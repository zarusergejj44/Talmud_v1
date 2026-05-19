"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Article, SectionNode, SaveArticleInput } from "@/lib/types";
import { MarkdownContent } from "./MarkdownContent";

type ArticleEditorProps = {
  article: Article;
  sections: SectionNode[];
  isNew: boolean;
  isSaving: boolean;
  onCancel: () => void;
  onSave: (payload: SaveArticleInput) => Promise<void>;
  onUploadImage: (file: File, sectionPath: string) => Promise<string>;
};

type EditorState = {
  title: string;
  description: string;
  sectionPath: string;
  slug: string;
  tags: string;
  content: string;
};

function flattenSections(sections: SectionNode[]) {
  return sections.flatMap((section): SectionNode[] => [section, ...flattenSections(section.children)]);
}

export function ArticleEditor({
  article,
  sections,
  isNew,
  isSaving,
  onCancel,
  onSave,
  onUploadImage
}: ArticleEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState("");
  const [mode, setMode] = useState<"write" | "preview">("write");
  const [form, setForm] = useState<EditorState>(() => ({
    title: article.title,
    description: article.description,
    sectionPath: article.sectionPath,
    slug: article.slug,
    tags: article.tags.join(", "),
    content: article.content
  }));

  const flatSections = useMemo(() => flattenSections(sections), [sections]);

  useEffect(() => {
    setForm({
      title: article.title,
      description: article.description,
      sectionPath: article.sectionPath,
      slug: article.slug,
      tags: article.tags.join(", "),
      content: article.content
    });
    setStatus("");
    setMode("write");
  }, [article]);

  function updateField<Key extends keyof EditorState>(key: Key, value: EditorState[Key]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function insertMarkdown(before: string, after = "", placeholder = "текст") {
    const textarea = textareaRef.current;

    if (!textarea) {
      updateField("content", `${form.content}${before}${placeholder}${after}`);
      return;
    }

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = form.content.slice(start, end) || placeholder;
    const nextValue = `${form.content.slice(0, start)}${before}${selected}${after}${form.content.slice(end)}`;

    updateField("content", nextValue);

    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("");

    try {
      await onSave({
        id: isNew ? undefined : article.id,
        title: form.title,
        description: form.description,
        sectionPath: form.sectionPath,
        slug: form.slug,
        tags: form.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
        content: form.content
      });
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Не удалось сохранить статью.");
    }
  }

  async function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    try {
      setStatus("Загружаю изображение...");
      const url = await onUploadImage(file, form.sectionPath);
      insertMarkdown(`![${file.name}](${url})`);
      setStatus("Изображение добавлено.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Не удалось загрузить изображение.");
    } finally {
      event.target.value = "";
    }
  }

  return (
    <form className="editor-surface" onSubmit={handleSubmit}>
      <div className="article-header-row">
        <div>
          <h2 className="article-title">{isNew ? "Новая статья" : "Редактирование"}</h2>
        </div>
        <div className="button-row">
          <button className="ghost-button" type="button" onClick={onCancel}>
            Отмена
          </button>
          <button className="primary-button" type="submit" disabled={isSaving}>
            {isSaving ? "Сохранение..." : "Сохранить"}
          </button>
        </div>
      </div>

      <div className="editor-grid">
        <div className="field">
          <label htmlFor="article-title">Название</label>
          <input
            id="article-title"
            value={form.title}
            onChange={(event) => updateField("title", event.target.value)}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="article-section">Раздел</label>
          <input
            id="article-section"
            value={form.sectionPath}
            onChange={(event) => updateField("sectionPath", event.target.value)}
            list="section-paths"
            required
          />
          <datalist id="section-paths">
            {flatSections.map((section) => (
              <option key={section.path} value={section.path}>
                {section.title}
              </option>
            ))}
          </datalist>
        </div>

        <div className="field">
          <label htmlFor="article-slug">Имя файла</label>
          <input id="article-slug" value={form.slug} onChange={(event) => updateField("slug", event.target.value)} />
        </div>

        <div className="field">
          <label htmlFor="article-tags">Теги</label>
          <input id="article-tags" value={form.tags} onChange={(event) => updateField("tags", event.target.value)} />
        </div>

        <div className="field full">
          <label htmlFor="article-description">Описание</label>
          <textarea
            id="article-description"
            value={form.description}
            onChange={(event) => updateField("description", event.target.value)}
          />
        </div>
      </div>

      <div className="editor-toolbar" aria-label="Панель форматирования">
        <button className="toolbar-button" type="button" title="Заголовок" onClick={() => insertMarkdown("## ", "", "Заголовок")}>
          H2
        </button>
        <button className="toolbar-button" type="button" title="Жирный текст" onClick={() => insertMarkdown("**", "**")}>
          B
        </button>
        <button className="toolbar-button" type="button" title="Список" onClick={() => insertMarkdown("- ", "", "Пункт")}>
          •
        </button>
        <button className="toolbar-button" type="button" title="Ссылка" onClick={() => insertMarkdown("[", "](https://)", "текст")}>
          ↗
        </button>
        <button className="toolbar-button" type="button" title="Изображение" onClick={() => fileInputRef.current?.click()}>
          IMG
        </button>
        <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={handleImageChange} />
      </div>

      <div className="editor-tabs" aria-label="Режим редактора">
        <button className={`editor-tab${mode === "write" ? " active" : ""}`} type="button" onClick={() => setMode("write")}>
          Текст
        </button>
        <button
          className={`editor-tab${mode === "preview" ? " active" : ""}`}
          type="button"
          onClick={() => setMode("preview")}
        >
          Вид
        </button>
      </div>

      {mode === "write" ? (
        <div className="field">
          <label htmlFor="article-content">Markdown</label>
          <textarea
            ref={textareaRef}
            id="article-content"
            className="markdown-editor"
            value={form.content}
            onChange={(event) => updateField("content", event.target.value)}
            required
          />
        </div>
      ) : (
        <div className="preview-pane">
          <MarkdownContent content={form.content} />
        </div>
      )}

      <div className={`status-line${status.includes("Не удалось") ? " error" : ""}`}>{status}</div>
    </form>
  );
}
