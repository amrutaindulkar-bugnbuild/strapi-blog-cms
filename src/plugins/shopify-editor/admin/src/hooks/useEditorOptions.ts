import * as React from 'react';
import { useFetchClient } from '@strapi/strapi/admin';

import { PLUGIN_ID } from '../constants';

export interface BlogOption {
  id: number;
  documentId: string;
  title: string;
  handle: string;
}

export interface EditorOptions {
  siteName: string;
  siteUrl: string;
  blogs: BlogOption[];
  themeTemplates: string[];
}

const CACHE_TTL_MS = 60_000;
let cache: { at: number; promise: Promise<EditorOptions> } | null = null;

/**
 * Site name/url, blogs (with handles) and theme templates, from GET /shopify-editor/options.
 * Shared by the search listing card and the sidebar panels, cached for a minute.
 */
export const useEditorOptions = (): EditorOptions | null => {
  const { get } = useFetchClient();
  const [options, setOptions] = React.useState<EditorOptions | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    if (!cache || Date.now() - cache.at > CACHE_TTL_MS) {
      const promise = get<EditorOptions>(`/${PLUGIN_ID}/options`).then((res) => res.data);
      cache = { at: Date.now(), promise };
      promise.catch(() => {
        cache = null;
      });
    }
    cache.promise
      .then((data) => {
        if (!cancelled) setOptions(data);
      })
      .catch((error) => {
        console.error(`[${PLUGIN_ID}] Could not load editor options`, error);
      });
    return () => {
      cancelled = true;
    };
  }, [get]);

  return options;
};

