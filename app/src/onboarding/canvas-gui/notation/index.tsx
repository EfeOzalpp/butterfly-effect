// src/onboarding/canvas-gui/notation/index.tsx
// Notation view: the editor scene's rules as editable text, one tab per scene-rule section.
// A transparent textarea sits exactly over the colour-highlighted text, so typing edits
// the real text while the colours render underneath. Save appears once the text changes,
// is enabled only when the tab's rules pass, and applies the result to the canvas.

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useShallow } from "zustand/react/shallow";

import { usePreferences } from "../../../app-core/state/context/preferences-context";
import { Button } from "../../../app-core/ui-generics/Button";
import { useEditorStateStore } from "../state/editorStateStore";
import { anchorLineIndexes, subAnchorLineIndexes } from "./lib/anchors";
import { highlightLines } from "./lib/highlight";
import styles from "./notation.module.css";
import { NOTATION_SECTIONS, type NotationAnchor } from "./sections";

const INDENT = "  ";
const NO_ANCHORS: readonly NotationAnchor[] = [];
const NO_LINES: readonly (number | null)[] = [];

interface NotationPageProps {
  width: number;
  height: number;
}

/** character offset of a 1-based line/col in text */
function offsetOf(text: string, line: number, col: number) {
  const lines = text.split("\n");
  let offset = 0;
  for (let i = 0; i < Math.min(line - 1, lines.length); i++) offset += lines[i].length + 1;
  return Math.min(text.length, offset + col - 1);
}

