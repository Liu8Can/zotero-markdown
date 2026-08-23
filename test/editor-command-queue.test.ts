import assert from "node:assert/strict";
import test from "node:test";
import {
  enqueuePendingEditorCommand,
  type PendingCommand,
} from "../src/modules/markdown/editor-command-queue.ts";
import { EDITOR_MESSAGE_SOURCE } from "../src/modules/markdown/editor-protocol.ts";

test("coalesces state-setting commands before the iframe is ready", () => {
  const pending: PendingCommand[] = [];
  enqueuePendingEditorCommand(pending, {
    source: EDITOR_MESSAGE_SOURCE,
    type: "setTheme",
    payload: { theme: "light" },
  });
  enqueuePendingEditorCommand(pending, {
    source: EDITOR_MESSAGE_SOURCE,
    type: "setTheme",
    payload: { theme: "dark" },
  });

  assert.equal(pending.length, 1);
  assert.deepEqual(pending[0], {
    source: EDITOR_MESSAGE_SOURCE,
    type: "setTheme",
    payload: { theme: "dark" },
  });
});

test("preserves ordered text mutations before the iframe is ready", () => {
  const pending: PendingCommand[] = [];
  enqueuePendingEditorCommand(pending, {
    source: EDITOR_MESSAGE_SOURCE,
    type: "insertText",
    payload: { text: "first" },
  });
  enqueuePendingEditorCommand(pending, {
    source: EDITOR_MESSAGE_SOURCE,
    type: "insertText",
    payload: { text: "second" },
  });
  enqueuePendingEditorCommand(pending, {
    source: EDITOR_MESSAGE_SOURCE,
    type: "replaceRange",
    payload: { from: 0, to: 5, insert: "updated" },
  });

  assert.deepEqual(
    pending.map((message) => message.type),
    ["insertText", "insertText", "replaceRange"],
  );
  assert.equal(
    pending[0].type === "insertText" ? pending[0].payload.text : "",
    "first",
  );
  assert.equal(
    pending[1].type === "insertText" ? pending[1].payload.text : "",
    "second",
  );
});
