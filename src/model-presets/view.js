/**
 * React surfaces. `React` is injected by the caller so this module stays free of
 * bundler globals and is directly unit-testable.
 *
 * Three surfaces:
 *  - the composer model-menu section (list slot, session scope),
 *  - the settings block embedded in nav-history's plugin-detail card,
 *  - the transient confirmation toast (`shell.overlay`, click-through layer).
 */
import { matchPresetSlot, orderedPresetSlots } from './engine.js';
import {
  effortLabel,
  effortLevels,
  findModel,
  slotBadge,
} from './utils.js';

/** `t(key)` with `{name}` placeholders filled in. */
function mpWithVars(t, key, vars) {
  let text = t(key);
  const values = vars || {};
  for (const name of Object.keys(values)) {
    text = text.split(`{${name}}`).join(String(values[name]));
  }
  return text;
}

/** Accessible switch built from a button so no UI primitive is imported. */
function createPresetSwitch(React) {
  const h = React.createElement;
  return function PresetSwitch(props) {
    const checked = Boolean(props && props.checked);
    return h('button', {
      type: 'button',
      role: 'switch',
      'aria-checked': checked,
      'aria-label': props && props.label ? props.label : undefined,
      className: `dmp-switch${checked ? ' dmp-switch-on' : ''}`,
      disabled: Boolean(props && props.disabled),
      onClick: () => {
        if (props && typeof props.onChange === 'function') props.onChange(!checked);
      },
    }, h('span', { className: 'dmp-knob', 'aria-hidden': 'true' }));
  };
}

/** The "常用配置" block appended to the composer's model menu. */
function createPresetMenuSection(React, controller, t) {
  const h = React.createElement;
  const PresetSwitch = createPresetSwitch(React);

  return function ModelPresetsMenu(props) {
    const tr = props && typeof props.t === 'function' ? props.t : t;
    const sessionId = props && props.sessionId;
    const store = controller.directoryStore(sessionId);
    const [, bump] = React.useState(0);
    const [catalog, setCatalog] = React.useState(store ? store.getSnapshot() : null);

    React.useEffect(() => {
      const offController = controller.subscribe(() => bump((value) => value + 1));
      let offStore = null;
      if (store && typeof store.subscribe === 'function') {
        setCatalog(store.getSnapshot());
        offStore = store.subscribe(() => setCatalog(store.getSnapshot()));
      }
      return () => {
        offController();
        if (typeof offStore === 'function') offStore();
      };
    }, [store]);

    const state = controller.getSnapshot();
    const slots = orderedPresetSlots(state);
    const groups = catalog && Array.isArray(catalog.groups) ? catalog.groups : [];
    const current = catalog && catalog.current ? catalog.current : null;
    const currentModel = current ? findModel(groups, current.provider, current.model) : null;
    const activeSlot = current ? matchPresetSlot(state, current, currentModel) : null;
    const locked = Boolean(props && props.locked);

    const pick = (slot) => {
      try {
        if (props && typeof props.dismiss === 'function') props.dismiss();
      } catch (error) {
        /* the menu may already be closing */
      }
      const task = controller.applySlot(slot, { fromShortcut: false });
      if (task && typeof task.catch === 'function') task.catch(() => {});
    };

    const rows = slots.map((slot) => {
      const preset = state.slots[String(slot)];
      const model = findModel(groups, preset.provider, preset.model);
      const levels = effortLevels(model);
      const effortText = preset.effort
        ? (effortLabel(levels, preset.effort) || preset.effort)
        : tr('presets.defaultEffort');
      const active = activeSlot === slot;
      const title = `${preset.provider}/${preset.model}${preset.effort ? ` · ${preset.effort}` : ''}`;
      return h('button', {
        key: String(slot),
        type: 'button',
        className: `dmp-row${active ? ' dmp-row-active' : ''}`,
        disabled: locked,
        title,
        'aria-current': active ? 'true' : undefined,
        onClick: () => pick(slot),
      }, [
        h('span', { key: 'badge', className: 'dmp-badge' }, slotBadge(slot)),
        h('span', { key: 'name', className: 'dmp-name' }, preset.label || preset.model),
        h('span', { key: 'effort', className: 'dmp-effort' }, effortText),
        active ? h('span', { key: 'check', className: 'dmp-check', 'aria-hidden': 'true' }, '✓') : null,
      ]);
    });

    const saveRow = activeSlot !== null
      ? h('div', { key: 'saved', className: 'dmp-row dmp-row-static' }, [
        h('span', { key: 'badge', className: 'dmp-badge' }, slotBadge(activeSlot)),
        h('span', { key: 'text', className: 'dmp-name' }, mpWithVars(tr, 'presets.savedAs', { slot: slotBadge(activeSlot) })),
      ])
      : h('button', {
        key: 'save',
        type: 'button',
        className: 'dmp-row',
        disabled: locked,
        onClick: () => controller.saveCurrent(),
      }, [
        h('span', { key: 'plus', className: 'dmp-plus', 'aria-hidden': 'true' }, '＋'),
        h('span', { key: 'text', className: 'dmp-name' }, tr('presets.save')),
      ]);

    const switchRow = h('div', { key: 'remember', className: 'dmp-row dmp-row-switch' }, [
      h('span', { key: 'label', className: 'dmp-name' }, tr('presets.remember')),
      h(PresetSwitch, {
        key: 'switch',
        checked: state.rememberEffort,
        label: tr('presets.remember'),
        onChange: (value) => controller.setRemember(value),
      }),
    ]);

    return h('div', {
      className: 'dmp-section',
      role: 'group',
      'aria-label': tr('presets.title'),
      'data-dsh-nav-history': 'model-presets-menu',
    }, [
      h('div', { key: 'head', className: 'dmp-head' }, tr('presets.title')),
      slots.length === 0 ? h('div', { key: 'empty', className: 'dmp-empty' }, tr('presets.empty')) : null,
      ...rows,
      saveRow,
      switchRow,
    ]);
  };
}

