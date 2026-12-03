export { escapeHtml, escapeAttr, safeUrl } from "./escape";
export { themeCss, PALETTES, FONT_PAIRS, type Palette, type FontPair } from "./theme";
export { BASE_CSS } from "./css";
export {
  RenderError,
  makeRenderContext,
  pageHref,
  type RenderContext,
  type RenderErrorCode,
  type SectionDefinition,
} from "./types";
export { renderInline, renderRichText } from "./inline";
export {
  SECTION_TYPES,
  renderSection,
  isSectionType,
  type SectionType,
  type PropsOf,
  type SectionPropsMap,
} from "./sections/index";
export type { NavbarProps } from "./sections/navbar";
export type { HeroProps } from "./sections/hero";
export type { TextProps } from "./sections/text";
export type { FooterProps } from "./sections/footer";
