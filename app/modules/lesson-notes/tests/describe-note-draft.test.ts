import { describe, it, expect } from "vitest";
import { describeNoteDraft } from "../index";
import { MAX_NOTE_LENGTH } from "~/lib/notes";

const idle = { saving: false } as const;

describe("describeNoteDraft", () => {
  it("is empty and cannot save before the Student writes anything", () => {
    const draft = describeNoteDraft({ ...idle, draft: "", savedBody: null });
    expect(draft.status).toEqual({ kind: "empty" });
    expect(draft.canSave).toBe(false);
    expect(draft.length).toBe(0);
    expect(draft.max).toBe(MAX_NOTE_LENGTH);
  });

  it("treats whitespace alone as empty", () => {
    const draft = describeNoteDraft({
      ...idle,
      draft: "  \n ",
      savedBody: null,
    });
    expect(draft.status).toEqual({ kind: "empty" });
    expect(draft.canSave).toBe(false);
  });

  it("can save a new note and marks it unsaved", () => {
    const draft = describeNoteDraft({
      ...idle,
      draft: "Generics!",
      savedBody: null,
    });
    expect(draft.status).toEqual({ kind: "unsaved" });
    expect(draft.canSave).toBe(true);
    expect(draft.length).toBe(9);
  });

  it("is saved, and Save is off, while the text matches the saved body", () => {
    const draft = describeNoteDraft({
      ...idle,
      draft: " Generics! ",
      savedBody: "Generics!",
    });
    expect(draft.status).toEqual({ kind: "saved" });
    expect(draft.canSave).toBe(false);
  });

  it("is unsaved once the text moves away from the saved body", () => {
    const draft = describeNoteDraft({
      ...idle,
      draft: "Generics?",
      savedBody: "Generics!",
    });
    expect(draft.status).toEqual({ kind: "unsaved" });
    expect(draft.canSave).toBe(true);
  });

  it("is unsaved, not empty, when the Student clears a saved note", () => {
    const draft = describeNoteDraft({
      ...idle,
      draft: "",
      savedBody: "Generics!",
    });
    expect(draft.status).toEqual({ kind: "unsaved" });
    expect(draft.canSave).toBe(false);
  });

  it("allows a note of exactly the maximum length", () => {
    const draft = describeNoteDraft({
      ...idle,
      draft: "a".repeat(MAX_NOTE_LENGTH),
      savedBody: null,
    });
    expect(draft.tooLong).toBe(false);
    expect(draft.canSave).toBe(true);
  });

  it("refuses a note one character over the maximum", () => {
    const draft = describeNoteDraft({
      ...idle,
      draft: "a".repeat(MAX_NOTE_LENGTH + 1),
      savedBody: null,
    });
    expect(draft.tooLong).toBe(true);
    expect(draft.status).toEqual({ kind: "too-long" });
    expect(draft.canSave).toBe(false);
  });

  it("counts the trimmed text, as the server does", () => {
    const draft = describeNoteDraft({
      ...idle,
      draft: `  ${"a".repeat(MAX_NOTE_LENGTH)}  `,
      savedBody: null,
    });
    expect(draft.length).toBe(MAX_NOTE_LENGTH);
    expect(draft.tooLong).toBe(false);
  });

  it("shows saving, and cannot save again, while a save is in flight", () => {
    const draft = describeNoteDraft({
      draft: "Generics!",
      savedBody: null,
      saving: true,
    });
    expect(draft.status).toEqual({ kind: "saving" });
    expect(draft.canSave).toBe(false);
  });

  it("shows the error the last save came back with", () => {
    const draft = describeNoteDraft({
      ...idle,
      draft: "Generics!",
      savedBody: null,
      failedSave: { error: "Nope", draft: "Generics!" },
    });
    expect(draft.status).toEqual({ kind: "error", message: "Nope" });
    expect(draft.canSave).toBe(true);
  });

  it("drops the error once the Student edits the text that failed", () => {
    const draft = describeNoteDraft({
      ...idle,
      draft: "Generics?",
      savedBody: null,
      failedSave: { error: "Nope", draft: "Generics!" },
    });
    expect(draft.status).toEqual({ kind: "unsaved" });
  });

  it("puts saving ahead of an old error", () => {
    const draft = describeNoteDraft({
      draft: "Generics!",
      savedBody: null,
      saving: true,
      failedSave: { error: "Nope", draft: "Generics!" },
    });
    expect(draft.status).toEqual({ kind: "saving" });
  });
});
