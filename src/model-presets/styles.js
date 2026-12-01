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
  .dmp-row:focus-visible {
    background: var(--dsw-alias-interactive-bg-hover);
  }
  @media (hover: hover) {
    .dmp-row:not(:disabled):hover {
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
  .dmp-hint {
    margin: 0;
    font-size: 12px;
    line-height: 1.6;
    color: var(--dsw-alias-label-secondary);
  }
  .dmp-hint {
    opacity: 0.85;
  }
  .dmp-cfg-list {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .dmp-cfg-item {
    display: flex;
    align-items: center;
    gap: 8px;
    row-gap: 6px;
    flex-wrap: wrap;
    padding: 4px 2px;
  }
  .dmp-input {
    flex: 1 1 130px;
    min-width: 90px;
    max-width: 190px;
    padding: 4px 8px;
    border: 1px solid var(--dsw-alias-border-l1);
    border-radius: 6px;
    background: var(--dsw-alias-bg-base);
    color: var(--dsw-alias-label-primary);
    font: inherit;
    font-size: 12.5px;
  }
  .dmp-input:focus-visible {
    outline: 2px solid var(--dsw-alias-brand-primary);
    outline-offset: 1px;
  }
  .dmp-cfg-meta {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 12px;
    color: var(--dsw-alias-label-tertiary);
  }
  .dmp-link {
    appearance: none;
    padding: 2px 6px;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--dsw-alias-label-secondary);
    font: inherit;
    font-size: 12px;
    cursor: pointer;
  }
  .dmp-link:hover {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
  .dmp-link:focus-visible {
    outline: 2px solid var(--dsw-alias-brand-primary);
    outline-offset: 1px;
  }
  .dmp-cfg-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
  }
  .dmp-cfg-label {
    font-size: 12.5px;
    color: var(--dsw-alias-label-primary);
  }
  /* Per-slot shortcut chip and its clear / reset / reorder controls. */
  .dmp-shortcut {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    flex: 0 0 auto;
  }
  .dmp-key {
    appearance: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 24px;
    padding: 0 8px;
    border: 1px solid var(--dsw-alias-border-l1);
    border-radius: 6px;
    background: var(--dsw-alias-bg-base);
    color: var(--dsw-alias-label-secondary);
    font: inherit;
    font-size: 11.5px;
    line-height: 1;
    white-space: nowrap;
    cursor: pointer;
  }
  .dmp-key:hover {
    background: var(--dsw-alias-bg-layer-2);
    color: var(--dsw-alias-label-primary);
  }
  .dmp-key-recording {
    border-color: var(--dsw-alias-brand-primary);
    color: var(--dsw-alias-label-primary);
  }
  .dmp-icon-btn {
    appearance: none;
    width: 22px;
    height: 22px;
    padding: 0;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--dsw-alias-label-tertiary);
    font: inherit;
    font-size: 12px;
    line-height: 1;
    cursor: pointer;
  }
  .dmp-icon-btn:hover:not(:disabled) {
    background: var(--dsw-alias-bg-layer-2);
    color: var(--dsw-alias-label-primary);
  }
  .dmp-icon-btn:disabled {
    opacity: 0.35;
    cursor: default;
  }
  .dmp-key:focus-visible,
  .dmp-icon-btn:focus-visible {
    outline: 2px solid var(--dsw-alias-brand-primary);
    outline-offset: 1px;
  }
  .dmp-move {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    flex: 0 0 auto;
  }
  .dmp-grip {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 14px;
    height: 22px;
    flex: 0 0 auto;
    color: var(--dsw-alias-label-tertiary);
    font-size: 10px;
    letter-spacing: -2px;
    line-height: 1;
    cursor: grab;
    user-select: none;
  }
  .dmp-grip:active {
    cursor: grabbing;
  }
  .dmp-cfg-item-dragging {
    opacity: 0.45;
  }
  .dmp-cfg-item-dragover {
    border-radius: 8px;
    outline: 2px dashed var(--dsw-alias-brand-primary);
    outline-offset: 2px;
  }
  .dmp-error {
    margin: 0;
    padding: 2px 2px 0;
    font-size: 11.5px;
    line-height: 1.5;
    color: var(--dsw-alias-label-error, #d9534f);
  }
  /* Inline add-slot form on the tool settings page. */
  .dmp-add {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    padding-top: 8px;
  }
  .dmp-add-hint {
    font-size: 11.5px;
    line-height: 1.5;
    color: var(--dsw-alias-label-tertiary);
  }
  /* Searchable model picker inside the add-slot form. */
  .dmp-picker {
    display: flex;
    flex: 1 1 240px;
    flex-direction: column;
    gap: 4px;
    min-width: 180px;
    max-width: 320px;
    padding: 6px;
    border: 1px solid var(--dsw-alias-border-l1);
    border-radius: 8px;
    background: var(--dsw-alias-bg-base);
  }
  .dmp-picker-search {
    width: 100%;
    box-sizing: border-box;
    padding: 4px 8px;
    border: 1px solid var(--dsw-alias-border-l1);
    border-radius: 6px;
    background: var(--dsw-alias-bg-base);
    color: var(--dsw-alias-label-primary);
    font: inherit;
    font-size: 12.5px;
  }
  .dmp-picker-trigger {
    text-align: left;
    cursor: pointer;
  }
  .dmp-picker-search:focus-visible,
  .dmp-picker-trigger:focus-visible {
    outline: 2px solid var(--dsw-alias-brand-primary);
    outline-offset: 1px;
  }
  .dmp-picker-list {
    display: flex;
    flex-direction: column;
    gap: 1px;
    max-height: 220px;
    overflow-y: auto;
  }
  .dmp-picker-group {
    padding: 6px 6px 2px;
    font-size: 11px;
    line-height: 1.4;
    color: var(--dsw-alias-label-tertiary);
  }
  .dmp-picker-item {
    appearance: none;
    padding: 4px 6px;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--dsw-alias-label-primary);
    font: inherit;
    font-size: 12.5px;
    line-height: 1.5;
    text-align: left;
    cursor: pointer;
  }
  .dmp-picker-item:hover,
  .dmp-picker-item-active {
    background: var(--dsw-alias-bg-layer-2);
  }
  .dmp-picker-item-selected {
    color: var(--dsw-alias-brand-primary);
  }
  .dmp-picker-empty {
    margin: 0;
    padding: 6px;
    font-size: 12px;
    color: var(--dsw-alias-label-tertiary);
  }
  .dmp-select {
    flex: 0 1 190px;
    min-width: 130px;
    max-width: 240px;
    padding: 4px 8px;
    border: 1px solid var(--dsw-alias-border-l1);
    border-radius: 6px;
    background: var(--dsw-alias-bg-base);
    color: var(--dsw-alias-label-primary);
    font: inherit;
    font-size: 12.5px;
  }
  .dmp-select:focus-visible {
    outline: 2px solid var(--dsw-alias-brand-primary);
    outline-offset: 1px;
  }
  .dmp-primary {
    appearance: none;
    padding: 4px 10px;
    border: 1px solid var(--dsw-alias-border-l1);
    border-radius: 6px;
    background: var(--dsw-alias-bg-layer-2);
    color: var(--dsw-alias-label-primary);
    font: inherit;
    font-size: 12px;
    line-height: 1.4;
    cursor: pointer;
  }
  .dmp-primary:hover:not(:disabled) {
    background: var(--dsw-alias-bg-layer-3, var(--dsw-alias-bg-layer-2));
  }
  .dmp-primary:disabled {
    opacity: 0.45;
    cursor: default;
  }
  .dmp-primary:focus-visible {
    outline: 2px solid var(--dsw-alias-brand-primary);
    outline-offset: 1px;
  }
`;

export { MP_CSS };
