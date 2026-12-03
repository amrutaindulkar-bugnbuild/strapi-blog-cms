'use strict';

/**
 * Server side of the "shopify-editor" plugin.
 *
 * Plain CommonJS on purpose: the project's root tsconfig excludes src/plugins/**,
 * so this file is loaded by Strapi as-is (no extra build step).
 *
 * - register:  registers the `excerpt` custom field (stored as `text`, same column as before).
 * - bootstrap: applies the Shopify-like edit layout for Blog posts once (stored in the
 *              content-manager configuration, i.e. the same thing "Configure the view" edits).
 * - routes:    GET /shopify-editor/options (admin only) -> site info, blogs, theme templates.
 */

const PLUGIN_ID = 'shopify-editor';
const ARTICLE_UID = 'api::article.article';
const BLOG_UID = 'api::blog.blog';

/**
 * Bump this when the layout below changes. The layout is applied once per version, so
 * later tweaks made with "Configure the view" are not overwritten on every restart.
 */
const EDIT_LAYOUT_VERSION = 1;

/** Fields shown in the main (left) column, in order. Everything else lives in the sidebar or is hidden. */
const MAIN_COLUMN = [
  { name: 'title', label: 'Title' },
  { name: 'content', label: 'Content' },
  // The excerpt field also renders the "Search engine listing" card (seoTitle, seoDescription, handle).
  { name: 'excerpt', label: 'Excerpt' },
];

async function applyEditLayout(strapi) {
  const config = strapi.config.get(`plugin::${PLUGIN_ID}`);
  if (!config.applyEditLayout || !strapi.contentTypes[ARTICLE_UID]) return;

  const store = strapi.store({ type: 'plugin', name: PLUGIN_ID });
  const applied = await store.get({ key: 'editLayoutVersion' });
  if (typeof applied === 'number' && applied >= EDIT_LAYOUT_VERSION) return;

  const contentTypes = strapi.plugin('content-manager').service('content-types');
  const contentType = contentTypes.findContentType(ARTICLE_UID);
  const { uid, ...configuration } = await contentTypes.findConfiguration(contentType);

  const metadatas = { ...configuration.metadatas };
  for (const { name, label } of MAIN_COLUMN) {
    if (!metadatas[name]) continue;
    metadatas[name] = { ...metadatas[name], edit: { ...metadatas[name].edit, label } };
  }

  await contentTypes.updateConfiguration(contentType, {
    ...configuration,
    metadatas,
    layouts: {
      ...configuration.layouts,
      // Only the main column. shopifyId, oldUrl and comments are not listed, so they are not
      // rendered; their data is untouched. Sidebar fields are rendered by the plugin's panels.
      edit: MAIN_COLUMN.map(({ name }) => [{ name, size: 12 }]),
    },
  });

  await store.set({ key: 'editLayoutVersion', value: EDIT_LAYOUT_VERSION });
  strapi.log.info(`[${PLUGIN_ID}] Applied Shopify-style edit layout (v${EDIT_LAYOUT_VERSION}) to ${ARTICLE_UID}`);
}

const controllers = {
  options: ({ strapi }) => ({
    async find(ctx) {
      const config = strapi.config.get(`plugin::${PLUGIN_ID}`);

      const blogs = strapi.contentTypes[BLOG_UID]
        ? await strapi.documents(BLOG_UID).findMany({ fields: ['title', 'handle'], limit: 500, sort: 'title:asc' })
        : [];

      // Distinct, non-empty theme templates already used by blog posts (read-only query).
      const meta = strapi.db.metadata.get(ARTICLE_UID);
      const column = meta.attributes.themeTemplate.columnName || 'theme_template';
      const rows = await strapi.db.connection(meta.tableName).distinct(column).whereNotNull(column);
      const used = rows.map((row) => row[column]).filter((v) => typeof v === 'string' && v.trim() !== '');
      const themeTemplates = [...new Set([...(config.themeTemplates || []), ...used])].sort();

      ctx.body = {
        siteName: config.siteName || '',
        siteUrl: (config.siteUrl || '').replace(/\/+$/, ''),
        blogs: blogs.map((b) => ({ id: b.id, documentId: b.documentId, title: b.title, handle: b.handle })),
        themeTemplates,
      };
    },
  }),
};

module.exports = {
  config: {
    default: {
      /** Shown as the site name in the search engine listing preview. */
      siteName: '',
      /** Public storefront URL used to build "<siteUrl>/blogs/<blog handle>/<handle>". */
      siteUrl: '',
      /** Extra theme templates to offer even if no post uses them yet. */
      themeTemplates: [],
      /** Set to false to manage the edit layout yourself with "Configure the view". */
      applyEditLayout: true,
    },
    validator(config) {
      if (config.themeTemplates && !Array.isArray(config.themeTemplates)) {
        throw new Error(`[${PLUGIN_ID}] "themeTemplates" must be an array of strings`);
      }
    },
  },

  register({ strapi }) {
    strapi.customFields.register({
      name: 'excerpt',
      plugin: PLUGIN_ID,
      type: 'text',
      inputSize: { default: 12, isResizable: false },
    });
  },

  async bootstrap({ strapi }) {
    try {
      await applyEditLayout(strapi);
    } catch (error) {
      // Never block the server because of a layout preference.
      strapi.log.error(`[${PLUGIN_ID}] Could not apply the edit layout: ${error.message}`);
    }
  },

  controllers,

  routes: {
    admin: {
      type: 'admin',
      routes: [
        {
          method: 'GET',
          path: '/options',
          handler: 'options.find',
          config: { policies: ['admin::isAuthenticatedAdmin'] },
        },
      ],
    },
  },
};
