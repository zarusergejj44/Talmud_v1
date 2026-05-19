import assert from "node:assert/strict";
import test from "node:test";
import { normalizeArticleId, slugify, splitSafePath, titleFromSlug } from "../src/lib/slugs";

test("slugify transliterates russian titles", () => {
  assert.equal(slugify("Первая консультация клиента"), "pervaya-konsultatsiya-klienta");
});

test("titleFromSlug creates readable fallback title", () => {
  assert.equal(titleFromSlug("booking-rules"), "Booking Rules");
});

test("splitSafePath normalizes section paths", () => {
  assert.deepEqual(splitSafePath("Тренеры/Первый месяц"), ["trenery", "pervyy-mesyats"]);
});

test("normalizeArticleId keeps articles inside sections", () => {
  assert.equal(normalizeArticleId("trainers/first-consultation.md"), "trainers/first-consultation");
});

test("normalizeArticleId rejects traversal segments", () => {
  assert.throws(() => normalizeArticleId("../secret/file"), /Некорректный путь статьи/);
});
