import assert from "node:assert/strict";
import test from "node:test";
import { buildKnowledgeTree, getArticle, listArticles } from "../src/lib/content";

test("listArticles reads markdown files with frontmatter", async () => {
  const articles = await listArticles();
  const firstConsultation = articles.find((article) => article.id === "trainers/first-consultation");

  assert.ok(articles.length >= 8);
  assert.equal(firstConsultation?.title, "Первая консультация клиента");
  assert.ok(firstConsultation?.tags.includes("тренеры"));
});

test("getArticle returns full markdown content", async () => {
  const article = await getArticle("admins/client-registration");

  assert.equal(article?.sectionPath, "admins");
  assert.match(article?.content ?? "", /# Регистрация нового клиента/);
});

test("buildKnowledgeTree groups articles by section", async () => {
  const articles = await listArticles();
  const tree = buildKnowledgeTree(articles);
  const trainers = tree.find((section) => section.path === "trainers");

  assert.ok(trainers);
  assert.ok(trainers.articleCount >= 2);
});
