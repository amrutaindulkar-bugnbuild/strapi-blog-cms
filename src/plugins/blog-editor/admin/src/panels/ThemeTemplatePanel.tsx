import * as React from 'react';
import { Field, Flex, IconButton, SingleSelect, SingleSelectOption } from '@strapi/design-system';
import { Eye } from '@strapi/icons';
import { useField, useForm } from '@strapi/strapi/admin';
import type { PanelComponent } from '@strapi/content-manager/strapi-admin';

import { BLOG_TEMPLATES } from '../../../../../admin/config/blog-templates';
import { BLOG_UID, SITE_URL } from '../constants';

/** The select can't hold null, so "Default blog" uses this sentinel (stored as null). */
const DEFAULT_VALUE = '__default__';

const isFilled = (value: unknown): value is string => typeof value === 'string' && value !== '';

const ThemeTemplateContent = () => {
  const field = useField<string | null>('templateSuffix');
  const handle = useField<string>('handle');
  const disabled = useForm('BlogThemeTemplatePanel', (state) => state.disabled);

  const current = isFilled(field.value) ? field.value : null;
  const templates = React.useMemo(() => {
    const all = new Set(BLOG_TEMPLATES.filter(isFilled));
    if (current) all.add(current);
    return [...all].sort();
  }, [current]);

  // The storefront only knows the saved handle.
  const savedHandle = isFilled(handle.initialValue) ? handle.initialValue : null;

  return (
    <Flex gap={2} alignItems="flex-end" width="100%">
      <Field.Root name="templateSuffix" error={field.error} style={{ flex: 1, minWidth: 0 }}>
        <SingleSelect
          aria-label="Theme template"
          value={current ?? DEFAULT_VALUE}
          disabled={disabled}
          onChange={(value: string | number) => {
            if (value === DEFAULT_VALUE) {
              // Keep "no value" as loaded (null/undefined) so this doesn't mark the form as modified.
              const initial = field.initialValue;
              field.onChange('templateSuffix', isFilled(initial) ? null : initial ?? null);
            } else {
              field.onChange('templateSuffix', String(value));
            }
          }}
        >
          <SingleSelectOption value={DEFAULT_VALUE}>Default blog</SingleSelectOption>
          {templates.map((template) => (
            <SingleSelectOption key={template} value={template}>
              {template}
            </SingleSelectOption>
          ))}
        </SingleSelect>
        <Field.Error />
      </Field.Root>
      <IconButton
        label={savedHandle ? 'View blog on the storefront' : 'Save the blog to view it on the storefront'}
        variant="tertiary"
        disabled={!savedHandle}
        onClick={() => {
          if (savedHandle) window.open(`${SITE_URL}/blogs/${encodeURIComponent(savedHandle)}`, '_blank', 'noopener');
        }}
      >
        <Eye />
      </IconButton>
    </Flex>
  );
};

/** Right sidebar: "Theme template" select for `templateSuffix` + eye button. Blog only. */
export const ThemeTemplatePanel: PanelComponent = ({ model }) => {
  if (model !== BLOG_UID) return null;
  return { title: 'Theme template', content: <ThemeTemplateContent /> };
};
