import * as React from 'react';
import {
  Combobox,
  ComboboxOption,
  Field,
  Flex,
  SingleSelect,
  SingleSelectOption,
  Tag,
  TextInput,
} from '@strapi/design-system';
import { Cross } from '@strapi/icons';
import { useFetchClient, useField, useForm, useNotification } from '@strapi/strapi/admin';
import type { PanelComponent, PanelComponentProps } from '@strapi/content-manager/strapi-admin';

import { ARTICLE_UID, TAG_UID } from '../constants';
import { useEditorOptions } from '../hooks/useEditorOptions';
import { useBlogRelation, useTagsRelation } from '../hooks/useRelations';
import type { RelationTarget, RelationsResponse } from '../utils/relations';
import { toHandle } from '../utils/text';

type TagTarget = RelationTarget & { name?: string };

/* -------------------------------------------------------------------------------------------------
 * Author (string)
 * -----------------------------------------------------------------------------------------------*/

const AuthorInput = ({ disabled }: { disabled: boolean }) => {
  const author = useField<string | null>('author');
  return (
    <Field.Root name="author" error={author.error}>
      <Field.Label>Author</Field.Label>
      <TextInput
        value={typeof author.value === 'string' ? author.value : ''}
        disabled={disabled}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => author.onChange('author', e.target.value)}
      />
      <Field.Error />
    </Field.Root>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Blog (manyToOne api::blog.blog)
 * -----------------------------------------------------------------------------------------------*/

const BlogSelect = ({ documentId, disabled }: { documentId?: string; disabled: boolean }) => {
  const options = useEditorOptions();
  const { currentDocumentId, setBlog, isLoading, error } = useBlogRelation(documentId);
  const blogs = options?.blogs ?? [];

  return (
    <Field.Root name="blog" error={error}>
      <Field.Label>Blog</Field.Label>
      <SingleSelect
        value={currentDocumentId ?? ''}
        placeholder={isLoading || !options ? 'Loading…' : 'Select a blog'}
        disabled={disabled || isLoading || !options}
        onClear={() => setBlog(null)}
        onChange={(value: string | number) => {
          const blog = blogs.find((b) => b.documentId === String(value));
          if (blog) setBlog({ id: blog.id, documentId: blog.documentId }, blog.title);
        }}
      >
        {blogs.map((blog) => (
          <SingleSelectOption key={blog.documentId} value={blog.documentId}>
            {blog.title}
          </SingleSelectOption>
        ))}
      </SingleSelect>
      <Field.Error />
    </Field.Root>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Tags (manyToMany api::tag.tag), chips + search + create
 * -----------------------------------------------------------------------------------------------*/

const TagsInput = ({ documentId, disabled }: { documentId?: string; disabled: boolean }) => {
  const { get, post } = useFetchClient();
  const { toggleNotification } = useNotification();
  const { tags, addTag, removeTag, connectIds, disconnectIds, isLoading } = useTagsRelation(documentId);

  const [text, setText] = React.useState('');
  const [query, setQuery] = React.useState('');
  const [results, setResults] = React.useState<TagTarget[]>([]);
  const [isSearching, setIsSearching] = React.useState(false);
  const [isCreating, setIsCreating] = React.useState(false);

  // Debounce the search text.
  React.useEffect(() => {
    const timeout = setTimeout(() => setQuery(text.trim()), 250);
    return () => clearTimeout(timeout);
  }, [text]);

  const connectKey = connectIds.join(',');
  const disconnectKey = disconnectIds.join(',');

  // Same endpoint as Strapi's relation input: tags not yet related to this post.
  React.useEffect(() => {
    let cancelled = false;
    setIsSearching(true);
    get<RelationsResponse<TagTarget>>(`/content-manager/relations/${ARTICLE_UID}/tags`, {
      params: {
        _q: query || undefined,
        page: 1,
        pageSize: 10,
        ...(documentId ? { id: documentId } : {}),
        idsToOmit: connectKey ? connectKey.split(',') : undefined,
        idsToInclude: disconnectKey ? disconnectKey.split(',') : undefined,
      },
    })
      .then(({ data }) => {
        if (!cancelled) setResults(data.results ?? []);
      })
      .catch((err) => console.error('Could not search tags', err))
      .finally(() => {
        if (!cancelled) setIsSearching(false);
      });
    return () => {
      cancelled = true;
    };
  }, [get, query, documentId, connectKey, disconnectKey]);

  const selectedIds = new Set(tags.map((tag) => tag.id));
  const visibleResults = results.filter((tag) => !selectedIds.has(tag.id));

  const reset = () => {
    setText('');
    setQuery('');
  };

  const selectTag = (documentIdOfTag: string) => {
    const tag = results.find((t) => t.documentId === documentIdOfTag);
    if (tag) addTag(tag, tag.name ?? tag.documentId);
    reset();
  };

  const createTag = async (rawName?: string) => {
    const name = (rawName ?? text).trim();
    if (!name) return;
    const existing = [...results, ...tags.map((t) => ({ ...t, name: t.label }))].find(
      (t) => (t.name ?? '').toLowerCase() === name.toLowerCase()
    );
    if (existing) {
      if (!selectedIds.has(existing.id)) addTag(existing, existing.name ?? name);
      reset();
      return;
    }
    setIsCreating(true);
    try {
      const { data } = await post<{ data: TagTarget }>(`/content-manager/collection-types/${TAG_UID}`, {
        name,
        slug: toHandle(name) || `tag-${Date.now()}`,
      });
      addTag(data.data, data.data.name ?? name);
      toggleNotification({ type: 'success', message: `Tag "${name}" created` });
      reset();
    } catch (err) {
      console.error(err);
      toggleNotification({
        type: 'danger',
        message: `Could not create the tag "${name}" (it may already exist with a similar slug).`,
      });
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Field.Root name="tags">
      <Field.Label>Tags</Field.Label>
      <Combobox
        aria-label="Search or create tags"
        placeholder={isLoading ? 'Loading…' : 'Find or create tags'}
        disabled={disabled || isCreating}
        loading={isSearching}
        autocomplete={{ type: 'list', filter: 'contains' }}
        textValue={text}
        onTextValueChange={setText}
        value={null as unknown as string}
        onChange={(value?: string) => {
          if (value) selectTag(value);
        }}
        creatable
        createMessage={(value) => `Add "${value}"`}
        onCreateOption={(value) => void createTag(value)}
        noOptionsMessage={() => 'No matching tags'}
      >
        {visibleResults.map((tag) => (
          <ComboboxOption key={tag.documentId} value={tag.documentId}>
            {tag.name ?? tag.documentId}
          </ComboboxOption>
        ))}
      </Combobox>
      {tags.length > 0 ? (
        <Flex gap={2} wrap="wrap" paddingTop={2} data-testid="tag-chips">
          {tags.map((tag) => (
            <Tag
              key={tag.id}
              icon={<Cross aria-hidden />}
              label={`Remove tag ${tag.label}`}
              disabled={disabled}
              onClick={() => removeTag(tag.id)}
            >
              {tag.label}
            </Tag>
          ))}
        </Flex>
      ) : null}
    </Field.Root>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Panel
 * -----------------------------------------------------------------------------------------------*/

const OrganizationContent = ({ documentId }: PanelComponentProps) => {
  const disabled = useForm('OrganizationPanel', (state) => state.disabled);
  return (
    <Flex direction="column" alignItems="stretch" gap={4} width="100%">
      <AuthorInput disabled={disabled} />
      <BlogSelect documentId={documentId} disabled={disabled} />
      <TagsInput documentId={documentId} disabled={disabled} />
    </Flex>
  );
};

export const OrganizationPanel: PanelComponent = (props) => {
  if (props.model !== ARTICLE_UID) return null;
  return { title: 'Organization', content: <OrganizationContent {...props} /> };
};
