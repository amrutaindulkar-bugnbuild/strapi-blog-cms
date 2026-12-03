import * as React from 'react';
import { Box, Divider, Field, Flex, IconButton, TextInput, Textarea, Typography } from '@strapi/design-system';
import { Pencil } from '@strapi/icons';
import { unstable_useContentManagerContext as useContentManagerContext, useField, useForm } from '@strapi/strapi/admin';

import { SEO_DESCRIPTION_MAX, SEO_TITLE_MAX } from '../constants';
import { useEditorOptions } from '../hooks/useEditorOptions';
import { useBlogRelation } from '../hooks/useRelations';
import { htmlToText, toHandle, truncate } from '../utils/text';

const asString = (value: unknown) => (typeof value === 'string' ? value : '');

const Counter = ({ length, max }: { length: number; max: number }) => (
  <Typography variant="pi" textColor={length > max ? 'danger600' : 'neutral600'}>
    {length} of {max} characters used
  </Typography>
);

/**
 * "Search engine listing" card (Shopify style).
 * Preview: site name, <site>/blogs/<blog handle>/<handle>, title (seoTitle || title),
 * description (seoDescription || excerpt as plain text). The pencil opens the inputs for
 * seoTitle, seoDescription and handle. Everything reads the live form state, so the preview
 * updates while typing in any of those fields.
 */
export const SeoListingCard = () => {
  // unstable_useContentManagerContext: only used for the document id (needed to read the saved blog).
  const { id } = useContentManagerContext();
  const documentId = id && id !== 'create' ? id : undefined;

  const disabled = useForm('SeoListingCard', (state) => state.disabled);
  const options = useEditorOptions();
  const { currentDocumentId: blogDocumentId } = useBlogRelation(documentId);

  const title = useField('title');
  const excerpt = useField('excerpt');
  const seoTitle = useField('seoTitle');
  const seoDescription = useField('seoDescription');
  const handle = useField('handle');

  const [isEditing, setIsEditing] = React.useState(false);
  const hasError = Boolean(seoTitle.error || seoDescription.error || handle.error);
  // Required "handle" errors must be visible, so open the inputs when validation fails.
  React.useEffect(() => {
    if (hasError) setIsEditing(true);
  }, [hasError]);

  const blogHandle = options?.blogs.find((blog) => blog.documentId === blogDocumentId)?.handle ?? '';
  const siteUrl = options?.siteUrl ?? '';
  const handleValue = asString(handle.value);

  const previewTitle = asString(seoTitle.value).trim() || asString(title.value).trim();
  const previewDescription = truncate(
    asString(seoDescription.value).trim() || htmlToText(excerpt.value),
    SEO_DESCRIPTION_MAX
  );
  const urlPrefix = `${siteUrl}/blogs/${blogHandle ? `${blogHandle}/` : ''}`;
  const breadcrumb = [siteUrl || '…', 'blogs', blogHandle || '…', handleValue || '…'].join(' › ');

  return (
    <Flex direction="column" alignItems="stretch" gap={2}>
      <Flex justifyContent="space-between" alignItems="center">
        <Typography variant="delta" tag="h3">
          Search engine listing
        </Typography>
        <IconButton
          label={isEditing ? 'Close search engine listing editor' : 'Edit search engine listing'}
          variant="ghost"
          onClick={() => setIsEditing((open) => !open)}
        >
          <Pencil />
        </IconButton>
      </Flex>

      <Box hasRadius borderColor="neutral200" background="neutral0" padding={5}>
        <Flex direction="column" alignItems="stretch" gap={1} data-testid="seo-preview">
          {previewTitle || previewDescription ? (
            <>
              <Typography variant="omega" textColor="neutral800">
                {options?.siteName ?? ''}
              </Typography>
              <Typography variant="pi" textColor="neutral600" style={{ wordBreak: 'break-all' }}>
                {breadcrumb}
              </Typography>
              <Typography
                variant="beta"
                fontWeight="regular"
                style={{ color: '#1a0dab', lineHeight: 1.3 }}
                data-testid="seo-preview-title"
              >
                {truncate(previewTitle, SEO_TITLE_MAX)}
              </Typography>
              <Typography variant="omega" textColor="neutral600" data-testid="seo-preview-description">
                {previewDescription}
              </Typography>
            </>
          ) : (
            <Typography variant="omega" textColor="neutral600">
              Add a title and description to see how this blog post might appear in a search engine listing.
            </Typography>
          )}
        </Flex>

        {isEditing ? (
          <Flex direction="column" alignItems="stretch" gap={4} paddingTop={5}>
            <Divider />
            <Field.Root name="seoTitle" error={seoTitle.error}>
              <Field.Label>Page title</Field.Label>
              <TextInput
                value={asString(seoTitle.value)}
                placeholder={asString(title.value)}
                disabled={disabled}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => seoTitle.onChange('seoTitle', e.target.value)}
              />
              <Counter length={asString(seoTitle.value).length} max={SEO_TITLE_MAX} />
              <Field.Error />
            </Field.Root>

            <Field.Root name="seoDescription" error={seoDescription.error}>
              <Field.Label>Meta description</Field.Label>
              <Textarea
                value={asString(seoDescription.value)}
                placeholder={truncate(htmlToText(excerpt.value), SEO_DESCRIPTION_MAX)}
                disabled={disabled}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                  seoDescription.onChange('seoDescription', e.target.value)
                }
              />
              <Counter length={asString(seoDescription.value).length} max={SEO_DESCRIPTION_MAX} />
              <Field.Error />
            </Field.Root>

            <Field.Root name="handle" error={handle.error} required hint={`${urlPrefix}${handleValue}`}>
              <Field.Label>URL handle</Field.Label>
              <TextInput
                value={handleValue}
                disabled={disabled}
                startAction={
                  <Typography variant="pi" textColor="neutral600" style={{ whiteSpace: 'nowrap' }}>
                    /blogs/{blogHandle ? `${blogHandle}/` : ''}
                  </Typography>
                }
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => handle.onChange('handle', e.target.value)}
                onBlur={() => {
                  // Normalise like Shopify does, only when the value actually needs it.
                  const normalised = toHandle(handleValue);
                  if (handleValue && normalised !== handleValue) handle.onChange('handle', normalised);
                }}
              />
              <Field.Hint />
              <Field.Error />
            </Field.Root>
          </Flex>
        ) : null}
      </Box>
    </Flex>
  );
};
