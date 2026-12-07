import { formatText } from './routing.js';
import { settingsField } from './settings.js';

/** Keep the host's key names and separators. Two ordinary keys are held together. */
export function shortcutKeyText(entry) {
  const binding = entry?.binding;
  const keys = entry?.keys;
  if (Array.isArray(keys) && keys.length) {
    const labels = binding?.secondCode && keys.length >= 2
      ? [...keys.slice(0, -2), keys.slice(-2).join(' ')] : keys;
    const compact = keys.includes('+') || keys.some((key) => /^[⌃⌥⇧⌘]$/u.test(key));
    return labels.join(compact ? '' : ' ');
  }
  if (!binding?.code) return '';
  const codes = [binding.code, binding.secondCode].filter(Boolean).map((code) => code.replace(/^(Key|Digit)(?=.$)/u, ''));
  const names = { control: 'Ctrl', alt: 'Alt', shift: 'Shift', meta: 'Meta', primary: 'Mod' };
  return [...(binding.modifiers || []).map((modifier) => names[modifier] || modifier), codes.join(' ')].join('+');
}

function shortcutProblem(info, t) {
  if (info?.issue) {
    const known = ['reserved', 'unsupported-browser', 'modifier-required', 'unsupported-key'];
    return t(known.includes(info.issue) ? `keys.issue.${info.issue}` : 'keys.unavailable');
  }
  if (info?.conflicts?.length) return formatText(t, 'keys.conflict', { names: info.conflicts.join(', ') });
  return '';
}

