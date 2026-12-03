import * as React from 'react';
import { Box, Flex, Typography } from '@strapi/design-system';

/**
 * Shopify-style card: 12px radius, 1px border, light shadow, 20px padding, 14px semibold heading.
 * Colours come from theme tokens (neutral0 / neutral200 / tableShadow), so dark mode works.
 */
export const ShopifyCard = ({
  title,
  action,
  children,
}: {
  title?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
}) => (
  <Box background="neutral0" borderColor="neutral200" borderRadius="12px" shadow="tableShadow" padding={5}>
    <Flex direction="column" alignItems="stretch" gap={3}>
      {title || action ? <CardHeading action={action}>{title}</CardHeading> : null}
      {children}
    </Flex>
  </Box>
);

/** 14px semibold heading with an optional action (icon button) on the right. */
export const CardHeading = ({ children, action }: { children?: React.ReactNode; action?: React.ReactNode }) => (
  <Flex justifyContent="space-between" alignItems="center" gap={2} minHeight="3.2rem">
    <Typography variant="omega" fontWeight="semiBold" textColor="neutral800" tag="h3">
      {children}
    </Typography>
    {action}
  </Flex>
);

export const asString = (value: unknown): string => (typeof value === 'string' ? value : '');
