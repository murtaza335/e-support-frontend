import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createSessionGuard } from "~/features/auth/session-guard";
import { sessionGuard } from "~/features/auth/session-guard";
import { queryKeys } from "~/lib/api/query-keys";

import { notificationBus } from "./events";
import { SocketProvider } from "./SocketProvider";

type Handler = (...args: unknown[]) => void;
const sockets: FakeSocket[] = [];

class FakeSocket {
  handlers = new Map<string, Handler>();
  emitted: unknown[][] = [];
  disconnected = false;
  on(event: string, fn: Handler) {
    this.handlers.set(event, fn);
    return this;
  }
  emit(...args: unknown[]) {
    this.emitted.push(args);
  }
  removeAllListeners() {
    this.handlers.clear();
  }
  disconnect() {
    this.disconnected = true;
  }
  fire(event: string, ...args: unknown[]) {
    this.handlers.get(event)?.(...args);
  }
}

vi.mock("socket.io-client", () => ({
  io: vi.fn(() => {
    const s = new FakeSocket();
    sockets.push(s);
    return s;
  }),
}));

beforeEach(() => {
  sockets.length = 0;
});
afterEach(cleanup);

const mount = () => {
  const qc = new QueryClient();
  const spy = vi.spyOn(qc, "invalidateQueries");
  const view = render(
    <QueryClientProvider client={qc}>
      <SocketProvider userId="u-1">x</SocketProvider>
    </QueryClientProvider>,
  );
  return { qc, spy, view, socket: sockets[0]! };
};

describe("SocketProvider", () => {
  it("registers the user on every connect, including reconnects", () => {
    const { socket, spy } = mount();
    socket.fire("connect");
    socket.fire("connect");
    expect(socket.emitted).toEqual([
      ["registerUser", "u-1"],
      ["registerUser", "u-1"],
    ]);
    // the reconnect refetches what may have been missed
    expect(spy).toHaveBeenCalledWith({ queryKey: queryKeys.metadata });
  });

  it("refetches metadata when permissions change", () => {
    const { socket, spy } = mount();
    socket.fire("PERMISSIONS_CHANGED");
    expect(spy).toHaveBeenCalledWith({ queryKey: queryKeys.metadata });
  });

  it("publishes a notification and bumps the unread count", () => {
    const { socket, spy } = mount();
    const seen = vi.fn();
    const off = notificationBus.subscribe(seen);
    socket.fire("NOTIFICATION", {
      id: 1, type: "complaint.assigned", complaintId: 5, message: "hi", isRead: false, readAt: null, createdAt: "2026-12-03T00:00:00Z",
    });
    off();
    expect(seen).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith({ queryKey: queryKeys.unreadCount });
  });

  it("ignores a malformed notification", () => {
    const { socket } = mount();
    const seen = vi.fn();
    const off = notificationBus.subscribe(seen);
    socket.fire("NOTIFICATION", { nope: true });
    off();
    expect(seen).not.toHaveBeenCalled();
  });

  it("disconnects on unmount (logout)", () => {
    const { view, socket } = mount();
    view.unmount();
    expect(socket.disconnected).toBe(true);
  });

  it("passes SESSION_REVOKED to the session guard", () => {
    const handle = vi.spyOn(sessionGuard, "handleRevoked");
    const { socket } = mount();
    socket.fire("SESSION_REVOKED", { activeSessionId: "other" });
    socket.fire("SESSION_REVOKED", { activeSessionId: null });
    expect(handle).toHaveBeenNthCalledWith(1, "other");
    expect(handle).toHaveBeenNthCalledWith(2, null);
  });
});

describe("session guard", () => {
  const make = (mine: string | null) => {
    const onSignedOut = vi.fn();
    const onUnknownSession = vi.fn();
    const guard = createSessionGuard({ getSessionId: () => mine, onSignedOut, onUnknownSession });
    return { guard, onSignedOut, onUnknownSession };
  };

  it("same id: nothing", () => {
    const { guard, onSignedOut } = make("a");
    guard.handleRevoked("a");
    expect(onSignedOut).not.toHaveBeenCalled();
  });
  it("different id: signed out", () => {
    const { guard, onSignedOut } = make("a");
    guard.handleRevoked("b");
    expect(onSignedOut).toHaveBeenCalledTimes(1);
  });
  it("null id: always signed out, even with no stored id", () => {
    const { guard, onSignedOut } = make(null);
    guard.handleRevoked(null);
    expect(onSignedOut).toHaveBeenCalledTimes(1);
  });
  it("missing own id: checks metadata instead of signing out", () => {
    const { guard, onSignedOut, onUnknownSession } = make(null);
    guard.handleRevoked("b");
    expect(onSignedOut).not.toHaveBeenCalled();
    expect(onUnknownSession).toHaveBeenCalledTimes(1);
  });
  it("holds an event during a sign-in and compares afterwards", () => {
    let mine: string | null = "old";
    const onSignedOut = vi.fn();
    const guard = createSessionGuard({ getSessionId: () => mine, onSignedOut, onUnknownSession: vi.fn() });
    const release = guard.hold();
    guard.handleRevoked("new"); // arrives before the HTTP answer
    expect(onSignedOut).not.toHaveBeenCalled();
    mine = "new"; // answer stored the new id
    release();
    expect(onSignedOut).not.toHaveBeenCalled();
  });
  it("a held event for a really different session still signs out", () => {
    const { guard, onSignedOut } = make("mine");
    const release = guard.hold();
    guard.handleRevoked("someone-else");
    release();
    release(); // releasing twice is harmless
    expect(onSignedOut).toHaveBeenCalledTimes(1);
  });
});
