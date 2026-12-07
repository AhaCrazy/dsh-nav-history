/**
 * Stylesheet text for the model-presets capability. Classes are prefixed `dmp-`
 * (distinct from nav-history's `dnh-`) and only reference `--dsw-*` theme
 * tokens, so light/dark switching and future token renames degrade instead of
 * breaking layout.
 */
const MP_CSS = `
  .dmp-section {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin-top: 4px;
    padding-top: 6px;
    border-top: 1px solid var(--dsw-alias-border-l1);
  }
  .dmp-head {
    padding: 4px 8px 2px;
    font-size: 11px;
    line-height: 16px;
    color: var(--dsw-alias-label-tertiary);
  }
  .dmp-empty {
    padding: 2px 8px 6px;
    font-size: 12px;
    line-height: 18px;
    color: var(--dsw-alias-label-tertiary);
  }
  .dmp-row {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    min-height: 34px;
    padding: 5px 7px;
    border: 0;
    border-radius: var(--dsw-radius-md);
    background: transparent;
    color: var(--dsw-alias-label-primary);
    font: inherit;
    font-size: 13px;
    line-height: 20px;
    text-align: left;
    cursor: pointer;
    outline: none;
  }
  .dmp-row:disabled {
    color: var(--dsw-alias-label-dimmed);
    cursor: default;
  }
  .dmp-row-static,
  .dmp-row-switch {
    cursor: default;
  }
  .dmp-row-static {
    color: var(--dsw-alias-label-secondary);
  }
  .dmp-row:focus-visible {
    background: var(--dsw-alias-interactive-bg-hover);
  }
  @media (hover: hover) {
    .dmp-row:not(:disabled):not(.dmp-row-static):hover {
      background: var(--dsw-alias-interactive-bg-hover);
    }
  }
  .dmp-badge {
    flex: 0 0 auto;
    width: 16px;
    text-align: center;
    color: var(--dsw-alias-label-tertiary);
    font-variant-numeric: tabular-nums;
  }
  .dmp-name {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .dmp-effort {
    flex: 0 0 auto;
    font-size: 11px;
    line-height: 16px;
    color: var(--dsw-alias-label-tertiary);
  }
  .dmp-check {
    flex: 0 0 14px;
    text-align: center;
    font-size: 12px;
    color: var(--dsw-alias-label-primary);
  }
  .dmp-row-active {
    background: var(--dsw-alias-interactive-bg-active);
  }
  .dmp-row-active .dmp-name {
    font-weight: 600;
  }
  .dmp-plus {
    flex: 0 0 auto;
    width: 16px;
    text-align: center;
    color: var(--dsw-alias-label-tertiary);
  }
  .dmp-switch {
    position: relative;
    flex: 0 0 auto;
    width: 28px;
    height: 16px;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: var(--dsw-alias-border-l2);
    cursor: pointer;
    transition: background 0.15s ease;
  }
  .dmp-switch-on {
    background: var(--dsw-alias-brand-primary);
  }
  .dmp-switch:disabled {
    opacity: 0.5;
    cursor: default;
  }
  .dmp-switch:focus-visible {
    outline: 2px solid var(--dsw-alias-brand-primary);
    outline-offset: 2px;
  }
  .dmp-knob {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: #fff;
    transition: transform 0.15s ease;
  }
  .dmp-switch-on .dmp-knob {
    transform: translateX(12px);
  }
  .dmp-toast {
    position: fixed;
    left: 50%;
    bottom: 112px;
    transform: translateX(-50%);
    z-index: 2200;
    max-width: min(420px, 80vw);
    padding: 7px 14px;
    border: 1px solid var(--dsw-alias-border-l1);
    border-radius: 999px;
    background: var(--dsw-alias-bg-layer-2);
    box-shadow: var(--dsw-elevation-prominent);
    color: var(--dsw-alias-label-primary);
    font-size: 12.5px;
    line-height: 18px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    pointer-events: none;
  }

  .dmp-cfg-list {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .dmp-cfg-item {
    display: grid;
    grid-template-columns: auto auto minmax(0, 1fr) minmax(0, auto) auto;
    align-items: center;
    gap: 6px 8px;
    padding-block: 7px;
  }
  .dmp-cfg-item + .dmp-cfg-item { border-top: 1px solid var(--dsw-alias-border-l1); }
  .dmp-cfg-name, .dmp-add-title {
    font-size: 13px;
    line-height: 20px;
    font-weight: 500;
    overflow-wrap: anywhere;
  }
  .dmp-add-title { margin: 0; }
  .dmp-shortcut {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    align-items: center;
    gap: 2px;
    min-width: 0;
  }
  .dmp-cfg-item .dnt-error { grid-column: 3 / -1; overflow-wrap: anywhere; }
  .dmp-grip {
    display: grid;
    place-items: center;
    width: 20px;
    height: 28px;
    color: var(--dsw-alias-label-tertiary);
    cursor: grab;
    user-select: none;
  }
  .dmp-grip:active { cursor: grabbing; }
  .dmp-cfg-item-dragging { opacity: 0.45; }
  .dmp-cfg-item-dragover {
    border-radius: 6px;
    outline: 2px dashed var(--dsw-alias-brand-primary);
  }
  .dmp-cfg-list ~ .dmp-slot-actions {
    padding-top: 12px;
    border-top: 1px solid var(--dsw-alias-border-l1);
  }
  .dmp-slot-actions .dnt-danger { margin-inline-start: auto; }

  .dmp-add-form, .dmp-add-fields, .dmp-picker, .dmp-picker-group {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
  }
  .dmp-add-form, .dmp-add-fields { gap: 12px; }
  .dmp-add-fields {
    grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
    align-items: start;
  }
  .dmp-add-fields .dnt-field {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 4px;
    padding: 0;
    border: 0;
  }
  .dmp-select {
    min-width: 0;
    width: 100%;
    min-height: 32px;
    padding: 4px 8px;
    border: 1px solid var(--dsw-alias-border-l2);
    border-radius: 7px;
    background: var(--dsw-alias-bg-base);
    color: var(--dsw-alias-label-primary);
    font: inherit;
    font-size: 13px;
    line-height: 20px;
  }
  .dmp-picker-trigger {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 8px;
    text-align: start;
    overflow-wrap: anywhere;
  }
  .dmp-picker-trigger::after {
    content: '';
    width: 6px;
    height: 6px;
    margin-inline: 2px;
    border: solid var(--dsw-alias-label-tertiary);
    border-width: 0 1.5px 1.5px 0;
    transform: rotate(45deg);
  }
  .dmp-picker { width: 100%; gap: 4px; }
  .dmp-picker-list {
    max-height: 14rem;
    overflow-y: auto;
    padding: 4px;
    border: 1px solid var(--dsw-alias-border-l2);
    border-radius: 7px;
    background: var(--dsw-alias-bg-base);
  }
  .dmp-picker-list:empty { padding: 0; border: 0; }
  .dmp-provider, .dmp-picker-item { padding: 4px 6px; overflow-wrap: anywhere; }
  .dmp-provider { color: var(--dsw-alias-label-tertiary); font-size: 12px; }
  .dmp-picker-item {
    position: relative;
    padding-inline-end: 24px;
    border: 0;
    border-radius: 5px;
    background: transparent;
    color: var(--dsw-alias-label-primary);
    font: inherit;
    font-size: 13px;
    line-height: 1.5;
    text-align: start;
  }
  .dmp-picker-item-active, .dmp-picker-item:hover { background: var(--dsw-alias-interactive-bg-hover); }
  .dmp-picker-item[aria-selected='true']::after {
    content: '';
    position: absolute;
    inset-inline-end: 10px;
    top: 50%;
    width: 5px;
    height: 10px;
    border: solid currentColor;
    border-width: 0 1.5px 1.5px 0;
    transform: translateY(-60%) rotate(45deg);
  }

  @container dnt-toolset (max-width: 520px) {
    .dmp-cfg-item { grid-template-columns: auto auto minmax(0, 1fr) auto; }
    .dmp-cfg-name { grid-column: 3 / -1; }
    .dmp-shortcut { grid-column: 3; justify-content: flex-start; }
    .dmp-delete { grid-column: 4; justify-self: end; }
    .dmp-add-fields { grid-template-columns: minmax(0, 1fr); }
  }
`;

export { MP_CSS };
