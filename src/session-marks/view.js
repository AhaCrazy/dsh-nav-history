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

/** Legacy session-row menu entry used by the workspace session context menu. */
function createSessionMarkMenuItem(React, controller, t) {
  const h = React.createElement;

  return function SessionMarkMenuItem(props) {
    const sessionId = props && typeof props.sessionId === 'string' ? props.sessionId : null;
    const useMenuOpenState = props && typeof props.useMenuOpenState === 'function' ? props.useMenuOpenState : null;
    const menuState = useMenuOpenState !== null ? useMenuOpenState() : null;
    const setMenuOpen = menuState && typeof menuState[1] === 'function' ? menuState[1] : null;
    const marked = useMarked(React, controller, sessionId);
    return h('button', {
      type: 'button',
      role: 'menuitem',
      className: 'smk-menu-item',
      onClick: () => {
        if (setMenuOpen !== null) setMenuOpen(false);
        controller.toggle(sessionId);
      },
    }, marked ? t('menu.unmark') : t('menu.mark'));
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

export {
  createSessionMarkIndicator,
  createSessionMarkMenuItem,
  createSessionMarkRowButton,
  createSessionMarksSettings,
  createSessionMarkToast,
};
