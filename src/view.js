import {
  COMMAND_IDS,
  DEFAULT_ENTRY_WIDTH,
  DEFAULT_VISIBLE,
  MAX_ENTRY_WIDTH,
  MAX_VISIBLE,
  MIN_ENTRY_WIDTH,
  MIN_VISIBLE,
  WIDTH_STEP,
} from './constants.js';
import { installBarInsets } from './insets.js';
import { formatText } from './toolset/routing.js';
import { settingsSection, settingsField } from './toolset/settings.js';
import { shortcutKeyText, useShortcutEditor } from './toolset/shortcut-editor.js';

export function createBasicSettings(React, t) {
  const h = React.createElement;
  return function BasicSettings(props) {
    const editor = useShortcutEditor(React, props.shortcutPreferences, undefined, t);
    const hint = `${t('keys.hint')} ${t('keys.messageHint')}`;
    return h('div', { className: 'dnt-settings' },
      settingsSection(h, 'keys', t('config.groupShortcuts'), hint,
        editor.row(COMMAND_IDS.prevMessage, t('prevMessage')),
        editor.row(COMMAND_IDS.nextMessage, t('nextMessage')),
        editor.row(COMMAND_IDS.prevSession, t('prevSession')),
        editor.row(COMMAND_IDS.nextSession, t('nextSession')),
        editor.row(COMMAND_IDS.focusInput, t('focusInput')),
      ),
    );
  };
}

/**
 * Body of the "navigation history" tool page inside the toolset card. The card
 * owns the page header (title, description, status, switch), so this component
 * only renders the settings themselves; the outer card markup lives in
 * `src/toolset/view.js`, which is also what keeps this module testable.
 */
function createNavHistorySettings(React, controller, fallbackT) {
  const h = React.createElement;
  return function NavHistorySettings(props) {
    const t = props && typeof props.t === 'function' ? props.t : fallbackT;
    const editor = useShortcutEditor(React, props?.shortcutPreferences, props?.shortcutDisabledHint, t);
    const [maxVisible, setMaxVisible] = React.useState(controller.getMaxVisible());
    const [entryWidth, setEntryWidth] = React.useState(controller.getEntryWidth());
    React.useEffect(() => {
      let alive = true;
      const sync = () => {
        if (!alive) return;
        setMaxVisible(controller.getMaxVisible());
        setEntryWidth(controller.getEntryWidth());
      };
      const off = controller.subscribe(sync);
      sync();
      return () => {
        alive = false;
        off();
      };
    }, []);

    const visibleLabel = t('config.maxVisible');
    const choices = [];
    for (let value = MIN_VISIBLE; value <= MAX_VISIBLE; value += 1) {
      choices.push(h('button', {
        key: value,
        type: 'button',
        className: 'dnt-segment',
        role: 'radio',
        'aria-checked': value === maxVisible,
        tabIndex: value === maxVisible ? 0 : -1,
        onClick: () => controller.setMaxVisible(value),
      }, String(value)));
    }
    const visibleControl = h('div', {
      className: 'dnt-segments', role: 'radiogroup', 'aria-label': visibleLabel,
      onKeyDown: (event) => {
        if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        const steps = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };
        const step = steps[event.key];
        if (typeof step !== 'number') return;
        const radios = Array.from(event.currentTarget.children);
        const index = radios.indexOf(event.target);
        if (index === -1) return;
        event.preventDefault();
        event.stopPropagation();
        const next = radios[(index + step + radios.length) % radios.length];
        next.focus();
        next.click();
      },
    }, ...choices);

    const widthLabel = t('config.entryWidth');
    const widthValue = formatText(t, 'config.widthValue', { width: entryWidth });
    const widthControl = h('div', { className: 'dnh-cfg-width' },
      h('input', {
        type: 'range',
        min: MIN_ENTRY_WIDTH,
        max: MAX_ENTRY_WIDTH,
        step: WIDTH_STEP,
        value: entryWidth,
        'aria-label': widthLabel,
        'aria-valuetext': widthValue,
        onChange: (event) => controller.setEntryWidth(Number(event.target.value)),
      }),
      h('span', { className: 'dnh-cfg-value', 'aria-hidden': true }, widthValue),
    );

    return h('div', {
      className: 'dnt-settings',
      'data-dsh-nav-history-config': '',
      'aria-label': t('config.title'),
    },
      settingsSection(h, 'display', t('config.groupDisplay'), null,
        settingsField(h, 'maxVisible', visibleLabel, t('config.hint'), visibleControl),
        settingsField(h, 'entryWidth', widthLabel,
          formatText(t, 'config.widthHint', { min: MIN_ENTRY_WIDTH, max: MAX_ENTRY_WIDTH }), widthControl),
        h('div', { className: 'dnt-actions' },
          h('button', {
            type: 'button',
            className: 'dnt-button',
            onClick: () => {
              controller.setMaxVisible(DEFAULT_VISIBLE);
              controller.setEntryWidth(DEFAULT_ENTRY_WIDTH);
            },
          }, t('config.reset')),
        ),
      ),
      settingsSection(h, 'shortcuts', t('config.groupShortcuts'), props?.shortcutDisabledHint || t('keys.hint'),
        editor.row(COMMAND_IDS.back, t('back')),
        editor.row(COMMAND_IDS.forward, t('forward')),
      ),
    );
  };
}

