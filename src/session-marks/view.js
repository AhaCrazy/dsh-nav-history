/** React surfaces for session marks: settings page, row controls and toast. */
import { pickerNumberIndex } from './engine.js';

function useMarked(React, controller, sessionId) {
  const [marked, setMarked] = React.useState(() => controller.isMarked(sessionId));
  React.useEffect(() => {
    const unsubscribe = controller.subscribe(() => setMarked(controller.isMarked(sessionId)));
    setMarked(controller.isMarked(sessionId));
    return unsubscribe;
  }, [sessionId]);
  return marked;
}

/** The tool page: completion switch, current-session toggle, marked list, shortcuts. */
function createSessionMarksSettings(React, controller, t, SwitchComponent) {
  const h = React.createElement;
  const Switch = typeof SwitchComponent === 'function'
    ? SwitchComponent
    : function EmptySwitch() { return null; };
  const shortcutLabelKeys = {
    'nav-history.marks.toggle': 'shortcut.toggle',
    'nav-history.marks.next': 'shortcut.next',
    'nav-history.marks.prev': 'shortcut.prev',
    'nav-history.marks.attention': 'shortcut.attention',
  };

  return function SessionMarksSettings(props) {
    const tr = props && typeof props.t === 'function' ? props.t : t;
    const [, bump] = React.useState(0);
    const [confirming, setConfirming] = React.useState(false);
    const [recording, setRecording] = React.useState(null);
    const [recordError, setRecordError] = React.useState('');
    React.useEffect(() => controller.subscribe(() => bump((value) => value + 1)), []);
    React.useEffect(() => controller.subscribeShortcuts(() => bump((value) => value + 1)), []);

    React.useEffect(() => {
      if (!confirming) return undefined;
      const timer = setTimeout(() => setConfirming(false), 4000);
      return () => clearTimeout(timer);
    }, [confirming]);

    React.useEffect(() => {
      if (recording === null) return undefined;
      const commandId = recording;
      const stop = () => {
        setRecording(null);
        setRecordError('');
      };
      controller.beginShortcutRecording();
      const onKeyDown = (event) => {
        if (!event || typeof event !== 'object') return;
        const code = typeof event.code === 'string' ? event.code : '';
        if (event.key === 'Escape') {
          if (event.preventDefault) event.preventDefault();
          if (event.stopPropagation) event.stopPropagation();
          stop();
          return;
        }
        if (!code || /^(Control|Alt|Shift|Meta)(Left|Right)$/.test(code)) return;
        if (event.isComposing || event.defaultPrevented) return;
        if (event.preventDefault) event.preventDefault();
        if (event.stopPropagation) event.stopPropagation();
        const modifiers = [];
        if (event.ctrlKey) modifiers.push('control');
        if (event.altKey) modifiers.push('alt');
        if (event.shiftKey) modifiers.push('shift');
        if (event.metaKey) modifiers.push('meta');
        if (modifiers.length === 0) {
          setRecordError(tr('shortcut.needModifier'));
          return;
        }
        const info = controller.describeShortcut({ code, modifiers });
        if (!info || !info.binding) {
          setRecordError(tr('shortcut.unavailable'));
          return;
        }
        if (info.issue) {
          setRecordError(tr(`shortcut.issue.${info.issue}`) === `shortcut.issue.${info.issue}`
            ? tr('shortcut.issue')
            : tr(`shortcut.issue.${info.issue}`));
          return;
        }
        const conflicts = Array.isArray(info.conflicts) ? info.conflicts : [];
        if (conflicts.length > 0) {
          setRecordError(String(tr('shortcut.conflict')).replace('{names}', conflicts.join(', ')));
          return;
        }
        stop();
        const task = controller.setShortcut(commandId, info.binding);
        if (task && typeof task.then === 'function') {
          task.then((result) => {
            if (!result || result.status !== 'saved') controller.notify(tr('shortcut.failed'));
          }, () => controller.notify(tr('shortcut.failed')));
        }
      };
      const onBlur = () => stop();
      const dom = typeof document !== 'undefined' ? document : null;
      const win = typeof window !== 'undefined' ? window : null;
      if (dom && typeof dom.addEventListener === 'function') dom.addEventListener('keydown', onKeyDown, true);
      if (win && typeof win.addEventListener === 'function') win.addEventListener('blur', onBlur);
      return () => {
        if (dom && typeof dom.removeEventListener === 'function') dom.removeEventListener('keydown', onKeyDown, true);
        if (win && typeof win.removeEventListener === 'function') win.removeEventListener('blur', onBlur);
        controller.endShortcutRecording();
      };
    }, [recording]);

    const entries = controller.entries();
    const currentId = controller.currentSessionId();
    const currentMarked = currentId !== null && controller.isMarked(currentId);
    const countText = String(tr('config.count')).replace('{count}', String(entries.length));

    const toggleCurrent = () => {
      if (currentId === null) {
        controller.notify(tr('toast.noCurrent'));
        return;
      }
      const marked = controller.toggle(currentId);
      controller.notify(tr(marked ? 'toast.marked' : 'toast.unmarked'));
    };

    const clearAll = () => {
      if (!confirming) {
        setConfirming(true);
        return;
      }
      controller.clear();
      controller.notify(tr('toast.cleared'));
      setConfirming(false);
    };

    const rows = entries.map((entry, index) => h('div', {
      key: entry.sessionId,
      className: 'dmp-cfg-item smk-item',
      'data-session-mark': entry.sessionId,
    }, [
      h('span', { key: 'badge', className: 'dmp-badge' }, String(index + 1)),
      h('button', {
        key: 'title',
        type: 'button',
        className: 'dmp-cfg-name smk-open',
        title: tr('config.open'),
        onClick: () => controller.open(entry.sessionId),
      }, entry.title || entry.sessionId),
      h('span', {
        key: 'cwd',
        className: 'smk-cwd',
        title: entry.cwd || '',
      }, entry.cwd || ''),
      h('button', {
        key: 'remove',
        type: 'button',
        className: 'dmp-icon-btn',
        title: tr('config.remove'),
        'aria-label': tr('config.remove'),
        onClick: () => controller.toggle(entry.sessionId),
      }, '✕'),
    ]));

    const shortcutRows = controller.shortcutEntries().map((entry) => {
      const isRecording = recording === entry.id;
      const keys = Array.isArray(entry.keys) ? entry.keys.join('') : '';
      const bound = keys !== '' || entry.binding !== null;
      const children = [
        h('button', {
          key: 'keys',
          type: 'button',
          className: `dmp-key${isRecording ? ' dmp-key-recording' : ''}`,
          title: isRecording ? tr('shortcut.recordingHint') : tr('shortcut.record'),
          'aria-label': tr('shortcut.record'),
          'aria-pressed': isRecording ? 'true' : undefined,
          onClick: () => {
            setRecordError('');
            setRecording(isRecording ? null : entry.id);
          },
        }, isRecording ? tr('shortcut.recording') : (keys !== '' ? keys : (bound ? tr('shortcut.bound') : tr('shortcut.unbound')))),
      ];
      if (bound && !isRecording) {
        children.push(h('button', {
          key: 'clear',
          type: 'button',
          className: 'dmp-icon-btn',
          title: tr('shortcut.clear'),
          'aria-label': tr('shortcut.clear'),
          onClick: () => {
            const task = controller.clearShortcut(entry.id);
            if (task && typeof task.catch === 'function') task.catch(() => {});
          },
        }, '✕'));
      }
      if (entry.modified && !isRecording) {
        children.push(h('button', {
          key: 'reset',
          type: 'button',
          className: 'dmp-icon-btn',
          title: tr('shortcut.reset'),
          'aria-label': tr('shortcut.reset'),
          onClick: () => {
            const task = controller.resetShortcut(entry.id);
            if (task && typeof task.catch === 'function') task.catch(() => {});
          },
        }, '↺'));
      }
      return h('div', { key: entry.id, className: 'dmp-cfg-row smk-shortcut-row' }, [
        h('span', { key: 'label', className: 'dmp-cfg-label' }, tr(shortcutLabelKeys[entry.id] || 'config.shortcuts')),
        h('span', { key: 'keys', className: 'dmp-shortcut' }, children),
      ]);
    });

    return h('div', { 'data-dsh-nav-history': 'session-marks' }, [
      h('p', { key: 'hint', className: 'smk-hint' }, tr('config.hint')),
      h('div', { key: 'row-button-setting', className: 'dmp-cfg-row smk-setting-row' }, [
        h('span', { key: 'label', className: 'dmp-cfg-label' }, tr('config.showRowButton')),
        h(Switch, {
          key: 'switch',
          checked: controller.showRowButton(),
          label: tr('config.showRowButton'),
          onChange: (value) => controller.setShowRowButton(value),
        }),
      ]),
      h('p', { key: 'row-button-hint', className: 'dmp-hint' }, tr('config.showRowButtonHint')),
      h('div', { key: 'anchor-setting', className: 'dmp-cfg-row smk-setting-row' }, [
        h('span', { key: 'label', className: 'dmp-cfg-label' }, tr('config.anchor')),
        h('span', { key: 'options', className: 'smk-anchor-options' }, [
          h('button', {
            key: 'top',
            type: 'button',
            className: `smk-anchor-option${controller.anchor() === 'top' ? ' is-active' : ''}`,
            'aria-pressed': controller.anchor() === 'top' ? 'true' : 'false',
            onClick: () => controller.setAnchor('top'),
          }, tr('config.anchorTop')),
          h('button', {
            key: 'bottom',
            type: 'button',
            className: `smk-anchor-option${controller.anchor() === 'bottom' ? ' is-active' : ''}`,
            'aria-pressed': controller.anchor() === 'bottom' ? 'true' : 'false',
            onClick: () => controller.setAnchor('bottom'),
          }, tr('config.anchorBottom')),
        ]),
      ]),
      h('p', { key: 'anchor-hint', className: 'dmp-hint' }, tr('config.anchorHint')),
      h('div', { key: 'actions', className: 'smk-actions' }, [
        h('button', {
          key: 'toggle',
          type: 'button',
          className: 'dmp-primary',
          disabled: currentId === null,
          onClick: toggleCurrent,
        }, currentMarked ? tr('config.unmarkCurrent') : tr('config.markCurrent')),
        entries.length > 0 ? h('button', {
          key: 'clear',
          type: 'button',
          className: 'dmp-link',
          onClick: clearAll,
        }, confirming ? tr('config.clearConfirm') : tr('config.clear')) : null,
        h('span', { key: 'count', className: 'dmp-hint' }, countText),
      ]),
      entries.length === 0
        ? h('p', { key: 'empty', className: 'dmp-hint' }, tr('config.empty'))
        : h('div', { key: 'list', className: 'dmp-cfg-list' }, rows),
      h('div', { key: 'shortcuts', className: 'dmp-section smk-shortcuts' }, [
        h('div', { key: 'head', className: 'dmp-head' }, tr('config.shortcuts')),
        h('p', { key: 'hint', className: 'dmp-hint' }, tr('config.shortcutHint')),
        ...shortcutRows,
        recordError ? h('p', { key: 'error', className: 'dmp-error', role: 'status' }, recordError) : null,
      ]),
    ]);
  };
}

