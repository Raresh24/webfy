import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { createStarterSite, type SiteDocument } from "@webfy/schema";
import { MediaProvider } from "../src/editor/media/useMedia";
import { useEditor, type Editor } from "../src/editor/useEditor";

/**
 * Renders `ui(editor)` with a real useEditor, recording the coalesce key of every apply call.
 * Fields get the media library through a MediaProvider for site "s1" (nothing is fetched until it opens).
 */
export function setupEditor(
  ui: (ed: Editor) => ReactNode,
  initial: SiteDocument = createStarterSite("Cafe"),
  media: { isDemo?: boolean } = {},
) {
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
  render(
    <MediaProvider siteId="s1" isDemo={media.isDemo ?? false}>
      <Harness />
    </MediaProvider>,
  );
  return { ed: () => ref.current!, keys, user: userEvent.setup(), initial };
}
