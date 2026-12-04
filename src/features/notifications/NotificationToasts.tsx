"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { notificationBus, type AppNotification } from "./events";

const SHOW_MS = 6000;
const SOUND = "/sounds/notification.wav";

/** Shows each live notification briefly with a sound. The message is shown as the API sent it. */
export function NotificationToasts() {
  const [toasts, setToasts] = useState<AppNotification[]>([]);

  useEffect(() => {
    const off = notificationBus.subscribe((n) => {
      setToasts((t) => [...t.slice(-3), n]);
      // Browsers may block autoplay before the first click; a refused sound is not an error.
      try {
        void new Audio(SOUND).play().catch(() => undefined);
      } catch {
        /* no audio support */
      }
      setTimeout(() => setToasts((t) => t.filter((x) => x.id !== n.id)), SHOW_MS);
    });
    return off;
  }, []);

  if (toasts.length === 0) return null;
  return (
    <div aria-live="polite" className="fixed bottom-20 right-4 z-[60] md:bottom-4 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2">
      {toasts.map((n) => {
        const text = <span className="text-sm text-gray-900">{n.message}</span>;
        return (
          <div key={n.id} role="status" className="rounded-lg border border-gray-200 bg-white p-3 shadow-lg">
            {n.complaintId !== null ? (
              <Link href={`/complaints/${n.complaintId}`} className="block hover:opacity-80">
                {text}
              </Link>
            ) : (
              text
            )}
          </div>
        );
      })}
    </div>
  );
}
