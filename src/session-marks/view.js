/** React surfaces for session marks: settings page, row controls and toast. */
import { SM_ATTENTION_ID, SM_PAGE_SIZE, SM_TOGGLE_ID } from './constants.js';
import {
  clampPageWindowStart,
  pickerKeyForOffset,
  pickerNumberIndex,
  pickerPageBounds,
  pickerPageIndexForKey,
  pickerPageKey,
  pickerPageKeyRange,
} from './engine.js';
import { fixedPageKey, pageOwnsKeys, useFixedPageKeys } from '../toolset/context-keys.js';
import { formatText } from '../toolset/routing.js';
import { createSettingsSwitch, settingsField, settingsSection } from '../toolset/settings.js';
import { useShortcutEditor } from '../toolset/shortcut-editor.js';

/** Ctrl+click (or Cmd+click on macOS) solos one attention filter pill. */
function isSoloFilterClick(event, isMac) {
  if (!event || event.altKey || event.shiftKey || event.getModifierState?.('AltGraph')) return false;
  return isMac
    ? Boolean(event.metaKey && !event.ctrlKey)
    : Boolean(event.ctrlKey && !event.metaKey);
}

const SMK_SINGLE_WIDTH = 404;
const SMK_COL_WIDTH = 296;
const SMK_COL_MIN_WIDTH = 264;
const SMK_COL_GAP = 8;
const SMK_PANEL_PAD = 16;
const SMK_MAX_TILED_COLS = 4;
const SMK_SIDEBAR_LOCATE_ATTR = 'data-smk-sidebar-locate';
/** Grace period so the pointer can travel from the attention panel to the sidebar. */
const SMK_LOCATE_RESTORE_MS = 180;

