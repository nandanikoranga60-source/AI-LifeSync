/**
 * Shared client-side domain types.
 * Feature-specific types live alongside their feature modules; cross-cutting
 * shapes (API envelopes, pagination) live here.
 */

export interface ApiEnvelope<T> {
  data: T;
  message?: string;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}
