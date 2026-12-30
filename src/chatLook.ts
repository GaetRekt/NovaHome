// The looks of the Messages page (src/chatPage.tsx): pure, nothing imported, so it also runs as it is in a plain browser
// page or under Node. An inline `box-shadow` for the open conversation's mint edge would hide the focus ring (the page does not
// load the charter's focus rules), so its edge goes
// through the charter's custom property (`mark`: ui/charter.ts CX_ON_MARK), which the ring of the focus adds to itself
// (cxFocusRules): « open » and « focused » combine, as every choice in place of the charter.

/** One line of the recent chats: the open one has the lighter ground and the mint edge on its left. */
export function recentLook(current: boolean, t: { surfaceFocus: string; accent: string }, mark: string): Record<string, string> {
  return current ? { background: t.surfaceFocus, [mark]: `inset 3px 0 0 ${t.accent}`, boxShadow: `var(${mark})` } : { background: 'transparent', boxShadow: 'none' };
}

/** The page's own rules, after the charter's (ui/console.tsx CX_CSS, which ends with the rings): the ring comes from the
 * charter, the page only keeps its smaller lift and the ground of a focused line. */
export function chatCss(t: { surfaceFocus: string; surface: string; text: string; line: string; accent: string; dim: string }): string {
  return `
.nc-scroll{scrollbar-width:none;}
.nc-scroll::-webkit-scrollbar{display:none;}
.nc-msg,.nc-quick,.nc-recent,.nf-pill{transition:transform .22s cubic-bezier(.2,.8,.2,1), box-shadow .22s cubic-bezier(.2,.8,.2,1), background .22s ease;}
.nc-root .cx-focus{transform:translateY(-2px);}
.nc-root .nc-quick.cx-focus,.nc-root .nc-recent.cx-focus,.nc-root .nf-pill-plain.cx-focus{background:${t.surfaceFocus} !important;}
.nc-root .SliderTrack{--left-track-color:${t.accent};}
.nc-input input{background:${t.surface} !important;color:${t.text} !important;border:1px solid ${t.line} !important;border-radius:999px !important;padding:14px 24px !important;font-size:calc(18px * var(--cx-text-scale, 1)) !important;}
.nc-input input:focus{border-color:${t.accent} !important;background:${t.surfaceFocus} !important;}
.nc-input input::placeholder{color:${t.dim};}`;
}
