import { PKG } from '../constants.js';

/** Shared settings surfaces and controls, using the host's active theme. */
const TS_CSS = `
  /* The tool list already reports status. Keep the host's component list for diagnostics. */
  [data-plugin-detail="${PKG}"] [data-plugin-config]:has([data-dsh-nav-history="toolset"])
    + [data-plugin-rows]:has([data-plugin-row]:only-child [data-state="done"]):not(:has([role="status"], input[type="search"])) {
    display: none;
  }

  .dnt-card {
    container: dnt-toolset / inline-size;
    display: flex;
    flex-direction: column;
    gap: 16px;
    width: 100%;
    min-width: 0;
    color: var(--dsw-alias-label-primary);
    font: inherit;
    text-align: start;
  }
  .dnt-card, .dnt-card * { box-sizing: border-box; }
  .dnt-head, .dnt-tool-head, .dnt-aside, .dnt-tool-actions {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .dnt-head { justify-content: space-between; flex-wrap: wrap; }
  .dnt-tool-text, .dnt-text, .dnt-field-copy, .dnt-group-head {
    display: flex;
    min-width: 0;
    flex-direction: column;
    gap: 4px;
    overflow-wrap: anywhere;
  }
  .dnt-tool-text { flex: 1 1 12rem; }
  .dnt-title, .dnt-group-title, .dnt-desc, .dnt-hint, .dnt-error { margin: 0; }
  .dnt-title { font-size: 16px; font-weight: 600; line-height: 24px; }
  .dnt-desc, .dnt-summary, .dnt-hint {
    font-size: 12px;
    line-height: 1.55;
    color: var(--dsw-alias-label-secondary);
    overflow-wrap: anywhere;
  }
  .dnt-count, .dnt-status {
    font-size: 12px;
    line-height: 18px;
    color: var(--dsw-alias-label-tertiary);
  }
  .dnt-count { font-variant-numeric: tabular-nums; }
  .dnt-list, .dnt-group {
    margin: 0;
    min-width: 0;
    border: 1px solid var(--dsw-alias-settings-card-stroke, var(--dsw-alias-border-l2));
    border-radius: 12px;
    background: var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-2));
  }
  .dnt-list { padding: 0; list-style: none; }
  .dnt-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    padding: 12px 16px;
    cursor: pointer;
  }
  .dnt-row:first-child { border-start-start-radius: inherit; border-start-end-radius: inherit; }
  .dnt-row:last-child { border-end-start-radius: inherit; border-end-end-radius: inherit; }
  .dnt-row + .dnt-row { border-top: 1px solid var(--dsw-alias-border-l1); }
  .dnt-row-main, .dnt-back {
    display: flex;
    align-items: center;
    appearance: none;
    min-width: 0;
    padding: 0;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
  }
  .dnt-row-main { gap: 12px; align-self: stretch; }
  .dnt-text { gap: 2px; }
  .dnt-name, .dnt-group-title { font-size: 14px; font-weight: 600; line-height: 21px; }
  .dnt-icon {
    display: grid;
    place-items: center;
    flex: none;
    width: 34px;
    height: 34px;
    border-radius: 10px;
    background: var(--dsw-alias-bg-module-platform);
    color: var(--dsw-alias-menu-icon);
  }
  .dnt-status { display: inline-flex; align-items: center; gap: 6px; }
  .dnt-dot {
    width: 7px;
    height: 7px;
    flex: none;
    border-radius: 50%;
    background: var(--dsw-alias-state-idle-primary);
  }
  .dnt-status-running .dnt-dot { background: var(--dsw-alias-state-success-primary); }
  .dnt-status-needs-config .dnt-dot { background: var(--dsw-alias-state-warn-primary); }
  .dnt-status-unavailable .dnt-dot { background: var(--dsw-alias-state-error-primary); }
  .dnt-chev {
    display: inline-block;
    width: 7px;
    height: 7px;
    flex: none;
    border: solid var(--dsw-alias-label-tertiary);
    border-width: 1.5px 1.5px 0 0;
    transform: rotate(45deg);
  }
  .dnt-crumb { display: flex; }
  .dnt-back {
    min-height: 28px;
    gap: 7px;
    padding: 2px 8px;
    margin-inline-start: -6px;
    color: var(--dsw-alias-label-secondary);
    font-size: 12px;
    line-height: 18px;
  }
  .dnt-back .dnt-chev { transform: rotate(-135deg); }
  .dnt-tool-head { flex-wrap: wrap; }
  .dnt-body { min-width: 0; }
  .dnt-settings { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; width: 100%; }
  .dnt-group {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
    padding: 16px 18px;
  }
  .dnt-field {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 20px;
    min-width: 0;
    padding-top: 12px;
    border-top: 1px solid var(--dsw-alias-border-l1);
  }
  .dnt-field-copy { flex: 1 1 12rem; gap: 2px; }
  .dnt-label { font-size: 13px; font-weight: 500; line-height: 20px; }
  .dnt-field-control, .dnt-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    min-width: 0;
    max-width: 100%;
  }
  .dnt-field-control {
    color: var(--dsw-alias-label-secondary);
    font-size: 12px;
    line-height: 1.5;
    overflow-wrap: anywhere;
  }
  .dnt-actions { gap: 8px 12px; }
  .dnt-switch {
    position: relative;
    appearance: none;
    flex: none;
    width: 32px;
    height: 18px;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: var(--dsw-alias-border-l4);
    cursor: pointer;
  }
  .dnt-switch::before { content: ''; position: absolute; inset: -6px -3px; }
  .dnt-knob {
    position: absolute;
    inset: 3px auto auto 3px;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: var(--dsw-alias-switch-thumb);
    transition: transform 150ms ease;
  }
  .dnt-switch[aria-checked='true'] { background: var(--dsw-alias-brand-primary); }
  .dnt-switch[aria-checked='true']:disabled { background: var(--dsw-alias-label-tertiary); }
  .dnt-switch[aria-checked='true'] .dnt-knob {
    transform: translateX(14px);
    background: var(--dsw-alias-label-primary-foreground);
  }
  .dnt-segments {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    max-width: 100%;
    gap: 2px;
    padding: 3px;
    border: 1px solid var(--dsw-alias-border-l1);
    border-radius: 16px;
    background: var(--dsw-alias-bg-module-platform);
  }
  .dnt-segment, .dnt-button, .dnt-key, .dnt-icon-button {
    appearance: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    max-width: 100%;
    min-height: 28px;
    border: 1px solid transparent;
    border-radius: 7px;
    color: var(--dsw-alias-label-primary);
    font: inherit;
    font-size: 12px;
    line-height: 1.4;
    overflow-wrap: anywhere;
  }
  .dnt-card button { cursor: pointer; }
  .dnt-segment {
    min-width: 26px;
    min-height: 26px;
    padding: 2px 8px;
    border: 0;
    border-radius: 13px;
    background: transparent;
    font-variant-numeric: tabular-nums;
    color: var(--dsw-alias-label-secondary);
  }
  .dnt-segment[aria-checked='true'], .dnt-segment[aria-pressed='true'], .dnt-button.dnt-primary {
    background: var(--dsw-alias-brand-primary);
    color: var(--dsw-alias-label-primary-foreground);
  }
  .dnt-button, .dnt-key {
    padding: 3px 10px;
    border-color: var(--dsw-alias-border-l2);
    background: var(--dsw-alias-bg-base);
  }
  .dnt-key {
    min-height: 26px;
    padding: 2px 8px;
    font-variant-numeric: tabular-nums;
    color: var(--dsw-alias-label-secondary);
  }
  .dnt-key[aria-pressed='true'] {
    border-color: var(--dsw-alias-brand-primary);
    color: var(--dsw-alias-label-primary);
    background: var(--dsw-alias-interactive-bg-active);
  }
  .dnt-icon-button { width: 28px; padding: 0; background: transparent; color: var(--dsw-alias-label-secondary); }
  .dnt-danger, .dnt-error { color: var(--dsw-alias-state-error-primary); }
  .dnt-error { font-size: 12px; line-height: 1.5; }
  .dnt-card button:disabled { cursor: default; opacity: .5; }
  .dnt-card :where(button, input, select, [tabindex]):focus-visible {
    outline: 2px solid var(--dsw-alias-brand-primary);
    outline-offset: 2px;
  }
  @media (hover: hover) {
    .dnt-row:hover, .dnt-back:hover, .dnt-icon-button:hover:not(:disabled),
    button.dnt-key:hover:not(:disabled), .dnt-button:hover:not(:disabled),
    .dnt-segment:hover:not([aria-checked='true']):not([aria-pressed='true']) {
      background: var(--dsw-alias-interactive-bg-hover);
    }
    .dnt-button.dnt-primary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover); }
    .dnt-button.dnt-danger:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover-danger); }
  }
  @container dnt-toolset (max-width: 440px) {
    .dnt-group { padding: 12px; }
    .dnt-row { padding: 10px 12px; gap: 8px; }
    .dnt-aside { display: grid; grid-template-columns: auto auto; justify-items: end; gap: 6px 8px; }
    .dnt-aside .dnt-switch { grid-area: 1 / 1; }
    .dnt-aside .dnt-chev { grid-area: 1 / 2; }
    .dnt-aside .dnt-status { grid-area: 2 / 1 / 3 / 3; }
    .dnt-tool-head { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 8px 10px; }
    .dnt-tool-actions { grid-column: 2; }
  }
  @media (prefers-reduced-motion: reduce) {
    .dnt-knob { transition: none; }
  }
`;

export { TS_CSS };