export default function NotationPage({ width, height }: NotationPageProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const section = NOTATION_SECTIONS[activeIdx];
  const { draft, saved, deviceLayouts, canvasSizes, zoneSets, setNotationDraft } = useEditorStateStore(
    useShallow((s) => ({
      draft: s.notationDrafts[section.id],
      saved: s.notationSaved[section.id],
      deviceLayouts: s.deviceLayouts,
      canvasSizes: s.canvasSizes,
      zoneSets: s.zoneSets,
      setNotationDraft: s.setNotationDraft,
    }))
  );

  const scrollRef = useRef<HTMLDivElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const pendingCaretRef = useRef<number | null>(null);
  const [activeAnchor, setActiveAnchor] = useState(0);
  const [activeSub, setActiveSub] = useState(0);

  // what Save compares against: the last save this session, else the file as written,
  // kept in step with shared editor state (e.g. Canvas Padding follows the Rows sliders)
  const { darkMode: appDarkMode } = usePreferences();
  const written = saved ?? section.text ?? "";
  const isSaved = saved !== undefined;
  const baseline = useMemo(
    () => (section.live
      ? section.live(written, { layouts: deviceLayouts, sizes: canvasSizes, zones: zoneSets, appDarkMode, saved: isSaved })
      : written),
    [section, written, deviceLayouts, canvasSizes, zoneSets, appDarkMode, isSaved]
  );
  const text = draft ?? baseline;
  const changed = text !== baseline;

  const lines = useMemo(() => highlightLines(text), [text]);
  const check = useMemo(() => section.check(text), [section, text]);
  const errorLines = useMemo(
    () => new Set(check.ok ? [] : check.errors.map((e) => e.line)),
    [check]
  );
  const anchorLines = useMemo(
    () => anchorLineIndexes(text, section.anchors.map((a) => a.key)),
    [text, section.anchors]
  );
  const subAnchors = section.subAnchors ?? NO_ANCHORS;
  // subLines[section][sub]: where each sub link (e.g. Night) starts inside each section
  const subLines = useMemo(
    () => subAnchorLineIndexes(text, anchorLines, subAnchors.map((a) => a.key)),
    [text, anchorLines, subAnchors]
  );
  const activeSubLines = subLines[activeAnchor] ?? NO_LINES;

  /** top of a line inside the scroll area, measured from its line number */
  const lineTop = (lineIdx: number) => {
    const el = gutterRef.current?.children[lineIdx];
    return el instanceof HTMLElement ? el.offsetTop : null;
  };

  // While a clicked jump is smooth-scrolling, the underline stays on the clicked section.
  // Without this, scrolling down passes through the previous section first and the
  // underline flickers back to it until the scroll lands.
  const jumpLockRef = useRef<{ top: number; timer: number } | null>(null);
  const releaseJumpLock = () => {
    const lock = jumpLockRef.current;
    if (!lock) return;
    window.clearTimeout(lock.timer);
    jumpLockRef.current = null;
  };
  useEffect(() => releaseJumpLock, []);

  /** smooth-scrolls a line to the top, holding the underlines until it lands; false if it can't */
  const scrollToLine = (lineIdx: number | null | undefined) => {
    const scroll = scrollRef.current;
    const top = lineIdx == null ? null : lineTop(lineIdx);
    if (!scroll || top === null) return false;

    // the last section may not be able to reach the top: aim for where the scroll can stop
    const target = Math.min(top, scroll.scrollHeight - scroll.clientHeight);
    releaseJumpLock();
    // safety net in case the scroll is interrupted without a wheel/touch (e.g. layout change)
    jumpLockRef.current = { top: target, timer: window.setTimeout(releaseJumpLock, 1500) };
    scroll.scrollTo({ top: target, behavior: "smooth" });
    return true;
  };

  const jumpTo = (anchorIdx: number) => {
    if (!scrollToLine(anchorLines[anchorIdx])) return;
    setActiveAnchor(anchorIdx);
    setActiveSub(0);
  };

  // e.g. Night: within the section the first nav has underlined
  const jumpToSub = (subIdx: number) => {
    if (!scrollToLine(activeSubLines[subIdx])) return;
    setActiveSub(subIdx);
  };

  // underline follows the reading position: the last section whose start has scrolled to the top
  const syncActiveAnchor = () => {
    const scroll = scrollRef.current;
    if (!scroll || anchorLines.length === 0) return;

    const lock = jumpLockRef.current;
    if (lock) {
      // still travelling to the clicked section: keep its underline
      if (Math.abs(scroll.scrollTop - lock.top) > 1) return;
      releaseJumpLock();
      return;
    }

    const atBottom = scroll.scrollTop + scroll.clientHeight >= scroll.scrollHeight - 2;
    const reached = (lineIdx: number | null) => {
      const top = lineIdx === null ? null : lineTop(lineIdx);
      return top !== null && (top <= scroll.scrollTop + 4 || (atBottom && top < scroll.scrollTop + scroll.clientHeight));
    };
    let next = 0;
    anchorLines.forEach((lineIdx, i) => { if (reached(lineIdx)) next = i; });
    // then the same inside that section for the second nav
    let nextSub = 0;
    (subLines[next] ?? NO_LINES).forEach((lineIdx, i) => { if (reached(lineIdx)) nextSub = i; });
    setActiveAnchor(next);
    setActiveSub(nextSub);
  };

  // restore the caret after an edit made in code (Tab indent) re-renders the textarea
  useLayoutEffect(() => {
    const caret = pendingCaretRef.current;
    if (caret === null || !inputRef.current) return;
    pendingCaretRef.current = null;
    inputRef.current.setSelectionRange(caret, caret);
  });

  // typing back to the saved text drops the draft, so later slider changes still show up
  const setText = (next: string) => { setNotationDraft(section.id, next === baseline ? null : next); };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Escape") {
      event.currentTarget.blur();
      return;
    }
    // Tab indents instead of leaving the field (Escape, then Tab, moves focus on)
    if (event.key === "Tab" && !event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      const { selectionStart, selectionEnd } = event.currentTarget;
      setText(text.slice(0, selectionStart) + INDENT + text.slice(selectionEnd));
      pendingCaretRef.current = selectionStart + INDENT.length;
    }
  };

  const goTo = (line: number, col: number) => {
    const input = inputRef.current;
    const scroll = scrollRef.current;
    if (!input || !scroll) return;

    const caret = offsetOf(text, line, col);
    input.focus({ preventScroll: true });
    input.setSelectionRange(caret, caret);

    const top = lineTop(line - 1);
    if (top !== null) scroll.scrollTo({ top: Math.max(0, top - scroll.clientHeight / 3), behavior: "smooth" });
  };

  const save = () => {
    // the store has every tab's save action; each tab calls its own
    if (check.ok) check.save(useEditorStateStore.getState());
  };

  const switchTab = (idx: number) => {
    releaseJumpLock();
    setActiveIdx(idx);
    setActiveAnchor(0);
    setActiveSub(0);
    scrollRef.current?.scrollTo({ top: 0 });
  };

  return (
    // Presses stay on the page: with Move active the workspace would start a pan and capture
    // the pointer, and the tab or text clicked would never get its click. The middle button
    // still reaches the workspace, which pans the page with it.
    <section
      className={styles.page}
      style={{ width, height }}
      aria-label="Scene notation"
      onPointerDown={(e) => { if (e.button !== 1) e.stopPropagation(); }}
    >
      <header className={styles.header}>
        <div className={styles.tabs} role="tablist" aria-label="Scene rule sections">
          {NOTATION_SECTIONS.map((s, i) => {
            const active = i === activeIdx;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`ui-toggle-option ui-toggle-option--accent${active ? " is-active" : ""}`}
                onClick={() => { switchTab(i); }}
              >
                {s.label}
              </button>
            );
          })}
        </div>
        <span className={styles.sourcePath}>{section.sourcePath}</span>
      </header>

      <div className={styles.body} role="tabpanel" aria-label={`${section.label} notation`}>
        {section.text === null ? (
          <p className={styles.missing}>
            Couldn&apos;t read the rules object from {section.sourcePath}.
          </p>
        ) : (
          <>
            {/* quick-jump bar only for tabs that have sections to jump between;
                without it the text starts right under the header */}
            {section.anchors.length > 0 && (
              <nav className={styles.anchors} aria-label={`${section.label} sections`}>
                {section.anchors.map((anchor, i) => {
                  const active = i === activeAnchor;
                  return (
                    <button
                      key={anchor.key}
                      type="button"
                      className={`${styles.anchor}${active ? ` ${styles.anchorActive}` : ""}`}
                      aria-current={active ? "location" : undefined}
                      disabled={anchorLines[i] === null}
                      onClick={() => { jumpTo(i); }}
                    >
                      {anchor.label}
                    </button>
                  );
                })}
                {subAnchors.length > 0 && (
                  <>
                    <span className={styles.anchorDivider} aria-hidden="true" />
                    {subAnchors.map((anchor, i) => {
                      const active = i === activeSub;
                      return (
                        <button
                          key={anchor.key}
                          type="button"
                          className={`${styles.anchor}${active ? ` ${styles.anchorActive}` : ""}`}
                          aria-current={active ? "location" : undefined}
                          disabled={activeSubLines[i] == null}
                          onClick={() => { jumpToSub(i); }}
                        >
                          {anchor.label}
                        </button>
                      );
                    })}
                  </>
                )}
              </nav>
            )}

            {/* out of flow (pinned to the body's top right), so appearing never moves the text;
                shows once the text changes, enabled only when the tab's rules pass */}
            {changed && (
              <Button
                variant="primary"
                baseClassName={styles.saveButton}
                disabled={!check.ok}
                onClick={save}
                title={check.ok ? "Save and show it on the canvas" : "Fix the notation errors to save"}
              >
                Save
              </Button>
            )}

            {/* wheel/touch means the user took over the scroll: stop holding the clicked section */}
            <div
              ref={scrollRef}
              className={styles.scroll}
              onScroll={syncActiveAnchor}
              onWheel={releaseJumpLock}
              onTouchStart={releaseJumpLock}
            >
              <div className={styles.editor}>
                <div ref={gutterRef} className={styles.gutter} aria-hidden="true">
                  {lines.map((_, lineIdx) => (
                    <div key={lineIdx} className={`${styles.gutterLine}${errorLines.has(lineIdx + 1) ? ` ${styles.gutterError}` : ""}`}>
                      {lineIdx + 1}
                    </div>
                  ))}
                </div>
                <div className={styles.stack}>
                  <pre className={styles.highlight} aria-hidden="true">
                    {lines.map((spans, lineIdx) => (
                      <div key={lineIdx} className={styles.line}>
                        {spans.map((span, spanIdx) => (
                          <span key={spanIdx} className={styles[span.role]}>{span.text}</span>
                        ))}
                      </div>
                    ))}
                  </pre>
                  <textarea
                    ref={inputRef}
                    className={styles.input}
                    value={text}
                    onChange={(e) => { setText(e.target.value); }}
                    onKeyDown={handleKeyDown}
                    aria-label={`${section.label} notation, ${section.sourcePath}`}
                    aria-invalid={!check.ok}
                    spellCheck={false}
                    autoCapitalize="off"
                    autoComplete="off"
                    autoCorrect="off"
                    wrap="off"
                  />
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {!check.ok && section.text !== null && (
        <ul className={styles.errors} aria-label="Notation errors" aria-live="polite">
          {check.errors.map((error, i) => (
            <li key={i}>
              <button type="button" className={styles.errorItem} onClick={() => { goTo(error.line, error.col); }}>
                <span className={styles.errorPos}>{error.line}:{error.col}</span>
                <span>{error.message}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
