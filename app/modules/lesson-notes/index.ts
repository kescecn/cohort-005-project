import { describeDraft } from "./lib/draft";
import type { NoteDraft, NoteDraftInput } from "./lib/draft";

export type { NoteDraft, NoteDraftInput, NoteDraftStatus } from "./lib/draft";

/**
 * What the Lesson page's note editor shows for the text in it: the character
 * count, whether Save is enabled, and the status line beside the button.
 */
export function describeNoteDraft(input: NoteDraftInput): NoteDraft {
  return describeDraft(input);
}
