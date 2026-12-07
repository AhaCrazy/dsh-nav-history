/**
 * React surfaces. `React` is injected by the caller so this module stays free of
 * bundler globals and is directly unit-testable.
 *
 * Three surfaces:
 *  - the composer model-menu section (list slot, session scope),
 *  - the settings block embedded in nav-history's plugin-detail card,
 *  - the transient confirmation toast (`shell.overlay`, click-through layer).
 */
import { useFixedPageKeys } from '../toolset/context-keys.js';
import { settingsSection, settingsField, createSettingsSwitch } from '../toolset/settings.js';
import { useShortcutEditor } from '../toolset/shortcut-editor.js';
import { MP_EFFORT_DOWN_ID, MP_EFFORT_UP_ID, MP_MODEL_MENU_ID, presetCommandId } from './constants.js';
import { matchPresetSlot, orderedPresetSlots } from './engine.js';
import {
  effortLabel,
  effortLevels,
  filterCatalog,
  findModel,
  presetTitle,
  routeKey,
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
function createPresetMenuSection(React, controller, t, shortcuts) {
  const h = React.createElement;
  const PresetSwitch = createPresetSwitch(React);

  return function ModelPresetsMenu(props) {
    const tr = props && typeof props.t === 'function' ? props.t : t;
    const sessionId = props && props.sessionId;
    const store = controller.directoryStore(sessionId);
    const sectionRef = React.useRef(null);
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
    const availableSlots = locked ? 0 : slots.length;
    useFixedPageKeys(React, shortcuts, 'preset-menu', availableSlots, tr, sectionRef);

    const pick = (slot) => {
      try {
        if (props && typeof props.dismiss === 'function') props.dismiss();
      } catch (error) {
        /* the menu may already be closing */
      }
      const restoreFocus = () => {
        try {
          controller.focusComposer(sessionId);
        } catch (error) {
          /* focus restoration is best effort */
        }
      };
      /* fromShortcut: the menu pick gets the same confirmation toast as a
         global preset shortcut. */
      const task = controller.applySlot(slot, { fromShortcut: true, sessionId });
      if (task && typeof task.then === 'function') {
        task.then(restoreFocus, restoreFocus);
      } else {
        restoreFocus();
      }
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
        role: 'menuitemradio',
        'aria-checked': active ? 'true' : 'false',
        className: `dmp-row${active ? ' dmp-row-active' : ''}`,
        disabled: locked,
        title,
        'aria-current': active ? 'true' : undefined,
        'data-preset-slot': String(slot),
        onClick: () => pick(slot),
      }, [
        h('span', { key: 'badge', className: 'dmp-badge', title: mpWithVars(tr, 'presets.slotNumber', { slot }) }, slotBadge(slot)),
        h('span', { key: 'name', className: 'dmp-name' }, model ? (model.name || preset.model) : preset.model),
        h('span', { key: 'effort', className: 'dmp-effort' }, effortText),
        active ? h('span', { key: 'check', className: 'dmp-check', 'aria-hidden': 'true' }, '✓') : null,
      ]);
    });

    const saveRow = activeSlot !== null
      ? h('div', { key: 'saved', className: 'dmp-row dmp-row-static' }, [
        h('span', { key: 'text', className: 'dmp-name' }, mpWithVars(tr, 'presets.savedAs', { slot: slotBadge(activeSlot) })),
      ])
      : h('button', {
        key: 'save',
        type: 'button',
        role: 'menuitem',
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
      ref: sectionRef,
      className: 'dmp-section',
      role: 'group',
      'aria-label': tr('presets.title'),
      'data-dsh-nav-history': 'model-presets-menu',
      'data-preset-session': sessionId,
    }, [
      h('div', { key: 'head', className: 'dmp-head' }, tr('presets.title'),
        availableSlots > 0 ? ` · ${tr('presets.numberHint')}` : null),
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
  const SettingsSwitch = createSettingsSwitch(React);

  return function ModelPresetsCard(props) {
    const tr = props && typeof props.t === 'function' ? props.t : t;
    const [, bump] = React.useState(0);
    const [confirming, setConfirming] = React.useState(false);
    const [adding, setAdding] = React.useState(false);
    const [addRoute, setAddRoute] = React.useState('');
    const [addEffort, setAddEffort] = React.useState('');
    const [dragSource, setDragSource] = React.useState(null);
    const [dragOver, setDragOver] = React.useState(null);
    const [pickerOpen, setPickerOpen] = React.useState(false);
    const [pickerQuery, setPickerQuery] = React.useState('');
    const [pickerActive, setPickerActive] = React.useState(0);
    const instanceId = React.useId();
    const pickerListId = `dmp-models-${instanceId}`;
    const shortcutHintId = `dmp-shortcuts-${instanceId}`;
    const shortcutDisabledHint = props?.shortcutDisabledHint;
    const shortcutsDisabled = Boolean(shortcutDisabledHint);
    const editor = useShortcutEditor(React, props?.shortcutPreferences, shortcutDisabledHint, props?.shortcutT || tr);
    const pickerListRef = React.useRef(null);
    const activeOptionRef = React.useRef(null);
    const gripRefs = React.useRef({});
    const focusSlotAfterMove = React.useRef(null);
    const sessionId = controller.currentSessionId();
    const catalogStore = sessionId ? controller.directoryStore(sessionId) : null;
    const catalog = catalogStore ? catalogStore.getSnapshot() : null;

    React.useEffect(() => controller.subscribe(() => bump((value) => value + 1)), []);

    /* The add-slot picker reads the same live catalog the composer uses. */
    React.useEffect(() => {
      if (!catalogStore || typeof catalogStore.subscribe !== 'function') return undefined;
      const refresh = () => bump((value) => value + 1);
      const off = catalogStore.subscribe(refresh);
      if (catalogStore.getSnapshot() !== catalog) refresh();
      return off;
    }, [catalogStore]);

    React.useEffect(() => {
      if (!confirming) return undefined;
      const timer = setTimeout(() => setConfirming(false), 4000);
      return () => clearTimeout(timer);
    }, [confirming]);

    const state = controller.getSnapshot();
    const slots = orderedPresetSlots(state);
    React.useEffect(() => {
      const slot = focusSlotAfterMove.current;
      if (slot !== null) {
        focusSlotAfterMove.current = null;
        gripRefs.current[slot]?.focus();
      }
    }, [state.slots]);

    /* Add-slot picker data: provider-grouped models plus the picked model's
     * declared reasoning levels, so the slot can be created without switching
     * the session's current model first. */
    const groups = catalog && Array.isArray(catalog.groups) ? catalog.groups : [];
    const currentSelection = catalog?.current;
    const currentRoute = routeKey(currentSelection);
    const catalogRows = adding ? filterCatalog(groups, '') : [];
    const first = catalogRows[0];
    const hasCatalog = first !== undefined;
    const currentInCatalog = currentRoute && findModel(groups, currentSelection.provider, currentSelection.model);
    let pickedRoute = addRoute;
    if (!pickedRoute && hasCatalog) {
      pickedRoute = currentInCatalog ? currentRoute : `${first.group.id}/${first.models[0].id}`;
    }
    const pickedCut = pickedRoute.indexOf('/');
    const pickedModel = pickedCut > 0
      ? findModel(groups, pickedRoute.slice(0, pickedCut), pickedRoute.slice(pickedCut + 1))
      : null;
    const pickedLevels = effortLevels(pickedModel);
    const pickedEffort = pickedLevels.some((level) => level.id === addEffort) ? addEffort : '';
    const slotsFull = slots.length >= 9;

    const openAdd = () => {
      controller.loadCatalog();
      setAddRoute('');
      setAddEffort('');
      setPickerOpen(false);
      setPickerQuery('');
      setAdding(true);
    };
    const submitAdd = () => {
      if (!pickedModel) {
        controller.notify(tr('config.addNoModel'));
        return;
      }
      const result = controller.addSlot({
        provider: pickedRoute.slice(0, pickedCut),
        model: pickedRoute.slice(pickedCut + 1),
        effort: pickedEffort || undefined,
      });
      if (result && result.ok) {
        setAdding(false);
        setAddRoute('');
        setAddEffort('');
        setPickerOpen(false);
        setPickerQuery('');
      }
    };

    /* Searchable model picker: a text field filters provider / model id /
     * display name, ↑/↓ walk the matches and Enter picks one. */
    const pickerRows = pickerQuery ? filterCatalog(groups, pickerQuery) : catalogRows;
    const pickerFlat = pickerOpen ? pickerRows.flatMap(({ group, models }) => models.map((model) => ({ group, model }))) : [];
    const activeIndex = Math.min(Math.max(0, pickerActive), pickerFlat.length - 1);
    const optionId = (index) => `${pickerListId}-option-${index}`;

    React.useEffect(() => {
      const list = pickerListRef.current;
      const option = activeOptionRef.current;
      if (!list || !option) return;
      const top = list.getBoundingClientRect().top + list.clientTop;
      const bottom = top + list.clientHeight;
      const bounds = option.getBoundingClientRect();
      if (bounds.top < top) list.scrollTop += bounds.top - top;
      else if (bounds.bottom > bottom) list.scrollTop += bounds.bottom - bottom;
    }, [pickerOpen, pickerQuery, activeIndex, catalog]);

    const closePicker = () => {
      setPickerOpen(false);
      setPickerQuery('');
      setPickerActive(0);
    };
    const chooseModel = (group, model) => {
      setAddRoute(`${group.id}/${model.id}`);
      setAddEffort('');
      closePicker();
    };
    const openPicker = () => {
      const routes = catalogRows.flatMap(({ group, models }) => models.map((model) => `${group.id}/${model.id}`));
      const index = routes.indexOf(pickedRoute);
      setPickerQuery('');
      setPickerActive(index >= 0 ? index : 0);
      setPickerOpen(true);
    };
    const pickerKeyDown = (event) => {
      if (event.isComposing || event.nativeEvent?.isComposing || activeIndex < 0) return;
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const delta = event.key === 'ArrowDown' ? 1 : -1;
        setPickerActive(Math.max(0, Math.min(activeIndex + delta, pickerFlat.length - 1)));
      } else if (event.key === 'Enter') {
        event.preventDefault();
        const { group, model } = pickerFlat[activeIndex];
        chooseModel(group, model);
      }
    };

    /* Drag reordering: a small grip starts the drag, the row is the drop target,
     * and dropping exchanges the two slots. */
    const dragHandlers = (slot) => ({
      onDragOver: (event) => {
        if (dragSource === null || dragSource === slot) return;
        if (event && typeof event.preventDefault === 'function') event.preventDefault();
        if (event && event.dataTransfer && typeof event.dataTransfer === 'object') {
          try {
            event.dataTransfer.dropEffect = 'move';
          } catch (error) {
            /* some synthetic events expose a read-only dataTransfer */
          }
        }
        setDragOver(slot);
      },
      onDragLeave: (event) => {
        const target = event && event.relatedTarget;
        const row = event && event.currentTarget;
        if (target && row && typeof row.contains === 'function' && row.contains(target)) return;
        setDragOver((current) => (current === slot ? null : current));
      },
      onDrop: (event) => {
        if (event && typeof event.preventDefault === 'function') event.preventDefault();
        const from = dragSource;
        setDragSource(null);
        setDragOver(null);
        if (from === null || from === slot) return;
        controller.moveSlotTo(from, slot);
      },
    });

    const reorderWithKeys = (event, slot, index) => {
      if (event.defaultPrevented || event.isComposing || event.nativeEvent?.isComposing) return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
      event.preventDefault();
      event.stopPropagation();
      const next = slots[index + (event.key === 'ArrowUp' ? -1 : 1)];
      if (next === undefined) return;
      focusSlotAfterMove.current = next;
      if (!controller.moveSlotTo(slot, next)) focusSlotAfterMove.current = null;
    };

    const items = slots.map((slot, index) => {
      const preset = state.slots[String(slot)];
      const model = findModel(groups, preset.provider, preset.model);
      const title = presetTitle(preset, model);
      const className = 'dmp-cfg-item'
        + (dragSource === slot ? ' dmp-cfg-item-dragging' : '')
        + (dragOver === slot ? ' dmp-cfg-item-dragover' : '');
      return h('li', { key: String(slot), className, ...dragHandlers(slot) }, [
        h('span', {
          key: 'grip',
          className: 'dmp-grip',
          draggable: true,
          role: 'button',
          tabIndex: 0,
          title: tr('config.dragHint'),
          'aria-label': `${slotBadge(slot)} ${title} · ${tr('config.dragHint')}`,
          'aria-keyshortcuts': 'ArrowUp ArrowDown',
          ref: (node) => { gripRefs.current[slot] = node; },
          onKeyDown: (event) => reorderWithKeys(event, slot, index),
          onDragStart: (event) => {
            if (event && event.dataTransfer && typeof event.dataTransfer.setData === 'function') {
              try {
                event.dataTransfer.setData('text/plain', String(slot));
              } catch (error) {
                /* ignore a missing data store */
              }
            }
            setDragSource(slot);
          },
          onDragEnd: () => {
            setDragSource(null);
            setDragOver(null);
          },
        }, '⠿'),
        h('span', { key: 'badge', className: 'dmp-badge' }, slotBadge(slot)),
        h('span', { key: 'title', className: 'dmp-cfg-name', title }, title),
        editor.control(presetCommandId(slot), `${slotBadge(slot)} ${title}`, {
          className: 'dmp-shortcut',
          describedBy: shortcutHintId,
          assign: { binding: controller.slotChord(slot), label: tr('config.followSlot') },
        }),
        h('button', {
          key: 'delete',
          type: 'button',
          className: 'dnt-button dmp-delete',
          'aria-label': `${tr('config.delete')} ${slotBadge(slot)} ${title}`,
          onClick: () => controller.deleteSlot(slot),
        }, tr('config.delete')),
      ]);
    });

    const renderModelPicker = () => {
      if (!pickerOpen) {
        const label = pickedModel ? (pickedModel.name || pickedModel.id) : tr('config.selectModel');
        return h('button', {
          type: 'button',
          className: 'dmp-select dmp-picker-trigger',
          'aria-label': `${tr('config.addModel')} · ${label}`,
          'aria-haspopup': 'listbox',
          'aria-expanded': false,
          autoFocus: true,
          onClick: openPicker,
        }, h('span', null, label));
      }

      let optionIndex = 0;
      const results = pickerRows.map(({ group, models }) => h('div', {
        key: group.id,
        className: 'dmp-picker-group',
        role: 'group',
        'aria-label': group.name || group.id,
      }, [
        h('div', { key: 'label', className: 'dmp-provider' }, group.name || group.id),
        ...models.map((model) => {
          const route = `${group.id}/${model.id}`;
          const index = optionIndex++;
          const highlighted = index === activeIndex;
          return h('button', {
            key: route,
            id: optionId(index),
            type: 'button',
            role: 'option',
            tabIndex: -1,
            ref: highlighted ? activeOptionRef : undefined,
            className: `dmp-picker-item${highlighted ? ' dmp-picker-item-active' : ''}`,
            'aria-selected': route === pickedRoute,
            onClick: () => chooseModel(group, model),
          }, model.name || model.id);
        }),
      ]));
      return h('div', {
        className: 'dmp-picker',
        onKeyDown: (event) => {
          if (event.key === 'Escape' && !event.isComposing && !event.nativeEvent?.isComposing) {
            event.preventDefault();
            closePicker();
          }
        },
      }, [
        h('input', {
          key: 'search',
          className: 'dmp-select',
          type: 'search',
          role: 'combobox',
          'aria-autocomplete': 'list',
          'aria-expanded': true,
          'aria-controls': pickerListId,
          'aria-activedescendant': activeIndex >= 0 ? optionId(activeIndex) : undefined,
          autoFocus: true,
          placeholder: tr('config.searchModel'),
          'aria-label': tr('config.searchModel'),
          value: pickerQuery,
          onChange: (event) => {
            setPickerQuery(event.currentTarget.value);
            setPickerActive(0);
          },
          onKeyDown: pickerKeyDown,
        }),
        h('div', {
          key: 'list',
          id: pickerListId,
          className: 'dmp-picker-list',
          role: 'listbox',
          'aria-label': tr('config.addModel'),
          ref: pickerListRef,
        }, results),
        results.length === 0 ? h('p', { key: 'empty', className: 'dnt-hint', role: 'status' }, tr('config.noModelMatch')) : null,
      ]);
    };

    const canUseCurrent = Boolean(adding && !hasCatalog && sessionId && currentRoute && !controller.isSubagent?.(sessionId));
    let catalogHint = 'config.noModels';
    if (!sessionId) catalogHint = 'config.addNoSession';
    else if (catalog?.status === 'loading') catalogHint = 'config.addEmpty';
    const addForm = adding ? h('div', { key: 'form', className: 'dmp-add-form', role: 'group', 'aria-label': tr('config.addSlot') }, [
      hasCatalog ? h('div', { key: 'fields', className: 'dmp-add-fields' }, [
        settingsField(h, 'model', tr('config.addModel'), null, renderModelPicker()),
        settingsField(h, 'effort', tr('config.addEffort'), null, h('select', {
          className: 'dmp-select',
          'aria-label': tr('config.addEffort'),
          value: pickedEffort,
          onChange: (event) => setAddEffort(event.currentTarget.value),
        }, [
          h('option', { key: 'default', value: '' }, tr('presets.defaultEffort')),
          ...pickedLevels.map((level) => h('option', { key: level.id, value: level.id }, level.name || level.id)),
        ])),
      ]) : h('p', { key: 'hint', className: 'dnt-hint', role: 'status' }, tr(catalogHint)),
      h('div', { key: 'actions', className: 'dnt-actions' }, [
        hasCatalog || canUseCurrent ? h('button', {
          key: 'confirm',
          type: 'button',
          className: 'dnt-button dnt-primary',
          disabled: hasCatalog && !pickedModel,
          onClick: hasCatalog ? submitAdd : () => {
            if (controller.saveCurrent() !== null) setAdding(false);
          },
        }, tr(hasCatalog ? 'config.addConfirm' : 'config.addCurrent')) : null,
        h('button', {
          key: 'cancel',
          type: 'button',
          className: 'dnt-button',
          onClick: () => {
            setAdding(false);
            setAddEffort('');
            closePicker();
          },
        }, tr('config.addCancel')),
      ]),
    ]) : null;

    const slotActions = h('div', { key: 'slotActions', className: 'dnt-actions dmp-slot-actions' }, [
      adding ? h('h5', { key: 'title', className: 'dmp-add-title' }, tr('config.addSlot')) : h('button', {
        key: 'open',
        type: 'button',
        className: 'dnt-button dnt-primary',
        disabled: slotsFull,
        title: slotsFull ? undefined : tr('config.addHint'),
        onClick: openAdd,
      }, tr(slotsFull ? 'config.addFull' : 'config.addSlot')),
      slots.length > 0 ? h('button', {
        key: 'clear',
        type: 'button',
        className: 'dnt-button dnt-danger',
        onClick: () => {
          if (confirming) {
            setConfirming(false);
            controller.clearAll();
          } else {
            setConfirming(true);
          }
        },
      }, tr(confirming ? 'config.clearConfirm' : 'config.clear')) : null,
    ]);

    const slotDescription = slots.length === 0
      ? tr(shortcutsDisabled ? 'config.noneLocal' : 'config.none')
      : (shortcutsDisabled ? null : tr('config.slotHint'));
    const shortcutHint = shortcutDisabledHint || (slots.length > 0 ? tr('config.shortcutsHint') : null);
    return h('div', {
      className: 'dnt-settings',
      'data-dsh-nav-history': 'model-presets-settings',
      'aria-label': tr('config.title'),
    }, [
      settingsSection(h, 'slots', tr('config.groupSlots'), slotDescription,
        slots.length > 0 ? h('ul', { key: 'list', className: 'dmp-cfg-list' }, items) : null,
        shortcutHint ? h('p', { key: 'shortcuts', id: shortcutHintId, className: 'dnt-hint' }, shortcutHint) : null,
        slotActions,
        addForm,
      ),
      settingsSection(h, 'shortcuts', tr('config.groupShortcuts'), shortcutDisabledHint || tr('config.globalShortcutsHint'),
        editor.row(MP_MODEL_MENU_ID, tr('shortcut.modelMenu')),
        editor.row(MP_EFFORT_UP_ID, tr('shortcut.effortUp')),
        editor.row(MP_EFFORT_DOWN_ID, tr('shortcut.effortDown')),
      ),
      settingsSection(h, 'behavior', tr('config.groupBehavior'), null,
        settingsField(h, 'remember', tr('config.remember'), tr('config.rememberHint'), h(SettingsSwitch, {
          checked: state.rememberEffort,
          label: tr('config.remember'),
          onChange: (value) => controller.setRemember(value),
        })),
        settingsField(h, 'toast', tr('config.toast'), null, h(SettingsSwitch, {
          checked: state.showToast,
          label: tr('config.toast'),
          onChange: (value) => controller.setShowToast(value),
        })),
      ),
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
