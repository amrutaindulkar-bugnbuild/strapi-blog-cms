import * as React from 'react';
import { Field, SingleSelect, SingleSelectOption } from '@strapi/design-system';
import { useField, useForm } from '@strapi/strapi/admin';
import type { PanelComponent } from '@strapi/content-manager/strapi-admin';

import { ARTICLE_UID } from '../constants';
import { useEditorOptions } from '../hooks/useEditorOptions';

/** The select can't hold an empty string, so "Default blog post" uses this sentinel (stored as null). */
const DEFAULT_VALUE = '__default__';

const ThemeTemplateContent = () => {
  const options = useEditorOptions();
  const field = useField<string | null>('themeTemplate');
  const disabled = useForm('ThemeTemplatePanel', (state) => state.disabled);

  const current = typeof field.value === 'string' && field.value !== '' ? field.value : null;
  const templates = React.useMemo(() => {
    const all = new Set(options?.themeTemplates ?? []);
    if (current) all.add(current);
    return [...all].sort();
  }, [options, current]);

  return (
    <Field.Root name="themeTemplate" error={field.error} width="100%">
      <Field.Label>Theme template</Field.Label>
      <SingleSelect
        value={current ?? DEFAULT_VALUE}
        disabled={disabled}
        onChange={(value: string | number) => {
          if (value === DEFAULT_VALUE) {
            // Keep "no value" as it was loaded (null/absent) so this doesn't mark the form as modified.
            const initial = field.initialValue;
            const initialIsEmpty = initial === undefined || initial === null || initial === '';
            field.onChange('themeTemplate', initialIsEmpty ? initial : null);
          } else {
            field.onChange('themeTemplate', String(value));
          }
        }}
      >
        <SingleSelectOption value={DEFAULT_VALUE}>Default blog post</SingleSelectOption>
        {templates.map((template) => (
          <SingleSelectOption key={template} value={template}>
            {template}
          </SingleSelectOption>
        ))}
      </SingleSelect>
      <Field.Error />
    </Field.Root>
  );
};

export const ThemeTemplatePanel: PanelComponent = ({ model }) => {
  if (model !== ARTICLE_UID) return null;
  return { title: 'Theme template', content: <ThemeTemplateContent /> };
};
