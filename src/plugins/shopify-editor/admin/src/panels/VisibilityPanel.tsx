import * as React from 'react';
import { DateTimePicker, Field, Flex, IconButton, Loader, Radio, Typography } from '@strapi/design-system';
import { Pencil } from '@strapi/icons';
import {
  unstable_useDocumentActions as useDocumentActions,
  useField,
  useForm,
  useNotification,
} from '@strapi/strapi/admin';
import type { PanelComponent, PanelComponentProps } from '@strapi/content-manager/strapi-admin';

import { ARTICLE_UID } from '../constants';
import { transformFormData } from '../utils/relations';

type Visibility = 'visible' | 'hidden';

const formatDate = (value: unknown) => {
  if (typeof value !== 'string' && !(value instanceof Date)) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  try {
    // e.g. "December 1, 2026 at 11:58 PM EST" (dateStyle/timeStyle can't be combined with timeZoneName).
    return new Intl.DateTimeFormat(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      timeZoneName: 'short',
    }).format(date);
  } catch {
    return date.toISOString();
  }
};

/**
 * Visible = the document has a published version, Hidden = draft only.
 * Uses Strapi's own publish / unpublish actions (no extra field):
 * - Visible: validates like the Publish button, then publishes the current form values.
 * - Hidden: unpublishes and keeps the draft (like "Unpublish" > "Keep draft").
 */
const VisibilityContent = ({ documentId, document, collectionType, model }: PanelComponentProps) => {
  // unstable_useDocumentActions: Strapi's publish/unpublish (same requests + notifications as the built-in buttons).
  const { publish, unpublish } = useDocumentActions();
  const { toggleNotification } = useNotification();

  const formDisabled = useForm('VisibilityPanel', (state) => state.disabled);
  const isSubmitting = useForm('VisibilityPanel', (state) => state.isSubmitting);
  const validate = useForm('VisibilityPanel', (state) => state.validate);
  const getValues = useForm('VisibilityPanel', (state) => state.getValues);
  const resetForm = useForm('VisibilityPanel', (state) => state.resetForm);
  const setSubmitting = useForm('VisibilityPanel', (state) => state.setSubmitting);
  const publishedDate = useField<string | null>('publishedDate');

  const [pending, setPending] = React.useState<Visibility | null>(null);
  const [isEditingDate, setIsEditingDate] = React.useState(false);

  const isCreating = !documentId;
  const status = document?.status;
  const current: Visibility = status === 'published' || status === 'modified' ? 'visible' : 'hidden';
  const disabled = formDisabled || isCreating || isSubmitting || pending !== null;

  const handleChange = async (value: string) => {
    const next = value as Visibility;
    if (next === current || !documentId) return;
    setPending(next);
    setSubmitting(true);
    try {
      if (next === 'visible') {
        // Let pending field updates flush before reading values (same as Strapi's Publish action).
        await Promise.resolve();
        const { errors } = await validate(true, { status: 'published' });
        if (errors) {
          toggleNotification({
            type: 'danger',
            message: 'There are validation errors in your document. Please fix them before making it visible.',
          });
          return;
        }
        const res = await publish(
          { collectionType, model, documentId, params: {} },
          transformFormData(getValues()) as Parameters<typeof publish>[1]
        );
        if ('data' in res) resetForm(getValues());
      } else {
        await unpublish({ collectionType, model, documentId, params: {} }, false);
      }
    } finally {
      setSubmitting(false);
      setPending(null);
    }
  };

  const dateLabel = formatDate(publishedDate.value);

  return (
    <Flex direction="column" alignItems="stretch" gap={3} width="100%">
      <Radio.Group
        aria-label="Visibility"
        value={pending ?? current}
        onValueChange={handleChange}
        disabled={disabled}
      >
        <Flex direction="column" alignItems="stretch" gap={2}>
          <Radio.Item value="visible">Visible</Radio.Item>

          {(pending ?? current) === 'visible' ? (
            <Flex paddingLeft={6} gap={2} alignItems="flex-start" justifyContent="space-between">
              <Typography variant="pi" textColor="neutral600" data-testid="visibility-date">
                {dateLabel ? `As of ${dateLabel}` : 'No publish date set'}
              </Typography>
              <IconButton
                label="Edit publish date"
                variant="ghost"
                size="XS"
                disabled={formDisabled}
                onClick={() => setIsEditingDate((open) => !open)}
              >
                <Pencil />
              </IconButton>
            </Flex>
          ) : null}

          <Radio.Item value="hidden">Hidden</Radio.Item>
        </Flex>
      </Radio.Group>

      {isEditingDate ? (
        <Field.Root name="publishedDate" error={publishedDate.error} hint="Saved with the post (Save button).">
          <Field.Label>Publish date</Field.Label>
          <DateTimePicker
            value={publishedDate.value ? new Date(publishedDate.value) : null}
            disabled={formDisabled}
            clearLabel="Clear"
            onClear={() => publishedDate.onChange('publishedDate', null)}
            onChange={(date: Date | undefined) =>
              publishedDate.onChange('publishedDate', date ? date.toISOString() : null)
            }
          />
          <Field.Hint />
          <Field.Error />
        </Field.Root>
      ) : null}

      {isCreating ? (
        <Typography variant="pi" textColor="neutral600">
          Save the post first, then make it visible.
        </Typography>
      ) : null}
      {pending ? <Loader small>{pending === 'visible' ? 'Publishing…' : 'Unpublishing…'}</Loader> : null}
    </Flex>
  );
};

export const VisibilityPanel: PanelComponent = (props) => {
  if (props.model !== ARTICLE_UID) return null;
  return { title: 'Visibility', content: <VisibilityContent {...props} /> };
};
