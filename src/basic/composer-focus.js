import { readLocation } from '../utils.js';

// DSH keeps the draft element mounted while the Session bound to it changes.
const COMPOSER_EDITOR = '[data-composer-card] [data-composer-input][contenteditable="true"]';
const COMPOSER_SESSION = '[data-conversation-session]';

function composerEditorOf(node) {
  const element = node?.nodeType === 1 ? node : node?.parentElement;
  return element?.closest?.(COMPOSER_EDITOR) ?? null;
}

function composerSessionOf(element) {
  return element?.closest?.(COMPOSER_SESSION)?.getAttribute('data-conversation-session') ?? null;
}

function composerIsVisible(editor) {
  if (editor.isConnected === false || editor.closest('[inert], [hidden], [aria-hidden="true"], [aria-disabled="true"]')) return false;
  if (typeof editor.checkVisibility === 'function') return editor.checkVisibility({ visibilityProperty: true });
  return typeof editor.getClientRects !== 'function' || editor.getClientRects().length > 0;
}

function composerSelection(doc) {
  return doc.getSelection?.() ?? doc.defaultView?.getSelection?.() ?? null;
}

/** Restore a valid selection in the focused editor, including backward selections. */
function restoreComposerSelection(doc, editor, memory) {
  if (composerEditorOf(doc.activeElement) !== editor || composerSessionOf(editor) !== memory.sessionId) return;
  const { anchorNode, anchorOffset, focusNode, focusOffset } = memory;
  if (composerEditorOf(anchorNode) !== editor || composerEditorOf(focusNode) !== editor) return;
  try {
    const selection = composerSelection(doc);
    if (!selection || (selection.anchorNode === anchorNode && selection.anchorOffset === anchorOffset
      && selection.focusNode === focusNode && selection.focusOffset === focusOffset)) return;
    if (typeof selection.setBaseAndExtent === 'function') {
      selection.setBaseAndExtent(anchorNode, anchorOffset, focusNode, focusOffset);
    } else {
      selection.collapse(anchorNode, anchorOffset);
      selection.extend(focusNode, focusOffset);
    }
  } catch {
    // The editor can replace its text nodes between focus and selection restoration.
  }
}

/** One focus operation for the basic command, model picks, and menu dismissal. */
function createComposerFocus(ctx) {
  let selections = new WeakMap();
  let tracking = null;
  let disposed = false;
  let revision = 0;

  function currentSession() {
    const location = readLocation(ctx);
    return location.panelId === null || location.panelId === 'conversation' ? location.sessionId : null;
  }

  function install() {
    if (tracking) return () => {};
    disposed = false;
    const doc = globalThis.document;
    const remember = () => {
      try {
        const selection = composerSelection(doc);
        if (!selection?.rangeCount) return;
        const { anchorNode, anchorOffset, focusNode, focusOffset } = selection;
        const editor = composerEditorOf(anchorNode);
        const sessionId = composerSessionOf(editor);
        if (!sessionId || composerEditorOf(focusNode) !== editor || composerEditorOf(doc.activeElement) !== editor) return;
        // A live Range moves into its parent when a Session replaces the draft.
        // Keep the original endpoints so Lexical takes over after a remount.
        selections.set(editor, { sessionId, anchorNode, anchorOffset, focusNode, focusOffset });
      } catch {
        // A detached selection has no editor to return to.
      }
    };
    doc?.addEventListener?.('selectionchange', remember);
    const stop = () => {
      if (tracking !== stop) return;
      doc?.removeEventListener?.('selectionchange', remember);
      tracking = null;
      selections = new WeakMap();
      disposed = true;
      ++revision;
    };
    tracking = stop;
    return stop;
  }

  /** A supplied id pins an asynchronous return to the Session that opened the menu. */
  function focus(expectedSessionId) {
    const sessionId = currentSession();
    const doc = globalThis.document;
    if (disposed || !doc || !sessionId || (expectedSessionId !== undefined && expectedSessionId !== sessionId)) return false;
    const request = ++revision;
    // SessionInput.focus() returns void even when its editor is unmounted. In a
    // browser verify the rendered owner and effect, including in split views.
    const canInspectFocus = 'activeElement' in doc && typeof doc.querySelectorAll === 'function';
    let editors = [];
    if (canInspectFocus) {
      editors = Array.from(doc.querySelectorAll(COMPOSER_EDITOR)).filter((editor) =>
        composerSessionOf(editor) === sessionId && composerIsVisible(editor));
      if (!editors.length) return false;
      if (editors.includes(composerEditorOf(doc.activeElement))) return true;
    }

    const remembered = new Map(editors.map((editor) => [editor, selections.get(editor)]));
    let requested = false;
    try {
      const sessions = ctx.sessions ?? ctx.get?.('sessions');
      const scope = sessions?.scope?.(sessionId);
      const input = scope?.get?.('conversation')?.input?.for?.(scope);
      if (typeof input?.focus === 'function') {
        input.focus();
        requested = true;
      }
    } catch {
      // The scoped service may have disappeared. Only its own visible editor is a fallback.
    }
    if (!canInspectFocus) return requested;
    let editor = composerEditorOf(doc.activeElement);
    if (!editors.includes(editor) && editors.length === 1 && currentSession() === sessionId) {
      try {
        editors[0].focus({ preventScroll: true });
      } catch {
        return false;
      }
      editor = composerEditorOf(doc.activeElement);
    }
    if (!editors.includes(editor) || composerSessionOf(editor) !== sessionId || currentSession() !== sessionId) return false;
    const memory = remembered.get(editor);
    if (memory?.sessionId === sessionId) {
      restoreComposerSelection(doc, editor, memory);
      // Lexical commits its focus selection in a microtask. Finish before the
      // next user gesture, and let a newer focus request or disposal win.
      queueMicrotask(() => {
        if (request === revision && currentSession() === sessionId) restoreComposerSelection(doc, editor, memory);
      });
    }
    return true;
  }

  return { install, focus };
}

export { composerSessionOf, createComposerFocus };
