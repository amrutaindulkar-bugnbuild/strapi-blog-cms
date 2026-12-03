import { setPluginConfig, defaultHtmlPreset, type Preset } from '@_sh/strapi-plugin-ckeditor';
// `ckeditor5` is the single copy installed by @_sh/strapi-plugin-ckeditor (do not add a second one).
import {
  BalloonToolbar,
  GeneralHtmlSupport,
  HtmlComment,
  HtmlEmbed,
  ImageBlock,
  ImageInline,
  MediaEmbed,
  SourceEditing,
  type EditorConfig,
} from 'ckeditor5';

const base = defaultHtmlPreset.editorConfig;

/**
 * Same plugins as the plugin's default HTML preset, plus what Shopify markup needs:
 * - GeneralHtmlSupport: keep every tag / attribute / class / style the editor has no feature for
 * - HtmlComment: keep <!-- comments -->
 * - ImageBlock + ImageInline: block images and images inside <p>, <h2>, links...
 * - MediaEmbed / HtmlEmbed: video embeds and raw HTML blocks
 * - SourceEditing: the "</>" button
 * BalloonToolbar is dropped so the editor looks like Shopify's (one fixed toolbar).
 */
const extraPlugins = [GeneralHtmlSupport, HtmlComment, ImageBlock, ImageInline, MediaEmbed, HtmlEmbed, SourceEditing];
const basePlugins = (base.plugins ?? []).filter((plugin) => plugin !== BalloonToolbar);
const plugins = [...basePlugins, ...extraPlugins.filter((plugin) => !basePlugins.includes(plugin))];

const shopifyEditorConfig: EditorConfig = {
  ...base,
  plugins,
  balloonToolbar: undefined,
  /**
   * Allow all markup. The only exception kept from the default preset is inline event handlers
   * (onclick=, onerror=, ...) and "javascript:" values: CKEditor renders attributes in the admin's
   * editing view, so those would run in an admin session. Imported posts contain none of them.
   * Note: this only matters when a post is edited; opening/saving never rewrites unedited HTML.
   */
  htmlSupport: {
    allow: [{ name: /.*/, attributes: true, classes: true, styles: true }],
    disallow: [
      {
        attributes: [
          { key: /^on(.*)/i, value: true },
          { key: /.*/, value: /^\s*javascript:/i },
        ],
      },
    ],
  },
  // Don't add target/rel to every external link when a post is edited (keeps Shopify's links as they are).
  link: { ...base.link, addTargetToExternalLinks: false },
  // Output real <iframe> embeds (what Shopify renders) instead of <oembed>.
  mediaEmbed: { previewsInData: true },
  image: {
    ...base.image,
    insert: { type: 'auto' },
  },
};

/** Content: full Shopify-like toolbar. */
const shopifyHtmlPreset: Preset = {
  name: 'shopifyHtml',
  description: 'Shopify HTML (keeps all markup and inline images)',
  editorConfig: {
    ...shopifyEditorConfig,
    toolbar: {
      items: [
        'heading',
        '|',
        'bold',
        'italic',
        'underline',
        'fontColor',
        '|',
        'alignment',
        '|',
        'link',
        'strapiMediaLib',
        'mediaEmbed',
        'insertTable',
        'htmlEmbed',
        '|',
        'bulletedList',
        'numberedList',
        'outdent',
        'indent',
        '|',
        'removeFormat',
        '|',
        'sourceEditing',
      ],
      shouldNotGroupWhenFull: true,
    },
  },
};

/** Excerpt: same editor, smaller toolbar. */
const shopifyExcerptPreset: Preset = {
  name: 'shopifyExcerpt',
  description: 'Shopify excerpt (small toolbar)',
  editorConfig: {
    ...shopifyEditorConfig,
    toolbar: {
      items: [
        'heading',
        '|',
        'bold',
        'italic',
        'underline',
        'fontColor',
        '|',
        'alignment',
        '|',
        'link',
        '|',
        'bulletedList',
        'numberedList',
        '|',
        'removeFormat',
        '|',
        'sourceEditing',
      ],
      shouldNotGroupWhenFull: true,
    },
  },
};

export default {
  register() {
    setPluginConfig({ presets: [defaultHtmlPreset, shopifyHtmlPreset, shopifyExcerptPreset] });
  },
  bootstrap() {},
};