/** The embedded settings block inside nav-history's plugin-detail card. */
function createPresetSettingsBlock(React, controller, t) {
  const h = React.createElement;
  const PresetSwitch = createPresetSwitch(React);

  return function ModelPresetsCard(props) {
    const tr = props && typeof props.t === 'function' ? props.t : t;
    const [, bump] = React.useState(0);
    const [confirming, setConfirming] = React.useState(false);

    React.useEffect(() => controller.subscribe(() => bump((value) => value + 1)), []);

    React.useEffect(() => {
      if (!confirming) return undefined;
      const timer = setTimeout(() => setConfirming(false), 4000);
      return () => clearTimeout(timer);
    }, [confirming]);

    const state = controller.getSnapshot();
    const slots = orderedPresetSlots(state);

    const items = slots.map((slot) => {
      const preset = state.slots[String(slot)];
      const meta = preset.effort
        ? `${preset.model} · ${preset.effort}`
        : preset.model;
      return h('div', { key: String(slot), className: 'dmp-cfg-item' }, [
        h('span', { key: 'badge', className: 'dmp-badge' }, slotBadge(slot)),
        h('input', {
          key: 'label',
          className: 'dmp-input',
          type: 'text',
          defaultValue: preset.label || '',
          placeholder: tr('config.namePlaceholder'),
          maxLength: 40,
          'aria-label': tr('config.namePlaceholder'),
          onBlur: (event) => controller.setLabel(slot, event.currentTarget.value),
          onKeyDown: (event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          },
        }),
        h('span', { key: 'meta', className: 'dmp-cfg-meta', title: meta }, meta),
        h('button', {
          key: 'delete',
          type: 'button',
          className: 'dmp-link',
          onClick: () => controller.deleteSlot(slot),
        }, tr('config.delete')),
      ]);
    });

    const clearRow = slots.length > 0
      ? h('div', { key: 'clear', className: 'dmp-cfg-row' }, [
        h('button', {
          key: 'button',
          type: 'button',
          className: 'dmp-link',
          onClick: () => {
            if (confirming) {
              setConfirming(false);
              controller.clearAll();
            } else {
              setConfirming(true);
            }
          },
        }, confirming ? tr('config.clearConfirm') : tr('config.clear')),
      ])
      : null;

    return h('div', {
      className: 'dmp-settings',
      'data-dsh-nav-history': 'model-presets-settings',
      'aria-label': tr('config.title'),
    }, [
      h('h4', { key: 'title', className: 'dmp-settings-title' }, tr('config.title')),
      h('p', { key: 'desc', className: 'dmp-desc' }, tr('config.desc')),
      slots.length === 0
        ? h('p', { key: 'none', className: 'dmp-hint' }, tr('config.none'))
        : h('div', { key: 'list', className: 'dmp-cfg-list' }, items),
      h('div', { key: 'remember', className: 'dmp-cfg-row' }, [
        h('span', { key: 'label', className: 'dmp-cfg-label' }, tr('config.remember')),
        h(PresetSwitch, {
          key: 'switch',
          checked: state.rememberEffort,
          label: tr('config.remember'),
          onChange: (value) => controller.setRemember(value),
        }),
      ]),
      h('p', { key: 'rememberHint', className: 'dmp-hint' }, tr('config.rememberHint')),
      h('div', { key: 'toast', className: 'dmp-cfg-row' }, [
        h('span', { key: 'label', className: 'dmp-cfg-label' }, tr('config.toast')),
        h(PresetSwitch, {
          key: 'switch',
          checked: state.showToast,
          label: tr('config.toast'),
          onChange: (value) => controller.setShowToast(value),
        }),
      ]),
      clearRow,
      h('p', { key: 'hint', className: 'dmp-hint' }, tr('config.shortcutsHint')),
    ]);
  };
}

/** Short-lived confirmation, rendered in the frame-wide click-through layer. */
function createPresetToast(React, controller) {
  const h = React.createElement;
  return function ModelPresetsToast() {
    const [toast, setToast] = React.useState(() => controller.getToast());
    React.useEffect(() => controller.subscribe(() => setToast(controller.getToast())), []);
    if (!toast) return null;
    return h('div', {
      className: 'dmp-toast',
      role: 'status',
      'aria-live': 'polite',
      'data-dsh-nav-history': 'model-presets-toast',
    }, toast.text);
  };
}

export { createPresetMenuSection, createPresetSettingsBlock, createPresetToast, createPresetSwitch, mpWithVars };
