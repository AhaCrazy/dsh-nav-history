/** React surfaces for session marks: settings page, row controls and toast. */

function useMarked(React, controller, sessionId) {
  const [marked, setMarked] = React.useState(() => controller.isMarked(sessionId));
  React.useEffect(() => {
    const unsubscribe = controller.subscribe(() => setMarked(controller.isMarked(sessionId)));
    setMarked(controller.isMarked(sessionId));
    return unsubscribe;
  }, [sessionId]);
  return marked;
}

/** The tool page: current-session toggle, marked list, clear. */
function createSessionMarksSettings(React, controller, t) {
  const h = React.createElement;

  return function SessionMarksSettings(props) {
    const tr = props && typeof props.t === 'function' ? props.t : t;
    const [, bump] = React.useState(0);
    const [confirming, setConfirming] = React.useState(false);
    React.useEffect(() => controller.subscribe(() => bump((value) => value + 1)), []);

    React.useEffect(() => {
      if (!confirming) return undefined;
      const timer = setTimeout(() => setConfirming(false), 4000);
      return () => clearTimeout(timer);
    }, [confirming]);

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

    return h('div', { 'data-dsh-nav-history': 'session-marks' }, [
      h('p', { key: 'hint', className: 'smk-hint' }, tr('config.hint')),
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
    ]);
  };
}

/** Hover action for one session row: a flag that toggles the mark. */
function createSessionMarkRowButton(React, controller, t) {
  const h = React.createElement;

  return function SessionMarkRowButton(props) {
    const sessionId = props && typeof props.sessionId === 'string' ? props.sessionId : null;
    const marked = useMarked(React, controller, sessionId);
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

/** WC3-style attention dock: unread completions first, then marked sessions. */
function createSessionAttentionHud(React, controller, t) {
  const h = React.createElement;

  return function SessionAttentionHud() {
    const [, bump] = React.useState(0);
    const [open, setOpen] = React.useState(false);
    const [left, setLeft] = React.useState(12);
    const rootRef = React.useRef(null);
    React.useEffect(() => controller.subscribe(() => bump((value) => value + 1)), []);

    React.useEffect(() => {
      const dom = typeof document !== 'undefined' ? document : null;
      if (dom === null || typeof dom.querySelector !== 'function') return undefined;
      let anchor = null;
      const measure = () => {
        anchor = dom.querySelector('[data-sidebar-scrollport]') || dom.querySelector('[data-sidebar-toggle]');
        if (!anchor || typeof anchor.getBoundingClientRect !== 'function') {
          setLeft(12);
          return;
        }
        const rect = anchor.getBoundingClientRect();
        if (rect && rect.width > 0 && rect.right > 0) setLeft(Math.round(rect.right) + 12);
        else setLeft(12);
      };
      measure();
      const win = typeof window !== 'undefined' ? window : null;
      if (win && typeof win.addEventListener === 'function') win.addEventListener('resize', measure);
      let observer = null;
      if (anchor && typeof ResizeObserver === 'function') {
        try {
          observer = new ResizeObserver(measure);
          observer.observe(anchor);
        } catch (error) {
          observer = null;
        }
      }
      return () => {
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
      const closeOutside = (event) => {
        const root = rootRef.current;
        const target = event && event.target;
        if (root && target && typeof root.contains === 'function' && root.contains(target)) return;
        setOpen(false);
      };
      const closeOnEscape = (event) => {
        if (event && event.key === 'Escape') setOpen(false);
      };
      dom.addEventListener('pointerdown', closeOutside, true);
      dom.addEventListener('keydown', closeOnEscape, true);
      return () => {
        dom.removeEventListener('pointerdown', closeOutside, true);
        dom.removeEventListener('keydown', closeOnEscape, true);
      };
    }, [open]);

    const completed = controller.completedEntries();
    const completedIds = new Set(completed.map((entry) => entry.sessionId));
    const marked = controller.entries().filter((entry) => !completedIds.has(entry.sessionId));
    if (completed.length === 0 && marked.length === 0) return null;

    const countText = (key, count) => String(t(key)).replace('{count}', String(count));
    const item = (entry) => h('button', {
      key: entry.sessionId,
      type: 'button',
      role: 'menuitem',
      className: 'smk-attn-item',
      title: entry.title || entry.sessionId,
      onClick: () => {
        setOpen(false);
        controller.open(entry.sessionId);
      },
    }, h('span', { className: 'smk-attn-item-title' }, entry.title || entry.sessionId));

    const sections = [];
    if (completed.length > 0) {
      sections.push(h('div', { key: 'completed', className: 'smk-attn-section' }, [
        h('div', { key: 'head', className: 'smk-attn-heading' }, countText('attn.completed', completed.length)),
        ...completed.map(item),
      ]));
    }
    if (marked.length > 0) {
      sections.push(h('div', { key: 'marked', className: 'smk-attn-section' }, [
        h('div', { key: 'head', className: 'smk-attn-heading' }, countText('attn.marked', marked.length)),
        ...marked.map(item),
      ]));
    }

    const badge = completed.length > 0 ? completed.length : marked.length;
    return h('div', {
      ref: rootRef,
      className: 'smk-attn',
      style: { left: `${left}px` },
      'data-dsh-nav-history': 'attention-hud',
    }, [
      h('button', {
        key: 'toggle',
        type: 'button',
        className: 'smk-attn-toggle',
        title: t('attn.title'),
        'aria-label': t('attn.title'),
        'aria-expanded': open ? 'true' : 'false',
        onClick: () => setOpen((value) => !value),
      }, [
        h('svg', {
          key: 'icon',
          viewBox: '0 0 16 16',
          width: 15,
          height: 15,
          fill: 'none',
          'aria-hidden': 'true',
        }, h('path', {
          d: 'M4 2.6h8v10.8L8 10.7l-4 2.7V2.6Z',
          stroke: 'currentColor',
          strokeWidth: 1.4,
          strokeLinejoin: 'round',
        })),
        h('span', { key: 'count', className: 'smk-attn-count' }, String(badge)),
      ]),
      open ? h('div', {
        key: 'panel',
        className: 'smk-attn-panel',
        role: 'menu',
        'aria-label': t('attn.title'),
      }, sections.length > 0 ? sections : h('div', { className: 'smk-attn-empty' }, t('attn.empty'))) : null,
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
