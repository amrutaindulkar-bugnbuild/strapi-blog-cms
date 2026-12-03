import * as React from 'react';
import { Box, Flex, Loader, Typography } from '@strapi/design-system';
import { useStrapiApp } from '@strapi/strapi/admin';

import { CKEDITOR_FIELD_UID, EXCERPT_PRESET } from '../constants';
import { SeoListingCard } from './SeoListingCard';

export const EXCERPT_HELP = 'Add a summary of the post to appear on your home page or blog.';

/** Props the content-manager passes to a custom field input. */
export interface CustomFieldInputProps {
  name: string;
  label: string;
  hint?: React.ReactNode;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  labelAction?: React.ReactNode;
  error?: string;
  type?: string;
  attribute: { options?: Record<string, unknown>; [key: string]: unknown };
}

type EditorInput = React.ComponentType<CustomFieldInputProps & { ref?: React.Ref<unknown> }>;

/**
 * Loads the CKEditor input registered by @_sh/strapi-plugin-ckeditor from the admin's custom-field
 * registry, so the excerpt uses exactly the same editor (and the single `ckeditor5` copy) as Content.
 */
const useCkeditorInput = () => {
  const customFields = useStrapiApp('ExcerptField', (state) => state.customFields);
  const [Input, setInput] = React.useState<EditorInput | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    const field = customFields.get(CKEDITOR_FIELD_UID);
    if (!field) {
      console.error(`[shopify-editor] Custom field ${CKEDITOR_FIELD_UID} is not registered`);
      return;
    }
    field.components.Input().then((mod) => {
      if (!cancelled && mod.default) setInput(() => mod.default as unknown as EditorInput);
    });
    return () => {
      cancelled = true;
    };
  }, [customFields]);

  return Input;
};

/**
 * Custom field used by the `excerpt` attribute (stored as `text`, unchanged column).
 * Renders: label, helper text, CKEditor (preset "shopifyExcerpt"), then the
 * "Search engine listing" card, so the main column reads Title / Content / Excerpt / SEO.
 */
export const ExcerptField = React.forwardRef<unknown, CustomFieldInputProps>((props, ref) => {
  const Editor = useCkeditorInput();
  const { attribute, label } = props;

  const editorAttribute = React.useMemo(
    () => ({
      ...attribute,
      options: { ...attribute.options, preset: attribute.options?.preset ?? EXCERPT_PRESET },
    }),
    [attribute]
  );

  return (
    <Flex direction="column" alignItems="stretch" gap={8}>
      <Flex direction="column" alignItems="stretch" gap={1}>
        <Typography variant="pi" fontWeight="bold" textColor="neutral800" tag="span">
          {label || 'Excerpt'}
        </Typography>
        <Typography variant="pi" textColor="neutral600" tag="p">
          {EXCERPT_HELP}
        </Typography>
        {Editor ? (
          <Editor {...props} ref={ref} label="" attribute={editorAttribute} />
        ) : (
          <Box padding={6}>
            <Loader small>Loading editor…</Loader>
          </Box>
        )}
      </Flex>
      <SeoListingCard />
    </Flex>
  );
});

ExcerptField.displayName = 'ExcerptField';
