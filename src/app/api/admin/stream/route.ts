import { fail } from "@/lib/api";
import { countsSnapshot, subscribe } from "@/lib/notify";
import { getRequestSession } from "@/lib/server-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Server-sent events: real-time order/message/bug notifications for the dashboard. */
export async function GET(req: Request) {
  const session = getRequestSession(req);
  if (!session) return fail(401, "Administrator session required.");

  const encoder = new TextEncoder();
  let heartbeat: ReturnType<typeof setInterval> | undefined;
  let unsubscribe: (() => void) | undefined;

  const stream = new ReadableStream({
    start(controller) {
      const send = (payload: string) => {
        try {
          controller.enqueue(encoder.encode(payload));
        } catch {
          /* stream already closed */
        }
      };
      send(`event: ready\ndata: ${JSON.stringify({ connected: true, counts: countsSnapshot() })}\n\n`);
      unsubscribe = subscribe("admin", (payload) => send(payload));
      heartbeat = setInterval(() => {
        send(`event: ping\ndata: ${JSON.stringify({ t: Date.now() })}\n\n`);
      }, 25_000);
    },
    cancel() {
      if (heartbeat) clearInterval(heartbeat);
      if (unsubscribe) unsubscribe();
    },
  });

  req.signal.addEventListener("abort", () => {
    if (heartbeat) clearInterval(heartbeat);
    if (unsubscribe) unsubscribe();
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
