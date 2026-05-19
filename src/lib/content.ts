import { promises as fs } from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import type { Article, ArticleSummary, SaveArticleInput, SectionNode } from "./types";
import { normalizeArticleId, slugify, splitSafePath, titleFromSlug } from "./slugs";

const CONTENT_ROOT = path.join(process.cwd(), "content");
const IMAGES_ROOT = path.join(process.cwd(), "public", "images");

export const DEFAULT_SECTIONS = [
  { slug: "trainers", title: "Тренеры" },
  { slug: "admins", title: "Администраторы" },
  { slug: "sales", title: "Продажи" },
  { slug: "clients", title: "Клиенты" },
  { slug: "gym-rules", title: "Правила зала" },
  { slug: "internal-processes", title: "Внутренние процессы" },
  { slug: "tech-instructions", title: "Технические инструкции" }
] as const;

const SECTION_TITLES = new Map(DEFAULT_SECTIONS.map((section) => [section.slug, section.title]));
const DEFAULT_SECTION_ORDER = new Map(DEFAULT_SECTIONS.map((section, index) => [section.slug, index]));

type MatterData = {
  title?: string;
  description?: string;
  tags?: string[];
  updatedAt?: string;
};

export async function ensureContentFolders() {
  await fs.mkdir(CONTENT_ROOT, { recursive: true });
  await fs.mkdir(IMAGES_ROOT, { recursive: true });

  await Promise.all(
    DEFAULT_SECTIONS.map(async (section) => {
      await fs.mkdir(path.join(CONTENT_ROOT, section.slug), { recursive: true });
      await fs.mkdir(path.join(IMAGES_ROOT, section.slug), { recursive: true });
    })
  );
}

export function sectionTitleFromPath(sectionPath: string) {
  return sectionPath
    .split("/")
    .filter(Boolean)
    .map((segment) => SECTION_TITLES.get(segment) ?? titleFromSlug(segment))
    .join(" / ");
}

export function articlePathFromId(id: string) {
  const normalized = normalizeArticleId(id);
  const absolutePath = path.resolve(CONTENT_ROOT, `${normalized}.md`);
  const root = path.resolve(CONTENT_ROOT);

  if (!absolutePath.startsWith(`${root}${path.sep}`)) {
    throw new Error("Некорректный путь статьи.");
  }

  return { id: normalized, absolutePath };
}

async function fileExists(filePath: string) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function listMarkdownFiles(directory = CONTENT_ROOT): Promise<string[]> {
  let entries;

  try {
    entries = await fs.readdir(directory, { withFileTypes: true });
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT") {
      return [];
    }

    throw error;
  }

  const nested = await Promise.all(
    entries.map(async (entry) => {
      const entryPath = path.join(directory, entry.name);

      if (entry.isDirectory()) {
        return listMarkdownFiles(entryPath);
      }

      return entry.isFile() && entry.name.endsWith(".md") ? [entryPath] : [];
    })
  );

  return nested.flat();
}

function normalizeTags(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map(String).map((tag) => tag.trim()).filter(Boolean);
}

