import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { createStarterSite, type SiteDocument } from "@webfy/schema";
import { useEditor, type Editor } from "../src/editor/useEditor";

/** Renders `ui(editor)` with a real useEditor, recording the coalesce key of every apply call. */
export function setupEditor(ui: (ed: Editor) => ReactNode, initial: SiteDocument = createStarterSite("Cafe")) {
  const ref: { current: Editor | null } = { current: null };
  const keys: (string | undefined)[] = [];
  function Harness() {
    const editor = useEditor(initial);
    const apply: Editor["apply"] = (fn, opts) => {
      keys.push(opts?.key);
      editor.apply(fn, opts);
    };
    ref.current = editor;
    return <>{ui({ ...editor, apply })}</>;
  }
  render(<Harness />);
  return { ed: () => ref.current!, keys, user: userEvent.setup(), initial };
}
