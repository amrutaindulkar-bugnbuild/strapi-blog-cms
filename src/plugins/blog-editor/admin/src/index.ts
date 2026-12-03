import type { StrapiApp } from '@strapi/strapi/admin';
import type { PanelComponent } from '@strapi/content-manager/strapi-admin';
import type { ComponentType } from 'react';

import { PLUGIN_ID } from './constants';
import { ArticlesLinkPanel } from './panels/ArticlesLinkPanel';
import { CommentsPanel } from './panels/CommentsPanel';
import { ThemeTemplatePanel } from './panels/ThemeTemplatePanel';

interface ContentManagerApis {
  addEditViewSidePanel: (panels: PanelComponent[]) => void;
}

export default {
  register(app: StrapiApp) {
    app.registerPlugin({ id: PLUGIN_ID, name: 'Blog editor' });

    // Only api::blog.blog uses these two custom fields, so nothing else is affected.
    // The components are lazy-loaded: they are only downloaded when a Blog is opened.
    app.customFields.register([
      {
        name: 'blog-title',
        pluginId: PLUGIN_ID,
        type: 'string',
        intlLabel: { id: `${PLUGIN_ID}.blog-title.label`, defaultMessage: 'Title with counter (Blog)' },
        intlDescription: { id: `${PLUGIN_ID}.blog-title.description`, defaultMessage: 'Title card with a 255 counter' },
        components: {
          Input: async () =>
            import('./components/TitleField').then((mod) => ({ default: mod.TitleField as unknown as ComponentType })),
        },
      },
      {
        name: 'seo-listing',
        pluginId: PLUGIN_ID,
        type: 'string',
        intlLabel: { id: `${PLUGIN_ID}.seo-listing.label`, defaultMessage: 'Search engine listing (Blog)' },
        intlDescription: {
          id: `${PLUGIN_ID}.seo-listing.description`,
          defaultMessage: 'Edits seoTitle, seoDescription and handle with a search preview',
        },
        components: {
          Input: async () =>
            import('./components/SeoListingField').then((mod) => ({
              default: mod.SeoListingField as unknown as ComponentType,
            })),
        },
      },
    ]);
  },

  bootstrap(app: StrapiApp) {
    // Public content-manager API. Each panel returns null unless model === 'api::blog.blog'.
    const contentManager = app.getPlugin('content-manager');
    (contentManager.apis as unknown as ContentManagerApis).addEditViewSidePanel([
      CommentsPanel,
      ThemeTemplatePanel,
      ArticlesLinkPanel,
    ]);
  },
};
