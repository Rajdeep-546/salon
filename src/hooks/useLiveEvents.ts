"use client";

import { useEffect, useState } from "react";
import type { RealtimeEvent } from "@/lib/events";

export function useLiveEvents(onEvent: (event: RealtimeEvent) => void) {
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    let es: EventSource | null = null;
    let closed = false;

    const connect = () => {
      if (closed || typeof window === "undefined") return;
      try {
        es = new EventSource("/api/events");
        es.onopen = () => setConnected(true);
        es.onmessage = (msg) => {
          try {
            const parsed = JSON.parse(msg.data) as RealtimeEvent;
            onEvent(parsed);
          } catch {
            // ignore keepalive comments
          }
        };
        es.onerror = () => {
          setConnected(false);
          es?.close();
          if (!closed) {
            setTimeout(connect, 4000);
          }
        };
      } catch {
        setConnected(false);
      }
    };

    connect();
    return () => {
      closed = true;
      es?.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return connected;
}
