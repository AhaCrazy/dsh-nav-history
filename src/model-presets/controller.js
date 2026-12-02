/**
 * Runtime controller: owns the persisted state, the live session directory
 * binding, the remembered-effort sync, and every operation the UI and the
 * shortcuts invoke. Services are resolved lazily through `ctx.get`, so the
 * plugin keeps working (in reduced form) when an optional service is absent.
 */
import { MP_TOAST_MS, presetCommandId } from './constants.js';
import { loadPresetState, savePresetState } from './storage.js';
import {
  clearPresets,
  compactPresetSlots,
  decidePresetSync,
  neighborSlot,
  nextAppendSlot,
  nudgeEffort,
  orderedPresetSlots,
  removePresetSlot,
  setPreset,
  swapPresetSlots,
} from './engine.js';
import {
  defaultEffort,
  effectiveEffort,
  effortLabel,
  effortLevels,
  findModel,
  routeKey,
  slotBadge,
} from './utils.js';

/** Build the controller once per plugin instance. */
function createPresetController(options) {
  const ctx = options.ctx;
  const t = options.t;
  /** Tool on/off switch owned by the toolset card; disabled means "hands off". */
  const isEnabled = typeof options.isEnabled === 'function' ? options.isEnabled : () => true;

  /* Compact a legacy stored document once: slot numbers are positions, so a
     hole left by an older build must not show up as a gap in the list. */
  let state = compactPresetSlots(loadPresetState());
  const listeners = new Set();
  let scope = null;
  let activeSession = null;
  let bound = null;
  let lastRoute = null;
  let lastEffort = null;
  /** A restore that was skipped because the tool was off, awaiting resolution. */
  let deferredRestore = null;
  let priming = false;
  let restoring = false;
  /** Serialises shortcut rebinds triggered by slot movement. */
  let shortcutWriteQueue = Promise.resolve();
  let toast = null;
  let toastTimer = null;

  function subscribe(listener) {
    if (typeof listener !== 'function') return () => {};
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  function publish() {
    for (const listener of Array.from(listeners)) {
      try {
        listener();
      } catch (error) {
        /* one failing listener must not stop the others */
      }
    }
  }

  function getSnapshot() {
    return state;
  }

  function getToast() {
    return toast;
  }

  function notify(text) {
    if (!text) return;
    toast = { text: String(text), seq: toast ? toast.seq + 1 : 1 };
    if (toastTimer !== null) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastTimer = null;
      toast = null;
      publish();
    }, MP_TOAST_MS);
    publish();
  }

  /** Localized text with `{name}` placeholders replaced by hand. */
  function format(key, vars) {
    let text = t(key);
    const values = vars || {};
    for (const name of Object.keys(values)) {
      text = text.split(`{${name}}`).join(String(values[name]));
    }
    return text;
  }

  function service(name) {
    for (const source of [scope, ctx]) {
      if (!source) continue;
      try {
        const value = typeof source.get === 'function' ? source.get(name) : source[name];
        if (value !== undefined && value !== null) return value;
      } catch (error) {
        /* try the next source */
      }
    }
    return undefined;
  }

  function currentSessionId() {
    const workspace = service('uiWorkspace');
    try {
      const selection = workspace && workspace.selection;
      const snapshot = selection && typeof selection.getSnapshot === 'function' ? selection.getSnapshot() : null;
      const id = snapshot && snapshot.sessionId;
      if (typeof id === 'string' && id !== '') return id;
    } catch (error) {
      /* fall through to the retained main-view session */
    }
    /* The settings page can be opened from a whole-page panel, where the
       workspace selection carries no session; fall back to the session the
       main view still retains so the picker keeps working there. */
    const sessions = service('sessions');
    try {
      const list = sessions && sessions.list && typeof sessions.list.getSnapshot === 'function'
        ? sessions.list.getSnapshot()
        : null;
      const rows = list && list.byId ? Object.values(list.byId) : [];
      const retained = rows.filter((row) => row && row.retainedBy && (row.retainedBy.mainView || 0) > 0);
      const last = retained.length > 0 ? retained[retained.length - 1] : null;
      if (last && typeof last.id === 'string' && last.id !== '') return last.id;
    } catch (error) {
      /* no retained session */
    }
    return null;
  }

  function isSubagent(id) {
    const sessions = service('sessions');
    try {
      return Boolean(sessions
        && typeof sessions.subagentAddress === 'function'
        && sessions.subagentAddress(id) !== undefined);
    } catch (error) {
      return false;
    }
  }

  function directoryFor(id) {
    const models = service('modelDirectories');
    if (!models || typeof models.directoryFor !== 'function' || !id) return null;
    try {
      return models.directoryFor(id);
    } catch (error) {
      return null;
    }
  }

  function directoryStore(id) {
    const directory = directoryFor(id);
    return directory ? directory.store : null;
  }

  function persist() {
    savePresetState(state);
  }

  function setScope(next) {
    scope = next || null;
  }

  function detach() {
    unbind();
    scope = null;
    activeSession = null;
  }

  /** Follow the active session: rebind the directory subscription on change. */
  function bind() {
    const id = currentSessionId();
    if (id === activeSession) {
      /* The service may have appeared after the first bind; retry once. */
      if (id !== null && bound === null) attach(id);
      return;
    }
    unbind();
    activeSession = id;
    if (id === null) return;
    attach(id);
  }

  function attach(id) {
    const directory = directoryFor(id);
    if (!directory) return;
    let off = null;
    try {
      off = directory.store.subscribe(onStore);
    } catch (error) {
      off = null;
    }
    bound = { id, directory, off };
    priming = true;
    lastRoute = null;
    lastEffort = null;
    deferredRestore = null;
    onStore();
  }

  function unbind() {
    if (bound && typeof bound.off === 'function') {
      try {
        bound.off();
      } catch (error) {
        /* ignore */
      }
    }
    bound = null;
    priming = false;
    lastRoute = null;
    lastEffort = null;
    deferredRestore = null;
  }

  /** The first snapshot of a binding only seeds bookkeeping; it never restores. */
  function onStore() {
    if (!bound || restoring) return;
    let snapshot = null;
    try {
      snapshot = bound.directory.store.getSnapshot();
    } catch (error) {
      snapshot = null;
    }
    const selection = snapshot && snapshot.current;
    if (!selection) return;

    if (priming) {
      priming = false;
      lastRoute = routeKey(selection);
      lastEffort = selection.reasoningEffort || null;
      return;
    }

    const decision = decidePresetSync({
      lastRoute,
      lastEffort,
      selection,
      memory: state.memory,
      enabled: state.rememberEffort,
    });
    if (decision.route === undefined) return;
    if (deferredRestore !== null && deferredRestore.route !== decision.route) deferredRestore = null;

    if (decision.action === 'remember') {
      /* A disabled tool defers the restore instead of performing it, so the
       * next publish is usually the provider resolving that model's default
       * effort. That is not an explicit choice and must not be remembered;
       * only a change away from the deferred baseline is. */
      const resolution = deferredRestore !== null
        && deferredRestore.route === decision.route
        && (deferredRestore.from === null || decision.effort === deferredRestore.from);
      deferredRestore = null;
      lastRoute = decision.route;
      lastEffort = decision.effort;
      if (resolution) return;

      /* Remembering keeps working while the tool is off: the promise is "this
       * model's last explicit effort", and dropping those edits would make a
       * re-enabled tool restore a staler value than the user last chose. */
      if (state.memory[decision.route] !== decision.effort) {
        state = { ...state, memory: { ...state.memory, [decision.route]: decision.effort } };
        persist();
        publish();
      }
      return;
    }

    lastRoute = decision.route;
    /* Track the effort the session actually shows, not the one we wanted to
     * restore: a skipped restore must not look like an explicit change later. */
    lastEffort = decision.action === 'restore' ? (decision.from === undefined ? null : decision.from) : decision.effort;

    if (decision.action === 'restore') {
      if (!isEnabled()) {
        deferredRestore = { route: decision.route, from: lastEffort, target: decision.effort };
        return;
      }
      const model = findModel(snapshot.groups, selection.provider, selection.model);
      if (!model) return;
      const levels = effortLevels(model);
      if (!levels.some((level) => level && level.id === decision.effort)) return;
      /* The host already landed on the same effective level: nothing to do. */
      if (effectiveEffort(model, selection) === decision.effort) return;
      lastEffort = decision.effort;
      void restore(bound.directory, selection, decision.effort);
    }
  }

  /** One corrective select per route change; failures stay silent. */
  async function restore(directory, selection, effort) {
    restoring = true;
    try {
      await directory.select({
        provider: selection.provider,
        model: selection.model,
        reasoningEffort: effort,
      });
    } catch (error) {
      /* ignore: the next route change retries */
    } finally {
      restoring = false;
    }
  }

  async function ensureCatalog(directory) {
    let snapshot = null;
    try {
      snapshot = directory.store.getSnapshot();
    } catch (error) {
      snapshot = null;
    }
    if (snapshot && snapshot.status === 'ready' && snapshot.groups.length > 0) return snapshot;
    try {
      await directory.load();
    } catch (error) {
      /* surfaced by the caller as an empty/unavailable catalog */
    }
    try {
      return directory.store.getSnapshot();
    } catch (error) {
      return null;
    }
  }

  /**
   * Select one complete model route; `describe` builds the confirmation toast.
   * @returns whether the host accepted the selection.
   */
  async function applySelection(selection, describe) {
    const sessionId = currentSessionId();
    if (!sessionId) {
      notify(format('toast.noSession'));
      return false;
    }
    if (isSubagent(sessionId)) {
      notify(format('toast.subagent'));
      return false;
    }
    const directory = directoryFor(sessionId);
    if (!directory) {
      notify(format('toast.noDir'));
      return false;
    }
    const snapshot = await ensureCatalog(directory);
    if (!snapshot) {
      notify(format('toast.noDir'));
      return false;
    }
    const model = findModel(snapshot.groups, selection.provider, selection.model);
    if (!model) {
      notify(format('toast.unavailable'));
      return false;
    }
    const levels = effortLevels(model);
    const effort = typeof selection.effort === 'string'
      && levels.some((level) => level && level.id === selection.effort)
      ? selection.effort
      : undefined;
    const route = routeKey({ provider: selection.provider, model: selection.model });

    restoring = true;
    let result = null;
    try {
      result = await directory.select(effort === undefined
        ? { provider: selection.provider, model: selection.model }
        : { provider: selection.provider, model: selection.model, reasoningEffort: effort });
    } catch (error) {
      result = { ok: false, error: { message: error instanceof Error ? error.message : String(error) } };
    } finally {
      restoring = false;
    }

    if (!result || result.ok !== true) {
      const error = result && result.error;
      const detail = error
        ? `${error.code ? `${error.code}: ` : ''}${error.message || ''}`.trim()
        : 'unknown error';
      notify(error && error.code === 'session/writer-held'
        ? format('toast.busy')
        : format('toast.failed', { message: detail }));
      return false;
    }

    lastRoute = route;
    lastEffort = effort === undefined ? null : effort;
    if (state.rememberEffort) {
      const next = effort === undefined ? null : effort;
      if (state.memory[route] !== next) {
        state = { ...state, memory: { ...state.memory, [route]: next } };
        persist();
        publish();
      }
    }

    if (typeof describe === 'function') {
      const text = describe({
        model,
        effort,
        effortName: effort === undefined
          ? format('presets.defaultEffort')
          : (effortLabel(levels, effort) || effort),
      });
      if (text) notify(text);
    }
    return true;
  }

  /** Apply slot `slot`; `fromShortcut` adds the keyboard confirmation toast. */
  async function applySlot(slot, options) {
    const opts = options || {};
    const preset = state.slots[String(slot)];
    if (!preset) {
      if (opts.fromShortcut) notify(format('toast.emptySlot', { slot: slotBadge(slot) }));
      return false;
    }
    const badge = slotBadge(slot);
    const label = preset.model;
    const describe = opts.fromShortcut && state.showToast
      ? (info) => format('toast.preset', { slot: badge, label, effort: info.effortName })
      : null;
    return applySelection(
      { provider: preset.provider, model: preset.model, effort: preset.effort },
      describe,
    );
  }

  /** Raise (delta > 0) or lower the current model's effort one level. */
  async function stepEffort(delta) {
    const sessionId = currentSessionId();
    if (!sessionId) {
      notify(format('toast.noSession'));
      return false;
    }
    if (isSubagent(sessionId)) {
      notify(format('toast.subagent'));
      return false;
    }
    const directory = directoryFor(sessionId);
    if (!directory) {
      notify(format('toast.noDir'));
      return false;
    }
    const snapshot = await ensureCatalog(directory);
    if (!snapshot || !snapshot.current) {
      notify(format('toast.noSelection'));
      return false;
    }
    const current = snapshot.current;
    const model = findModel(snapshot.groups, current.provider, current.model);
    if (!model) {
      notify(format('toast.unavailable'));
      return false;
    }
    const levels = effortLevels(model);
    const step = nudgeEffort(levels, effectiveEffort(model, current), delta);
    if (step.atEnd) {
      const text = step.reason === 'edge'
        ? format(delta > 0 ? 'toast.effortMax' : 'toast.effortMin')
        : format('toast.noEfforts');
      notify(text);
      return false;
    }
    return applySelection(
      { provider: current.provider, model: current.model, effort: step.id },
      state.showToast ? (info) => format('toast.effort', { effort: info.effortName }) : null,
    );
  }

  /** Save the active session's current selection into the first free slot. */
  function saveCurrent() {
    const sessionId = currentSessionId();
    if (!sessionId) {
      notify(format('toast.noSession'));
      return null;
    }
    if (isSubagent(sessionId)) {
      notify(format('toast.subagent'));
      return null;
    }
    const directory = directoryFor(sessionId);
    if (!directory) {
      notify(format('toast.noDir'));
      return null;
    }
    let snapshot = null;
    try {
      snapshot = directory.store.getSnapshot();
    } catch (error) {
      snapshot = null;
    }
    const current = snapshot && snapshot.current;
    if (!current) {
      notify(format('toast.noSelection'));
      return null;
    }
    const result = addSlot({
      provider: current.provider,
      model: current.model,
      effort: current.reasoningEffort,
    });
    if (result.ok) return result.slot;
    return typeof result.slot === 'number' ? result.slot : null;
  }

  /**
   * Add one provider/model/effort combination to the first free slot. The
   * settings page calls this with the picker's choice; the model menu calls it
   * through {@link saveCurrent}.
   * @returns `{ ok, slot?, reason? }`; the confirmation toast is emitted here.
   */
  function addSlot(selection) {
    if (!selection
      || typeof selection.provider !== 'string' || selection.provider === ''
      || typeof selection.model !== 'string' || selection.model === '') {
      notify(format('toast.noSelection'));
      return { ok: false, reason: 'invalid' };
    }
    const effort = typeof selection.effort === 'string' && selection.effort !== '' ? selection.effort : undefined;
    const route = routeKey({ provider: selection.provider, model: selection.model });
    for (const key of Object.keys(state.slots)) {
      const preset = state.slots[key];
      if (routeKey(preset) !== route) continue;
      const presetEffort = typeof preset.effort === 'string' && preset.effort !== '' ? preset.effort : undefined;
      if (presetEffort !== effort) continue;
      notify(format('toast.alreadySaved', { slot: slotBadge(Number(key)) }));
      return { ok: false, reason: 'exists', slot: Number(key) };
    }
    const slot = nextAppendSlot(state);
    if (slot === null) {
      notify(format('toast.full'));
      return { ok: false, reason: 'full' };
    }
    state = setPreset(state, slot, { provider: selection.provider, model: selection.model, effort });
    persist();
    publish();
    notify(format('presets.savedAs', { slot: slotBadge(slot) }));
    /* A fresh slot starts unbound: drop any stored override for that number. */
    try {
      const task = resetSlotShortcut(slot);
      if (task && typeof task.catch === 'function') task.catch(() => {});
    } catch (error) {
      /* the slot itself is saved; the shortcut keeps its stored state */
    }
    return { ok: true, slot };
  }

  /** Ensure the active session's model catalog is loaded for the picker. */
  function loadCatalog() {
    const directory = directoryFor(currentSessionId());
    if (!directory || typeof directory.load !== 'function') return Promise.resolve(null);
    try {
      const task = directory.load();
      if (task && typeof task.catch === 'function') task.catch(() => {});
      return task;
    } catch (error) {
      return Promise.resolve(null);
    }
  }

  function deleteSlot(slot) {
    if (!state.slots[String(slot)]) return;
    const ordered = orderedPresetSlots(state);
    const moves = planCompactionShortcutMoves(ordered, Number(slot));
    /* Positions stay contiguous: the presets after the deleted one shift down,
       and the freed tail number is what the next add will use. */
    state = compactPresetSlots(removePresetSlot(state, slot));
    persist();
    publish();
    queueSlotShortcutMoves(moves);
    notify(format('toast.removed', { slot: slotBadge(slot) }));
  }

  /** Exchange two occupied slots (drag reorder); returns whether it moved. */
  function moveSlotTo(from, to) {
    const left = Number(from);
    const right = Number(to);
    if (!Number.isInteger(left) || !Number.isInteger(right) || left === right) return false;
    if (!state.slots[String(left)] || !state.slots[String(right)]) return false;
    return swapSlotsWithShortcuts(left, right);
  }

  function clearAll() {
    if (Object.keys(state.slots).length === 0) return;
    state = clearPresets(state);
    persist();
    publish();
    notify(format('toast.cleared'));
  }

  function setRemember(value) {
    state = { ...state, rememberEffort: Boolean(value) };
    persist();
    publish();
  }

  function setShowToast(value) {
    state = { ...state, showToast: Boolean(value) };
    persist();
    publish();
  }

  /** Reorder: swap this slot's preset with the nearest occupied neighbour. */
  function moveSlot(slot, delta) {
    const target = neighborSlot(state, slot, delta);
    if (target === null) return false;
    return swapSlotsWithShortcuts(Number(slot), target);
  }

  /** Bindings compare by code plus modifier set, regardless of order. */
  function sameShortcutBinding(left, right) {
    const leftBinding = left === undefined ? null : left;
    const rightBinding = right === undefined ? null : right;
    if (leftBinding === null || rightBinding === null) return leftBinding === rightBinding;
    if (leftBinding.code !== rightBinding.code) return false;
    const leftModifiers = Array.isArray(leftBinding.modifiers) ? leftBinding.modifiers : [];
    const rightModifiers = Array.isArray(rightBinding.modifiers) ? rightBinding.modifiers : [];
    return leftModifiers.length === rightModifiers.length
      && leftModifiers.every((modifier) => rightModifiers.includes(modifier));
  }

  /** Whether a binding is just "the chord of this slot number". */
  function followsSlotNumber(slot, binding) {
    if (!binding) return false;
    const chord = slotChord(slot);
    return chord !== null && sameShortcutBinding(binding, chord);
  }

  /**
   * The effective binding of a slot command, or `known:false` when the command
   * is not registered (service absent or catalog not ready yet).
   */
  function readSlotBinding(slot) {
    const info = slotShortcut(slot);
    if (!info) return { known: false, binding: null };
    return { known: true, binding: info.binding === undefined ? null : info.binding };
  }

  /**
   * Shortcuts belong to the preset, not the position: a custom binding moves
   * with its slot content, while a follow-the-number binding is re-resolved to
   * the destination slot's chord.
   */
  function planSwapShortcutMoves(left, right) {
    const leftInfo = readSlotBinding(left);
    const rightInfo = readSlotBinding(right);
    if (!leftInfo.known || !rightInfo.known) return [];
    const leftFollows = followsSlotNumber(left, leftInfo.binding);
    const rightFollows = followsSlotNumber(right, rightInfo.binding);
    const targetLeft = rightFollows ? slotChord(left) : rightInfo.binding;
    const targetRight = leftFollows ? slotChord(right) : leftInfo.binding;
    const moves = [];
    if (!sameShortcutBinding(targetLeft, leftInfo.binding)) moves.push({ slot: left, binding: targetLeft });
    if (!sameShortcutBinding(targetRight, rightInfo.binding)) moves.push({ slot: right, binding: targetRight });
    return moves;
  }

  /** Same rule for the downward shift after a deletion. */
  function planCompactionShortcutMoves(orderedSlots, removedSlot) {
    const bindings = new Map();
    for (const slot of orderedSlots) {
      const info = readSlotBinding(slot);
      if (!info.known) return [];
      bindings.set(slot, info.binding);
    }
    const moves = [];
    const remaining = orderedSlots.filter((slot) => slot !== removedSlot);
    remaining.forEach((oldSlot, index) => {
      const newSlot = index + 1;
      const binding = bindings.get(oldSlot);
      const target = followsSlotNumber(oldSlot, binding) ? slotChord(newSlot) : binding;
      if (!sameShortcutBinding(target, bindings.get(newSlot))) {
        moves.push({ slot: newSlot, binding: target });
      }
    });
    return moves;
  }

  /**
   * Apply planned writes one at a time: every edit reads the fresh config
   * revision, so two quick drags cannot race over the same revision.
   */
  function queueSlotShortcutMoves(moves) {
    if (!Array.isArray(moves) || moves.length === 0) return;
    shortcutWriteQueue = shortcutWriteQueue
      .then(async () => {
        for (const move of moves) {
          await editSlotShortcut({ type: 'set', id: presetCommandId(move.slot), binding: move.binding });
        }
      })
      .catch((error) => {
        console.warn('[nav-history] slot shortcut move failed:', error);
      });
  }

  /** Swap slot content and carry its shortcuts along. */
  function swapSlotsWithShortcuts(left, right) {
    const moves = planSwapShortcutMoves(left, right);
    const next = swapPresetSlots(state, left, right);
    if (next === state) return false;
    state = next;
    persist();
    publish();
    queueSlotShortcutMoves(moves);
    return true;
  }

  function shortcutsService() {
    const shortcuts = service('shortcuts');
    return shortcuts && typeof shortcuts.edit === 'function' ? shortcuts : null;
  }

  /** Effective binding of one slot command, or null when the service is absent. */
  function slotShortcut(slot) {
    const shortcuts = shortcutsService();
    if (!shortcuts || !shortcuts.catalog || typeof shortcuts.catalog.getSnapshot !== 'function') return null;
    const id = presetCommandId(slot);
    let rows = [];
    try {
      rows = shortcuts.catalog.getSnapshot() || [];
    } catch (error) {
      return null;
    }
    const row = (Array.isArray(rows) ? rows : []).find((item) => item && item.id === id);
    if (!row) return null;
    return {
      id,
      binding: row.binding,
      keys: Array.isArray(row.keys) ? row.keys : [],
      issue: row.issue || null,
      conflicts: Array.isArray(row.conflicts) ? row.conflicts : [],
      modified: Boolean(row.modified),
    };
  }

  /** Re-render the settings page when the shortcut catalog changes. */
  function subscribeShortcuts(listener) {
    const shortcuts = shortcutsService();
    if (!shortcuts || !shortcuts.catalog || typeof shortcuts.catalog.subscribe !== 'function') return () => {};
    try {
      return shortcuts.catalog.subscribe(listener);
    } catch (error) {
      return () => {};
    }
  }

  /**
   * The built-in "follow the slot number" chord for the current runtime, or
   * null when the browser runtime cannot deliver a digit chord.
   */
  function slotChord(slot) {
    const shortcuts = shortcutsService();
    const runtime = shortcuts && shortcuts.runtime;
    const platform = shortcuts && shortcuts.platform;
    const code = `Digit${Number(slot)}`;
    if (runtime === 'web') {
      if (platform === 'macos') return { code, modifiers: ['meta', 'alt'] };
      if (platform === 'windows') return { code, modifiers: ['control', 'alt'] };
      return null;
    }
    return { code, modifiers: ['alt', 'shift'] };
  }

  /** Opt one slot into its slot-number chord (an explicit override). */
  async function followSlotShortcut(slot) {
    const binding = slotChord(slot);
    if (binding === null) return { status: 'unavailable' };
    return setSlotShortcut(slot, binding);
  }

  /**
   * Return the keyboard to the session composer. The composer restores its last
   * caret, so a menu pick that took focus leaves the caret where the user had
   * it instead of parking it on the model trigger.
   * @returns whether a session composer was reached.
   */
  function focusComposer() {
    const sessionId = currentSessionId();
    const sessions = service('sessions');
    if (!sessionId || !sessions || typeof sessions.scope !== 'function') return false;
    let actx = null;
    try {
      actx = sessions.scope(sessionId);
    } catch (error) {
      actx = null;
    }
    if (!actx || typeof actx.get !== 'function') return false;
    try {
      const conversation = actx.get('conversation');
      const input = conversation && conversation.input;
      if (!input || typeof input.for !== 'function') return false;
      input.for(actx).focus();
      return true;
    } catch (error) {
      return false;
    }
  }

  /** Validate a candidate physical binding through the host (issues/conflicts). */
  function describeShortcut(binding) {
    const shortcuts = shortcutsService();
    if (!shortcuts || typeof shortcuts.describeBinding !== 'function') return null;
    try {
      return shortcuts.describeBinding(binding);
    } catch (error) {
      return null;
    }
  }

  async function editSlotShortcut(edit) {
    const shortcuts = shortcutsService();
    if (!shortcuts || typeof shortcuts.edit !== 'function') return { status: 'unavailable' };
    let revision = null;
    try {
      revision = shortcuts.config.getSnapshot().revision;
    } catch (error) {
      revision = null;
    }
    if (!revision) return { status: 'not-ready' };
    try {
      return await shortcuts.edit(edit, revision);
    } catch (error) {
      return { status: 'write-failed', error: String(error) };
    }
  }

  /** Assign a custom binding for one slot command. */
  function setSlotShortcut(slot, binding) {
    return editSlotShortcut({ type: 'set', id: presetCommandId(slot), binding });
  }

  /** Explicitly unbind one slot command (the override stores null). */
  function clearSlotShortcut(slot) {
    return editSlotShortcut({ type: 'set', id: presetCommandId(slot), binding: null });
  }

  /** Drop the override so the registered default applies again. */
  function resetSlotShortcut(slot) {
    return editSlotShortcut({ type: 'reset', id: presetCommandId(slot) });
  }

  /** Suppress host shortcut dispatch while the recorder owns the keyboard. */
  function beginShortcutRecording() {
    const shortcuts = shortcutsService();
    if (!shortcuts || typeof shortcuts.recording !== 'function') return;
    try {
      const task = shortcuts.recording(true);
      if (task && typeof task.catch === 'function') task.catch(() => {});
    } catch (error) {
      /* web builds and older hosts keep recording local-only */
    }
  }

  function endShortcutRecording() {
    const shortcuts = shortcutsService();
    if (!shortcuts || typeof shortcuts.recording !== 'function') return;
    try {
      const task = shortcuts.recording(false);
      if (task && typeof task.catch === 'function') task.catch(() => {});
    } catch (error) {
      /* ignore */
    }
  }

  function dispose() {
    if (toastTimer !== null) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    listeners.clear();
    unbind();
    scope = null;
    activeSession = null;
    toast = null;
  }

  return {
    getSnapshot,
    getToast,
    notify,
    subscribe,
    bind,
    setScope,
    detach,
    dispose,
    directoryStore,
    currentSessionId,
    isSubagent,
    applySlot,
    stepEffort,
    saveCurrent,
    addSlot,
    loadCatalog,
    deleteSlot,
    clearAll,
    moveSlot,
    moveSlotTo,
    setRemember,
    setShowToast,
    slotShortcut,
    subscribeShortcuts,
    describeShortcut,
    slotChord,
    followSlotShortcut,
    focusComposer,
    setSlotShortcut,
    clearSlotShortcut,
    resetSlotShortcut,
    beginShortcutRecording,
    endShortcutRecording,
    /** Surface one already-formatted message through the transient toast. */
    notifyUser: (text) => { notify(String(text)); },
  };
}

export { createPresetController };
