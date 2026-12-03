export const PLUGIN_ID = 'blog-editor';

/** The only content type this plugin changes. */
export const BLOG_UID = 'api::blog.blog';
export const ARTICLE_UID = 'api::article.article';

/** Storefront used by the search preview, the URL handle prefix and the eye (view) button. */
export const SITE_NAME = 'Protein Chefs';
export const SITE_URL = 'https://proteinchefs.com';

/** Database limit of a Strapi `string` column. */
export const TITLE_MAX = 255;

export const COMMENT_POLICIES = [
  { value: 'disabled', label: 'Disabled' },
  { value: 'moderated', label: 'Allowed, pending moderation' },
  { value: 'allowed', label: 'Allowed' },
] as const;

export type CommentPolicy = (typeof COMMENT_POLICIES)[number]['value'];
export const DEFAULT_COMMENT_POLICY: CommentPolicy = 'disabled';
