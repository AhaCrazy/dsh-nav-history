/** React surfaces for session marks: settings page, row controls and toast. */
import { SM_ATTENTION_ID, SM_TOGGLE_ID } from './constants.js';
import { fixedPageKey, pageOwnsKeys, useFixedPageKeys } from '../toolset/context-keys.js';
import { createSettingsSwitch, settingsField, settingsSection } from '../toolset/settings.js';
import { useShortcutEditor } from '../toolset/shortcut-editor.js';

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

  return function SessionAttentionHud() {
    const [, bump] = React.useState(0);
    const [left, setLeft] = React.useState(12);
    const [bottom, setBottom] = React.useState(48);
    const rootRef = React.useRef(null);
    const panelRef = React.useRef(null);
    const toggleRef = React.useRef(null);
    const previousFocus = React.useRef(null);
    const restoreOnClose = React.useRef(true);
    const hintId = React.useId();
    React.useEffect(() => controller.subscribe(() => bump((value) => value + 1)), []);
    const picker = controller.getMarkPicker();
    const open = picker !== null;
    const panelItems = picker?.items ?? [];
    const panelIndex = picker?.index ?? 0;
    const anchor = controller.anchor();
    useFixedPageKeys(React, shortcuts, 'attention', panelItems.length, t, panelRef);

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

    const openRow = (index) => {
      const current = controller.getMarkPicker();
      const row = index ?? current?.index;
      if (!current?.items[row]) return false;
      restoreOnClose.current = false;
      return controller.confirmMarkPicker(row);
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
        const viewport = win && typeof win.innerHeight === 'number' ? win.innerHeight : 0;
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
      if (dom === null || typeof dom.addEventListener !== 'function') return undefined;
      const onKeyDown = (event) => {
        const key = fixedPageKey(event);
        const panel = panelRef.current;
        if (!key || preferences?.isRecording?.() || !pageOwnsKeys(panel, event)) return;
        switch (key) {
          case 'ArrowUp':
          case 'ArrowDown': {
            if (!controller.moveMarkPicker(key === 'ArrowUp' ? -1 : 1)) return;
            const selected = controller.getMarkPicker()?.index;
            panel?.querySelectorAll('[role="option"]')[selected]?.focus();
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
            // Unmarking may remove the focused row while the dialog stays open.
            panel?.focus({ preventScroll: true });
            break;
          default:
            if (!openRow(Number(key) - 1)) return;
        }
        event.preventDefault();
        event.stopPropagation();
      };
      dom.addEventListener('keydown', onKeyDown, true);
      return () => dom.removeEventListener('keydown', onKeyDown, true);
    }, [open]);

    const entries = controller.attentionEntries();
    if (entries.length === 0 && !open) return null;
    const filterRow = h('div', { key: 'filters', className: 'smk-attn-filters' }, [
      h('button', {
        key: 'running',
        type: 'button',
        className: 'smk-attn-filter-pill',
        'data-filter': 'running',
        'aria-pressed': controller.includeRunning() ? 'true' : 'false',
        title: t('filter.running'),
        onClick: () => controller.setIncludeRunning(!controller.includeRunning()),
      }, [
        h('span', { key: 'icon', className: 'smk-attn-filter-ring', 'aria-hidden': 'true' }),
        h('span', { key: 'label' }, t('filter.runningShort')),
      ]),
      h('button', {
        key: 'completed',
        type: 'button',
        className: 'smk-attn-filter-pill',
        'data-filter': 'completed',
        'aria-pressed': controller.includeCompleted() ? 'true' : 'false',
        title: t('filter.completed'),
        onClick: () => controller.setIncludeCompleted(!controller.includeCompleted()),
      }, [
        completedDot('icon', 10),
        h('span', { key: 'label' }, t('filter.completedShort')),
      ]),
    ]);
    const list = panelItems.length === 0
      ? h('div', { key: 'empty', className: 'smk-attn-empty' }, t('attn.empty'))
      : h('div', { key: 'list', className: 'smk-picker-list', role: 'listbox' }, panelItems.map((entry, index) => h('button', {
        key: entry.sessionId,
        type: 'button',
        role: 'option',
        tabIndex: index === panelIndex ? 0 : -1,
        'aria-selected': index === panelIndex ? 'true' : 'false',
        className: `smk-picker-item${index === panelIndex ? ' smk-picker-item-active' : ''}`,
        onPointerDown: (event) => {
          if (event && typeof event.preventDefault === 'function') event.preventDefault();
        },
        onClick: () => openRow(index),
      }, [
        index < 9 ? h('span', { key: 'badge', className: 'smk-picker-badge' }, String(index + 1)) : null,
        h('span', { key: 'title', className: 'smk-picker-item-title' }, entry.title || entry.sessionId),
        entry.marked ? h('span', {
          key: 'marked',
          className: 'smk-picker-mark',
          title: t('picker.marked'),
        }, '⚑') : null,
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
      ])));
    const markedCount = entries.filter((entry) => entry.marked).length;
    const completedCount = entries.filter((entry) => entry.completed).length;
    const runningCount = entries.filter((entry) => entry.running).length;
    const summary = String(t('attn.summary'))
      .replace('{marked}', String(markedCount))
      .replace('{running}', String(runningCount))
      .replace('{completed}', String(completedCount));
    const chip = (key, kind, count, label) => (count > 0 ? h('span', {
      key,
      className: `smk-attn-stat smk-attn-stat-${kind}`,
      'data-kind': kind,
      title: label,
    }, [
      kind === 'running'
        ? runningSpinner('icon', 10)
        : kind === 'completed'
          ? completedDot('icon', 10)
          : h('span', { key: 'glyph', 'aria-hidden': 'true' }, '⚑'),
      h('span', { key: 'count', className: 'smk-attn-stat-count' }, String(count)),
    ]) : null);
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
        className: 'smk-attn-toggle',
        title: summary,
        'aria-label': summary,
        onClick: () => controller.openMarkPicker(),
      }, [
        chip('marked', 'marked', markedCount, t('filter.marked')),
        chip('completed', 'completed', completedCount, t('picker.completed')),
        chip('running', 'running', runningCount, t('picker.running')),
      ]),
      open ? h('div', {
        key: 'panel',
        ref: panelRef,
        className: 'smk-attn-panel',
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
      }, [
        h('div', { key: 'head', className: 'smk-picker-head' }, [
          h('span', { key: 'title', className: 'smk-picker-title' }, t('picker.title')),
          filterRow,
        ]),
        list,
        h('div', { key: 'hint', id: hintId, className: 'smk-picker-hint' },
          t(panelItems.length ? 'picker.hint' : 'picker.emptyHint')),
      ]) : null,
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
};
