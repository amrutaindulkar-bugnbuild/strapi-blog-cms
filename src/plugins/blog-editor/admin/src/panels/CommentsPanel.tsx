import * as React from 'react';
import { Field, Radio } from '@strapi/design-system';
import { useField, useForm } from '@strapi/strapi/admin';
import type { PanelComponent } from '@strapi/content-manager/strapi-admin';

import { BLOG_UID, COMMENT_POLICIES, DEFAULT_COMMENT_POLICY } from '../constants';

const CommentsContent = () => {
  const field = useField<string | null>('commentPolicy');
  const disabled = useForm('BlogCommentsPanel', (state) => state.disabled);
  const isKnown = COMMENT_POLICIES.some((policy) => policy.value === field.value);
  const value = isKnown ? (field.value as string) : DEFAULT_COMMENT_POLICY;

  return (
    <Field.Root name="commentPolicy" error={field.error} width="100%">
      <Radio.Group
        aria-label="Comments"
        value={value}
        disabled={disabled}
        onValueChange={(next: string) => field.onChange('commentPolicy', next)}
      >
        {COMMENT_POLICIES.map((policy) => (
          <Radio.Item key={policy.value} value={policy.value}>
            {policy.label}
          </Radio.Item>
        ))}
      </Radio.Group>
      <Field.Error />
    </Field.Root>
  );
};

/** Right sidebar: "Comments" radio group for `commentPolicy`. Blog only. */
export const CommentsPanel: PanelComponent = ({ model }) => {
  if (model !== BLOG_UID) return null;
  return { title: 'Comments', content: <CommentsContent /> };
};
