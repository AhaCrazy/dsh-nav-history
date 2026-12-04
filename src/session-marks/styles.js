/** Inline CSS for the session-mark settings, row controls and toast. */
const SM_CSS = `
  .smk-settings {
    display: flex;
    flex-direction: column;
    gap: 12px;
    width: 100%;
    box-sizing: border-box;
  }
  .smk-card {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 14px 16px;
    border: 1px solid var(--dsw-alias-border-l1);
    border-radius: 12px;
    background: var(--dsw-alias-bg-layer-1);
  }
  .smk-card-head {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .smk-card-title {
    font-size: 13px;
    font-weight: 600;
    color: var(--dsw-alias-label-primary);
  }
  .smk-card-sub {
    font-size: 11.5px;
    line-height: 1.55;
    color: var(--dsw-alias-label-tertiary);
  }
  .smk-field-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    padding-top: 10px;
    border-top: 1px solid var(--dsw-alias-border-l1);
  }
  .smk-field-copy {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .smk-field-label {
    font-size: 12.5px;
    line-height: 18px;
    color: var(--dsw-alias-label-primary);
  }
  .smk-field-desc {
    font-size: 11.5px;
    line-height: 1.45;
    color: var(--dsw-alias-label-tertiary);
  }
  .smk-field-control {
    flex: 0 0 auto;
    display: flex;
    align-items: center;
  }
  .smk-shortcut-list {
    display: flex;
    flex-direction: column;
  }
  .smk-shortcut-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 9px 0;
    border-top: 1px solid var(--dsw-alias-border-l1);
  }
  .smk-shortcut-row:first-child {
    padding-top: 2px;
    border-top: 0;
  }
  .smk-shortcut-label {
    font-size: 12.5px;
    line-height: 18px;
    color: var(--dsw-alias-label-primary);
  }
  .smk-shortcut-keys {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    flex: 0 0 auto;
  }
  .smk-error {
    margin: 0;
    font-size: 11.5px;
    line-height: 1.45;
    color: var(--dsw-alias-state-error-primary, #f85149);
  }
  @media (max-width: 560px) {
    .smk-field-row {
      align-items: flex-start;
      flex-direction: column;
      gap: 8px;
    }
    .smk-field-control {
      align-self: flex-end;
    }
  }
  .smk-row-btn {
    appearance: none;
    border: 0;
    background: transparent;
    width: 22px;
    height: 22px;
    padding: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 6px;
    color: var(--dsw-alias-label-secondary);
    cursor: pointer;
  }
  .smk-row-btn:hover {
    background: var(--dsw-alias-bg-layer-2);
    color: var(--dsw-alias-label-primary);
  }
  .smk-row-btn.is-on {
    color: var(--dsw-alias-brand-primary);
  }
  .smk-row-btn:focus-visible {
    outline: 2px solid var(--dsw-alias-brand-primary);
    outline-offset: 1px;
  }
  .smk-glyph {
    font-size: 13px;
    line-height: 1;
  }
  .smk-indicator {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 14px;
    color: var(--dsw-alias-brand-primary);
    font-size: 11px;
    line-height: 1;
  }
  .smk-toast {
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
    line-height: 1.35;
    pointer-events: none;
  }
  .smk-attn {
    position: fixed;
    left: 12px;
    bottom: 48px;
    z-index: 2200;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    pointer-events: auto;
    transition: bottom 160ms ease;
  }
  .smk-attn[data-anchor='top'] {
    top: 48px;
    bottom: auto;
  }
  .smk-attn[data-anchor='bottom'] {
    bottom: 48px;
    top: auto;
  }
  .smk-attn-toggle {
    appearance: none;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    min-width: 36px;
    height: 30px;
    padding: 0 9px;
    border: 1px solid var(--dsw-alias-border-l1);
    border-radius: 8px;
    background: var(--dsw-alias-bg-layer-2);
    box-shadow: var(--dsw-elevation-prominent);
    color: var(--dsw-alias-label-primary);
    font: inherit;
    cursor: pointer;
  }
  .smk-attn-toggle:hover {
    background: var(--dsw-alias-interactive-bg-hover);
  }
  .smk-attn-toggle:focus-visible {
    outline: 2px solid var(--dsw-alias-brand-primary);
    outline-offset: 1px;
  }
  .smk-attn-stat {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    height: 18px;
    padding: 0 5px;
    border-radius: 999px;
    background: var(--dsw-alias-bg-layer-1);
    font-size: 10.5px;
    font-weight: 600;
    line-height: 18px;
  }
  .smk-attn-stat-marked {
    color: var(--dsw-alias-brand-primary);
  }
  .smk-attn-stat-completed {
    color: var(--dsw-alias-label-primary);
  }
  .smk-attn-stat-running {
    color: var(--dsw-alias-label-secondary);
  }
  .smk-attn-stat-marked > span:first-child {
    font-size: 11px;
    line-height: 1;
  }
  .smk-state-dot {
    position: relative;
    display: inline-block;
    flex: none;
  }
  .smk-state-dot::after {
    content: '';
    position: absolute;
    inset: 20%;
    border-radius: 50%;
    background: currentColor;
  }
  .smk-state-dot[data-state='done'] {
    color: var(--dsw-alias-state-success-primary, #3fb950);
  }
  .smk-attn-panel {
    position: absolute;
    left: 0;
    bottom: 36px;
    z-index: 2300;
    width: min(340px, 80vw);
    max-height: min(400px, 60vh);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border: 1px solid var(--dsw-alias-border-l1);
    border-radius: 12px;
    background: var(--dsw-alias-bg-layer-2);
    box-shadow: var(--dsw-elevation-prominent);
  }
  .smk-attn[data-anchor='top'] .smk-attn-panel {
    top: 36px;
    bottom: auto;
  }
  .smk-attn[data-anchor='bottom'] .smk-attn-panel {
    bottom: 36px;
    top: auto;
  }
  .smk-attn[data-open='true'] .smk-attn-panel {
    bottom: 0;
    top: auto;
  }
  .smk-attn[data-open='true'][data-anchor='top'] .smk-attn-panel {
    top: 0;
    bottom: auto;
  }
  .smk-anchor-options {
    display: inline-flex;
    gap: 2px;
    padding: 3px;
    border: 1px solid var(--dsw-alias-border-l1);
    border-radius: 999px;
    background: var(--dsw-alias-bg-layer-2);
  }
  .smk-anchor-option {
    appearance: none;
    border: 0;
    border-radius: 999px;
    padding: 4px 10px;
    background: none;
    color: var(--dsw-alias-label-secondary);
    font: inherit;
    font-size: 11.5px;
    line-height: 16px;
    cursor: pointer;
  }
  .smk-anchor-option:hover {
    background: var(--dsw-alias-interactive-bg-hover);
  }
  .smk-anchor-option.is-active {
    background: var(--dsw-alias-brand-primary);
    color: var(--dsw-alias-label-primary-foreground);
  }
  .smk-anchor-option.is-active:hover {
    background: var(--dsw-alias-brand-primary);
  }
  .smk-anchor-option:focus-visible {
    outline: 2px solid var(--dsw-alias-brand-primary);
    outline-offset: 1px;
  }
  .smk-attn-filters {
    display: flex;
    flex-wrap: nowrap;
    gap: 5px;
    margin-left: auto;
    padding: 0;
  }
  .smk-attn-filter-pill {
    appearance: none;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 24px;
    padding: 0 9px;
    border: 1px solid var(--dsw-alias-border-l1);
    border-radius: 999px;
    background: transparent;
    color: var(--dsw-alias-label-tertiary);
    font: inherit;
    font-size: 11px;
    line-height: 1;
    cursor: pointer;
    user-select: none;
    transition: background 120ms ease, border-color 120ms ease, color 120ms ease;
  }
  .smk-attn-filter-pill:hover {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-secondary);
  }
  .smk-attn-filter-pill[aria-pressed='true'] {
    background: var(--dsw-alias-interactive-bg-active);
    border-color: var(--dsw-alias-border-l2, var(--dsw-alias-border-l1));
    color: var(--dsw-alias-label-primary);
  }
  .smk-attn-filter-pill:focus-visible {
    outline: 2px solid var(--dsw-alias-brand-primary);
    outline-offset: 1px;
  }
  .smk-attn-filter-ring {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    flex: 0 0 auto;
    border: 1.5px solid var(--dsw-alias-brand-primary);
  }
  .smk-attn-empty {
    padding: 12px;
    color: var(--dsw-alias-label-tertiary);
    font-size: 12px;
    text-align: center;
  }
  .smk-picker-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-height: 38px;
    padding: 8px 12px;
  }
  .smk-picker-title {
    font-size: 13px;
    font-weight: 600;
    color: var(--dsw-alias-label-primary);
  }
  .smk-picker-list {
    flex: 1 1 auto;
    min-height: 0;
    max-height: min(340px, 48vh);
    overflow: auto;
    padding: 0 6px 6px;
  }
  .smk-picker-item {
    appearance: none;
    width: 100%;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 9px;
    border: 0;
    border-radius: 8px;
    background: none;
    color: var(--dsw-alias-label-primary);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .smk-picker-item:hover,
  .smk-picker-item:focus-visible {
    background: var(--dsw-alias-interactive-bg-hover);
    outline: none;
  }
  .smk-picker-item-active {
    background: var(--dsw-alias-interactive-bg-selected, var(--dsw-alias-interactive-bg-hover));
  }
  .smk-picker-badge {
    flex: 0 0 auto;
    width: 18px;
    height: 18px;
    border-radius: 5px;
    background: var(--dsw-alias-bg-layer-1);
    color: var(--dsw-alias-label-tertiary);
    font-size: 10.5px;
    font-weight: 600;
    line-height: 18px;
    text-align: center;
  }
  .smk-picker-item-title {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 12.5px;
  }
  .smk-picker-done {
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: center;
  }
  .smk-picker-mark {
    flex: 0 0 auto;
    color: var(--dsw-alias-brand-primary);
    font-size: 12px;
    line-height: 1;
  }
  .smk-picker-running {
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: center;
    color: var(--dsw-alias-label-tertiary);
  }
  .smk-running-spinner {
    flex: none;
    color: var(--dsw-alias-label-tertiary);
  }
  .smk-running-spin {
    transform-origin: center;
    animation: smk-state-dot-spin 1.5s linear infinite;
  }
  .smk-running-track,
  .smk-running-arc {
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
  }
  .smk-running-track {
    opacity: 0.25;
  }
  .smk-running-arc {
    stroke-dasharray: 12 150;
    animation: smk-state-dot-dash 1.5s ease-in-out infinite;
  }
  @keyframes smk-state-dot-spin {
    to { transform: rotate(360deg); }
  }
  @keyframes smk-state-dot-dash {
    0% { stroke-dasharray: 12 150; stroke-dashoffset: 0; }
    50% { stroke-dasharray: 24 150; stroke-dashoffset: -6; }
    to { stroke-dasharray: 12 150; stroke-dashoffset: 0; }
  }
  @media (prefers-reduced-motion: reduce) {
    .smk-running-spin,
    .smk-running-arc {
      animation: none;
    }
    .smk-running-arc {
      stroke-dasharray: 18 150;
      stroke-dashoffset: -3;
    }
  }
  .smk-picker-hint {
    padding: 8px 14px 11px;
    border-top: 1px solid var(--dsw-alias-border-l1);
    color: var(--dsw-alias-label-tertiary);
    font-size: 11px;
  }
`;

export { SM_CSS };
