import type { IncomingMessage, ServerResponse } from "node:http";

export type RequestContext = {
  req: IncomingMessage;
  res: ServerResponse;
  url: URL;
  params: Record<string, string>;
};

export type RouteHandler = (
  ctx: RequestContext,
) => Promise<void> | void;

type HttpMethod = "GET" | "POST" | "OPTIONS";

type Route = {
  method: HttpMethod;
  segments: string[];
  handler: RouteHandler;
};

export type RouteMatch = {
  handler: RouteHandler;
  params: Record<string, string>;
};

/**
 * Minimal path router. Static segments are matched first, then `:param`
 * segments capture a single path segment.
 */
export class Router {
  private readonly routes: Route[] = [];

  get(path: string, handler: RouteHandler): void {
    this.add("GET", path, handler);
  }

  post(path: string, handler: RouteHandler): void {
    this.add("POST", path, handler);
  }

  private add(method: HttpMethod, path: string, handler: RouteHandler): void {
    this.routes.push({
      method,
      segments: path.split("/").filter(Boolean),
      handler,
    });
  }

  match(method: string, pathname: string): RouteMatch | null {
    const parts = pathname.split("/").filter(Boolean);

    // Static routes first so `/api/blogs/categories` wins over `/api/blogs/:slug`.
    const ordered = [
      ...this.routes.filter((route) =>
        route.segments.every((segment) => !segment.startsWith(":")),
      ),
      ...this.routes.filter((route) =>
        route.segments.some((segment) => segment.startsWith(":")),
      ),
    ];

    for (const route of ordered) {
      if (route.method !== method) {
        continue;
      }

      if (route.segments.length !== parts.length) {
        continue;
      }

      const params: Record<string, string> = {};
      let matched = true;

      for (let index = 0; index < route.segments.length; index += 1) {
        const segment = route.segments[index];
        const value = parts[index];

        if (segment.startsWith(":")) {
          params[segment.slice(1)] = decodeURIComponent(value);
          continue;
        }

        if (segment !== value) {
          matched = false;
          break;
        }
      }

      if (matched) {
        return { handler: route.handler, params };
      }
    }

    return null;
  }

  hasPath(method: string, pathname: string): boolean {
    return this.match(method, pathname) !== null;
  }
}
