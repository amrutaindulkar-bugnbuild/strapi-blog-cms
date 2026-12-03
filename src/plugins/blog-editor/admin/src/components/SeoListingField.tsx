import * as React from 'react';
import { Box, Divider, Field, Flex, IconButton, TextInput, Textarea, Typography, lightTheme } from '@strapi/design-system';
import { Pencil } from '@strapi/icons';
import { useField } from '@strapi/strapi/admin';
import { useTheme } from 'styled-components';

// Shared with the Article editor (imported read-only, not modified).
import { SEO_DESCRIPTION_MAX, SEO_TITLE_MAX } from '../../../../shopify-editor/admin/src/constants';
import { toHandle, truncate } from '../../../../shopify-editor/admin/src/utils/text';

import { SITE_NAME, SITE_URL } from '../constants';
import { CardHeading, ShopifyCard, asString } from './ShopifyCard';
import type { CustomFieldInputProps } from './TitleField';

const HANDLE_PREFIX = `${SITE_URL}/blogs/`;
const SITE_HOST = SITE_URL.replace(/^https?:\/\//, '');

/** Same wording as the Article editor's counters. */
const Counter = ({ length, max }: { length: number; max: number }) => (
  <Typography variant="pi" textColor={length > max ? 'danger600' : 'neutral600'}>
    {length} of {max} characters used
  </Typography>
);

/** Google-blue in light mode (same as the Article preview), the theme's link blue in dark mode. */
const usePreviewTitleColor = () => {
  const theme = useTheme() as typeof lightTheme | undefined;
  const isLight = !theme?.colors || theme.colors.neutral0 === lightTheme.colors.neutral0;
  return isLight ? '#1a0dab' : theme.colors.primary600;
};

/**
 * Custom field for Blog `seoTitle`. Renders the whole "Search engine listing" section:
 * a Google-style preview, and behind the pencil the inputs for seoTitle, seoDescription and handle.
 * seoDescription and handle are read/written through the content-manager form (useField), so the
 * normal Save validates and stores them; the preview updates while typing.
 */
export const SeoListingField = React.forwardRef<HTMLInputElement, CustomFieldInputProps>(
  ({ name, value, onChange, error, disabled }, ref) => {
    const title = useField('title');
    const seoDescription = useField('seoDescription');
    const handle = useField('handle');
    const titleColor = usePreviewTitleColor();

    const titleValue = asString(title.value).trim();
    const seoTitleValue = asString(value);
    const descriptionValue = asString(seoDescription.value);
    const handleValue = asString(handle.value);

    const [isEditing, setIsEditing] = React.useState(false);
    // Validation errors (e.g. required/unique handle) must be visible: open the inputs.
    const hasError = Boolean(error || seoDescription.error || handle.error);
    React.useEffect(() => {
      if (hasError) setIsEditing(true);
    }, [hasError]);

    // New blog only: like Shopify, the handle follows the title until it is edited by hand.
    const isNew = !asString(handle.initialValue);
    const handleTouched = React.useRef(false);
    const { onChange: setHandle } = handle;
    React.useEffect(() => {
      if (!isNew || handleTouched.current || disabled) return;
      const next = toHandle(titleValue);
      if (next !== handleValue) setHandle('handle', next);
    }, [isNew, titleValue, handleValue, setHandle, disabled]);

    const previewTitle = seoTitleValue.trim() || titleValue;
    const previewHandle = handleValue || toHandle(titleValue);

    return (
      <Flex direction="column" alignItems="stretch" gap={2}>
        <CardHeading
          action={
            <IconButton
              label={isEditing ? 'Close search engine listing editor' : 'Edit search engine listing'}
              variant="ghost"
              onClick={() => setIsEditing((open) => !open)}
            >
              <Pencil />
            </IconButton>
          }
        >
          Search engine listing
        </CardHeading>

        <ShopifyCard>
          {previewTitle ? (
            <Flex direction="column" alignItems="stretch" gap={1} data-testid="blog-seo-preview">
              <Typography variant="omega" textColor="neutral800">
                {SITE_NAME}
              </Typography>
              <Typography variant="pi" textColor="neutral600" style={{ wordBreak: 'break-all' }}>
                {[`https://${SITE_HOST}`, 'blogs', previewHandle || '…'].join(' › ')}
              </Typography>
              <Typography variant="beta" fontWeight="regular" style={{ color: titleColor, lineHeight: 1.3 }}>
                {truncate(previewTitle, SEO_TITLE_MAX)}
              </Typography>
              {descriptionValue.trim() ? (
                <Typography
                  variant="omega"
                  textColor="neutral600"
                  style={{
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {descriptionValue}
                </Typography>
              ) : null}
            </Flex>
          ) : (
            <Typography variant="omega" textColor="neutral600">
              Add a title to see how this blog might appear in a search engine listing.
            </Typography>
          )}

          {isEditing ? (
            <Flex direction="column" alignItems="stretch" gap={4} paddingTop={2}>
              <Divider />
              <Field.Root name={name} error={error}>
                <Field.Label>Page title</Field.Label>
                <TextInput
                  ref={ref}
                  value={seoTitleValue}
                  placeholder={titleValue}
                  disabled={disabled}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange(name, e.target.value)}
                />
                <Counter length={seoTitleValue.length} max={SEO_TITLE_MAX} />
                <Field.Error />
              </Field.Root>

              <Field.Root name="seoDescription" error={seoDescription.error}>
                <Field.Label>Meta description</Field.Label>
                <Textarea
                  value={descriptionValue}
                  placeholder={titleValue}
                  disabled={disabled}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                    seoDescription.onChange('seoDescription', e.target.value)
                  }
                />
                <Counter length={descriptionValue.length} max={SEO_DESCRIPTION_MAX} />
                <Field.Error />
              </Field.Root>

              <Field.Root name="handle" error={handle.error} required>
                <Field.Label>URL handle</Field.Label>
                <TextInput
                  value={handleValue}
                  placeholder={toHandle(titleValue) || titleValue}
                  disabled={disabled}
                  startAction={
                    <Typography variant="pi" textColor="neutral600" style={{ whiteSpace: 'nowrap' }}>
                      {HANDLE_PREFIX}
                    </Typography>
                  }
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    handleTouched.current = true;
                    handle.onChange('handle', e.target.value);
                  }}
                  onBlur={() => {
                    const normalised = toHandle(handleValue);
                    if (handleValue && normalised !== handleValue) handle.onChange('handle', normalised);
                  }}
                />
                <Field.Error />
              </Field.Root>
            </Flex>
          ) : null}
        </ShopifyCard>
      </Flex>
    );
  }
);

SeoListingField.displayName = 'BlogSeoListingField';
