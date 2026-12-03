import type { Core } from '@strapi/strapi';

const allowedMediaTypes = [
  'image/*',
  'video/*',
  'audio/*',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.*',
  'text/plain',
  'text/csv',
];

const deniedTypes = [
  'image/svg+xml',
  'application/vnd.microsoft.portable-executable',
  'application/x-msdownload',
  'application/x-msdos-program',
  'application/x-executable',
  'application/x-dosexec',
  'application/x-sh',
  'text/x-shellscript',
  'application/x-mach-binary',
];

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Plugin => ({
  // Shopify-style edit view for Blog posts (src/plugins/shopify-editor/README.md)
  'shopify-editor': {
    enabled: true,
    resolve: './src/plugins/shopify-editor',
    config: {
      // Used by the "Search engine listing" preview: <siteUrl>/blogs/<blog handle>/<handle>
      siteName: env('SHOPIFY_EDITOR_SITE_NAME', 'Bugnbuild-V2'),
      siteUrl: env('SHOPIFY_EDITOR_SITE_URL', 'https://bugnbuild-v2.myshopify.com'),
    },
  },
  // Shopify-style edit view for Blogs (src/plugins/blog-editor/README.md)
  'blog-editor': {
    enabled: true,
    resolve: './src/plugins/blog-editor',
  },
  'users-permissions': {
    config: {
      jwtManagement: 'refresh',
      sessions: {
        httpOnly: true,
      },
    },
  },
  upload: {
    config: {
      // Store images on Cloudinary instead of the local public/uploads folder
      provider: 'cloudinary',
      providerOptions: {
        cloud_name: env('CLOUDINARY_NAME'),
        api_key: env('CLOUDINARY_KEY'),
        api_secret: env('CLOUDINARY_SECRET'),
      },
      actionOptions: {
        upload: {},
        uploadStream: {},
        delete: {},
      },
      security: {
        allowedTypes: allowedMediaTypes,
        deniedTypes,
      },
    },
  },
});

export default config;