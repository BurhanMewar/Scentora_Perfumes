/**
 * Response envelope used by every Scentora API endpoint (success and error).
 * Ids and money values arrive as strings (BigInt / Decimal on the server).
 */
export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T;
  meta: PaginationMeta | null;
  errors: string[] | null;
  path: string;
  timestamp: string;
}

export type Id = string;
export type Money = string;
export type IsoDate = string;

/** page/limit plus any filter values; undefined/empty values are dropped before sending. */
export type QueryParams = Record<string, string | number | boolean | undefined | null>;

export interface ListQuery extends QueryParams {
  page?: number;
  limit?: number;
}

export enum ApiStatusCodes {
  SUCCESS = 200,
  CREATED = 201,
  VALIDATION_ERROR = 400,
  UNAUTHORIZED = 401,
  FORBIDDEN = 403,
  NOT_FOUND = 404,
  CONFLICT = 409,
  INTERNAL_SERVER_ERROR = 500,
  SERVICE_UNAVAILABLE = 503,
}

/** Rejected thunk payload: the API message plus validation details. */
export interface ApiError {
  message: string;
  statusCode: number;
  errors: string[] | null;
}

/** Which session a request belongs to: shoppers (storefront) or staff (cms). */
export type Portal = "storefront" | "cms";
