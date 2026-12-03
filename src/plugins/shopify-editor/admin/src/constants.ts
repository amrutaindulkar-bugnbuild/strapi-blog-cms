export const PLUGIN_ID = 'shopify-editor';

/** The only content type this plugin changes. */
export const ARTICLE_UID = 'api::article.article';
export const TAG_UID = 'api::tag.tag';

/** CKEditor custom field + presets registered in src/admin/app.tsx. */
export const CKEDITOR_FIELD_UID = 'plugin::ckeditor5.CKEditor';
export const CONTENT_PRESET = 'shopifyHtml';
export const EXCERPT_PRESET = 'shopifyExcerpt';

/** Shopify's limits for the search engine listing. */
export const SEO_TITLE_MAX = 70;
export const SEO_DESCRIPTION_MAX = 160;
