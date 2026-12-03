import { logError } from "@/lib/log";

// Sunucuda yakalanmayan her istek hatası tek tip JSON satırı olarak kaydedilir.
export async function onRequestError(err: unknown, request: { path: string; method: string }, context: { routePath?: string; routeType?: string }) {
  logError("request", err, { path: request.path.split("?")[0], method: request.method, route: context.routePath, type: context.routeType });
}