function excerptFromMarkdown(content: string) {
  return content
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*]\([^)]*\)/g, " ")
    .replace(/\[[^\]]+]\([^)]*\)/g, (match) => match.replace(/\]\([^)]*\)/, ""))
    .replace(/[#>*_`~-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180);
}

function summaryFromFile(filePath: string, data: MatterData, content: string, updatedAt: string): ArticleSummary {
  const relative = path.relative(CONTENT_ROOT, filePath).replace(/\\/g, "/");
  const id = relative.replace(/\.md$/i, "");
  const parts = id.split("/");
  const slug = parts.at(-1) ?? "article";
  const sectionPath = parts.slice(0, -1).join("/") || "internal-processes";
  const title = data.title?.trim() || titleFromSlug(slug);

  return {
    id,
    slug,
    title,
    description: data.description?.trim() || "",
    tags: normalizeTags(data.tags),
    sectionPath,
    sectionTitle: sectionTitleFromPath(sectionPath),
    updatedAt: data.updatedAt || updatedAt,
    excerpt: excerptFromMarkdown(content)
  };
}

async function readArticleFile(filePath: string): Promise<Article> {
  const [raw, stats] = await Promise.all([fs.readFile(filePath, "utf8"), fs.stat(filePath)]);
  const parsed = matter(raw);
  const data = parsed.data as MatterData;
  const updatedAt = stats.mtime.toISOString().slice(0, 10);

  return {
    ...summaryFromFile(filePath, data, parsed.content, updatedAt),
    content: parsed.content.trimStart()
  };
}

export async function listArticles(query = "") {
  await ensureContentFolders();

  const files = await listMarkdownFiles();
  const articles = await Promise.all(files.map(readArticleFile));
  const normalizedQuery = query.trim().toLowerCase();

  const filtered = normalizedQuery
    ? articles.filter((article) => {
        const searchable = [
          article.title,
          article.description,
          article.sectionTitle,
          article.tags.join(" "),
          article.excerpt,
          article.content
        ]
          .join(" ")
          .toLowerCase();

        return searchable.includes(normalizedQuery);
      })
    : articles;

  return filtered.sort((first, second) => first.title.localeCompare(second.title, "ru"));
}

export async function getArticle(id: string) {
  await ensureContentFolders();

  const { absolutePath } = articlePathFromId(id);

  if (!(await fileExists(absolutePath))) {
    return null;
  }

  return readArticleFile(absolutePath);
}

function createEmptySectionNode(pathValue: string): SectionNode {
  const slug = pathValue.split("/").at(-1) ?? pathValue;

  return {
    slug,
    title: sectionTitleFromPath(pathValue).split(" / ").at(-1) ?? titleFromSlug(slug),
    path: pathValue,
    articleCount: 0,
    articles: [],
    children: []
  };
}

function sortSections(sections: SectionNode[]) {
  sections.sort((first, second) => {
    const firstOrder = DEFAULT_SECTION_ORDER.get(first.path) ?? Number.MAX_SAFE_INTEGER;
    const secondOrder = DEFAULT_SECTION_ORDER.get(second.path) ?? Number.MAX_SAFE_INTEGER;

    if (firstOrder !== secondOrder) {
      return firstOrder - secondOrder;
    }

    return first.title.localeCompare(second.title, "ru");
  });

  sections.forEach((section) => {
    section.articles.sort((first, second) => first.title.localeCompare(second.title, "ru"));
    sortSections(section.children);
  });
}

export function buildKnowledgeTree(articles: ArticleSummary[]) {
  const nodes = new Map<string, SectionNode>();
  const root: SectionNode[] = [];

  function ensureNode(sectionPath: string) {
    const parts = splitSafePath(sectionPath);
    let currentPath = "";
    let parent: SectionNode | undefined;
    let node: SectionNode | undefined;

    for (const part of parts) {
      currentPath = currentPath ? `${currentPath}/${part}` : part;
      node = nodes.get(currentPath);

      if (!node) {
        node = createEmptySectionNode(currentPath);
        nodes.set(currentPath, node);
        if (parent) {
          parent.children.push(node);
        } else {
          root.push(node);
        }
      }

      parent = node;
    }

    return node;
  }

  DEFAULT_SECTIONS.forEach((section) => ensureNode(section.slug));

  articles.forEach((article) => {
    const node = ensureNode(article.sectionPath);
    node.articles.push(article);
  });

  function countArticles(node: SectionNode): number {
    node.articleCount =
      node.articles.length + node.children.reduce((total, child) => total + countArticles(child), 0);
    return node.articleCount;
  }

  root.forEach(countArticles);
  sortSections(root);
  return root;
}

async function uniqueArticleId(sectionPath: string, desiredSlug: string, existingId?: string) {
  let candidate = `${sectionPath}/${desiredSlug}`;
  let counter = 2;

  while (candidate !== existingId && (await fileExists(articlePathFromId(candidate).absolutePath))) {
    candidate = `${sectionPath}/${desiredSlug}-${counter}`;
    counter += 1;
  }

  return candidate;
}

export async function saveArticle(input: SaveArticleInput) {
  await ensureContentFolders();

  const title = input.title.trim();

  if (!title) {
    throw new Error("Укажите название статьи.");
  }

  const existing = input.id ? await getArticle(input.id) : null;
  const sectionPath = splitSafePath(input.sectionPath || existing?.sectionPath).join("/");
  const desiredSlug = input.slug ? slugify(input.slug) : existing?.slug || slugify(title);
  const existingId = existing?.id;
  const targetId = await uniqueArticleId(sectionPath, desiredSlug, existingId);
  const { absolutePath } = articlePathFromId(targetId);
  const tags = input.tags?.map((tag) => tag.trim()).filter(Boolean) ?? existing?.tags ?? [];
  const description = input.description?.trim() ?? existing?.description ?? "";
  const updatedAt = new Date().toISOString().slice(0, 10);
  const markdown = matter.stringify(input.content.trimStart(), {
    title,
    description,
    tags,
    updatedAt
  });

  await fs.mkdir(path.dirname(absolutePath), { recursive: true });
  await fs.writeFile(absolutePath, markdown, "utf8");

  if (existingId && existingId !== targetId) {
    const oldPath = articlePathFromId(existingId).absolutePath;
    if (await fileExists(oldPath)) {
      await fs.unlink(oldPath);
    }
  }

  const savedArticle = await getArticle(targetId);

  if (!savedArticle) {
    throw new Error("Не удалось прочитать сохраненную статью.");
  }

  return savedArticle;
}

export async function deleteArticle(id: string) {
  const { absolutePath } = articlePathFromId(id);

  if (!(await fileExists(absolutePath))) {
    return false;
  }

  await fs.unlink(absolutePath);
  return true;
}

export async function saveImage(sectionPathValue: string | undefined, fileName: string, bytes: Buffer) {
  await ensureContentFolders();

  const extension = path.extname(fileName).toLowerCase();
  const allowed = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);

  if (!allowed.has(extension)) {
    throw new Error("Поддерживаются только изображения jpg, png, webp и gif.");
  }

  const sectionPath = splitSafePath(sectionPathValue).join("/");
  const baseName = slugify(path.basename(fileName, extension), "image");
  const finalName = `${baseName}-${Date.now()}${extension}`;
  const imageDirectory = path.resolve(IMAGES_ROOT, sectionPath);
  const imagePath = path.join(imageDirectory, finalName);
  const root = path.resolve(IMAGES_ROOT);

  if (!imagePath.startsWith(`${root}${path.sep}`)) {
    throw new Error("Некорректный путь изображения.");
  }

  await fs.mkdir(imageDirectory, { recursive: true });
  await fs.writeFile(imagePath, bytes);

  return `/images/${sectionPath}/${finalName}`;
}
