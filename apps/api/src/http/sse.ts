import type { ServerResponse } from "node:http";

/** Contrato SSE com o frontend: `data: {"delta":"..."}`, `data: {"error":"..."}` e `data: [DONE]`. */
export function sseEvent(payload: unknown): string {
  return `data: ${JSON.stringify(payload)}\n\n`;
}

export function openSse(res: ServerResponse, origin: string): void {
  res.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "Access-Control-Allow-Origin": origin,
  });
}
