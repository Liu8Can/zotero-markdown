import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  clearSessionTimer,
  clearSessionTimers,
  SessionRegistry,
  type OpenSession,
} from "../src/modules/markdown/session-registry.ts";
import { SaveCoordinator } from "../src/modules/markdown/save-coordinator.ts";

function session(registryNote: { tabID: string; itemID: number; win: Window }) {
  return {
    ...registryNote,
    path: "/tmp/note.md",
    storageLabel: "stored",
    mode: "live" as const,
    save: new SaveCoordinator({
      getSnapshot: () => ({ rev: 0, value: "" }),
      write: async () => undefined,
    }),
  };
}

describe("SessionRegistry", () => {
  it("keeps the same item open independently in two windows", () => {
    const registry = new SessionRegistry();
    const winA = {} as Window;
    const winB = {} as Window;
    registry.register(session({ tabID: "tab-a", itemID: 7, win: winA }));
    registry.register(session({ tabID: "tab-b", itemID: 7, win: winB }));

    assert.equal(registry.find(winA, 7)?.tabID, "tab-a");
    assert.equal(registry.find(winB, 7)?.tabID, "tab-b");
    assert.equal(registry.sessionsForWindow(winA).length, 1);
    assert.equal(registry.all().length, 2);
  });

  it("does not drop the other window when one session is unregistered", () => {
    const registry = new SessionRegistry();
    const winA = {} as Window;
    const winB = {} as Window;
    registry.register(session({ tabID: "tab-a", itemID: 7, win: winA }));
    registry.register(session({ tabID: "tab-b", itemID: 7, win: winB }));
    registry.unregister("tab-a");

    assert.equal(registry.find(winA, 7), undefined);
    assert.equal(registry.find(winB, 7)?.tabID, "tab-b");
    assert.equal(registry.get("tab-b")?.itemID, 7);
  });
});

describe("session timer cleanup", () => {
  it("clears every pending timer, including timer id zero", () => {
    const cleared: number[] = [];
    const timerSession = {
      win: {
        clearTimeout: (timer: number) => {
          cleared.push(timer);
        },
      },
      autosaveTimer: 0,
      imageRefreshTimer: 2,
      titleSyncTimer: 3,
    } as unknown as OpenSession;

    assert.equal(clearSessionTimer(timerSession, "titleSyncTimer"), true);
    assert.equal(timerSession.titleSyncTimer, undefined);

    clearSessionTimers(timerSession);

    assert.deepEqual(cleared, [3, 0, 2]);
    assert.equal(timerSession.autosaveTimer, undefined);
    assert.equal(timerSession.imageRefreshTimer, undefined);
    assert.equal(clearSessionTimer(timerSession, "titleSyncTimer"), false);
  });
});
