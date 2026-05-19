const CYRILLIC: Record<string, string> = {
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  д: "d",
  е: "e",
  ё: "e",
  ж: "zh",
  з: "z",
  и: "i",
  й: "y",
  к: "k",
  л: "l",
  м: "m",
  н: "n",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ф: "f",
  х: "h",
  ц: "ts",
  ч: "ch",
  ш: "sh",
  щ: "sch",
  ъ: "",
  ы: "y",
  ь: "",
  э: "e",
  ю: "yu",
  я: "ya"
};

export function slugify(value: string, fallback = "article") {
  const normalized = value
    .trim()
    .toLowerCase()
    .split("")
    .map((char) => CYRILLIC[char] ?? char)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");

  return normalized || fallback;
}

export function titleFromSlug(slug: string) {
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function splitSafePath(value: string | undefined, fallback = "internal-processes") {
  const source = (value?.trim() || fallback).replace(/\\/g, "/");
  const rawSegments = source.split("/").map((segment) => segment.trim()).filter(Boolean);

  if (rawSegments.some((segment) => segment === "." || segment === "..")) {
    throw new Error("Некорректный путь раздела.");
  }

  const segments = rawSegments.map((segment) => slugify(segment));

  return segments.length > 0 ? segments : [fallback];
}

export function articleIdFromSegments(segments: string[]) {
  const rawSegments = segments.map((segment) => segment.trim()).filter(Boolean);

  if (rawSegments.length < 2) {
    throw new Error("Статья должна находиться внутри раздела.");
  }

  if (rawSegments.some((segment) => segment === "." || segment === "..")) {
    throw new Error("Некорректный путь статьи.");
  }

  return rawSegments.map((segment) => slugify(segment)).join("/");
}

export function normalizeArticleId(value: string) {
  const clean = value.replace(/\\/g, "/").replace(/\.md$/i, "");
  return articleIdFromSegments(clean.split("/").filter(Boolean));
}
