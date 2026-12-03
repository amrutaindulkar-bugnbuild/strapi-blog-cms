/**
 * Helpers for editing relation fields from a side panel.
 *
 * The content-manager keeps a relation field in the form as `{ connect: [], disconnect: [] }`
 * (pending changes only; the current relations are fetched separately). Each entry wraps the
 * payload sent to the API in `apiData`; the CM unwraps it on Save/Publish. We write entries in
 * the same shape as Strapi's own relation input so Save/Publish keep working unchanged.
 */

export interface RelationTarget {
  id: number;
  documentId: string;
  locale?: string | null;
  status?: string;
  [key: string]: unknown;
}

export interface RelationEntry {
  id: number;
  status?: string;
  label?: string;
  apiData: {
    id: number;
    documentId: string;
    locale?: string | null;
    isTemporary?: boolean;
  };
}

export interface RelationFieldValue {
  connect?: RelationEntry[];
  disconnect?: RelationEntry[];
}

export const EMPTY_RELATION: Required<RelationFieldValue> = { connect: [], disconnect: [] };

export const toConnectEntry = (target: RelationTarget, label: string): RelationEntry => ({
  id: target.id,
  status: target.status,
  label,
  apiData: { id: target.id, documentId: target.documentId, locale: target.locale ?? null, isTemporary: true },
});

export const toDisconnectEntry = (target: RelationTarget): RelationEntry => ({
  id: target.id,
  status: target.status,
  apiData: { id: target.id, documentId: target.documentId, locale: target.locale ?? null },
});

/** Same transformation the content-manager applies before Save/Publish (unwraps `apiData`). */
export const transformFormData = (data: unknown): unknown => {
  if (Array.isArray(data)) return data.map(transformFormData);
  if (typeof data === 'object' && data !== null) {
    if ('apiData' in data) return (data as { apiData: unknown }).apiData;
    return Object.fromEntries(Object.entries(data).map(([key, value]) => [key, transformFormData(value)]));
  }
  return data;
};

/** Shape returned by GET /content-manager/relations/... */
export interface RelationsResponse<T extends RelationTarget = RelationTarget> {
  results: T[];
  pagination?: { page: number; pageSize: number; pageCount?: number; total: number };
}
