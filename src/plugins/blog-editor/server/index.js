'use strict';

/**
 * Server side of the "blog-editor" plugin (Shopify-style Blog edit view).
 *
 * Plain CommonJS on purpose: the root tsconfig excludes src/plugins/**, so Strapi loads this as-is.
 *
 * It only registers the two custom fields used by api::blog.blog. Both are stored as `string`,
 * so the database columns and the REST output of `title` and `seoTitle` are unchanged.
 * The edit layout and the data backfill live in src/index.ts (bootstrap).
 */

const PLUGIN_ID = 'blog-editor';

module.exports = {
  register({ strapi }) {
    // `title`: text input with a "4/255" counter, inside a "Title" card.
    strapi.customFields.register({
      name: 'blog-title',
      plugin: PLUGIN_ID,
      type: 'string',
      inputSize: { default: 12, isResizable: false },
    });

    // `seoTitle`: renders the whole "Search engine listing" section and also edits
    // `seoDescription` and `handle` through the content-manager form.
    strapi.customFields.register({
      name: 'seo-listing',
      plugin: PLUGIN_ID,
      type: 'string',
      inputSize: { default: 12, isResizable: false },
    });
  },
};
