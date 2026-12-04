import {
  LIST_VIEW,
  formatText,
  isToolView,
  nextView,
  resolveStatus,
  statusLabelKey,
} from './routing.js';

/**
 * Toolset card: the single configuration slot a bundle gets, rendered as a list
 * of tools plus one page per tool.
 *
 * The host keys `plugins.bundle.config` by package name, so a bundle cannot
 * register one card per capability. This card owns the extra level instead:
 * list ⇄ tool page, with every tool described by a definition object
 * (`{ id, titleKey, descKey, summaryKey, summaryVars, status, subscribe, Settings }`).
 */

/** Accessible switch built from a button, matching the model-presets switch. */
function createToolSwitch(React) {
  const h = React.createElement;
  return function ToolSwitch(props) {
    const checked = Boolean(props && props.checked);
    const label = props && props.label ? props.label : undefined;
    return h(
      'button',
      {
        type: 'button',
        role: 'switch',
        'aria-checked': checked,
        'aria-label': label,
        className: `dnt-switch${checked ? ' dnt-switch-on' : ''}`,
        disabled: Boolean(props && props.disabled),
        onClick: (event) => {
          // The switch sits inside a clickable row: toggling must not navigate.
          if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
          if (props && typeof props.onChange === 'function') props.onChange(!checked);
        },
      },
      h('span', { className: 'dnt-knob', 'aria-hidden': 'true' }),
    );
  };
}

const ICON_PATHS = {
  'nav-history': 'M8 3.2a4.8 4.8 0 1 1-4.6 3.4M3.2 3.6v3.2h3.2',
  'model-presets': 'M3 4.6h10M3 8h10M3 11.4h10M6 3.2v2.8M10.4 6.6v2.8M5.2 10v2.8',
  'session-marks': 'M4 2.6h8v10.8L8 10.7l-4 2.7V2.6Z',
};

/** One stroke icon per known tool id, with a neutral fallback. */
function createToolIcon(React, id) {
  const h = React.createElement;
  const path = ICON_PATHS[id] || 'M8 4.4a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2Z';
  return function ToolIcon() {
    return h(
      'svg',
      {
        viewBox: '0 0 16 16',
        width: 16,
        height: 16,
        'aria-hidden': 'true',
        focusable: 'false',
        style: { display: 'block' },
      },
      h('path', {
        d: path,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.5,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      }),
    );
  };
}

/**
 * Hide a surface while its tool is off, without unregistering the slot: the
 * shell keeps the seat warm and the surface returns when the tool is back on.
 */
function createToolGate(React, Component, gate) {
  const h = React.createElement;
  return function GatedTool(props) {
    const [enabled, setEnabled] = React.useState(() => gate.enabled());
    React.useEffect(() => gate.subscribe(() => setEnabled(gate.enabled())), []);
    if (!enabled) return null;
    return h(Component, props);
  };
}

function sortTools(tools) {
  return (Array.isArray(tools) ? tools : [])
    .filter((tool) => tool && typeof tool.id === 'string' && tool.id !== '')
    .slice()
    .sort((left, right) => (left.order || 0) - (right.order || 0));
}

function statusClass(status) {
  if (status === 'disabled') return 'dnt-status-disabled';
  if (status === 'needs-config') return 'dnt-status-needs-config';
  if (status === 'unavailable') return 'dnt-status-unavailable';
  return 'dnt-status-running';
}

function toolSummary(t, tool) {
  if (!tool) return '';
  const key = typeof tool.summaryKey === 'function' ? tool.summaryKey() : tool.summaryKey;
  if (typeof key !== 'string' || key === '') return '';
  const vars = typeof tool.summaryVars === 'function' ? tool.summaryVars() : {};
  return formatText(t, key, vars);
}

const TOOLSET_SELECTOR = '[data-dsh-nav-history="toolset"]';

