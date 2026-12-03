import * as React from 'react';
import { Link, Typography } from '@strapi/design-system';
import { ArrowRight } from '@strapi/icons';
import { useFetchClient } from '@strapi/strapi/admin';
import type { PanelComponent } from '@strapi/content-manager/strapi-admin';
import { Link as RouterLink } from 'react-router-dom';

import { ARTICLE_UID, BLOG_UID } from '../constants';

const LIST_PATH = `/content-manager/collection-types/${ARTICLE_UID}`;

/** Filter used by both the count request and the list link (exact match on the blog). */
const blogFilter = (documentId: string) => ({ $and: [{ blog: { documentId: { $eq: documentId } } }] });

const toQueryString = (documentId: string) =>
  `page=1&pageSize=10&filters[$and][0][blog][documentId][$eq]=${encodeURIComponent(documentId)}`;

const ArticlesLink = ({ documentId }: { documentId: string }) => {
  const { get } = useFetchClient();
  const [count, setCount] = React.useState<number | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    // Same admin endpoint (and permissions) as the Blog post list view.
    get<{ pagination?: { total?: number } }>(LIST_PATH, {
      params: { page: 1, pageSize: 1, filters: blogFilter(documentId) },
    })
      .then(({ data }) => {
        if (!cancelled) setCount(data.pagination?.total ?? 0);
      })
      .catch(() => {
        if (!cancelled) setCount(null);
      });
    return () => {
      cancelled = true;
    };
  }, [get, documentId]);

  return (
    <Link tag={RouterLink} to={`${LIST_PATH}?${toQueryString(documentId)}`} endIcon={<ArrowRight />}>
      View articles{count === null ? '' : ` (${count})`}
    </Link>
  );
};

/**
 * Replaces the hidden `articles` relation input: a link to the Blog post list filtered by this blog.
 * The relation itself stays in the schema and in the API.
 */
export const ArticlesLinkPanel: PanelComponent = ({ model, documentId }) => {
  if (model !== BLOG_UID) return null;
  return {
    title: 'Articles',
    content:
      documentId && documentId !== 'create' ? (
        <ArticlesLink documentId={documentId} />
      ) : (
        <Typography variant="pi" textColor="neutral600">
          Save the blog to add articles to it.
        </Typography>
      ),
  };
};
