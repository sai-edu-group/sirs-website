import type { IncomingMessage, ServerResponse } from "node:http";

export class HttpError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export function sendJson(
  res: ServerResponse,
  statusCode: number,
  body: unknown,
): void {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(body));
}

/** Sends the standard success envelope: `{ status, statusCode, data, ...extra }`. */
export function ok(
  res: ServerResponse,
  data: unknown,
  extra: Record<string, unknown> = {},
): void {
  sendJson(res, 200, {
    status: true,
    statusCode: 200,
    data,
    ...extra,
  });
}

export function sendError(
  res: ServerResponse,
  statusCode: number,
  message: string,
): void {
  sendJson(res, statusCode, {
    status: false,
    statusCode,
    message,
  });
}

const MAX_BODY_BYTES = 1_000_000;

/** Reads and parses a JSON request body. Throws `HttpError(400)` on bad input. */
export async function readJsonBody(
  req: IncomingMessage,
): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let size = 0;

  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;

    if (size > MAX_BODY_BYTES) {
      throw new HttpError(413, "Request body is too large");
    }

    chunks.push(buffer);
  }

  if (chunks.length === 0) {
    return {};
  }

  const raw = Buffer.concat(chunks).toString("utf8").trim();

  if (!raw) {
    return {};
  }

  try {
    const parsed: unknown = JSON.parse(raw);

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new HttpError(400, "Request body must be a JSON object");
    }

    return parsed as Record<string, unknown>;
  } catch (error) {
    if (error instanceof HttpError) {
      throw error;
    }

    throw new HttpError(400, "Request body is not valid JSON");
  }
}

export type Pagination = { limit: number; offset: number };

export function getPagination(
  url: URL,
  defaultLimit = 50,
  maxLimit = 200,
): Pagination {
  const rawLimit = Number(url.searchParams.get("limit") ?? defaultLimit);
  const rawOffset = Number(url.searchParams.get("offset") ?? 0);

  const limit =
    Number.isInteger(rawLimit) && rawLimit > 0
      ? Math.min(rawLimit, maxLimit)
      : defaultLimit;

  const offset =
    Number.isInteger(rawOffset) && rawOffset > 0 ? rawOffset : 0;

  return { limit, offset };
}

export function paginationMeta(
  pagination: Pagination,
  total: number,
): Record<string, unknown> {
  return {
    limit: pagination.limit,
    offset: pagination.offset,
    total,
    hasMore: pagination.offset + pagination.limit < total,
  };
}

export function readString(
  url: URL,
  key: string,
  fallback = "",
): string {
  return (url.searchParams.get(key) ?? fallback).trim();
}

export function readOptionalString(
  url: URL,
  key: string,
): string | undefined {
  const value = url.searchParams.get(key)?.trim();

  return value ? value : undefined;
}

export function readPositiveInt(
  url: URL,
  key: string,
): number | undefined {
  const value = Number(url.searchParams.get(key));

  return Number.isInteger(value) && value > 0 ? value : undefined;
}
