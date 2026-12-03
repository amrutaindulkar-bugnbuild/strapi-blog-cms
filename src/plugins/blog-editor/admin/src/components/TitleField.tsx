import * as React from 'react';
import { Field, TextInput, Typography } from '@strapi/design-system';

import { TITLE_MAX } from '../constants';
import { ShopifyCard, asString } from './ShopifyCard';

/** Props the content-manager passes to a custom field input (InputRenderer spreads useField too). */
export interface CustomFieldInputProps {
  name: string;
  label?: string;
  hint?: React.ReactNode;
  required?: boolean;
  disabled?: boolean;
  error?: string;
  value?: unknown;
  onChange: (name: string, value: unknown) => void;
  attribute: { [key: string]: unknown };
}

const INPUT_ID = 'blog-editor-title';

/** Custom field for Blog `title`: a "Title" card with a "4/255" counter inside the input. */
export const TitleField = React.forwardRef<HTMLInputElement, CustomFieldInputProps>(
  ({ name, value, onChange, error, required, disabled }, ref) => {
    const text = asString(value);

    return (
      <ShopifyCard>
        <Field.Root id={INPUT_ID} name={name} error={error} required={required}>
          <Typography
            tag="label"
            htmlFor={INPUT_ID}
            variant="omega"
            fontWeight="semiBold"
            textColor="neutral800"
            paddingBottom={2}
            display="block"
          >
            Title
          </Typography>
          <TextInput
            ref={ref}
            value={text}
            disabled={disabled}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange(name, e.target.value)}
            endAction={
              <Typography variant="pi" textColor={text.length > TITLE_MAX ? 'danger600' : 'neutral600'}>
                {text.length}/{TITLE_MAX}
              </Typography>
            }
          />
          <Field.Error />
        </Field.Root>
      </ShopifyCard>
    );
  }
);

TitleField.displayName = 'BlogTitleField';
