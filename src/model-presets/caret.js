/**
 * Composer caret memory for menu interactions.
 *
 * Opening the model menu blurs the draft editor. Lexical restores its stored
 * selection when the editor is focused again, but the stored selection can be
 * stale or absent depending on when the editor last had focus. Track the native
 * selection while it sits in a composer and re-apply that exact range after the
 * keyboard is returned, so a menu pick resumes where the caret was left.
 */
const COMPOSER_CARD = '[data-composer-card]';
const EDITOR = '[contenteditable="true"]';

let saved = null;
let target = null;
let installed = false;

function documentOf() {
  return typeof document === 'undefined' ? null : document;
}

function windowOf() {
  return typeof window === 'undefined' ? null : window;
}

/** The composer editor element a node belongs to, or null outside composers. */
function editorOf(node) {
  if (node === null || node === undefined) return null;
  const element = node.nodeType === 1 ? node : node.parentElement;
  if (!element || typeof element.closest !== 'function') return null;
  let editor = null;
  try {
    editor = element.closest(EDITOR);
  } catch (error) {
    return null;
  }
  if (!editor || typeof editor.closest !== 'function') return null;
  try {
    return editor.closest(COMPOSER_CARD) === null ? null : editor;
  } catch (error) {
    return null;
  }
}

function currentSelection() {
  const view = windowOf();
  if (!view || typeof view.getSelection !== 'function') return null;
  let selection = null;
  try {
    selection = view.getSelection();
  } catch (error) {
    return null;
  }
  return selection && selection.rangeCount > 0 ? selection : null;
}

function onSelectionChange() {
  const selection = currentSelection();
  if (selection === null) return;
  let range = null;
  try {
    range = selection.getRangeAt(0);
  } catch (error) {
    return;
  }
  const editor = editorOf(range.startContainer);
  if (editor === null || editor !== editorOf(range.endContainer)) return;
  try {
    saved = { editor, range: range.cloneRange() };
  } catch (error) {
    /* a detached range is simply not remembered */
  }
}

/** Remember the composer caret while a selection moves through it. */
function installCaretTracking() {
  if (installed) return () => {};
  const document = documentOf();
  if (document === null || typeof document.addEventListener !== 'function') return () => {};
  installed = true;
  document.addEventListener('selectionchange', onSelectionChange);
  return () => {
    installed = false;
    saved = null;
    target = null;
    if (typeof document.removeEventListener !== 'function') return;
    try {
      document.removeEventListener('selectionchange', onSelectionChange);
    } catch (error) {
      /* ignore */
    }
  };
}

/** Freeze the last remembered caret so focus changes cannot overwrite it. */
function freezeCaret() {
  target = saved;
}

/** Re-apply the remembered caret when the saved editor currently holds focus. */
function restoreCaret() {
  const frozen = target !== null ? target : saved;
  if (frozen === null) return false;
  const document = documentOf();
  const view = windowOf();
  if (document === null || view === null) return false;
  const { editor, range } = frozen;
  if (!editor || editor.isConnected === false) return false;
  const active = document.activeElement;
  const focused = active === editor
    || (active !== null && active !== undefined
      && typeof editor.contains === 'function' && editor.contains(active));
  if (!focused) return false;
  const selection = currentSelection();
  if (selection === null) return false;
  try {
    selection.removeAllRanges();
    selection.addRange(range);
    return true;
  } catch (error) {
    return false;
  }
}

/**
 * Focus the session composer and re-apply its remembered caret. Lexical may
 * settle its own selection asynchronously after focus, so retry once on the
 * next tick; the retry is harmless when the caret already matches.
 * @returns whether the composer was focused.
 */
function returnToComposer(controller) {
  if (!controller || typeof controller.focusComposer !== 'function') return false;
  freezeCaret();
  let focused = false;
  try {
    focused = controller.focusComposer() === true;
  } catch (error) {
    focused = false;
  }
  if (!focused) return false;
  restoreCaret();
  if (typeof setTimeout === 'function') {
    setTimeout(() => { restoreCaret(); }, 0);
  }
  return true;
}

export { installCaretTracking, restoreCaret, returnToComposer };
