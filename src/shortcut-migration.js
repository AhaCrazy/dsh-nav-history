/**
 * Command-id migration.
 *
 * DSH persists keybinding overrides per command id, so renaming a command would
 * silently drop the user's rebind. On load we copy an override stored under a
 * legacy id onto its current id exactly once; a current-id override always wins.
 *
 * The migration is best effort: the shortcut configuration can still be loading
 * while the plugin applies, so it waits for the ready snapshot. A refused edit
 * leaves the legacy entry in place so the next load retries; leftovers are
 * dormant and invisible in the shortcuts list.
 */

/**
 * Move stored overrides from legacy command ids onto their current ids.
 * @param shortcuts - `ctx.shortcuts` service (runtime, platform, config, edit).
 * @param mapping - legacy id → current id pairs.
 * @returns disposer that stops waiting for the configuration snapshot.
 */
function migrateLegacyCommandIds(shortcuts, mapping) {
  const noop = () => {};
  const config = shortcuts && shortcuts.config;
  if (!shortcuts || typeof shortcuts.edit !== 'function'
    || !config || typeof config.getSnapshot !== 'function') return noop;
  const runtime = shortcuts.runtime;
  const platform = shortcuts.platform;
  if (typeof runtime !== 'string' || typeof platform !== 'string') return noop;
  const pairs = Array.isArray(mapping)
    ? mapping.filter((pair) => Array.isArray(pair)
      && typeof pair[0] === 'string' && typeof pair[1] === 'string' && pair[0] !== pair[1])
    : [];
  if (pairs.length === 0) return noop;

  const attempted = new Set();
  let stopped = false;
  let unsubscribe = null;
  const finish = () => {
    if (stopped) return;
    stopped = true;
    if (typeof unsubscribe === 'function') {
      try {
        unsubscribe();
      } catch (error) {
        /* ignore */
      }
      unsubscribe = null;
    }
  };

  const readOverrides = () => {
    let snapshot = null;
    try {
      snapshot = config.getSnapshot();
    } catch (error) {
      return null;
    }
    if (!snapshot || snapshot.status !== 'ready' || !snapshot.document) return null;
    const profiles = snapshot.document.profiles;
    const overrides = profiles && typeof profiles === 'object'
      ? profiles[`${runtime}:${platform}`]
      : null;
    if (!overrides || typeof overrides !== 'object') {
      return { overrides: {}, revision: snapshot.revision };
    }
    return { overrides, revision: snapshot.revision };
  };

  const apply = async (pending, revision) => {
    for (const entry of pending) {
      let expected = revision;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        let result = null;
        try {
          result = await shortcuts.edit({ type: 'set', id: entry.id, binding: entry.binding }, expected);
        } catch (error) {
          result = null;
        }
        if (result && result.status === 'saved') break;
        if (!result || result.status !== 'stale') break;
        let latest = null;
        try {
          latest = config.getSnapshot();
        } catch (error) {
          latest = null;
        }
        expected = latest && latest.revision;
        if (expected === undefined) break;
      }
    }
  };

  const run = () => {
    if (stopped) return;
    const read = readOverrides();
    if (read === null) return;
    const pending = [];
    for (const [legacyId, currentId] of pairs) {
      if (attempted.has(currentId)) continue;
      if (!Object.prototype.hasOwnProperty.call(read.overrides, legacyId)) {
        attempted.add(currentId);
        continue;
      }
      if (Object.prototype.hasOwnProperty.call(read.overrides, currentId)) {
        attempted.add(currentId);
        continue;
      }
      pending.push({ id: currentId, binding: read.overrides[legacyId] });
    }
    finish();
    if (pending.length === 0) return;
    for (const entry of pending) attempted.add(entry.id);
    void apply(pending, read.revision);
  };

  run();
  if (!stopped && typeof config.subscribe === 'function') {
    try {
      unsubscribe = config.subscribe(run);
    } catch (error) {
      unsubscribe = null;
    }
  }
  return () => finish();
}

export { migrateLegacyCommandIds };
