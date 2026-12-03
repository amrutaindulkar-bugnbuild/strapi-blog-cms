import type { Core } from '@strapi/strapi';

const BLOG_UID = 'api::blog.blog';

/**
 * Shopify-style Blog edit view (see src/plugins/blog-editor).
 * Bump BLOG_LAYOUT_VERSION when BLOG_MAIN_COLUMN changes: the layout is written once per version,
 * so later tweaks made with "Configure the view" survive restarts.
 */
const BLOG_LAYOUT_VERSION = 1;

/**
 * Main column of the Blog edit view, in order. Fields not listed are not rendered there:
 * - handle, seoDescription  -> edited inside the "Search engine listing" field (seoTitle)
 * - commentPolicy, templateSuffix -> sidebar panels
 * - articles                -> hidden; the sidebar shows a "View articles (N)" link instead
 * Their data, the schema and the API are unchanged.
 */
const BLOG_MAIN_COLUMN = [
  { name: 'title', label: 'Title' },
  { name: 'seoTitle', label: 'Search engine listing' },
];

async function applyBlogEditLayout(strapi: Core.Strapi) {
  const store = strapi.store({ type: 'plugin', name: 'blog-editor' });
  const applied = await store.get({ key: 'editLayoutVersion' });
  if (typeof applied === 'number' && applied >= BLOG_LAYOUT_VERSION) return;

  const contentTypes = strapi.plugin('content-manager').service('content-types');
  const contentType = contentTypes.findContentType(BLOG_UID);
  if (!contentType) return;

  const { uid: _uid, ...configuration } = await contentTypes.findConfiguration(contentType);

  const metadatas = { ...configuration.metadatas };
  for (const { name, label } of BLOG_MAIN_COLUMN) {
    if (!metadatas[name]) continue;
    metadatas[name] = { ...metadatas[name], edit: { ...metadatas[name].edit, label, visible: true } };
  }

  await contentTypes.updateConfiguration(contentType, {
    ...configuration,
    metadatas,
    layouts: {
      ...configuration.layouts,
      edit: BLOG_MAIN_COLUMN.map(({ name }) => [{ name, size: 12 }]),
    },
  });

  await store.set({ key: 'editLayoutVersion', value: BLOG_LAYOUT_VERSION });
  strapi.log.info(`[blog-editor] Applied the Shopify-style edit layout (v${BLOG_LAYOUT_VERSION}) to ${BLOG_UID}`);
}

/**
 * Existing blogs get the defaults of the new fields. Strapi adds the columns without a database
 * default, so rows created before them have NULL. Only NULL rows are touched (idempotent), with a
 * plain SQL update so `updatedAt` stays as it was. templateSuffix = NULL already means "Default blog".
 */
async function backfillBlogDefaults(strapi: Core.Strapi) {
  const meta = strapi.db.metadata.get(BLOG_UID);
  const attribute = meta.attributes.commentPolicy as { columnName?: string } | undefined;
  if (!attribute) return;

  const column = attribute.columnName ?? 'comment_policy';
  const updated = await strapi.db.connection(meta.tableName).whereNull(column).update({ [column]: 'disabled' });
  if (updated) strapi.log.info(`[blog-editor] Set commentPolicy = "disabled" on ${updated} existing blog(s)`);
}

export default {
  register(/* { strapi }: { strapi: Core.Strapi } */) {},

  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    // Never block the server because of an admin layout preference or a backfill.
    try {
      await backfillBlogDefaults(strapi);
    } catch (error) {
      strapi.log.error(`[blog-editor] Could not backfill blog defaults: ${(error as Error).message}`);
    }
    try {
      await applyBlogEditLayout(strapi);
    } catch (error) {
      strapi.log.error(`[blog-editor] Could not apply the Blog edit layout: ${(error as Error).message}`);
    }
  },
};
