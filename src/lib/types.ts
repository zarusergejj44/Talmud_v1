export type ArticleSummary = {
  id: string;
  slug: string;
  title: string;
  description: string;
  tags: string[];
  sectionPath: string;
  sectionTitle: string;
  updatedAt: string;
  excerpt: string;
};

export type Article = ArticleSummary & {
  content: string;
};

export type SectionNode = {
  slug: string;
  title: string;
  path: string;
  articleCount: number;
  articles: ArticleSummary[];
  children: SectionNode[];
};

export type SaveArticleInput = {
  id?: string;
  title: string;
  description?: string;
  tags?: string[];
  sectionPath?: string;
  slug?: string;
  content: string;
};

export type ArticleIndexResponse = {
  articles: ArticleSummary[];
  sections: SectionNode[];
};
