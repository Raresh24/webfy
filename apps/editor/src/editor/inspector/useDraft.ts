import { useState } from "react";

/**
 * A text input whose document value may only hold valid text. While the input is being edited the
 * typed text lives in a local draft (so an invalid value, or a trailing space that trimming would
 * drop, stays on screen) and every valid value is committed. Blur drops the draft, so the input
 * shows the document again.
 */
export function useDraft(docValue: string, validate: (v: string) => string | null, commit: (v: string) => void) {
  const [draft, setDraft] = useState<string | null>(null);
  const value = draft ?? docValue;
  const error = draft === null ? null : validate(draft);
  const onChange = (v: string) => {
    setDraft(v);
    if (validate(v) === null) commit(v);
  };
  return { value, error, onChange, reset: () => setDraft(null) };
}
