import { useState } from "react";

/**
 * A text input whose document value may only hold valid text. While the input is being edited the
 * typed text lives in a local draft (so an invalid value, or a trailing space that trimming would
 * drop, stays on screen) and every valid value is committed. Blur drops the draft, so the input
 * shows the document again.
 */
export function useDraft(
  docValue: string,
  validate: (v: string) => string | null,
  commit: (v: string) => void,
  opts?: { /** Commit only on blur or Enter (valid values only) instead of on every keystroke. */ onBlurOnly?: boolean },
) {
  const [draft, setDraft] = useState<string | null>(null);
  const value = draft ?? docValue;
  const error = draft === null ? null : validate(draft);
  const onChange = (v: string) => {
    setDraft(v);
    if (!opts?.onBlurOnly && validate(v) === null) commit(v);
  };
  // Commit the draft if it is valid. An invalid draft is dropped on blur (the input shows the document again).
  const submit = (): boolean => {
    if (draft === null) return true;
    if (validate(draft) !== null) return false;
    commit(draft);
    setDraft(null);
    return true;
  };
  const onBlur = () => {
    if (opts?.onBlurOnly) submit();
    setDraft(null);
  };
  return { value, error, onChange, reset: onBlur, submit };
}
