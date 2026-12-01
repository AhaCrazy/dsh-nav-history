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
  filterCatalog,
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
    const [recording, setRecording] = React.useState(null);
    const [recordError, setRecordError] = React.useState('');
    const [adding, setAdding] = React.useState(false);
    const [addRoute, setAddRoute] = React.useState('');
    const [addEffort, setAddEffort] = React.useState('');
    const [dragSource, setDragSource] = React.useState(null);
    const [dragOver, setDragOver] = React.useState(null);
    const [pickerOpen, setPickerOpen] = React.useState(false);
    const [pickerQuery, setPickerQuery] = React.useState('');
    const [pickerActive, setPickerActive] = React.useState(0);
    const sessionId = controller.currentSessionId();
    const catalogStore = sessionId ? controller.directoryStore(sessionId) : null;
    const [catalog, setCatalog] = React.useState(catalogStore ? catalogStore.getSnapshot() : null);

    React.useEffect(() => controller.subscribe(() => bump((value) => value + 1)), []);
    React.useEffect(() => controller.subscribeShortcuts(() => bump((value) => value + 1)), []);

    /* The add-slot picker reads the same live catalog the composer uses. */
    React.useEffect(() => {
      if (!catalogStore || typeof catalogStore.subscribe !== 'function') return undefined;
      setCatalog(catalogStore.getSnapshot());
      return catalogStore.subscribe(() => setCatalog(catalogStore.getSnapshot()));
    }, [catalogStore]);

    React.useEffect(() => {
      if (!confirming) return undefined;
      const timer = setTimeout(() => setConfirming(false), 4000);
      return () => clearTimeout(timer);
    }, [confirming]);

    /* Keyboard recorder. While it is active the host suppresses its own
     * shortcut dispatch, so the next complete chord is captured here instead of
     * firing the action it is currently bound to. */
    React.useEffect(() => {
      if (recording === null) return undefined;
      const slot = recording;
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
          setRecordError(tr('config.needModifier'));
          return;
        }
        const info = controller.describeShortcut({ code, modifiers });
        if (!info || !info.binding) {
          setRecordError(tr('config.shortcutUnavailable'));
          return;
        }
        if (info.issue) {
          setRecordError(tr(`config.issue.${info.issue}`));
          return;
        }
        const conflicts = Array.isArray(info.conflicts) ? info.conflicts : [];
        if (conflicts.length > 0) {
          setRecordError(mpWithVars(tr, 'config.shortcutConflict', { names: conflicts.join(', ') }));
          return;
        }
        stop();
        const task = controller.setSlotShortcut(slot, info.binding);
        if (task && typeof task.then === 'function') {
          task.then((result) => {
            if (!result || result.status !== 'saved') controller.notify(tr('config.shortcutFailed'));
          }, () => controller.notify(tr('config.shortcutFailed')));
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

    const state = controller.getSnapshot();
    const slots = orderedPresetSlots(state);

    /* Add-slot picker data: provider-grouped models plus the picked model's
     * declared reasoning levels, so the slot can be created without switching
     * the session's current model first. */
    const groups = catalog && Array.isArray(catalog.groups) ? catalog.groups : [];
    const currentSelection = catalog && catalog.current ? catalog.current : null;
    const routeOf = (selection) => (selection
      && typeof selection.provider === 'string' && selection.provider !== ''
      && typeof selection.model === 'string' && selection.model !== ''
      ? `${selection.provider}/${selection.model}`
      : '');
    const fallbackRoute = () => {
      if (routeOf(currentSelection) !== '') return routeOf(currentSelection);
      for (const group of groups) {
        if (group && Array.isArray(group.models) && group.models.length > 0) return `${group.id}/${group.models[0].id}`;
      }
      return '';
    };
    const pickedRoute = addRoute !== '' ? addRoute : fallbackRoute();
    const pickedCut = pickedRoute.indexOf('/');
    const pickedModel = pickedCut > 0
      ? findModel(groups, pickedRoute.slice(0, pickedCut), pickedRoute.slice(pickedCut + 1))
      : null;
    const pickedLevels = effortLevels(pickedModel);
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
      if (pickedCut <= 0) {
        controller.notify(tr('config.addNoModel'));
        return;
      }
      const result = controller.addSlot({
        provider: pickedRoute.slice(0, pickedCut),
        model: pickedRoute.slice(pickedCut + 1),
        effort: addEffort === '' ? undefined : addEffort,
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
    const pickerRows = adding && pickerOpen ? filterCatalog(groups, pickerQuery) : [];
    const pickerFlat = [];
    for (const row of pickerRows) {
      for (const model of row.models) pickerFlat.push({ group: row.group, model });
    }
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
      const flat = [];
      for (const row of filterCatalog(groups, '')) {
        for (const model of row.models) flat.push({ group: row.group, model });
      }
      const index = flat.findIndex((entry) => `${entry.group.id}/${entry.model.id}` === pickedRoute);
      setPickerQuery('');
      setPickerActive(index >= 0 ? index : 0);
      setPickerOpen(true);
    };
    const pickerKeyDown = (event) => {
      if (!event) return;
      if (event.key === 'ArrowDown') {
        if (typeof event.preventDefault === 'function') event.preventDefault();
        setPickerActive((index) => Math.min(pickerFlat.length - 1, index + 1));
      } else if (event.key === 'ArrowUp') {
        if (typeof event.preventDefault === 'function') event.preventDefault();
        setPickerActive((index) => Math.max(0, index - 1));
      } else if (event.key === 'Enter') {
        const entry = pickerFlat[pickerActive];
        if (entry) {
          if (typeof event.preventDefault === 'function') event.preventDefault();
          chooseModel(entry.group, entry.model);
        }
      } else if (event.key === 'Escape') {
        if (typeof event.preventDefault === 'function') event.preventDefault();
        closePicker();
      }
    };

    /** The slot's current binding as the host reports it (keys, default state). */
    const shortcutValue = (slot) => {
      const row = controller.slotShortcut(slot);
      if (!row) return null;
      const keys = Array.isArray(row.keys) ? row.keys.join('') : '';
      return { row, keys };
    };

    const shortcutControl = (slot) => {
      const value = shortcutValue(slot);
      const isRecording = recording === slot;
      const bound = value !== null && value.keys !== '';
      const children = [
        h('button', {
          key: 'keys',
          type: 'button',
          className: `dmp-key${isRecording ? ' dmp-key-recording' : ''}`,
          title: isRecording ? tr('config.recordingHint') : tr('config.shortcutRecord'),
          'aria-label': tr('config.shortcutRecord'),
          'aria-pressed': isRecording ? 'true' : undefined,
          onClick: () => {
            setRecordError('');
            setRecording(isRecording ? null : slot);
          },
        }, isRecording ? tr('config.recording') : (bound ? value.keys : tr('config.unbound'))),
      ];
      if (bound && !isRecording) {
        children.push(h('button', {
          key: 'clear',
          type: 'button',
          className: 'dmp-icon-btn',
          title: tr('config.clearShortcut'),
          'aria-label': tr('config.clearShortcut'),
          onClick: () => {
            const task = controller.clearSlotShortcut(slot);
            if (task && typeof task.catch === 'function') task.catch(() => {});
          },
        }, '✕'));
      }
      if (!isRecording && value !== null && value.row.modified) {
        children.push(h('button', {
          key: 'reset',
          type: 'button',
          className: 'dmp-icon-btn',
          title: tr('config.resetShortcut'),
          'aria-label': tr('config.resetShortcut'),
          onClick: () => {
            const task = controller.resetSlotShortcut(slot);
            if (task && typeof task.catch === 'function') task.catch(() => {});
          },
        }, '↺'));
      }
      return h('span', { key: 'shortcut', className: 'dmp-shortcut' }, children);
    };

    const moveControl = (slot, index) => h('span', { key: 'move', className: 'dmp-move' }, [
      h('button', {
        key: 'up',
        type: 'button',
        className: 'dmp-icon-btn',
        title: tr('config.moveUp'),
        'aria-label': tr('config.moveUp'),
        disabled: index === 0,
        onClick: () => controller.moveSlot(slot, -1),
      }, '↑'),
      h('button', {
        key: 'down',
        type: 'button',
        className: 'dmp-icon-btn',
        title: tr('config.moveDown'),
        'aria-label': tr('config.moveDown'),
        disabled: index === slots.length - 1,
        onClick: () => controller.moveSlot(slot, 1),
      }, '↓'),
    ]);

    /* Drag reordering: a small grip starts the drag, the row is the drop target,
     * and dropping exchanges the two slots (the same operation as the arrows). */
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

    const items = slots.map((slot, index) => {
      const preset = state.slots[String(slot)];
      const meta = preset.effort
        ? `${preset.model} · ${preset.effort}`
        : preset.model;
      const className = 'dmp-cfg-item'
        + (dragSource === slot ? ' dmp-cfg-item-dragging' : '')
        + (dragOver === slot ? ' dmp-cfg-item-dragover' : '');
      return h('div', { key: String(slot), className, ...dragHandlers(slot) }, [
        h('span', {
          key: 'grip',
          className: 'dmp-grip',
          draggable: true,
          role: 'button',
          tabIndex: 0,
          title: tr('config.dragHint'),
          'aria-label': tr('config.dragHint'),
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
        shortcutControl(slot),
        moveControl(slot, index),
        h('button', {
          key: 'delete',
          type: 'button',
          className: 'dmp-link',
          onClick: () => controller.deleteSlot(slot),
        }, tr('config.delete')),
      ]);
    });

    const clearRow = slots.length > 0
      ? h('div', { key: 'clear', className: 'dnt-footer' }, [
        h('button', {
          key: 'button',
          type: 'button',
          className: 'dnt-link',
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
      className: 'dnt-settings',
      'data-dsh-nav-history': 'model-presets-settings',
      'aria-label': tr('config.title'),
    }, [
      h('div', { key: 'slots', className: 'dnt-group' }, [
        h('h4', { key: 'title', className: 'dnt-group-title' }, tr('config.groupSlots')),
        slots.length === 0
          ? h('p', { key: 'none', className: 'dmp-hint' }, tr('config.none'))
          : h('div', { key: 'list', className: 'dmp-cfg-list' }, items),
        recordError === ''
          ? null
          : h('p', { key: 'recordError', className: 'dmp-error', role: 'status' }, recordError),
        adding
          ? (groups.length === 0
            ? h('div', { key: 'add', className: 'dmp-add' }, [
              h('span', { key: 'hint', className: 'dmp-add-hint' }, tr('config.addNoSession')),
              h('button', {
                key: 'current',
                type: 'button',
                className: 'dmp-primary',
                onClick: () => {
                  const slot = controller.saveCurrent();
                  if (slot !== null) setAdding(false);
                },
              }, tr('config.addCurrent')),
              h('button', {
                key: 'cancel',
                type: 'button',
                className: 'dmp-link',
                onClick: () => setAdding(false),
              }, tr('config.addCancel')),
            ])
            : h('div', { key: 'add', className: 'dmp-add' }, [
              pickerOpen
                ? h('div', { key: 'model', className: 'dmp-picker' }, [
                  h('input', {
                    key: 'search',
                    className: 'dmp-picker-search',
                    type: 'search',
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
                    className: 'dmp-picker-list',
                    role: 'listbox',
                    'aria-label': tr('config.addModel'),
                  },
                  pickerFlat.length === 0
                    ? h('p', { key: 'empty', className: 'dmp-picker-empty' }, tr('config.noModelMatch'))
                    : pickerRows.map((row) => h('div', { key: row.group.id, className: 'dmp-picker-group-block' }, [
                      h('div', { key: 'label', className: 'dmp-picker-group' }, row.group.name || row.group.id),
                      ...row.models.map((model) => {
                        const route = `${row.group.id}/${model.id}`;
                        const index = pickerFlat.findIndex((entry) => entry.group === row.group && entry.model === model);
                        const active = index >= 0 && index === pickerActive;
                        return h('button', {
                          key: route,
                          type: 'button',
                          role: 'option',
                          className: `dmp-picker-item${route === pickedRoute ? ' dmp-picker-item-selected' : ''}${active ? ' dmp-picker-item-active' : ''}`,
                          'aria-selected': route === pickedRoute,
                          onClick: () => chooseModel(row.group, model),
                        }, model.name || model.id);
                      }),
                    ]))),
                ])
                : h('button', {
                  key: 'model',
                  type: 'button',
                  className: 'dmp-select dmp-picker-trigger',
                  'aria-label': tr('config.addModel'),
                  'aria-haspopup': 'listbox',
                  onClick: openPicker,
                }, pickedModel ? (pickedModel.name || pickedModel.id) : tr('config.selectModel')),
              h('select', {
                key: 'effort',
                className: 'dmp-select',
                'aria-label': tr('config.addEffort'),
                value: addEffort,
                onChange: (event) => setAddEffort(event.currentTarget.value),
              }, [
                h('option', { key: 'default', value: '' }, tr('presets.defaultEffort')),
                ...pickedLevels.map((level) => h('option', { key: level.id, value: level.id }, level.name || level.id)),
              ]),
              h('button', {
                key: 'confirm',
                type: 'button',
                className: 'dmp-primary',
                onClick: submitAdd,
              }, tr('config.addConfirm')),
              h('button', {
                key: 'cancel',
                type: 'button',
                className: 'dmp-link',
                onClick: () => {
                  setAdding(false);
                  setAddEffort('');
                  closePicker();
                },
              }, tr('config.addCancel')),
            ]))
          : h('div', { key: 'add', className: 'dmp-add' }, [
            h('button', {
              key: 'open',
              type: 'button',
              className: 'dmp-primary',
              disabled: slotsFull,
              onClick: openAdd,
            }, slotsFull ? tr('config.addFull') : tr('config.addSlot')),
            slotsFull ? null : h('span', { key: 'hint', className: 'dmp-add-hint' }, tr('config.addHint')),
          ]),
      ]),
      h('div', { key: 'behavior', className: 'dnt-group' }, [
        h('h4', { key: 'title', className: 'dnt-group-title' }, tr('config.groupBehavior')),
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
        h('p', { key: 'hint', className: 'dmp-hint' }, tr('config.shortcutsHint')),
      ]),
      clearRow,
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
