import * as React from 'react';
import { Box, Button, Field, Flex, Loader, TextInput, Typography } from '@strapi/design-system';
import { Trash } from '@strapi/icons';
import { useFetchClient, useField, useForm, useNotification, useStrapiApp } from '@strapi/strapi/admin';
import type { PanelComponent } from '@strapi/content-manager/strapi-admin';
import { styled } from 'styled-components';

import { ARTICLE_UID } from '../constants';
import { toAbsoluteUrl } from '../utils/text';

interface MediaFormat {
  url: string;
  width?: number;
  height?: number;
}

/** File entity returned by the upload plugin (provider agnostic: local, Cloudinary, S3...). */
interface MediaAsset {
  id: number;
  documentId?: string;
  name: string;
  url: string;
  mime?: string;
  alternativeText?: string | null;
  width?: number | null;
  height?: number | null;
  formats?: Record<string, MediaFormat> | null;
  [key: string]: unknown;
}

/** Props shared by the legacy and the current media library dialog ("media-library" component). */
interface MediaLibraryDialogProps {
  allowedTypes?: string[];
  multiple?: boolean;
  initiallySelectedAssets?: MediaAsset[];
  onClose: () => void;
  onSelectAssets: (assets: MediaAsset[]) => void;
}

const DropZone = styled(Box)<{ $active: boolean }>`
  border: 1px dashed ${({ theme, $active }) => ($active ? theme.colors.primary600 : theme.colors.neutral300)};
`;

const previewUrl = (asset: MediaAsset) =>
  toAbsoluteUrl(asset.formats?.small?.url ?? asset.formats?.thumbnail?.url ?? asset.url);

const ImageContent = () => {
  const image = useField<MediaAsset | null>('image');
  const imageAlt = useField<string | null>('imageAlt');
  const disabled = useForm('ImagePanel', (state) => state.disabled);

  // The media library dialog registered by the upload plugin (also used by the WYSIWYG editors).
  const components = useStrapiApp('ImagePanel', (state) => state.components);
  const MediaLibraryDialog = components['media-library'] as React.ComponentType<MediaLibraryDialogProps> | undefined;

  const { post } = useFetchClient();
  const { toggleNotification } = useNotification();
  const [isPickerOpen, setIsPickerOpen] = React.useState(false);
  const [isDragging, setIsDragging] = React.useState(false);
  const [isUploading, setIsUploading] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const asset = image.value ?? null;
  const altValue = typeof imageAlt.value === 'string' ? imageAlt.value : '';

  /** Uploads through the upload plugin's admin endpoint, so the configured provider is used. */
  const upload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      toggleNotification({ type: 'warning', message: 'Only image files can be used as the post image.' });
      return;
    }
    const formData = new FormData();
    formData.append('files', file);
    formData.append('fileInfo', JSON.stringify({ name: file.name, alternativeText: altValue || null, caption: null }));
    setIsUploading(true);
    try {
      const { data } = await post<MediaAsset[]>('/upload', formData);
      const [uploaded] = Array.isArray(data) ? data : [];
      if (uploaded) image.onChange('image', uploaded);
    } catch (error) {
      console.error(error);
      toggleNotification({ type: 'danger', message: 'The image could not be uploaded.' });
    } finally {
      setIsUploading(false);
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const file = event.dataTransfer.files?.[0];
    if (file) void upload(file);
  };

  const dropHandlers = {
    onDragOver: (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      if (!disabled) setIsDragging(true);
    },
    onDragLeave: () => setIsDragging(false),
    onDrop: handleDrop,
  };

  return (
    <Flex direction="column" alignItems="stretch" gap={3} width="100%">
      {asset ? (
        <Box hasRadius borderColor="neutral200" overflow="hidden" background="neutral100" {...dropHandlers}>
          <img
            src={previewUrl(asset)}
            alt={altValue || asset.alternativeText || ''}
            style={{ display: 'block', width: '100%', maxHeight: 220, objectFit: 'contain' }}
            data-testid="post-image-preview"
          />
        </Box>
      ) : (
        <DropZone
          hasRadius
          padding={6}
          background={isDragging ? 'primary100' : 'neutral0'}
          $active={isDragging}
          style={{ opacity: disabled ? 0.6 : 1 }}
          data-testid="post-image-dropzone"
          {...dropHandlers}
        >
          <Flex direction="column" gap={3} alignItems="center">
            {isUploading ? (
              <Loader small>Uploading…</Loader>
            ) : (
              <>
                <Button variant="tertiary" disabled={disabled || !MediaLibraryDialog} onClick={() => setIsPickerOpen(true)}>
                  Add image
                </Button>
                <Typography variant="pi" textColor="neutral600">
                  or drop an image to upload
                </Typography>
              </>
            )}
          </Flex>
        </DropZone>
      )}

      {asset ? (
        <Flex gap={2} wrap="wrap">
          <Button variant="tertiary" size="S" disabled={disabled} onClick={() => setIsPickerOpen(true)}>
            Change
          </Button>
          <Button variant="tertiary" size="S" disabled={disabled} onClick={() => fileInputRef.current?.click()}>
            Upload new
          </Button>
          <Button
            variant="danger-light"
            size="S"
            startIcon={<Trash />}
            disabled={disabled}
            onClick={() => image.onChange('image', null)}
          >
            Remove
          </Button>
        </Flex>
      ) : null}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) void upload(file);
        }}
      />

      {asset ? (
        <Field.Root name="imageAlt" error={imageAlt.error} hint="Describe the image for screen readers and search engines.">
          <Field.Label>Alt text</Field.Label>
          <TextInput
            value={altValue}
            placeholder={asset.alternativeText ?? ''}
            disabled={disabled}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => imageAlt.onChange('imageAlt', e.target.value)}
          />
          <Field.Hint />
          <Field.Error />
        </Field.Root>
      ) : null}

      {isPickerOpen && MediaLibraryDialog ? (
        <MediaLibraryDialog
          allowedTypes={['images']}
          multiple={false}
          initiallySelectedAssets={asset ? [asset] : []}
          onClose={() => setIsPickerOpen(false)}
          onSelectAssets={(assets) => {
            const [selected] = assets;
            if (selected) image.onChange('image', selected);
            setIsPickerOpen(false);
          }}
        />
      ) : null}
    </Flex>
  );
};

export const ImagePanel: PanelComponent = ({ model }) => {
  if (model !== ARTICLE_UID) return null;
  return { title: 'Image', content: <ImageContent /> };
};
