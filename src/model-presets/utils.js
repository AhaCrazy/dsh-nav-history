import { isNonEmptyString } from '../utils.js';
import { MP_SLOT_BADGES } from './constants.js';

/** `①`…`⑨` for a slot number, or the number itself outside the range. */
function slotBadge(slot) {
  const index = Number(slot) - 1;
  return Number.isInteger(index) && index >= 0 && index < MP_SLOT_BADGES.length ? MP_SLOT_BADGES[index] : String(slot);
}

/** Stable identity of a model route; empty when the selection is incomplete. */
function routeKey(selection) {
  if (!selection || !isNonEmptyString(selection.provider) || !isNonEmptyString(selection.model)) return '';
  return `${selection.provider}/${selection.model}`;
}

/** The catalog entry for one provider/model pair, or null. */
function findModel(groups, provider, model) {
  const list = Array.isArray(groups) ? groups : [];
  for (const group of list) {
    if (!group || group.id !== provider) continue;
    for (const entry of group.models || []) {
      if (entry && entry.id === model) return entry;
    }
  }
  return null;
}

/** Adapter-declared reasoning levels, in the provider's order (low → high). */
function effortLevels(model) {
  const reasoning = model && model.reasoning;
  return reasoning && Array.isArray(reasoning.efforts) ? reasoning.efforts : [];
}

/** The provider's default level, or undefined when it declares none. */
function defaultEffort(model) {
  const reasoning = model && model.reasoning;
  return reasoning && isNonEmptyString(reasoning.defaultEffort) ? reasoning.defaultEffort : undefined;
}

/** Localized label of one level id, falling back to the raw id. */
function effortLabel(levels, id) {
  if (!isNonEmptyString(id)) return undefined;
  for (const level of levels || []) {
    if (level && level.id === id) return isNonEmptyString(level.name) ? level.name : id;
  }
  return id;
}

/** Effective effort of a selection: explicit value, else the model default. */
function effectiveEffort(model, selection) {
  if (selection && isNonEmptyString(selection.reasoningEffort)) return selection.reasoningEffort;
  return defaultEffort(model);
}

/**
 * DSH-style slot title: the model display name followed by the effort's
 * display name — the same composition as the composer's model trigger. A
 * preset without a pinned effort shows the model name alone.
 */
function presetTitle(preset, model) {
  const name = model && isNonEmptyString(model.name) ? model.name : (preset && preset.model) || '';
  const effort = preset && isNonEmptyString(preset.effort)
    ? effortLabel(effortLevels(model), preset.effort)
    : undefined;
  return effort === undefined || effort === '' ? name : `${name} ${effort}`;
}

/**
 * Case-insensitive model search over the provider name, model id and display
 * name. Returns the catalog groups with only the matching models, in catalog
 * order; a provider-name hit keeps all of that provider's models.
 */
function filterCatalog(groups, query) {
  const needle = typeof query === 'string' ? query.trim().toLowerCase() : '';
  const rows = [];
  for (const group of Array.isArray(groups) ? groups : []) {
    if (!group || !Array.isArray(group.models)) continue;
    const providerHit = needle !== '' && `${group.name || ''} ${group.id || ''}`.toLowerCase().includes(needle);
    const models = group.models.filter((model) => {
      if (!model || !isNonEmptyString(model.id)) return false;
      if (needle === '' || providerHit) return true;
      return model.id.toLowerCase().includes(needle)
        || String(model.name || '').toLowerCase().includes(needle);
    });
    if (models.length > 0) rows.push({ group, models });
  }
  return rows;
}

export {
  isNonEmptyString,
  slotBadge,
  routeKey,
  findModel,
  effortLevels,
  defaultEffort,
  effortLabel,
  effectiveEffort,
  presetTitle,
  filterCatalog,
};
