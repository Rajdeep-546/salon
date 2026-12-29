import { EventEmitter } from "node:events";

export interface RealtimeEvent {
  type: "queue_updated" | "appointment_updated" | "status_updated" | "content_updated";
  at: string;
  meta?: Record<string, string | number | boolean | null>;
}

const globalForEvents = globalThis as unknown as {
  __maisonEventBus?: EventEmitter;
};

export const eventBus =
  globalForEvents.__maisonEventBus ?? new EventEmitter();

eventBus.setMaxListeners(100);

if (process.env.NODE_ENV !== "production") {
  globalForEvents.__maisonEventBus = eventBus;
}

export function broadcastEvent(
  type: RealtimeEvent["type"],
  meta?: RealtimeEvent["meta"]
) {
  const payload: RealtimeEvent = {
    type,
    at: new Date().toISOString(),
    meta,
  };
  eventBus.emit("maison-event", payload);
}