/** Hover action for one session row: a flag that toggles the mark. */
function createSessionMarkRowButton(React, controller, t) {
  const h = React.createElement;

  return function SessionMarkRowButton(props) {
    const sessionId = props && typeof props.sessionId === 'string' ? props.sessionId : null;
    const marked = useMarked(React, controller, sessionId);
    if (!controller.showRowButton()) return null;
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
function createSessionAttentionHud(React, controller, t) {
  const h = React.createElement;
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
    React.useEffect(() => controller.subscribe(() => bump((value) => value + 1)), []);
    const picker = controller.getMarkPicker();
    const open = picker !== null;
    const anchor = controller.anchor();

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
        const composer = dom.querySelector('[data-composer-card]') || dom.querySelector('[data-composer-seat]');
        const bottomBar = dom.querySelector('[data-shell-bottom]');
        observe(sidebar);
        observe(composer);
        observe(bottomBar);
        const viewport = win && typeof win.innerHeight === 'number' ? win.innerHeight : 0;
        if (!composer || typeof composer.getBoundingClientRect !== 'function' || viewport <= 0) {
          setBottom(48);
          return;
        }
        const rect = composer.getBoundingClientRect();
        // A transient/hidden composer can report a stale or zero box during startup;
        // only trust a visible card in the lower part of the viewport.
        if (!(rect.width > 0 && rect.height > 0 && rect.bottom > viewport * 0.4)) {
          setBottom(48);
          return;
        }
        // The shell's bottom row (footer / status bar) is not part of the main area.
        let floor = viewport;
        if (bottomBar && typeof bottomBar.getBoundingClientRect === 'function') {
          const barRect = bottomBar.getBoundingClientRect();
          if (barRect && barRect.height > 0 && barRect.top > rect.bottom && barRect.top < viewport) {
            floor = barRect.top;
          }
        }
        if (!(floor > rect.bottom)) {
          setBottom(48);
          return;
        }
        // Center the 30px entry bar between the composer's bottom edge and the
        // main-area floor, then convert that center into a viewport-bottom offset.
        const center = (rect.bottom + floor) / 2;
        const raw = Math.round(viewport - center - 15);
        setBottom(Math.min(Math.max(8, raw), Math.max(8, viewport - 40)));
      };
      measure();
      // On desktop restart the shell, composer and footer can mount after this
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
        controller.closeMarkPicker();
      };
      dom.addEventListener('pointerdown', onPointerDown, true);
      return () => dom.removeEventListener('pointerdown', onPointerDown, true);
    }, [open]);

    React.useEffect(() => {
      if (!picker) return undefined;
      const dom = typeof document !== 'undefined' ? document : null;
      if (dom === null || typeof dom.addEventListener !== 'function') return undefined;
      const onKeyDown = (event) => {
        if (!event || event.defaultPrevented || event.isComposing) return;
        const plain = !event.ctrlKey && !event.altKey && !event.metaKey;
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          controller.closeMarkPicker();
          return;
        }
        if (event.key === 'ArrowUp') {
          event.preventDefault();
          event.stopPropagation();
          controller.moveMarkPicker(-1);
          return;
        }
        if (event.key === 'ArrowDown') {
          event.preventDefault();
          event.stopPropagation();
          controller.moveMarkPicker(1);
          return;
        }
        if (!plain) return;
        if ((event.key === 's' || event.key === 'S') && !event.shiftKey) {
          event.preventDefault();
          event.stopPropagation();
          controller.toggleMarkPickerItem();
          return;
        }
        const numberIndex = pickerNumberIndex(event.key);
        if (numberIndex !== null) {
          event.preventDefault();
          event.stopPropagation();
          if (numberIndex < picker.items.length) controller.confirmMarkPickerNumber(event.key);
          return;
        }
        if (event.key === 'Enter') {
          event.preventDefault();
          event.stopPropagation();
          controller.confirmMarkPicker();
        }
      };
      dom.addEventListener('keydown', onKeyDown, true);
      return () => dom.removeEventListener('keydown', onKeyDown, true);
    }, [picker ? `${picker.index}:${picker.items.length}` : 'closed']);

    const entries = controller.attentionEntries();
    if (entries.length === 0 && !open) return null;
    const panelItems = picker ? picker.items : [];
    const panelIndex = picker ? picker.index : 0;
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
        'aria-selected': index === panelIndex ? 'true' : 'false',
        className: `smk-picker-item${index === panelIndex ? ' smk-picker-item-active' : ''}`,
        onPointerDown: (event) => {
          if (event && typeof event.preventDefault === 'function') event.preventDefault();
        },
        onClick: () => controller.confirmMarkPicker(index),
      }, [
        h('span', { key: 'badge', className: 'smk-picker-badge' }, String(index + 1)),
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
        className: 'smk-attn-panel',
        role: 'dialog',
        'aria-label': t('picker.title'),
        'data-dsh-nav-history': 'attention-list',
      }, [
        h('div', { key: 'head', className: 'smk-picker-head' }, [
          h('span', { key: 'title', className: 'smk-picker-title' }, t('picker.title')),
          filterRow,
        ]),
        list,
        h('div', { key: 'hint', className: 'smk-picker-hint' }, t('picker.hint')),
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
