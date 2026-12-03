import * as React from 'react';
import { useFetchClient, useField, useForm, useQueryParams } from '@strapi/strapi/admin';

import { ARTICLE_UID } from '../constants';
import {
  toConnectEntry,
  toDisconnectEntry,
  type RelationFieldValue,
  type RelationTarget,
  type RelationsResponse,
} from '../utils/relations';

/** The CM loads relation labels in pages of 10 (its own relation input does the same). */
const PAGE_SIZE = 10;

/** "draft" or "published", following the tab selected in the edit view. */
export const useStatusParam = (): 'draft' | 'published' => {
  const [{ query }] = useQueryParams<{ status?: string }>();
  return query.status === 'published' ? 'published' : 'draft';
};

/**
 * Saved relations of `field` for the document being edited, via the content-manager relations API
 * (same endpoint and permissions as Strapi's own relation input). Refetched whenever the form is
 * re-initialised, i.e. after Save / Publish / Unpublish.
 */
export const useSavedRelations = <T extends RelationTarget>(field: string, documentId: string | undefined) => {
  const { get } = useFetchClient();
  const status = useStatusParam();
  const refreshKey = useForm('useSavedRelations', (state) => state.initialValues);
  const [state, setState] = React.useState<{ data: T[]; isLoading: boolean }>({ data: [], isLoading: true });

  React.useEffect(() => {
    if (!documentId || documentId === 'create') {
      setState({ data: [], isLoading: false });
      return;
    }
    let cancelled = false;
    (async () => {
      const all: T[] = [];
      for (let page = 1; page < 100; page += 1) {
        const { data } = await get<RelationsResponse<T>>(
          `/content-manager/relations/${ARTICLE_UID}/${documentId}/${field}`,
          { params: { page, pageSize: PAGE_SIZE, status } }
        );
        all.push(...(data.results ?? []));
        const total = data.pagination?.total ?? 0;
        if (!data.pagination || page * PAGE_SIZE >= total) break;
      }
      // The API lists the most recently added relation first; show them in the order they were added.
      if (!cancelled) setState({ data: all.reverse(), isLoading: false });
    })().catch((error) => {
      console.error(`Could not load the "${field}" relation`, error);
      if (!cancelled) setState((prev) => ({ ...prev, isLoading: false }));
    });
    return () => {
      cancelled = true;
    };
  }, [get, documentId, field, status, refreshKey]);

  return state;
};

/* -------------------------------------------------------------------------------------------------
 * Blog (manyToOne)
 * -----------------------------------------------------------------------------------------------*/

export const useBlogRelation = (documentId: string | undefined) => {
  const field = useField<RelationFieldValue>('blog');
  const saved = useSavedRelations<RelationTarget & { title?: string }>('blog', documentId);
  const savedBlog = saved.data[0] ?? null;

  const pending = field.value?.connect?.[0];
  const disconnectedIds = (field.value?.disconnect ?? []).map((entry) => entry.id);
  const currentDocumentId: string | null = pending
    ? pending.apiData.documentId
    : savedBlog && !disconnectedIds.includes(savedBlog.id)
      ? savedBlog.documentId
      : null;

  const { onChange } = field;
  const setBlog = React.useCallback(
    (blog: RelationTarget | null, label = '') => {
      const keepsSaved = !!savedBlog && !!blog && blog.id === savedBlog.id;
      onChange('blog', {
        connect: blog && !keepsSaved ? [toConnectEntry(blog, label)] : [],
        disconnect: savedBlog && !keepsSaved ? [toDisconnectEntry(savedBlog)] : [],
      } satisfies RelationFieldValue);
    },
    [onChange, savedBlog]
  );

  return { currentDocumentId, isLoading: saved.isLoading, setBlog, error: field.error };
};

/* -------------------------------------------------------------------------------------------------
 * Tags (manyToMany)
 * -----------------------------------------------------------------------------------------------*/

export interface TagChip {
  id: number;
  documentId: string;
  label: string;
}

export const useTagsRelation = (documentId: string | undefined) => {
  const field = useField<RelationFieldValue>('tags');
  const saved = useSavedRelations<RelationTarget & { name?: string }>('tags', documentId);

  const connect = React.useMemo(() => field.value?.connect ?? [], [field.value]);
  const disconnect = React.useMemo(() => field.value?.disconnect ?? [], [field.value]);

  const tags: TagChip[] = React.useMemo(() => {
    const removed = new Set(disconnect.map((entry) => entry.id));
    const kept = saved.data
      .filter((tag) => !removed.has(tag.id))
      .map((tag) => ({ id: tag.id, documentId: tag.documentId, label: tag.name ?? tag.documentId }));
    const keptIds = new Set(kept.map((tag) => tag.id));
    const added = connect
      .filter((entry) => !keptIds.has(entry.id))
      .map((entry) => ({ id: entry.id, documentId: entry.apiData.documentId, label: entry.label ?? '' }));
    return [...kept, ...added];
  }, [saved.data, connect, disconnect]);

  const { onChange } = field;

  const addTag = React.useCallback(
    (tag: RelationTarget, label: string) => {
      if (tags.some((chip) => chip.id === tag.id)) return;
      if (disconnect.some((entry) => entry.id === tag.id)) {
        // Re-adding a saved tag that was removed in this session: just cancel the removal.
        onChange('tags', { connect, disconnect: disconnect.filter((entry) => entry.id !== tag.id) });
      } else {
        onChange('tags', { connect: [...connect, toConnectEntry(tag, label)], disconnect });
      }
    },
    [tags, connect, disconnect, onChange]
  );

  const removeTag = React.useCallback(
    (id: number) => {
      if (connect.some((entry) => entry.id === id)) {
        onChange('tags', { connect: connect.filter((entry) => entry.id !== id), disconnect });
        return;
      }
      const savedTag = saved.data.find((tag) => tag.id === id);
      if (savedTag) onChange('tags', { connect, disconnect: [...disconnect, toDisconnectEntry(savedTag)] });
    },
    [connect, disconnect, onChange, saved.data]
  );

  return {
    tags,
    addTag,
    removeTag,
    isLoading: saved.isLoading,
    connectIds: connect.map((entry) => entry.id),
    disconnectIds: disconnect.map((entry) => entry.id),
  };
};