function createToolsetCard(React, options) {
  const h = React.createElement;
  const opts = options || {};
  const tools = sortTools(opts.tools);
  const store = opts.store || null;
  const fallbackT = typeof opts.t === 'function' ? opts.t : (key) => key;
  const ToolSwitch = createToolSwitch(React);
  const defaultView = opts.initialView || LIST_VIEW;
  const useRef = typeof React.useRef === 'function' ? React.useRef : (value) => ({ current: value });

  return function ToolsetCard(props) {
    // The card binds its own translator: the host's `t` seat is not this
    // plugin's key domain, and these dictionaries are flat key -> string maps.
    const t = fallbackT;
    // `initialView` is both the deep-link seam and how the tests render one page
    // directly; the host passes no such prop today.
    const [view, setView] = React.useState((props && props.initialView) || defaultView);
    const [, bump] = React.useState(0);
    const backRef = useRef(null);
    const rowRefs = useRef(null);
    if (rowRefs.current === null || rowRefs.current === undefined) rowRefs.current = new Map();
    const lastToolRef = useRef(null);

    const refresh = () => bump((value) => value + 1);

    React.useEffect(() => {
      const offs = [];
      if (store) offs.push(store.subscribe(refresh));
      for (const tool of tools) {
        if (typeof tool.subscribe === 'function') offs.push(tool.subscribe(refresh));
      }
      return () => {
        for (const off of offs) {
          try {
            if (typeof off === 'function') off();
          } catch (error) {
            // ignore
          }
        }
      };
    }, []);

    const activeTool = isToolView(view)
      ? tools.find((item) => item.id === view.id) || null
      : null;
    const strayView = isToolView(view) && activeTool === null;

    // A stale deep link (or a tool removed by an upgrade) falls back to the list
    // so the card can never sit in a page that renders the list but swallows Esc.
    React.useEffect(() => {
      if (strayView) setView(LIST_VIEW);
    }, [strayView]);

    // Focus follows the view: the page's Back control on open, the row we came
    // from on return. Without this, keyboard users restart from the page top.
    React.useEffect(() => {
      if (activeTool !== null) {
        const node = backRef.current;
        if (node && typeof node.focus === 'function') node.focus();
        return;
      }
      const id = lastToolRef.current;
      if (id === null || id === undefined) return;
      lastToolRef.current = null;
      const node = rowRefs.current.get(id);
      if (node && typeof node.focus === 'function') node.focus();
    }, [view, activeTool]);

    // Esc returns to the list from a real tool page only, while focus is inside
    // the card; composing text (IME) and editable fields keep their Esc.
    React.useEffect(() => {
      if (activeTool === null) return undefined;
      if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') {
        return undefined;
      }
      const onKeyDown = (event) => {
        if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
        if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
        const target = event.target;
        if (!target || typeof target.closest !== 'function') return;
        if (target.closest(TOOLSET_SELECTOR) === null) return;
        const editable = typeof target.closest === 'function'
          ? target.closest('input, textarea, [contenteditable="true"]')
          : null;
        /* Blur first: the model-preset name field commits on blur, and removing
         * the node would skip that event and drop the edit. */
        if (editable && typeof target.blur === 'function') target.blur();
        event.preventDefault();
        event.stopPropagation();
        setView(LIST_VIEW);
      };
      document.addEventListener('keydown', onKeyDown, true);
      return () => {
        try {
          document.removeEventListener('keydown', onKeyDown, true);
        } catch (error) {
          // ignore
        }
      };
    }, [activeTool]);

    const openTool = (id) => {
      lastToolRef.current = id;
      setView((current) => nextView(current, { type: 'open', id }));
    };

    const isEnabled = (tool) => (store ? store.getEnabled(tool.id) : true);
    const toggle = (tool) => (value) => {
      if (store) store.setEnabled(tool.id, value);
    };

    const statusNode = (tool, enabled) => {
      const status = resolveStatus(tool, enabled);
      return h(
        'span',
        { className: `dnt-status ${statusClass(status)}` },
        h('span', { className: 'dnt-dot', 'aria-hidden': 'true' }),
        h('span', { className: 'dnt-status-text' }, formatText(t, statusLabelKey(status))),
      );
    };

    const switchFor = (tool) => h(ToolSwitch, {
      checked: isEnabled(tool),
      label: formatText(t, 'tools.switchNamed', { name: formatText(t, tool.titleKey) }),
      onChange: toggle(tool),
    });

    if (activeTool !== null) {
      const enabled = isEnabled(activeTool);
      const Icon = typeof activeTool.Icon === 'function'
        ? activeTool.Icon
        : createToolIcon(React, activeTool.id);
      const Settings = typeof activeTool.Settings === 'function' ? activeTool.Settings : null;
      const desc = typeof activeTool.descKey === 'string' ? formatText(t, activeTool.descKey) : '';
      return h(
        'section',
        {
          className: 'dnt-card',
          'data-dsh-nav-history': 'toolset',
          'data-view': 'tool',
          'aria-label': formatText(t, 'tools.title'),
        },
        h(
          'div',
          { className: 'dnt-crumb' },
          h(
            'button',
            {
              type: 'button',
              className: 'dnt-back',
              ref: (node) => {
                backRef.current = node;
              },
              onClick: () => setView((current) => nextView(current, { type: 'back' })),
            },
            `‹ ${formatText(t, 'tools.back')}`,
          ),
        ),
        h(
          'div',
          { className: 'dnt-tool-head' },
          h('span', { className: 'dnt-icon' }, h(Icon, null)),
          h(
            'div',
            { className: 'dnt-tool-text' },
            h('h3', { className: 'dnt-title' }, formatText(t, activeTool.titleKey)),
            desc === '' ? null : h('p', { className: 'dnt-desc' }, desc),
          ),
          h(
            'div',
            { className: 'dnt-tool-actions' },
            statusNode(activeTool, enabled),
            switchFor(activeTool),
          ),
        ),
        Settings
          ? h(
            'div',
            { className: 'dnt-body' },
            h(Settings, { store, toolId: activeTool.id }),
          )
          : null,
      );
    }

    const count = tools.length;
    const runningCount = tools.reduce(
      (total, tool) => total + (resolveStatus(tool, isEnabled(tool)) === 'running' ? 1 : 0),
      0,
    );
    return h(
      'section',
      {
        className: 'dnt-card',
        'data-dsh-nav-history': 'toolset',
        'data-view': 'list',
        'aria-label': formatText(t, 'tools.title'),
      },
      h(
        'div',
        { className: 'dnt-head' },
        h('h3', { className: 'dnt-title' }, formatText(t, 'tools.title')),
        h(
          'span',
          { className: 'dnt-count' },
          formatText(t, 'tools.count', { count, enabled: runningCount }),
        ),
      ),
      h('p', { className: 'dnt-desc' }, formatText(t, 'tools.desc')),
      h(
        'ul',
        { className: 'dnt-list' },
        ...tools.map((tool) => {
          const enabled = isEnabled(tool);
          const Icon = typeof tool.Icon === 'function' ? tool.Icon : createToolIcon(React, tool.id);
          const summary = toolSummary(t, tool);
          const title = formatText(t, tool.titleKey);
          return h(
            'li',
            {
              key: tool.id,
              className: 'dnt-row',
              onClick: () => openTool(tool.id),
            },
            h(
              'button',
              {
                type: 'button',
                className: 'dnt-row-main',
                ref: (node) => {
                  if (node) rowRefs.current.set(tool.id, node);
                  else rowRefs.current.delete(tool.id);
                },
                'aria-label': [title, summary, formatText(t, 'tools.open')]
                  .filter((part) => part !== '')
                  .join(' · '),
                onClick: (event) => {
                  if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
                  openTool(tool.id);
                },
              },
              h('span', { className: 'dnt-icon' }, h(Icon, null)),
              h(
                'span',
                { className: 'dnt-text' },
                h('span', { className: 'dnt-name' }, title),
                summary === '' ? null : h('span', { className: 'dnt-summary' }, summary),
              ),
            ),
            h(
              'div',
              { className: 'dnt-aside' },
              statusNode(tool, enabled),
              switchFor(tool),
              h('span', { className: 'dnt-chev', 'aria-hidden': 'true' }, '›'),
            ),
          );
        }),
      ),
    );
  };
}

export { createToolGate, createToolIcon, createToolsetCard };