/** One recorder per tool page. Both render helpers return native buttons in the calling component's tree. */
export function useShortcutEditor(React, preferences, disabledHint, t) {
  const h = React.createElement;
  const instance = React.useId();
  const [, refresh] = React.useState(0);
  const [recordingId, setRecordingId] = React.useState(null);
  const [readyId, setReadyId] = React.useState(null);
  const [errors, setErrors] = React.useState({});
  const mounted = React.useRef(true);
  const writes = React.useRef(new Set());
  const buttons = React.useRef(new Map());
  const canEdit = (id) => {
    const entry = preferences?.entry(id);
    return !disabledHint && !!entry && entry.available !== false;
  };
  const canRecord = recordingId !== null && canEdit(recordingId);

  React.useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  React.useEffect(() => preferences?.subscribe(() => refresh((value) => value + 1)), [preferences]);

  function report(id, text) {
    if (mounted.current) setErrors((current) => ({ ...current, [id]: text }));
  }

  async function save(id, operation) {
    if (!canEdit(id) || writes.current.has(id)) return;
    writes.current.add(id);
    report(id, '');
    let result;
    try {
      result = await operation();
    } catch {
      // A rejected bridge request leaves the current shortcut in place.
    }
    writes.current.delete(id);
    if (result?.status === 'saved') {
      if (mounted.current) refresh((value) => value + 1);
    } else {
      report(id, shortcutProblem(result, t) || t('keys.failed'));
    }
  }

  function assign(id, binding) {
    let info;
    try {
      info = preferences.describe(id, binding);
    } catch {
      // Some host versions throw for unsupported physical codes.
    }
    const problem = shortcutProblem(info, t);
    if (problem || !info?.binding) {
      report(id, problem || t('keys.unavailable'));
      return false;
    }
    void save(id, () => preferences.set(id, info.binding));
    return true;
  }

  React.useEffect(() => {
    if (recordingId === null) return undefined;
    const doc = typeof document !== 'undefined' ? document : null;
    const win = typeof window !== 'undefined' ? window : null;
    if (!canRecord || !doc?.addEventListener) {
      setRecordingId(null);
      return undefined;
    }
    let active = true;
    let ready = false;
    let candidate = null;
    const held = new Set();
    let rejected = false;
    const cancel = () => {
      active = false;
      report(recordingId, '');
      setRecordingId(null);
    };
    const consume = (event) => {
      event.preventDefault?.();
      event.stopPropagation?.();
    };
    const modifierKey = /^(Control|Alt|Shift|Meta)(Left|Right)$/u;
    const composing = (event) => event.isComposing || event.keyCode === 229 || event.key === 'Process' || event.getModifierState?.('AltGraph');
    let deadKey = false;
    const discard = () => {
      candidate = null;
      held.clear();
      rejected = false;
      deadKey = false;
    };
    const onDown = (event) => {
      if (!active || !event || event.defaultPrevented) return;
      if (composing(event)) {
        discard();
        return;
      }
      const { code } = event;
      if ((event.key === 'Escape' || code === 'Escape') && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
        consume(event);
        cancel();
        return;
      }
      if (!code) return;
      const commandDeadKey = code === 'KeyN' && event.altKey && event.metaKey && !event.ctrlKey && !event.shiftKey;
      if (event.key === 'Dead' && !commandDeadKey) {
        discard();
        deadKey = true;
        return;
      }
      if (deadKey) {
        deadKey = false;
        return;
      }
      consume(event);
      if (!ready || event.repeat) return;
      if (modifierKey.test(code)) {
        discard();
        return;
      }
      held.add(code);
      if (rejected) return;
      const modifiers = [];
      if (event.ctrlKey) modifiers.push('control');
      if (event.altKey) modifiers.push('alt');
      if (event.shiftKey) modifiers.push('shift');
      if (event.metaKey) modifiers.push('meta');
      if (held.size > 2 || (!modifiers.length && !preferences.allowsPlain?.())) {
        rejected = true;
        candidate = null;
        report(recordingId, t(held.size > 2 ? 'keys.tooMany' : 'keys.needModifier'));
        return;
      }
      const [firstCode, secondCode] = held;
      candidate = secondCode ? { code: firstCode, secondCode, modifiers } : { code: firstCode, modifiers };
      report(recordingId, '');
    };
    const onUp = (event) => {
      if (!active || !event) return;
      if (event.defaultPrevented || composing(event)) {
        discard();
        return;
      }
      const { code } = event;
      const released = held.delete(code);
      const modifier = modifierKey.exec(code);
      if (!released && !modifier) return;
      consume(event);
      // On macOS the Command release may be the only keyup delivered for the chord.
      const releasedModifier = modifier?.[1].toLowerCase();
      if (candidate && (released || candidate.modifiers.includes(releasedModifier))) {
        const binding = candidate;
        candidate = null;
        rejected = true;
        if (assign(recordingId, binding)) {
          active = false;
          setRecordingId(null);
        }
      }
      if (!held.size || releasedModifier === 'meta') discard();
    };
    doc.addEventListener('keydown', onDown, true);
    doc.addEventListener('keyup', onUp, true);
    doc.addEventListener('compositionstart', discard, true);
    win?.addEventListener?.('blur', cancel);
    const confirmed = () => {
      if (!active) return;
      ready = true;
      setReadyId(recordingId);
    };
    const failed = () => {
      if (!active) return;
      active = false;
      report(recordingId, t('keys.recordingFailed'));
      setRecordingId(null);
    };
    try {
      const acknowledgment = preferences.recording(true);
      if (acknowledgment?.then) acknowledgment.then(confirmed, failed);
      else confirmed();
    } catch {
      queueMicrotask(failed);
    }
    return () => {
      active = false;
      doc.removeEventListener('keydown', onDown, true);
      doc.removeEventListener('keyup', onUp, true);
      doc.removeEventListener('compositionstart', discard, true);
      win?.removeEventListener?.('blur', cancel);
      // Release even while activation is in flight. Preferences orders the bridge calls.
      const releaseFailed = () => report(recordingId, t('keys.recordingReleaseFailed'));
      try { preferences.recording(false)?.catch(releaseFailed); }
      catch { queueMicrotask(releaseFailed); }
    };
  }, [recordingId, canRecord, preferences, t]);

  function control(id, label, options = {}) {
    const entry = preferences?.entry(id);
    const unavailable = !entry || entry.available === false;
    const reason = disabledHint || (unavailable ? t('keys.unavailable') : '');
    const disabled = Boolean(reason);
    const busy = writes.current.has(id);
    const recording = canRecord && recordingId === id;
    const keys = shortcutKeyText(entry);
    const recordText = readyId === id ? 'keys.recording' : 'keys.preparing';
    let text = keys || t('keys.unbound');
    if (recording) text = t(recordText);
    else if (!keys && unavailable) text = t(disabledHint ? 'tools.status.disabled' : 'keys.unavailable');
    const problem = errors[id] || (!recording && shortcutProblem(entry, t));
    const feedback = disabledHint ? '' : problem || (recording ? t('keys.recordingHint') : '');
    const messageId = `dnt-keys-${instance}-${id}`;
    const describedBy = [options.describedBy, feedback && messageId].filter(Boolean).join(' ') || undefined;
    const change = (action, title, glyph, run) => h('button', {
      key: action,
      type: 'button',
      className: 'dnt-icon-button',
      'data-shortcut-action': action,
      disabled: disabled || busy,
      title: reason || title,
      'aria-label': `${label} · ${title}`,
      'aria-describedby': describedBy,
      onClick: () => {
        if (disabled || writes.current.has(id)) return;
        // Clear, reset and assign may disappear as soon as their value changes.
        buttons.current.get(id)?.focus?.();
        run();
      },
    }, glyph);
    const suggested = options.assign?.binding;
    const binding = entry?.binding;
    const assigned = suggested && binding?.code === suggested.code && binding.secondCode === suggested.secondCode
      && binding.modifiers.length === suggested.modifiers.length && binding.modifiers.every((modifier) => suggested.modifiers.includes(modifier));
    return h('span', { key: id, className: options.className || 'dnt-field-control', role: 'group', 'aria-label': label, 'aria-busy': busy, 'data-shortcut-id': id },
      h('button', {
        type: 'button',
        className: 'dnt-key',
        'data-shortcut-action': 'record',
        ref: (node) => { if (node) buttons.current.set(id, node); else buttons.current.delete(id); },
        disabled,
        'aria-disabled': disabled || busy,
        title: reason || t(recording ? 'keys.recordingHint' : 'keys.record'),
        'aria-label': `${label} · ${text} · ${t(recording ? 'keys.recordingHint' : 'keys.record')}`,
        'aria-describedby': describedBy,
        'aria-pressed': recording,
        onClick: () => {
          if (disabled || writes.current.has(id)) return;
          report(id, '');
          setReadyId(null);
          setRecordingId(recording ? null : id);
        },
        onBlur: () => {
          if (recording) {
            report(id, '');
            setRecordingId(null);
          }
        },
      }, text),
      !recording && (keys || binding) ? change('clear', t('keys.clear'), '✕', () => save(id, () => preferences.set(id, null))) : null,
      !recording && entry?.modified ? change('reset', t('keys.reset'), '↺', () => save(id, () => preferences.reset(id))) : null,
      !recording && suggested && !assigned ? change('assign', options.assign.label, '#', () => assign(id, suggested)) : null,
      feedback ? h('span', { id: messageId, className: problem ? 'dnt-error' : 'dnt-hint', role: 'status' }, feedback) : null,
    );
  }

  function row(id, label, options = {}) {
    return settingsField(h, id, label, options.description, control(id, label, options));
  }
  return { control, row };
}