/** Back/forward chevron, built as a component so the bar owns no markup helpers. */
function createNavIcon(React) {
  const h = React.createElement;
  return function NavIcon({ direction }) {
    const path = direction === 'back'
      ? 'M9.8 3.6 5.2 8l4.6 4.4'
      : 'M6.2 3.6 10.8 8l-4.6 4.4';
    return h(
      'svg',
      {
        viewBox: '0 0 16 16',
        width: 14,
        height: 14,
        'aria-hidden': 'true',
        focusable: 'false',
        style: { display: 'block' },
      },
      h('path', {
        d: path,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.7,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      }),
    );
  };
}

/**
 * Bottom history strip: arrows, the visible window of pages and the n/m counter.
 * `gate` carries the tool's on/off state: when the navigation tool is switched
 * off the strip renders nothing, but the slot stays registered so flipping the
 * switch back on restores it without a reload.
 */
function createNavBar(React, controller, fallbackT, gate, preferences) {
  const h = React.createElement;
  const NavIcon = createNavIcon(React);
  // The ref callback is created once so React only calls it on mount/unmount;
  // an inline one would re-measure on every history change.
  let barNode = null;
  let releaseInsets = null;
  const attachBar = (node) => {
    if (!node) {
      if (typeof releaseInsets === 'function') {
        try {
          releaseInsets();
        } catch (error) {
          // ignore
        }
        releaseInsets = null;
      }
      barNode = null;
      return;
    }
    if (barNode === node && typeof releaseInsets === 'function') return;
    if (typeof releaseInsets === 'function') {
      try {
        releaseInsets();
      } catch (error) {
        // ignore
      }
      releaseInsets = null;
    }
    barNode = node;
    try {
      releaseInsets = installBarInsets(node);
    } catch (error) {
      releaseInsets = null;
    }
  };
  return function NavBar(props) {
    const t = props && typeof props.t === 'function' ? props.t : fallbackT;
    const [enabled, setEnabled] = React.useState(() => (gate ? gate.enabled() : true));
    const [snapshot, setSnapshot] = React.useState(controller.getSnapshot());
    const [, refreshShortcuts] = React.useState(0);
    React.useEffect(() => {
      let alive = true;
      const refresh = () => {
        if (alive) setSnapshot(controller.getSnapshot());
      };
      const off = controller.subscribe(refresh);
      const offShortcuts = preferences?.subscribe(() => refreshShortcuts((version) => version + 1));
      const offGate = gate ? gate.subscribe(() => setEnabled(gate.enabled())) : null;
      refresh();
      return () => {
        alive = false;
        off();
        offShortcuts?.();
        if (typeof offGate === 'function') offGate();
      };
    }, []);

    if (!enabled) return null;

    const buttonTitle = (action) => {
      const entry = preferences?.entry(COMMAND_IDS[action]);
      const keys = entry?.available && !entry.issue && !entry.conflicts?.length ? shortcutKeyText(entry) : '';
      return keys ? `${t(action)} (${keys})` : t(action);
    };
    const count = snapshot.length > 1
      ? t('count')
        .replace('{index}', String(snapshot.index + 1))
        .replace('{total}', String(snapshot.length))
      : '';

    const children = [
      h(
        'button',
        {
          type: 'button',
          className: 'dnh-btn',
          disabled: !snapshot.canBack,
          title: buttonTitle('back'),
          'aria-label': t('back'),
          onClick: () => controller.back(),
        },
        h(NavIcon, { direction: 'back' }),
      ),
      h(
        'button',
        {
          type: 'button',
          className: 'dnh-btn',
          disabled: !snapshot.canForward,
          title: buttonTitle('forward'),
          'aria-label': t('forward'),
          onClick: () => controller.forward(),
        },
        h(NavIcon, { direction: 'forward' }),
      ),
      h('span', { className: 'dnh-sep', 'aria-hidden': 'true' }),
    ];

    if (snapshot.items.length <= 1) {
      const current = snapshot.items[0];
      children.push(
        h(
          'span',
          {
            key: 'current',
            className: snapshot.kind === 'panel' ? 'dnh-loc dnh-loc-panel' : 'dnh-loc',
            style: { maxWidth: `${snapshot.entryWidth}px` },
            title: (current && current.label) || snapshot.label || t('empty'),
          },
          (current && current.label) || snapshot.label || t('empty'),
        ),
      );
    } else {
      for (const item of snapshot.items) {
        children.push(
          h(
            'button',
            {
              key: `entry-${item.index}`,
              type: 'button',
              className: `dnh-item${item.active ? ' dnh-item-active' : ''}${item.kind === 'panel' ? ' dnh-item-panel' : ''}`,
              style: { maxWidth: `${snapshot.entryWidth}px` },
              title: item.label || t('empty'),
              'aria-current': item.active ? 'page' : undefined,
              onClick: () => controller.jumpTo(item.index),
            },
            item.label || t('empty'),
          ),
        );
      }
    }

    if (count !== '') {
      children.push(h('span', { key: 'count', className: 'dnh-count', 'aria-hidden': 'true' }, count));
    }

    return h(
      'div',
      {
        className: 'dnh-bar',
        role: 'toolbar',
        'aria-label': t('bar'),
        'data-dsh-nav-history': 'bar',
        ref: attachBar,
      },
      ...children,
    );
  };
}

export { createNavHistorySettings, createNavBar };
