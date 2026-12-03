# shopify-editor (local plugin)

Makes the Content Manager edit view of **Blog post** (`api::article.article`) look and work like the
Shopify blog post editor. No Strapi internals or `node_modules` are patched.

```
LEFT (main column)                       RIGHT (sidebar, under Strapi's Entry panel)
  Title                                    Visibility   Visible / Hidden (+ "As of <publishedDate>" ✎)
  Content   (CKEditor, preset shopifyHtml) Image        media library / drop to upload, alt text
  Excerpt   (CKEditor, preset shopifyExcerpt) Organization Author, Blog, Tags (chips, create new)
  Search engine listing (preview + ✎)      Theme template
```

`shopifyId`, `oldUrl` and `comments` are not rendered. Their data is kept.

## Install / build

```bash
npm install                 # no new packages are needed
rm -rf dist .strapi         # stop `npm run develop` first
npm run build
npm run develop
```

Optional `.env` settings for the search preview (the defaults are in `config/plugins.ts`):

```
SHOPIFY_EDITOR_SITE_NAME=Bugnbuild-V2
SHOPIFY_EDITOR_SITE_URL=https://bugnbuild-v2.myshopify.com
```

## Files

| File | What it does |
| --- | --- |
| `package.json` | Declares the plugin. Strapi loads `./admin/src/index.ts` (built by the admin's Vite build, so no separate plugin build) and `./strapi-server.js`. |
| `strapi-server.js`, `server/index.js` | Server side, in plain CommonJS because the root `tsconfig.json` excludes `src/plugins/**`. It registers the `excerpt` custom field (type `text`), applies the edit layout once (see below), and adds `GET /shopify-editor/options` (admin only), which returns the site name and URL, the blogs with their handles, and the distinct `themeTemplate` values. |
| `admin/src/index.ts` | Registers the `plugin::shopify-editor.excerpt` custom field and adds the four sidebar panels with `addEditViewSidePanel`. |
| `admin/src/components/ExcerptField.tsx` | Input for `excerpt`: label, helper text, the CKEditor input loaded from the custom-field registry (the same editor and the same single `ckeditor5` copy as Content), then the search listing card. |
| `admin/src/components/SeoListingCard.tsx` | Google-style preview with site name, `<site>/blogs/<blog handle>/<handle>`, title (`seoTitle`, falling back to `title`) and description (`seoDescription`, falling back to the excerpt as plain text). The pencil opens inputs for Page title (70), Meta description (160) and URL handle. It reads the live form state, so it updates while you type. |
| `admin/src/panels/VisibilityPanel.tsx` | Visible publishes and Hidden unpublishes, using Strapi's own publish/unpublish actions; Hidden keeps the draft. Under Visible it shows `publishedDate` with a date picker. |
| `admin/src/panels/ImagePanel.tsx` | Field `image`: "Add image" opens Strapi's media library dialog, and dropping a file uploads it through `POST /upload`, so whatever upload provider is configured (Cloudinary now, S3 later) is used. It also has preview, change, upload new, remove, and alt text (`imageAlt`). |
| `admin/src/panels/OrganizationPanel.tsx` | Author (`author`), Blog select (`blog`), and Tags (`tags`): chips with ×, search, and typing a new name creates the tag. |
| `admin/src/panels/ThemeTemplatePanel.tsx` | `themeTemplate` select: "Default blog post" (null) plus the values already in use. |
| `admin/src/hooks/useRelations.ts` | Reads saved relations through the content-manager relations API and writes `{ connect, disconnect }` in the same format as Strapi's own relation input, so the normal Save and Publish handle them. |
| `admin/src/hooks/useEditorOptions.ts` | Fetches `/shopify-editor/options` and caches the result for 60 s. |
| `admin/src/utils/*` | Relation payload helpers and text helpers: strip tags, handle slug, absolute media URL. |
| `../../admin/app.tsx` | CKEditor presets `shopifyHtml` (Content) and `shopifyExcerpt` (Excerpt), set with `setPluginConfig`. |

## Changes outside the plugin

- `config/plugins.ts`: enables the plugin and sets `siteName` / `siteUrl`.
- `src/api/article/content-types/article/schema.json`: `excerpt` changed from `"type": "text"` to the custom field `plugin::shopify-editor.excerpt`, whose underlying type is `text`. The attribute name, the column (`excerpt`, `text`) and the data are unchanged. This is the only schema edit, and it's needed to put an editor on that field.
- Edit layout: on first boot the plugin writes the content-manager view configuration for Blog post (main column = `title`, `content`, `excerpt`; labels Title/Content/Excerpt). It's applied once per layout version (key `plugin_shopify-editor_editLayoutVersion` in `strapi_core_store_settings`), so later changes made with "Configure the view" are kept. Set `applyEditLayout: false` in the plugin config to manage the layout yourself. To restore the old layout, use "Configure the view".

## HTML safety (Shopify markup)

- Opening a post or saving without editing the content never rewrites the HTML. The editor only writes to the form after a user edit; this was tested by comparing database hashes before and after Save.
- Once someone edits a post's content, CKEditor re-serialises that field. GeneralHtmlSupport allows every tag, attribute, class and style, and HtmlComment keeps comments. Inline images, iframes and tables are kept.
- One exception to "allow all": inline event handlers (`onclick=`, `onerror=`…) and `javascript:` URLs are dropped when a post is edited, because CKEditor would run them inside the admin. The imported posts contain none. To allow them, remove `htmlSupport.disallow` in `src/admin/app.tsx`.
- Media embeds are output as `<iframe>`s (`mediaEmbed.previewsInData`), and external links don't get `target` or `rel` added.

## Unstable / internal APIs used

| API | Where | Why |
| --- | --- | --- |
| `unstable_useDocumentActions` (`@strapi/strapi/admin`) | `VisibilityPanel` | Calls the same publish/unpublish as the built-in buttons. |
| `unstable_useContentManagerContext` (`@strapi/strapi/admin`) | `SeoListingCard` | Gets the document id in the main column (needed to read the saved blog). |
| `useStrapiApp(…).components['media-library']` | `ImagePanel` | The upload plugin's media library dialog, the one the WYSIWYG editors also use. Its props aren't formally documented. |
| `useStrapiApp(…).customFields.get('plugin::ckeditor5.CKEditor')` | `ExcerptField` | Reuses the CKEditor input. |
| Content-manager admin endpoints `/content-manager/relations/...` and `/content-manager/collection-types/api::tag.tag` | relations hooks, Tags | The same endpoints and permissions as Strapi's relation input. |
| The `{ connect, disconnect, apiData }` relation value shape | `utils/relations.ts` | Copied from Strapi's relation input. Check it after Strapi upgrades. |
| `strapi.plugin('content-manager').service('content-types').updateConfiguration` | `server/index.js` | Writes the edit layout (the same thing "Configure the view" saves). |

Stable, documented APIs used: `addEditViewSidePanel`, `app.customFields.register` / `strapi.customFields.register`, `useForm`, `useField`, `useFetchClient`, `useNotification`, `useQueryParams`, `setPluginConfig`, and `@strapi/design-system`.

## Notes

- Don't put Strapi's own `blog` / `tags` inputs back into the main column with "Configure the view" while these panels are active. Both would edit the same relation value.
- Visibility can't be changed while creating a post; save it first. Choosing Visible validates the form and publishes the current values, like the Publish button.
- If this plugin is removed, change `excerpt` back to `"type": "text"` first. Strapi won't start with an unknown custom field.
