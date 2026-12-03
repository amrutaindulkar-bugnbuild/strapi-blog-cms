import type { StrapiApp } from '@strapi/strapi/admin';
import type { PanelComponent } from '@strapi/content-manager/strapi-admin';
import type { ComponentType } from 'react';

import { PLUGIN_ID } from './constants';
import { ImagePanel } from './panels/ImagePanel';
import { OrganizationPanel } from './panels/OrganizationPanel';
import { ThemeTemplatePanel } from './panels/ThemeTemplatePanel';
import { VisibilityPanel } from './panels/VisibilityPanel';

interface ContentManagerApis {
  addEditViewSidePanel: (panels: PanelComponent[]) => void;
}

export default {
  register(app: StrapiApp) {
    app.registerPlugin({ id: PLUGIN_ID, name: 'Shopify editor' });

    // Used by the `excerpt` attribute (type "text"): CKEditor + helper text + search engine listing card.
    app.customFields.register({
      name: 'excerpt',
      pluginId: PLUGIN_ID,
      type: 'text',
      intlLabel: { id: `${PLUGIN_ID}.excerpt.label`, defaultMessage: 'Excerpt (Shopify)' },
      intlDescription: {
        id: `${PLUGIN_ID}.excerpt.description`,
        defaultMessage: 'Rich excerpt with a search engine listing preview',
      },
      components: {
        Input: async () =>
          import('./components/ExcerptField').then((mod) => ({ default: mod.ExcerptField as unknown as ComponentType })),
      },
    });
  },

  bootstrap(app: StrapiApp) {
    // Public content-manager API. Panels are appended after Strapi's own "Entry" (Publish/Save) panel
    // and return null for every content type other than api::article.article.
    const contentManager = app.getPlugin('content-manager');
    (contentManager.apis as unknown as ContentManagerApis).addEditViewSidePanel([
      VisibilityPanel,
      ImagePanel,
      OrganizationPanel,
      ThemeTemplatePanel,
    ]);
  },
};
