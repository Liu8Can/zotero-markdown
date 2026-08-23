import type { ParentToEditorMessage } from "./editor-protocol";

export type PendingCommand = Extract<
  ParentToEditorMessage,
  {
    type:
      | "setValue"
      | "replaceRange"
      | "insertText"
      | "command"
      | "wrapSelection"
      | "prefixLine"
      | "revealPosition"
      | "focus"
      | "requestMeasure"
      | "setTheme"
      | "setFontSize"
      | "setReadOnly"
      | "setMode"
      | "setImageAssets"
      | "requestSnapshot"
      | "assetResolved"
      | "init";
  }
>;

const REPLACEABLE_PENDING_TYPES = new Set<PendingCommand["type"]>([
  "setValue",
  "init",
  "setTheme",
  "setFontSize",
  "setReadOnly",
  "setMode",
  "setImageAssets",
]);

/**
 * Queue commands until the editor iframe is ready.
 *
 * State-setting commands may replace an older command of the same type.
 * Mutating commands must remain ordered so no user edit is dropped.
 */
export function enqueuePendingEditorCommand(
  pending: PendingCommand[],
  message: PendingCommand,
): void {
  if (REPLACEABLE_PENDING_TYPES.has(message.type)) {
    for (let index = pending.length - 1; index >= 0; index--) {
      if (pending[index].type === message.type) pending.splice(index, 1);
    }
  }
  pending.push(message);
}
