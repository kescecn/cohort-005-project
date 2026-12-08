import { MAX_NOTE_LENGTH } from "~/lib/notes";

export type NoteDraftInput = {
  /** What is in the textarea right now. */
  draft: string;
  /** The body last saved, or null when the Student has no Note yet. */
  savedBody: string | null;
  saving: boolean;
  /** The last failed save: its error and the text it tried to save. */
  failedSave?: { error: string; draft: string };
};

export type NoteDraftStatus =
  | { kind: "saving" }
  | { kind: "error"; message: string }
  | { kind: "too-long" }
  | { kind: "unsaved" }
  | { kind: "saved" }
  | { kind: "empty" };

export type NoteDraft = {
  length: number;
  max: number;
  tooLong: boolean;
  canSave: boolean;
  status: NoteDraftStatus;
};

export function describeDraft({
  draft,
  savedBody,
  saving,
  failedSave,
}: NoteDraftInput): NoteDraft {
  // The server trims before it checks the length and stores the body, so the
  // counter and "unsaved" have to compare the same trimmed text.
  const trimmed = draft.trim();
  const length = trimmed.length;
  const tooLong = length > MAX_NOTE_LENGTH;
  const empty = length === 0;
  const unchanged = savedBody !== null && trimmed === savedBody;
  // An error describes the text that failed, so editing that text clears it.
  const error = failedSave?.draft === draft ? failedSave.error : undefined;

  return {
    length,
    max: MAX_NOTE_LENGTH,
    tooLong,
    canSave: !saving && !empty && !tooLong && !unchanged,
    status: statusOf({ saving, error, tooLong, empty, unchanged, savedBody }),
  };
}

function statusOf({
  saving,
  error,
  tooLong,
  empty,
  unchanged,
  savedBody,
}: {
  saving: boolean;
  error?: string;
  tooLong: boolean;
  empty: boolean;
  unchanged: boolean;
  savedBody: string | null;
}): NoteDraftStatus {
  if (saving) return { kind: "saving" };
  if (error) return { kind: "error", message: error };
  if (tooLong) return { kind: "too-long" };
  if (unchanged) return { kind: "saved" };
  if (empty && savedBody === null) return { kind: "empty" };
  return { kind: "unsaved" };
}