/** Find a rendered Workspace-browser row by its full `data-row-key` value. */
function findSidebarRow(doc, key, scanPrefix) {
  if (!doc || typeof key !== 'string' || key === '') return null;
  if (typeof doc.querySelector === 'function') {
    const escaped = typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
      ? CSS.escape(key)
      : key.replace(/["\\]/gu, '\\$&');
    try {
      const direct = doc.querySelector(`[data-row-key="${escaped}"]`);
      if (direct) return direct;
    } catch (error) {
      /* fall through to attribute scan */
    }
  }
  if (typeof doc.querySelectorAll !== 'function') return null;
  try {
    const rows = doc.querySelectorAll(scanPrefix);
    for (const row of rows) {
      if (row && typeof row.getAttribute === 'function' && row.getAttribute('data-row-key') === key) {
        return row;
      }
    }
  } catch (error) {
    return null;
  }
  return null;
}

/** Locate a rendered session row in DSH's left workspace sidebar by session id. */
function findSidebarSessionRow(doc, sessionId) {
  if (typeof sessionId !== 'string' || sessionId === '') return null;
  return findSidebarRow(doc, `session:${sessionId}`, '[data-row-key^="session:"]');
}

/** Locate the workspace group header that owns a session's rows. */
function findSidebarWorkspaceHeader(doc, workspaceId) {
  if (typeof workspaceId !== 'string' || workspaceId === '') return null;
  return findSidebarRow(doc, `workspace:${workspaceId}`, '[data-row-key^="workspace:"]');
}

/** The scrolling sidebar viewport, when the host exposes it. */
function findSidebarScrollport(doc) {
  if (!doc) return null;
  if (typeof doc.querySelector === 'function') {
    try {
      const direct = doc.querySelector('[data-sidebar-scrollport]');
      if (direct) return direct;
    } catch (error) {
      /* fall through to the attribute scan */
    }
  }
  if (typeof doc.querySelectorAll !== 'function') return null;
  try {
    return doc.querySelectorAll('[data-sidebar-scrollport]')[0] ?? null;
  } catch (error) {
    return null;
  }
}

/** Reveal a sidebar row only when outside the clear viewport (above the 24px bottom fade). */
function revealSidebarRow(row) {
  if (!row || typeof row.scrollIntoView !== 'function') return;
  const scrollport = typeof row.closest === 'function' ? row.closest('[data-sidebar-scrollport]') : null;
  if (scrollport && typeof scrollport.getBoundingClientRect === 'function' && typeof row.getBoundingClientRect === 'function') {
    const portRect = scrollport.getBoundingClientRect();
    const rowRect = row.getBoundingClientRect();
    if (portRect.height > 0 && rowRect.height > 0
        && rowRect.top >= portRect.top + 4 && rowRect.bottom <= portRect.bottom - 24) {
      return;
    }
    row.scrollIntoView({ block: 'center', inline: 'nearest' });
    return;
  }
  row.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

/** Remove the temporary sidebar-locate marker from one row and any strays. */
function clearSidebarLocate(doc, row) {
  try {
    row?.removeAttribute?.(SMK_SIDEBAR_LOCATE_ATTR);
    if (doc && typeof doc.querySelectorAll === 'function') {
      for (const stray of doc.querySelectorAll(`[${SMK_SIDEBAR_LOCATE_ATTR}]`)) {
        stray?.removeAttribute?.(SMK_SIDEBAR_LOCATE_ATTR);
      }
    }
  } catch (error) {
    /* ignore */
  }
}

function smkPendingLabels(t, kind) {
  if (kind === 'approval') {
    return { full: t('picker.pending.approval'), short: t('picker.pendingShort.approval') };
  }
  if (kind === 'plan-review') {
    return { full: t('picker.pending.planReview'), short: t('picker.pendingShort.planReview') };
  }
  if (kind === 'question') {
    return { full: t('picker.pending.question'), short: t('picker.pendingShort.question') };
  }
  return { full: t('picker.pending'), short: t('picker.pending') };
}

/**
 * Box height of one surface with its own inline height lock lifted. The panel
 * pins its box for as long as it stays open, so measuring the pinned box would
 * feed that pin back into itself and let small rounding or box-model
 * differences creep the panel taller on every measurement.
 */
function smkNaturalHeight(node) {
  if (!node || typeof node.getBoundingClientRect !== 'function') return 0;
  // A host without a style object has no lock to lift; measure it as-is.
  const style = node.style ?? null;
  const lockedMinHeight = style ? style.minHeight : '';
  const lockedHeight = style ? style.height : '';
  if (style) {
    style.minHeight = '0px';
    style.height = 'auto';
  }
  const height = node.getBoundingClientRect().height;
  if (style) {
    style.minHeight = lockedMinHeight;
    style.height = lockedHeight;
  }
  return typeof height === 'number' && height > 0 ? height : 0;
}

function useMarked(React, controller, sessionId, hideWithoutButton = false) {
  // null hides the hover action. The trailing indicator only follows the mark.
  const readMark = () => hideWithoutButton && !controller.showRowButton() ? null : controller.isMarked(sessionId);
  const [marked, setMarked] = React.useState(readMark);
  React.useEffect(() => {
    const sync = () => setMarked(readMark());
    const unsubscribe = controller.subscribe(sync);
    sync();
    return unsubscribe;
  }, [sessionId, hideWithoutButton]);
  return marked;
}

/** Settings for the sidebar action, attention-list position and shortcut bindings. */
function createSessionMarksSettings(React, controller, t) {
  const h = React.createElement;
  const Switch = createSettingsSwitch(React);

  return function SessionMarksSettings(props) {
    const tr = props && typeof props.t === 'function' ? props.t : t;
    const [, bump] = React.useState(0);
    const shortcutDisabledHint = props?.shortcutDisabledHint;
    const editor = useShortcutEditor(React, props?.shortcutPreferences, shortcutDisabledHint, props?.shortcutT || tr);
    React.useEffect(() => controller.subscribe(() => bump((value) => value + 1)), []);

    const anchor = controller.anchor();
    const positions = h('div', { className: 'dnt-segments', role: 'group', 'aria-label': tr('config.anchor') },
      ...['top', 'bottom'].map((position) => h('button', {
        key: position,
        type: 'button',
        className: 'dnt-segment',
        'aria-pressed': anchor === position,
        onClick: () => controller.setAnchor(position),
      }, tr(position === 'top' ? 'config.anchorTop' : 'config.anchorBottom'))),
    );

    return h('div', { className: 'dnt-settings', 'data-dsh-nav-history': 'session-marks' },
      settingsSection(h, 'general', tr('config.general'), null,
        settingsField(h, 'row-button', tr('config.showRowButton'), tr('config.showRowButtonHint'), h(Switch, {
          checked: controller.showRowButton(),
          label: tr('config.showRowButton'),
          onChange: (value) => controller.setShowRowButton(value),
        })),
        settingsField(h, 'anchor', tr('config.anchor'), tr('config.anchorHint'), positions),
      ),
      settingsSection(h, 'shortcuts', tr('config.shortcuts'), shortcutDisabledHint || tr('config.shortcutHint'),
        editor.row(SM_TOGGLE_ID, tr('shortcut.toggle')),
        editor.row(SM_ATTENTION_ID, tr('shortcut.attention')),
      ),
    );
  };
}

/** Hover action for one session row: a flag that toggles the mark. */
function createSessionMarkRowButton(React, controller, t) {
  const h = React.createElement;

  return function SessionMarkRowButton(props) {
    const sessionId = props && typeof props.sessionId === 'string' ? props.sessionId : null;
    const marked = useMarked(React, controller, sessionId, true);
    if (marked === null) return null;
    const label = marked ? t('row.unmark') : t('row.mark');
    return h('button', {
      type: 'button',
      className: `smk-row-btn${marked ? ' is-on' : ''}`,
      title: label,
      'aria-label': label,
      'aria-pressed': marked ? 'true' : 'false',
      onClick: () => controller.toggle(sessionId),
    }, h('span', { className: 'smk-glyph', 'aria-hidden': 'true' }, marked ? '⚑' : '⚐'));
  };
}

/** Persisted indicator after a marked row's time label. */
function createSessionMarkIndicator(React, controller, t) {
  const h = React.createElement;

  return function SessionMarkIndicator(props) {
    const sessionId = props && typeof props.sessionId === 'string' ? props.sessionId : null;
    const marked = useMarked(React, controller, sessionId);
    if (!marked) return null;
    return h('span', {
      className: 'smk-indicator',
      title: t('row.marked'),
      'aria-label': t('row.marked'),
      'data-session-marked': 'true',
    }, '⚑');
  };
}


/** Native context-menu glyph for the mark action. */
function createSessionMarkMenuIcon(React) {
  const h = React.createElement;
  return function SessionMarkMenuIcon() {
    return h('svg', {
      viewBox: '0 0 16 16',
      width: 16,
      height: 16,
      fill: 'none',
      'aria-hidden': 'true',
    }, h('path', {
      d: 'M4 2.6h8v10.8L8 10.7l-4 2.7V2.6Z',
      stroke: 'currentColor',
      strokeWidth: 1.4,
      strokeLinejoin: 'round',
    }));
  };
}
/** Short-lived toast for no-mark / no-session feedback. */
function createSessionMarkToast(React, controller) {
  const h = React.createElement;

  return function SessionMarkToast() {
    const [toast, setToast] = React.useState(() => controller.getToast());
    React.useEffect(() => controller.subscribe(() => setToast(controller.getToast())), []);
    if (!toast) return null;
    return h('div', {
      className: 'smk-toast',
      role: 'status',
      'aria-live': 'polite',
      'data-dsh-nav-history': 'session-marks-toast',
    }, toast.text);
  };
}

/** Compact attention dock: the unified detail list expands above it. */
function createSessionAttentionHud(React, controller, t, preferences, shortcuts) {
  const h = React.createElement;
  const useLayoutEffect = React.useLayoutEffect ?? React.useEffect;
  const runningSpinner = (key, size) => h('svg', {
    key,
    className: 'smk-running-spinner',
    'data-state': 'ongoing',
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    'aria-hidden': 'true',
  }, h('g', { key: 'motion', className: 'smk-running-spin' }, [
    h('circle', { key: 'track', className: 'smk-running-track', cx: 12, cy: 12, r: 9.5 }),
    h('circle', { key: 'arc', className: 'smk-running-arc', cx: 12, cy: 12, r: 9.5 }),
  ]));
  const completedDot = (key, size) => h('span', {
    key,
    className: 'smk-state-dot',
    'data-state': 'done',
    style: { width: `${size}px`, height: `${size}px` },
    'aria-hidden': 'true',
  });
  const warningDot = (key, size) => h('span', {
    key,
    className: 'smk-state-dot',
    'data-state': 'warning',
    style: { width: `${size}px`, height: `${size}px` },
    'aria-hidden': 'true',
  });
  const mutedFilterIcon = (key) => h('svg', {
    key,
    className: 'smk-attn-muted-icon',
    viewBox: '0 0 16 16',
    width: 14,
    height: 14,
    fill: 'none',
    'aria-hidden': 'true',
  }, h('path', {
    d: 'M2.5 3.5h11l-4.2 4.9v3.6l-2.6 1.2V8.4L2.5 3.5Z',
    stroke: 'currentColor',
    strokeWidth: 1.35,
    strokeLinejoin: 'round',
  }));
  const locateIcon = (key) => h('svg', {
    key,
    className: 'smk-attn-locate-icon',
    viewBox: '0 0 16 16',
    width: 11,
    height: 11,
    fill: 'none',
    'aria-hidden': 'true',
  }, [
    h('circle', { key: 'ring', cx: 8, cy: 8, r: 4.5, stroke: 'currentColor', strokeWidth: 1.5 }),
    h('circle', { key: 'dot', cx: 8, cy: 8, r: 1.5, fill: 'currentColor' }),
    h('path', {
      key: 'ticks',
      d: 'M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2',
      stroke: 'currentColor',
      strokeWidth: 1.5,
      strokeLinecap: 'round',
    }),
  ]);

  return function SessionAttentionHud() {
    const [, bump] = React.useState(0);
    const [left, setLeft] = React.useState(12);
    const [bottom, setBottom] = React.useState(48);
    const [hintMinHeight, setHintMinHeight] = React.useState(0);
    const [filterHovered, setFilterHovered] = React.useState(false);
    const [filterFocused, setFilterFocused] = React.useState(false);
    const [locateHovered, setLocateHovered] = React.useState(false);
    const [locateFocused, setLocateFocused] = React.useState(false);
    const [previewSessionId, setPreviewSessionId] = React.useState(null);
    const [viewportSize, setViewportSize] = React.useState(() => {
      const win = typeof window !== 'undefined' ? window : null;
      const width = win && typeof win.innerWidth === 'number' && win.innerWidth > 0 ? win.innerWidth : 1280;
      const height = win && typeof win.innerHeight === 'number' && win.innerHeight > 0 ? win.innerHeight : 800;
      return { width, height };
    });
    const rootRef = React.useRef(null);
    const panelRef = React.useRef(null);
    const hintRef = React.useRef(null);
    const toggleRef = React.useRef(null);
    const locatedRowRef = React.useRef(null);
    const lastLocatedIdRef = React.useRef(null);
    const locateRestoreRef = React.useRef(null);
    const locatePreviewRef = React.useRef(null);
    const locateFinishTimerRef = React.useRef(null);
    const locatePointerInSidebarRef = React.useRef(false);
    const locateCommitRef = React.useRef(false);
    const lastPointerPosRef = React.useRef({ x: null, y: null });
    const pointerSuppressedRef = React.useRef(false);
    const previousFocus = React.useRef(null);
    const restoreOnClose = React.useRef(true);
    const keyboardMoveRef = React.useRef(false);
    const windowStartRef = React.useRef(0);
    const hintId = React.useId();
    React.useEffect(() => controller.subscribe(() => bump((value) => value + 1)), []);
    const picker = controller.getMarkPicker();
    const open = picker !== null;
    const panelItems = picker?.items ?? [];
    const panelItemIds = panelItems.map((entry) => entry.sessionId).join('\u0000');
    const panelIndex = picker?.index ?? 0;
    const activeItemId = panelItems[panelIndex]?.sessionId ?? '';
    const totalPages = picker?.pageCount ?? 0;
    const activePage = picker?.page ?? 0;
    const anchor = controller.anchor();
    const activeBounds = open && panelItems.length > 0
      ? pickerPageBounds(panelItems.length, activePage, SM_PAGE_SIZE)
      : { start: 0, end: 0 };
    const activePageCount = activeBounds.end - activeBounds.start;
    useFixedPageKeys(React, shortcuts, 'attention', activePageCount, t, panelRef, { pages: totalPages });

    useLayoutEffect(() => {
      const panel = panelRef.current;
      if (!open || !panel || !pageOwnsKeys(panel)) return undefined;
      const doc = panel.ownerDocument;
      if (!panel.contains(doc.activeElement)) previousFocus.current = doc.activeElement;
      const previous = previousFocus.current;
      restoreOnClose.current = true;
      panel.focus({ preventScroll: true });
      return () => {
        // The dock button mounts again after the dialog leaves the DOM.
        queueMicrotask(() => {
          if (!restoreOnClose.current || panelRef.current) return;
          const active = doc.activeElement;
          if (active && active !== doc.body && !panel.contains(active)) return;
          const target = previous?.isConnected && previous !== doc.body ? previous : toggleRef.current;
          target?.focus?.({ preventScroll: true });
        });
      };
    }, [open]);

    useLayoutEffect(() => {
      if (!open) return;
      const option = panelRef.current?.querySelector?.(`[role="option"][data-item-index="${panelIndex}"]`);
      if (keyboardMoveRef.current) {
        keyboardMoveRef.current = false;
        option?.focus?.({ preventScroll: true });
      }
      option?.scrollIntoView?.({ block: 'nearest' });
    }, [open, panelIndex, activeItemId]);

    const sidebarLocateEnabled = controller.sidebarLocate();
    const visiblePreviewId = open && sidebarLocateEnabled && previewSessionId
      && panelItems.some((entry) => entry.sessionId === previewSessionId)
      ? previewSessionId
      : null;

    /**
     * Remember where the workspace browser was before hover changed it. The
     * first preview of one hover sequence owns the snapshot; moving between
     * preview rows must not overwrite the position to restore afterwards.
     */
    const clearLocateFinishTimer = () => {
      if (locateFinishTimerRef.current !== null) {
        clearTimeout(locateFinishTimerRef.current);
        locateFinishTimerRef.current = null;
      }
    };

    const beginLocateRestore = (dom) => {
      if (locateRestoreRef.current) {
        // Reopening inside the grace keeps the pre-close baseline, but a commit
        // from the previous open must not leak into this sequence.
        locateCommitRef.current = false;
        return locateRestoreRef.current;
      }
      const currentRow = findSidebarSessionRow(dom, controller.currentSessionId());
      let scrollport = null;
      if (currentRow && typeof currentRow.closest === 'function') {
        scrollport = currentRow.closest('[data-sidebar-scrollport]');
      }
      if (!scrollport) scrollport = findSidebarScrollport(dom);
      const restore = {
        scrollport,
        scrollTop: scrollport && typeof scrollport.scrollTop === 'number' ? scrollport.scrollTop : 0,
        scrollLeft: scrollport && typeof scrollport.scrollLeft === 'number' ? scrollport.scrollLeft : 0,
        baselineSessionId: controller.currentSessionId(),
        expanded: [],
      };
      locateRestoreRef.current = restore;
      locateCommitRef.current = false;
      clearLocateFinishTimer();
      return restore;
    };

    /**
     * Finish a hover preview after a short grace period. The grace lets the
     * pointer move from the attention panel into the sidebar (or back into the
     * list) without the spotlight collapsing under it.
     */
    const scheduleLocateRestore = () => {
      clearLocateFinishTimer();
      if (!locateRestoreRef.current || locatePreviewRef.current !== null || locatePointerInSidebarRef.current) return;
      locateFinishTimerRef.current = setTimeout(() => {
        locateFinishTimerRef.current = null;
        if (locatePreviewRef.current !== null || locatePointerInSidebarRef.current) return;
        finishLocateRestore();
      }, SMK_LOCATE_RESTORE_MS);
    };

    /** Expand a folded workspace so its hovered session can be highlighted. */
    const expandWorkspaceFor = (dom, sessionId) => {
      const workspaceId = controller.workspaceIdOf(sessionId);
      if (!workspaceId) return false;
      const header = findSidebarWorkspaceHeader(dom, workspaceId);
      if (!header || typeof header.getAttribute !== 'function') return false;
      if (header.getAttribute('aria-expanded') !== 'false') return false;
      const restore = beginLocateRestore(dom);
      if (restore.expanded.some((item) => item.workspaceId === workspaceId)) return false;
      if (typeof header.click !== 'function') return false;
      restore.expanded.push({ header, workspaceId });
      try {
        header.click();
        return true;
      } catch (error) {
        restore.expanded.pop();
        return false;
      }
    };

    /**
     * Hover previews never select a session. If the user actually opened one of
     * the previewed sessions (or another session), keep the workspace where it
     * is; otherwise fold the groups this hover expanded and restore the scroll
     * offset recorded before the first preview.
     */
    const finishLocateRestore = () => {
      clearLocateFinishTimer();
      if (locatePreviewRef.current !== null || locatePointerInSidebarRef.current) return;
      const restore = locateRestoreRef.current;
      locateRestoreRef.current = null;
      if (!restore) return;
      const dom = panelRef.current?.ownerDocument ?? (typeof document !== 'undefined' ? document : null);
      clearSidebarLocate(dom, locatedRowRef.current);
      locatedRowRef.current = null;
      lastLocatedIdRef.current = null;
      const committed = locateCommitRef.current
        || (restore.baselineSessionId !== null && controller.currentSessionId() !== restore.baselineSessionId);
      locateCommitRef.current = false;
      if (committed) return;
      for (const item of [...restore.expanded].reverse()) {
        let header = item.header;
        if (!header || header.isConnected === false) {
          header = findSidebarWorkspaceHeader(dom, item.workspaceId);
        }
        if (!header || header.isConnected === false) continue;
        if (header.getAttribute?.('aria-expanded') !== 'true') continue;
        try {
          header.click?.();
        } catch (error) {
          /* ignore */
        }
      }
      let port = restore.scrollport;
      if (!port || port.isConnected === false) port = findSidebarScrollport(dom);
      const applyScroll = () => {
        if (locateRestoreRef.current !== null) return;
        let currentPort = port;
        if (!currentPort || currentPort.isConnected === false) {
          currentPort = findSidebarScrollport(dom);
        }
        if (!currentPort || currentPort.isConnected === false) return;
        const style = currentPort.style;
        const previousBehavior = style ? style.scrollBehavior : '';
        if (style) style.scrollBehavior = 'auto';
        try {
          currentPort.scrollTop = restore.scrollTop;
          currentPort.scrollLeft = restore.scrollLeft;
        } catch (error) {
          /* ignore */
        } finally {
          if (style) style.scrollBehavior = previousBehavior;
        }
      };
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(applyScroll);
      } else {
        setTimeout(applyScroll, 0);
      }
    };

    useLayoutEffect(() => {
      locatePreviewRef.current = visiblePreviewId;
      if (!visiblePreviewId) return undefined;
      clearLocateFinishTimer();
      const dom = panelRef.current?.ownerDocument ?? (typeof document !== 'undefined' ? document : null);
      beginLocateRestore(dom);
      return () => {
        locatePreviewRef.current = null;
        scheduleLocateRestore();
      };
    }, [visiblePreviewId]);

    useLayoutEffect(() => {
      const dom = panelRef.current?.ownerDocument ?? (typeof document !== 'undefined' ? document : null);
      const clearLocated = () => {
        clearSidebarLocate(dom, locatedRowRef.current);
        locatedRowRef.current = null;
      };
      if (!visiblePreviewId) {
        if (!open || !sidebarLocateEnabled) {
          clearLocated();
          lastLocatedIdRef.current = null;
        }
        return undefined;
      }
      if (lastLocatedIdRef.current !== null && lastLocatedIdRef.current !== visiblePreviewId) {
        clearLocated();
      }
      const apply = (attempt = 0) => {
        if (locatePreviewRef.current !== visiblePreviewId) return;
        const row = findSidebarSessionRow(dom, visiblePreviewId);
        if (!row) {
          // The workspace may be folded; open it and give the browser a few
          // short attempts to flush the new rows. The preview id ref keeps a
          // retry alive when an unrelated HUD render re-runs this effect.
          expandWorkspaceFor(dom, visiblePreviewId);
          if (attempt < 3) {
            setTimeout(() => apply(attempt + 1), attempt === 0 ? 0 : 50);
            return;
          }
          // Leave the group tracked; the preview's finish will fold it. The
          // row may simply be outside the host's current sidebar search.
          lastLocatedIdRef.current = null;
          return;
        }
        const previous = locatedRowRef.current;
        const stale = Boolean(previous && (previous !== row || previous.isConnected === false));
        if (stale) clearLocated();
        if (locatedRowRef.current !== row || row.getAttribute?.(SMK_SIDEBAR_LOCATE_ATTR) !== 'true') {
          try {
            row.setAttribute?.(SMK_SIDEBAR_LOCATE_ATTR, 'true');
          } catch (error) {
            /* ignore */
          }
          locatedRowRef.current = row;
        }
        if (lastLocatedIdRef.current !== visiblePreviewId) {
          lastLocatedIdRef.current = visiblePreviewId;
          try {
            revealSidebarRow(row);
          } catch (error) {
            /* ignore */
          }
        }
      };
      apply(0);
      return undefined;
    }, [visiblePreviewId, panelItemIds, open, sidebarLocateEnabled]);

    React.useEffect(() => () => {
      const dom = panelRef.current?.ownerDocument ?? (typeof document !== 'undefined' ? document : null);
      clearLocateFinishTimer();
      locatePreviewRef.current = null;
      locatePointerInSidebarRef.current = false;
      if (locateRestoreRef.current) finishLocateRestore();
      clearSidebarLocate(dom, locatedRowRef.current);
      locatedRowRef.current = null;
      lastLocatedIdRef.current = null;
    }, []);

    const openRow = (index) => {
      const current = controller.getMarkPicker();
      const row = index ?? current?.index;
      if (!current?.items[row]) return false;
      restoreOnClose.current = false;
      locateCommitRef.current = true;
      const opened = controller.confirmMarkPicker(row);
      if (!opened) locateCommitRef.current = false;
      return opened;
    };

    const openNumber = (key) => {
      const current = controller.getMarkPicker();
      if (!current || current.items.length === 0) return false;
      const offset = pickerNumberIndex(key);
      if (offset === null) return false;
      const { start, end } = pickerPageBounds(current.items.length, current.page, SM_PAGE_SIZE);
      const target = start + offset;
      if (target >= end) return false;
      restoreOnClose.current = false;
      locateCommitRef.current = true;
      const opened = controller.confirmMarkPicker(target);
      if (!opened) locateCommitRef.current = false;
      return opened;
    };

    const syncPickerPreview = () => {
      pointerSuppressedRef.current = true;
      const next = controller.getMarkPicker();
      setPreviewSessionId(next?.items?.[next.index]?.sessionId ?? null);
    };

    const handleRowPointer = (sessionId, event) => {
      const hasCoords = typeof event?.clientX === 'number' && typeof event?.clientY === 'number';
      if (hasCoords) {
        const prev = lastPointerPosRef.current;
        if (pointerSuppressedRef.current && prev.x === event.clientX && prev.y === event.clientY) return;
        lastPointerPosRef.current = { x: event.clientX, y: event.clientY };
      }
      pointerSuppressedRef.current = false;
      setPreviewSessionId(sessionId);
    };

    useLayoutEffect(() => {
      if (!open) {
        setHintMinHeight(0);
        setFilterHovered(false);
        setFilterFocused(false);
        setLocateHovered(false);
        setLocateFocused(false);
        setPreviewSessionId(null);
        pointerSuppressedRef.current = false;
        locatePointerInSidebarRef.current = false;
        locatePreviewRef.current = null;
        clearLocateFinishTimer();
        const dom = panelRef.current?.ownerDocument ?? (typeof document !== 'undefined' ? document : null);
        clearSidebarLocate(dom, locatedRowRef.current);
        locatedRowRef.current = null;
        lastLocatedIdRef.current = null;
        if (locateCommitRef.current) {
          // A committed open keeps the expanded group and current viewport.
          locateRestoreRef.current = null;
        } else if (locateRestoreRef.current) {
          // Keep the grace on close: a sidebar button/menu click also closes
          // the panel, and folding the row before its click lands loses it.
          scheduleLocateRestore();
        }
        locateCommitRef.current = false;
        return;
      }
      // Seed the sidebar preview before paint so the opening frame already
      // locates the initial highlighted row, exactly like a later hover does.
      const initial = controller.getMarkPicker();
      setPreviewSessionId(initial?.items?.[initial.index]?.sessionId ?? null);
    }, [open]);

    const selectPage = (pageIndex) => {
      if (!controller.selectMarkPickerPage(pageIndex)) return;
      syncPickerPreview();
      panelRef.current?.focus?.({ preventScroll: true });
    };

    React.useEffect(() => {
      const dom = typeof document !== 'undefined' ? document : null;
      if (dom === null || typeof dom.querySelector !== 'function') return undefined;
      const win = typeof window !== 'undefined' ? window : null;
      let stopped = false;
      let observer = null;
      const watched = new Set();
      const observe = (element) => {
        if (!element || typeof ResizeObserver !== 'function') return;
        if (observer === null) {
          try {
            observer = new ResizeObserver(() => measure());
          } catch (error) {
            observer = null;
            return;
          }
        }
        if (watched.has(element)) return;
        try {
          observer.observe(element);
          watched.add(element);
        } catch (error) {
          /* ignore */
        }
      };
      const measure = () => {
        if (stopped) return;
        const sidebar = dom.querySelector('[data-sidebar-scrollport]') || dom.querySelector('[data-sidebar-toggle]');
        if (!sidebar || typeof sidebar.getBoundingClientRect !== 'function') {
          setLeft(12);
        } else {
          const rect = sidebar.getBoundingClientRect();
          if (rect && rect.width > 0 && rect.right > 0) setLeft(Math.round(rect.right) + 12);
          else setLeft(12);
        }
        const bottomBar = dom.querySelector('[data-shell-bottom]');
        observe(sidebar);
        observe(bottomBar);
        const viewportW = win && typeof win.innerWidth === 'number' && win.innerWidth > 0 ? win.innerWidth : 1280;
        const viewport = win && typeof win.innerHeight === 'number' ? win.innerHeight : 0;
        setViewportSize((prev) => (
          prev.width === viewportW && prev.height === (viewport > 0 ? viewport : prev.height)
            ? prev
            : { width: viewportW, height: viewport > 0 ? viewport : prev.height }
        ));
        if (viewport <= 0) {
          setBottom(48);
          return;
        }
        // Anchor to the shell's bottom row instead of the composer. The composer
        // stack is ~30px above the footer, so centering the 30px entry between
        // them puts its bottom edge exactly at the footer's top edge; using the
        // footer height as the viewport-bottom offset reproduces that final value
        // on pages without a composer as well.
        let raw = null;
        if (bottomBar && typeof bottomBar.getBoundingClientRect === 'function') {
          const barRect = bottomBar.getBoundingClientRect();
          if (barRect && barRect.height > 0 && barRect.top > 0 && barRect.top < viewport) {
            raw = Math.round(viewport - barRect.top);
          }
        }
        if (raw === null) setBottom(48);
        else setBottom(Math.min(Math.max(8, raw), Math.max(8, viewport - 40)));
      };
      measure();
      // On desktop restart the shell sidebar/footer can mount after this
      // component; keep re-measuring through the settling window so a transient
      // fallback value never becomes the final sticky position.
      const realDocument = Boolean(dom.documentElement);
      let rafId = 0;
      const timers = [];
      if (realDocument && typeof requestAnimationFrame === 'function') {
        let frames = 0;
        const tick = () => {
          if (stopped) return;
          measure();
          frames += 1;
          if (frames < 90) rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
      }
      if (realDocument && win && typeof win.setTimeout === 'function') {
        for (const delay of [80, 200, 500, 1000, 1800, 3000]) {
          timers.push(win.setTimeout(measure, delay));
        }
      }
      if (win && typeof win.addEventListener === 'function') win.addEventListener('resize', measure);
      return () => {
        stopped = true;
        if (rafId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
        if (win && typeof win.clearTimeout === 'function') {
          for (const timer of timers) win.clearTimeout(timer);
        }
        if (win && typeof win.removeEventListener === 'function') win.removeEventListener('resize', measure);
        if (observer !== null) {
          try {
            observer.disconnect();
          } catch (error) {
            /* ignore */
          }
        }
      };
    }, []);

    React.useEffect(() => {
      if (!open) return undefined;
      const dom = typeof document !== 'undefined' ? document : null;
      if (dom === null || typeof dom.addEventListener !== 'function') return undefined;
      const onPointerDown = (event) => {
        const root = rootRef.current;
        const target = event && event.target;
        if (root && target && typeof root.contains === 'function' && root.contains(target)) return;
        restoreOnClose.current = false;
        controller.closeMarkPicker();
      };
      dom.addEventListener('pointerdown', onPointerDown, true);
      return () => dom.removeEventListener('pointerdown', onPointerDown, true);
    }, [open]);

    React.useEffect(() => {
      if (!open) return undefined;
      const dom = typeof document !== 'undefined' ? document : null;
      if (dom === null || !dom.documentElement || typeof dom.addEventListener !== 'function') return undefined;
      const inSidebar = (target) => Boolean(target && typeof target.closest === 'function'
        && target.closest('[data-sidebar-scrollport]'));
      const onPointerOver = (event) => {
        if (!inSidebar(event.target)) return;
        locatePointerInSidebarRef.current = true;
        clearLocateFinishTimer();
      };
      const onPointerOut = (event) => {
        if (!inSidebar(event.target) || inSidebar(event.relatedTarget)) return;
        locatePointerInSidebarRef.current = false;
        scheduleLocateRestore();
      };
      const onPointerDown = (event) => {
        const target = event.target;
        if (!inSidebar(target)) return;
        if (typeof target.closest === 'function' && target.closest('button, [role="button"], [aria-haspopup]')) return;
        const row = typeof target.closest === 'function' ? target.closest('[data-row-key^="session:"]') : null;
        if (!row) return;
        locateCommitRef.current = true;
        clearLocateFinishTimer();
      };
      dom.addEventListener('pointerover', onPointerOver, true);
      dom.addEventListener('pointerout', onPointerOut, true);
      dom.addEventListener('pointerdown', onPointerDown, true);
      return () => {
        dom.removeEventListener('pointerover', onPointerOver, true);
        dom.removeEventListener('pointerout', onPointerOut, true);
        dom.removeEventListener('pointerdown', onPointerDown, true);
        if (locatePointerInSidebarRef.current) {
          locatePointerInSidebarRef.current = false;
          scheduleLocateRestore();
        }
      };
    }, [open]);

    React.useEffect(() => {
      if (!open) return undefined;
      const dom = typeof document !== 'undefined' ? document : null;
      if (dom === null || typeof dom.addEventListener !== 'function') return undefined;
      const syncKeyboardPreview = () => {
        syncPickerPreview();
      };
      const onKeyDown = (event) => {
        const key = fixedPageKey(event);
        const panel = panelRef.current;
        if (!key || preferences?.isRecording?.() || !pageOwnsKeys(panel, event)) return;
        switch (key) {
          case 'ArrowUp':
          case 'ArrowDown': {
            keyboardMoveRef.current = true;
            if (!controller.moveMarkPicker(key === 'ArrowUp' ? -1 : 1)) {
              keyboardMoveRef.current = false;
              return;
            }
            syncKeyboardPreview();
            break;
          }
          case 'ArrowLeft':
          case 'PageUp': {
            keyboardMoveRef.current = true;
            if (!controller.moveMarkPickerPage(-1)) {
              keyboardMoveRef.current = false;
              return;
            }
            syncKeyboardPreview();
            break;
          }
          case 'ArrowRight':
          case 'PageDown': {
            keyboardMoveRef.current = true;
            if (!controller.moveMarkPickerPage(1)) {
              keyboardMoveRef.current = false;
              return;
            }
            syncKeyboardPreview();
            break;
          }
          case 'Enter': {
            const button = event.target?.closest?.('button');
            if (button && panel?.contains(button)) return;
            if (!openRow()) return;
            break;
          }
          case 'Escape':
            if (!controller.closeMarkPicker()) return;
            break;
          case 's':
            if (!controller.toggleMarkPickerItem()) return;
            syncKeyboardPreview();
            // Unmarking may remove the focused row while the dialog stays open.
            panel?.focus({ preventScroll: true });
            break;
          default: {
            if (pickerPageIndexForKey(key) !== null) {
              keyboardMoveRef.current = true;
              if (!controller.selectMarkPickerPageKey(key)) {
                keyboardMoveRef.current = false;
                return;
              }
              syncKeyboardPreview();
              break;
            }
            if (!openNumber(key)) return;
          }
        }
        event.preventDefault();
        event.stopPropagation();
      };
      dom.addEventListener('keydown', onKeyDown, true);
      return () => dom.removeEventListener('keydown', onKeyDown, true);
    }, [open]);

    const attention = controller.attentionSummary();
    const { counts, totalCount, hiddenCount } = attention;
    if (totalCount === 0 && !open) return null;

    if (!open) {
      windowStartRef.current = 0;
    }

    const isMac = shortcuts?.platform === 'macos';
    const modifierKey = isMac ? '⌘' : 'Ctrl';
    const soloHint = formatText(t, 'filter.soloHint', { key: modifierKey });
    const anyTipActive = filterHovered || filterFocused || locateHovered || locateFocused;
    const lockHintHeight = () => {
      if (anyTipActive) return;
      const height = smkNaturalHeight(hintRef.current);
      if (height > 0) setHintMinHeight(Math.ceil(height));
    };
    const isAlreadySolo = (filter) => controller.includeMarked() === (filter === 'marked')
      && controller.includeCompleted() === (filter === 'completed')
      && controller.includeRunning() === (filter === 'running');
    const applyFilterAction = (filter, solo) => {
      if (solo && isAlreadySolo(filter)) return;
      if (solo) {
        controller.soloFilter(filter);
        syncPickerPreview();
        return;
      }
      if (filter === 'marked') controller.setIncludeMarked(!controller.includeMarked());
      else if (filter === 'completed') controller.setIncludeCompleted(!controller.includeCompleted());
      else controller.setIncludeRunning(!controller.includeRunning());
      syncPickerPreview();
    };
    const filterPillProps = (filter, titleKey, pressed) => ({
      key: filter,
      type: 'button',
      className: 'smk-attn-filter-pill',
      'data-filter': filter,
      'aria-pressed': pressed ? 'true' : 'false',
      title: `${t(titleKey)} · ${soloHint}`,
      onPointerDown: (event) => {
        if (event && typeof event.preventDefault === 'function') event.preventDefault();
        panelRef.current?.focus?.({ preventScroll: true });
      },
      onKeyDown: (event) => {
        if (!event || event.repeat || event.isComposing || preferences?.isRecording?.()) return;
        if ((event.key === 'Enter' || event.key === ' ') && isSoloFilterClick(event, isMac)) {
          event.preventDefault?.();
          event.stopPropagation?.();
          applyFilterAction(filter, true);
        }
      },
      onClick: (event) => applyFilterAction(filter, isSoloFilterClick(event, isMac)),
    });
    const filterRow = h('div', {
      key: 'filters',
      className: 'smk-attn-filters',
      onMouseEnter: () => {
        lockHintHeight();
        setFilterHovered(true);
      },
      onMouseLeave: () => {
        setFilterHovered(false);
        if (!filterFocused && !locateHovered && !locateFocused) setHintMinHeight(0);
      },
      onFocus: () => {
        lockHintHeight();
        setFilterFocused(true);
      },
      onBlur: (event) => {
        if (!event?.currentTarget?.contains?.(event.relatedTarget)) {
          setFilterFocused(false);
          if (!filterHovered && !locateHovered && !locateFocused) setHintMinHeight(0);
        }
      },
    }, [
      h('button', filterPillProps('marked', 'filter.markedToggle', controller.includeMarked()), [
        h('span', { key: 'icon', className: 'smk-attn-filter-flag', 'aria-hidden': 'true' }, '⚑'),
        h('span', { key: 'label' }, t('filter.markedShort')),
      ]),
      h('button', filterPillProps('completed', 'filter.completed', controller.includeCompleted()), [
        completedDot('icon', 10),
        h('span', { key: 'label' }, t('filter.completedShort')),
      ]),
      h('button', filterPillProps('running', 'filter.running', controller.includeRunning()), [
        h('span', { key: 'icon', className: 'smk-attn-filter-ring', 'aria-hidden': 'true' }),
        h('span', { key: 'label' }, t('filter.runningShort')),
      ]),
    ]);
    const locatePill = h('div', { key: 'sidebar-locate-group', className: 'smk-attn-locate-group' },
      h('button', {
        key: 'sidebar-locate',
        type: 'button',
        className: 'smk-attn-filter-pill smk-attn-locate-pill',
        'data-toggle': 'sidebar-locate',
        'aria-pressed': sidebarLocateEnabled ? 'true' : 'false',
        title: t('filter.sidebarLocate'),
        onMouseEnter: () => {
          lockHintHeight();
          setLocateHovered(true);
        },
        onMouseLeave: () => {
          setLocateHovered(false);
          if (!locateFocused && !filterHovered && !filterFocused) setHintMinHeight(0);
        },
        onFocus: () => {
          lockHintHeight();
          setLocateFocused(true);
        },
        onBlur: () => {
          setLocateFocused(false);
          if (!locateHovered && !filterHovered && !filterFocused) setHintMinHeight(0);
        },
        onPointerDown: (event) => {
          if (event && typeof event.preventDefault === 'function') event.preventDefault();
          panelRef.current?.focus?.({ preventScroll: true });
        },
        onClick: () => {
          const next = !controller.sidebarLocate();
          controller.setSidebarLocate(next);
          if (next) setPreviewSessionId(activeItemId || null);
        },
      }, [
        locateIcon('icon'),
        h('span', { key: 'label' }, t('filter.sidebarLocateShort')),
      ]),
    );

    const renderRow = (entry, globalIndex, offsetInPage, isActivePage) => {
      const badgeKey = pickerKeyForOffset(offsetInPage);
      const pendingLabels = entry.pending ? smkPendingLabels(t, entry.pending) : null;
      // A row without a resolved summary cannot show a title; never fall back to
      // the raw session id, which reads like corruption and cannot be opened.
      const label = entry.title || (entry.unresolved ? t('picker.unresolved') : entry.sessionId);
      return h('button', {
        key: entry.sessionId,
        type: 'button',
        role: 'option',
        'data-item-index': String(globalIndex),
        tabIndex: globalIndex === panelIndex ? 0 : -1,
        'aria-selected': globalIndex === panelIndex ? 'true' : 'false',
        className: `smk-picker-item${globalIndex === panelIndex ? ' smk-picker-item-active' : ''}`,
        onPointerDown: (event) => {
          if (event && typeof event.preventDefault === 'function') event.preventDefault();
        },
        onMouseEnter: (event) => handleRowPointer(entry.sessionId, event),
        onMouseMove: (event) => {
          if (previewSessionId !== entry.sessionId) handleRowPointer(entry.sessionId, event);
        },
        onClick: () => openRow(globalIndex),
      }, [
        badgeKey !== ''
          ? h('span', {
            key: 'badge',
            className: `smk-picker-badge${isActivePage ? '' : ' smk-picker-badge-muted'}`,
            'aria-hidden': isActivePage ? undefined : 'true',
          }, badgeKey)
          : null,
        h('span', {
          key: 'title',
          className: `smk-picker-item-title${entry.unresolved ? ' smk-picker-item-unresolved' : ''}`,
          title: entry.title || label,
        }, label),
        entry.pending ? h('span', {
          key: 'pending',
          className: 'smk-picker-pending',
          'data-pending-kind': entry.pending,
          title: pendingLabels.full,
        }, [
          warningDot('dot', 10),
          h('span', { key: 'label', className: 'smk-picker-pending-label' }, pendingLabels.short),
        ]) : null,
        entry.completed ? h('span', {
          key: 'done',
          className: 'smk-picker-done',
          title: t('picker.completed'),
        }, completedDot('dot', 10)) : null,
        entry.running ? h('span', {
          key: 'running',
          className: 'smk-picker-running',
          title: t('picker.running'),
        }, runningSpinner('spinner', 14)) : null,
        // The mark is the row's own flag rather than one more status: it sits
        // last so the live status group (waiting / done / running) stays put.
        entry.marked ? h('span', {
          key: 'marked',
          className: 'smk-picker-mark',
          title: t('picker.marked'),
        }, '⚑') : null,
      ]);
    };

    const availWidth = Math.max(260, viewportSize.width - left - 16);
    const availHeight = Math.max(220, viewportSize.height - (anchor === 'bottom' ? bottom : 48) - 16);
    const maxColumns = Math.max(
      1,
      Math.min(
        SMK_MAX_TILED_COLS,
        Math.floor((availWidth - SMK_PANEL_PAD + SMK_COL_GAP) / (SMK_COL_MIN_WIDTH + SMK_COL_GAP)),
      ),
    );
    // A list that can page keeps the column layout even when the active filters
    // fit on one page: the column head is part of that layout's height, so
    // switching between the plain list and the columns would resize the box.
    const paged = totalPages > 1;
    const visibleCols = paged ? Math.min(Math.max(totalPages, 1), maxColumns) : 1;
    const windowStart = paged
      ? clampPageWindowStart(windowStartRef.current, activePage, totalPages, visibleCols)
      : 0;
    windowStartRef.current = windowStart;
    const windowEnd = paged ? Math.min(totalPages, windowStart + visibleCols) : totalPages;

    const desiredWidth = visibleCols <= 1
      ? SMK_SINGLE_WIDTH
      : (visibleCols * SMK_COL_WIDTH + (visibleCols - 1) * SMK_COL_GAP + SMK_PANEL_PAD);
    const panelWidth = Math.min(desiredWidth, availWidth);

    // Tiling several pages means the panel is at least two columns wide, so the
    // pager can ride in the header row instead of claiming a line of its own.
    const pagerInline = visibleCols > 1;
    const pager = paged && totalPages > visibleCols
      ? h('div', {
        key: 'pager',
        className: `smk-picker-pager${pagerInline ? ' is-inline' : ''}`,
      }, [
        h('button', {
          key: 'prev',
          type: 'button',
          className: 'smk-picker-pager-nav',
          title: t('picker.pagePrev'),
          'aria-label': t('picker.pagePrev'),
          onPointerDown: (event) => {
            if (event && typeof event.preventDefault === 'function') event.preventDefault();
          },
          onClick: () => {
            if (controller.moveMarkPickerPage(-1)) syncPickerPreview();
            panelRef.current?.focus?.({ preventScroll: true });
          },
        }, '‹'),
        ...Array.from({ length: totalPages }, (_, pageIdx) => {
          const isCurrent = pageIdx === activePage;
          const isVisible = pageIdx >= windowStart && pageIdx < windowEnd;
          const pageKey = pickerPageKey(pageIdx) || String(pageIdx + 1);
          return h('button', {
            key: `p-${pageIdx}`,
            type: 'button',
            className: `smk-picker-pager-tab${isCurrent ? ' is-active' : ''}${isVisible ? ' is-visible' : ''}`,
            'data-pager-page': String(pageIdx),
            'aria-pressed': isCurrent ? 'true' : 'false',
            onPointerDown: (event) => {
              if (event && typeof event.preventDefault === 'function') event.preventDefault();
            },
            onClick: () => selectPage(pageIdx),
          }, pageKey);
        }),
        h('button', {
          key: 'next',
          type: 'button',
          className: 'smk-picker-pager-nav',
          title: t('picker.pageNext'),
          'aria-label': t('picker.pageNext'),
          onPointerDown: (event) => {
            if (event && typeof event.preventDefault === 'function') event.preventDefault();
          },
          onClick: () => {
            if (controller.moveMarkPickerPage(1)) syncPickerPreview();
            panelRef.current?.focus?.({ preventScroll: true });
          },
        }, '›'),
      ])
      : null;

    let list;
    if (panelItems.length === 0) {
      list = h('div', { key: 'empty', className: 'smk-attn-empty' }, t('attn.empty'));
    } else if (!paged) {
      list = h(
        'div',
        {
          key: 'list',
          className: 'smk-picker-list',
          role: 'listbox',
          onMouseLeave: () => setPreviewSessionId(null),
        },
        panelItems.map((entry, index) => renderRow(entry, index, index, true)),
      );
    } else {
      const columns = [];
      for (let pageIdx = windowStart; pageIdx < windowEnd; pageIdx += 1) {
        const { start, end } = pickerPageBounds(panelItems.length, pageIdx, SM_PAGE_SIZE);
        const pageItems = panelItems.slice(start, end);
        const isActivePage = pageIdx === activePage;
        const pageKey = pickerPageKey(pageIdx) || String(pageIdx + 1);
        const pageLabel = String(t('picker.page')).replace('{key}', pageKey);
        columns.push(h('div', {
          key: `col-${pageIdx}`,
          className: `smk-picker-col${isActivePage ? ' is-active' : ''}`,
          'data-page': String(pageIdx),
          'data-page-key': pageKey,
          'data-active-page': isActivePage ? 'true' : 'false',
        }, [
          h('button', {
            key: 'col-head',
            type: 'button',
            className: 'smk-picker-col-head',
            'data-page-header': String(pageIdx),
            'aria-pressed': isActivePage ? 'true' : 'false',
            onPointerDown: (event) => {
              if (event && typeof event.preventDefault === 'function') event.preventDefault();
            },
            onClick: () => selectPage(pageIdx),
          }, h('span', { className: 'smk-picker-col-title' }, pageLabel)),
          h(
            'div',
            {
              key: 'col-list',
              className: 'smk-picker-col-list',
              onMouseLeave: () => setPreviewSessionId(null),
            },
            pageItems.map((entry, offset) => renderRow(entry, start + offset, offset, isActivePage)),
          ),
        ]));
      }
      list = h('div', {
        key: 'columns',
        className: 'smk-picker-columns',
        role: 'listbox',
        'data-columns': String(visibleCols),
        'data-pages': String(totalPages),
        onMouseLeave: () => setPreviewSessionId(null),
      }, columns);
    }

    const baseHint = panelItems.length === 0
      ? t('picker.emptyHint')
      : totalPages > 1
        ? String(t('picker.hintPaged')).replace('{pages}', pickerPageKeyRange(totalPages))
        : panelItems.length >= SM_PAGE_SIZE
          ? t('picker.hintTen')
          : t('picker.hint');
    const hintText = filterHovered
      ? formatText(t, 'filter.soloFooter', { key: modifierKey })
      : locateHovered
        ? t('filter.sidebarLocateFooter')
        : filterFocused
          ? formatText(t, 'filter.soloKeyFooter', { key: modifierKey })
          : locateFocused
            ? t('filter.sidebarLocateKeyFooter')
            : baseHint;

    const hasVisibleChips = counts.marked > 0 || counts.pending > 0 || counts.completed > 0 || counts.running > 0;
    const summary = hasVisibleChips
      ? String(t('attn.summary'))
        .replace('{marked}', String(counts.marked))
        .replace('{pending}', String(counts.pending))
        .replace('{completed}', String(counts.completed))
        .replace('{running}', String(counts.running))
      : String(t('attn.summaryHidden')).replace('{hidden}', String(hiddenCount));

    const chip = (key, kind, count, label) => (count > 0 ? h('span', {
      key,
      className: `smk-attn-stat smk-attn-stat-${kind}`,
      'data-kind': kind,
      title: label,
    }, [
      kind === 'running'
        ? runningSpinner('icon', 10)
        : kind === 'pending'
          ? warningDot('icon', 10)
          : kind === 'completed'
            ? completedDot('icon', 10)
            : h('span', { key: 'glyph', 'aria-hidden': 'true' }, '⚑'),
      h('span', { key: 'count', className: 'smk-attn-stat-count' }, String(count)),
    ]) : null);

    const head = h('div', { key: 'head', className: 'smk-picker-head' }, [
      h('span', { key: 'title', className: 'smk-picker-title' }, t('picker.title')),
      filterRow,
      locatePill,
      // Placed after the pills so a pager appearing or leaving never shifts
      // them; it takes the remaining header width.
      pagerInline ? pager : null,
    ]);
    const hint = h('div', {
      key: 'hint',
      ref: hintRef,
      id: hintId,
      className: 'smk-picker-hint',
      style: hintMinHeight > 0 ? { minHeight: `${hintMinHeight}px` } : undefined,
    }, hintText);
    // A bottom-left dock pins the panel's bottom edge and lets it grow upward,
    // so the title/filter row belongs on that fixed edge: moving it to the top
    // would drag the pills away from the pointer whenever the list resizes.
    // The dock at the top-left grows downward, where the header already stands
    // still, so that layout keeps the reading order (header, list, hint).
    const pagerRow = pagerInline ? null : pager;
    const panelChildren = (anchor === 'bottom'
      ? [hint, list, pagerRow, head]
      : [head, pagerRow, list, hint]).filter(Boolean);

    return h('div', {
      ref: rootRef,
      className: 'smk-attn',
      style: anchor === 'bottom' ? { left: `${left}px`, bottom: `${bottom}px` } : { left: `${left}px` },
      'data-anchor': anchor,
      'data-open': open ? 'true' : 'false',
      'data-dsh-nav-history': 'attention-hud',
    }, [
      open ? null : h('button', {
        key: 'toggle',
        ref: toggleRef,
        type: 'button',
        className: `smk-attn-toggle${hasVisibleChips ? '' : ' smk-attn-toggle-muted'}`,
        'data-muted': hasVisibleChips ? 'false' : 'true',
        title: summary,
        'aria-label': summary,
        onClick: () => controller.openMarkPicker(),
      }, hasVisibleChips ? [
        chip('marked', 'marked', counts.marked, t('filter.marked')),
        chip('completed', 'completed', counts.completed, t('picker.completed')),
        chip('pending', 'pending', counts.pending, t('picker.pending')),
        chip('running', 'running', counts.running, t('picker.running')),
      ] : [
        mutedFilterIcon('muted'),
      ]),
      open ? h('div', {
        key: 'panel',
        ref: panelRef,
        className: `smk-attn-panel${paged ? ' is-paged' : ''}`,
        style: {
          width: `${panelWidth}px`,
          maxHeight: `${availHeight}px`,
        },
        tabIndex: -1,
        role: 'dialog',
        'aria-label': t('picker.title'),
        'aria-describedby': hintId,
        onBlur: (event) => {
          const next = event.relatedTarget;
          if (!next || event.currentTarget.contains(next)) return;
          restoreOnClose.current = false;
          controller.closeMarkPicker();
        },
        'data-shortcut-modal': SM_ATTENTION_ID,
        'data-dsh-nav-history': 'attention-list',
      }, panelChildren) : null,
    ]);
  };
}

export {
  createSessionAttentionHud,
  createSessionMarkIndicator,
  createSessionMarkMenuIcon,
  createSessionMarkRowButton,
  createSessionMarksSettings,
  createSessionMarkToast,
  smkNaturalHeight,
};
