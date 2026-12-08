import { useState } from "react";
import { useFetcher } from "react-router";
import { Lock, NotebookPen } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { Textarea } from "~/components/ui/textarea";
import { describeNoteDraft } from "~/modules/lesson-notes";
import type { NoteDraft, NoteDraftStatus } from "~/modules/lesson-notes";
import { cn, formatRelativeTime } from "~/lib/utils";

const PLACEHOLDER = "Jot down what you want to remember from this lesson...";

/** The Student's private Note on the Lesson, styled as a sibling of the discussion card. */
export function LessonNote({
  note,
}: {
  note: { body: string; updatedAt: string } | null;
}) {
  const fetcher = useFetcher<{ ok: boolean; error?: string }>();
  const [body, setBody] = useState(note?.body ?? "");
  const [submitted, setSubmitted] = useState(body);
  const error = fetcher.data?.error;
  const draft = describeNoteDraft({
    draft: body,
    savedBody: note?.body ?? null,
    saving: fetcher.state !== "idle",
    failedSave: error ? { error, draft: submitted } : undefined,
  });

  return (
    <Card className="mb-8 py-0">
      <CardContent className="p-6">
        <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1">
          <div className="flex items-center gap-2">
            <NotebookPen className="size-5 text-primary" />
            <h2 className="text-xl font-semibold">Your notes</h2>
          </div>
          <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
            <Lock className="size-3" />
            Only you can see these
          </span>
        </div>

        <fetcher.Form
          method="post"
          className="space-y-2"
          onSubmit={() => setSubmitted(body)}
        >
          <input type="hidden" name="intent" value="save-note" />
          <Textarea
            name="body"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder={PLACEHOLDER}
            aria-label="Your notes"
            className="min-h-32 resize-y"
          />
          <NoteFooter draft={draft} updatedAt={note?.updatedAt} />
        </fetcher.Form>
      </CardContent>
    </Card>
  );
}

function NoteFooter({
  draft,
  updatedAt,
}: {
  draft: NoteDraft;
  updatedAt: string | undefined;
}) {
  return (
    <div className="flex items-center gap-3">
      <Button type="submit" size="sm" disabled={!draft.canSave}>
        {draft.status.kind === "saving" ? "Saving..." : "Save note"}
      </Button>
      <NoteStatus status={draft.status} updatedAt={updatedAt} />
      <span
        className={cn(
          "ml-auto text-xs",
          draft.tooLong ? "text-destructive" : "text-muted-foreground"
        )}
      >
        {draft.length} / {draft.max}
      </span>
    </div>
  );
}

function NoteStatus({
  status,
  updatedAt,
}: {
  status: NoteDraftStatus;
  updatedAt: string | undefined;
}) {
  switch (status.kind) {
    case "error":
      return (
        <span role="alert" className="text-sm text-destructive">
          {status.message}
        </span>
      );
    case "too-long":
      return (
        <span className="text-sm text-destructive">
          Shorten your note to save it.
        </span>
      );
    case "unsaved":
      return (
        <span className="text-xs text-muted-foreground">Unsaved changes</span>
      );
    case "saved":
      return updatedAt ? (
        <span
          suppressHydrationWarning
          className="text-xs text-muted-foreground"
        >
          Saved {formatRelativeTime(updatedAt)}
        </span>
      ) : null;
    default:
      return null;
  }
}
