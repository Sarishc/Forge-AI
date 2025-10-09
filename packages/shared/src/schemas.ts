import { z } from 'zod';

// Re-export all schemas for validation
export * from './types';

// Additional validation schemas
export const PaginationSchema = z.object({
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(20),
});

export const SortSchema = z.object({
  field: z.string(),
  order: z.enum(['asc', 'desc']).default('desc'),
});

export const FilterSchema = z.object({
  field: z.string(),
  operator: z.enum(['eq', 'ne', 'gt', 'gte', 'lt', 'lte', 'in', 'nin', 'contains']),
  value: z.any(),
});

export const QuerySchema = z.object({
  pagination: PaginationSchema.optional(),
  sort: SortSchema.optional(),
  filters: z.array(FilterSchema).optional(),
});

// JWT payload schema
export const JWTPayloadSchema = z.object({
  sub: z.string(), // user id
  tenantId: z.string(),
  email: z.string().email(),
  role: z.enum(['OWNER', 'ADMIN', 'OPERATOR', 'VIEWER']),
  iat: z.number(),
  exp: z.number(),
});

// Safe Mode Policy Schema
export const SafeModePolicySchema = z.object({
  ddl: z.enum(['require', 'allow']).default('require'),
  terminal: z.enum(['forbid', 'require', 'allow']).default('forbid'),
  backfillRowThreshold: z.number().default(100000),
  externalConnections: z.enum(['forbid', 'require', 'allow']).default('require'),
});

export type Pagination = z.infer<typeof PaginationSchema>;
export type Sort = z.infer<typeof SortSchema>;
export type Filter = z.infer<typeof FilterSchema>;
export type Query = z.infer<typeof QuerySchema>;
export type JWTPayload = z.infer<typeof JWTPayloadSchema>;
export type SafeModePolicy = z.infer<typeof SafeModePolicySchema>;
