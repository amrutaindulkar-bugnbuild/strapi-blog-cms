# blog-editor (local plugin)

Makes the Content Manager edit view of **Blog** (`api::blog.blog`) look like Shopify's "Edit blog" page.
Nothing else is affected: the custom fields are only used by the Blog schema, and every side panel
returns `null` unless `model === 'api::blog.blog'`.

```
MAIN COLUMN                                   SIDEBAR (under Strapi's Entry / Preview panels)
  Title card  (title, "4/255" counter)          Comments        commentPolicy radio
  Search engine listing (seoTitle field)        Theme template  templateSuffix select + eye
    preview + pencil -> seoTitle,               Articles        "View articles (N) →"
    seoDescription, handle
```

| File | What it does |
| --- | --- |
| `server/index.js` | Registers the custom fields `blog-title` and `seo-listing` (both stored as `string`). |
| `admin/src/index.ts` | Registers the admin side of the custom fields (lazy-loaded) and the three side panels. |
| `admin/src/components/ShopifyCard.tsx` | Card (12px radius, border, shadow, 20px padding) and 14px semibold heading, theme tokens only. |
| `admin/src/components/TitleField.tsx` | `title` input with the counter in `endAction`. |
| `admin/src/components/SeoListingField.tsx` | Preview + editor for `seoTitle`, `seoDescription`, `handle` (via `useField`). Reuses `toHandle`, `truncate` and the 70/160 limits from `../shopify-editor` (read-only). |
| `admin/src/panels/*` | Comments, Theme template, Articles link. |
| `admin/src/constants.ts` | Site name / URL, comment policies. |
| `../../admin/config/blog-templates.ts` | Template names for the Theme template dropdown. |

The layout (main column = `title`, `seoTitle`) and the `commentPolicy` backfill are in `src/index.ts`.
The layout is written once per `BLOG_LAYOUT_VERSION` (store key `plugin_blog-editor_editLayoutVersion`),
so changes made later with "Configure the view" survive restarts. Bump the version to re-apply it.

If this plugin is removed, change `title` and `seoTitle` back to `"type": "string"` in the Blog schema
first; Strapi won't start with an unknown custom field.
