/** Inline CSS for the session-mark settings, row controls and toast. */
const SM_CSS = `
  .smk-hint {
    margin: 0 0 10px;
    font-size: 12px;
    line-height: 1.5;
    color: var(--dsw-alias-label-secondary);
  }
  .smk-actions {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    margin-bottom: 10px;
  }
  .smk-item .smk-cwd {
    flex: 1 1 160px;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 11.5px;
    color: var(--dsw-alias-label-tertiary);
  }
  .smk-item .smk-open {
    appearance: none;
    border: 0;
    padding: 0;
    background: none;
    text-align: left;
    cursor: pointer;
    color: var(--dsw-alias-label-primary);
    font: inherit;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .smk-item .smk-open:hover {
    text-decoration: underline;
  }
  .smk-item .smk-open:focus-visible {
    outline: 2px solid var(--dsw-alias-brand-primary);
    outline-offset: 2px;
    border-radius: 4px;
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
  .smk-attn-count {
    min-width: 15px;
    height: 15px;
    padding: 0 4px;
    border-radius: 999px;
    background: var(--dsw-alias-brand-primary);
    color: var(--dsw-alias-label-inverse, #fff);
    font-size: 10.5px;
    font-weight: 600;
    line-height: 15px;
    text-align: center;
  }
  .smk-attn-panel {
    width: min(280px, 70vw);
    max-height: min(360px, 55vh);
    overflow: auto;
    padding: 6px;
    border: 1px solid var(--dsw-alias-border-l1);
    border-radius: 10px;
    background: var(--dsw-alias-bg-layer-2);
    box-shadow: var(--dsw-elevation-prominent);
  }
  .smk-attn-section {
    display: flex;
    flex-direction: column;
    gap: 1px;
  }
  .smk-attn-section + .smk-attn-section {
    margin-top: 5px;
    padding-top: 5px;
    border-top: 1px solid var(--dsw-alias-border-l1);
  }
  .smk-attn-heading {
    padding: 4px 8px;
    font-size: 11px;
    font-weight: 600;
    color: var(--dsw-alias-label-tertiary);
  }
  .smk-attn-item {
    appearance: none;
    border: 0;
    background: none;
    width: 100%;
    text-align: left;
    padding: 6px 8px;
    border-radius: 7px;
    color: var(--dsw-alias-label-primary);
    font: inherit;
    cursor: pointer;
  }
  .smk-attn-item:hover,
  .smk-attn-item:focus-visible {
    background: var(--dsw-alias-interactive-bg-hover);
    outline: none;
  }
  .smk-attn-item-title {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 12.5px;
  }
  .smk-attn-empty {
    padding: 8px;
    font-size: 12px;
    color: var(--dsw-alias-label-tertiary);
  }
  .smk-picker-backdrop {
    position: fixed;
    inset: 0;
    z-index: 2300;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
    background: rgba(0, 0, 0, 0.16);
    pointer-events: auto;
  }
  .smk-picker {
    width: min(420px, 80vw);
    max-height: min(420px, 60vh);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border: 1px solid var(--dsw-alias-border-l1);
    border-radius: 12px;
    background: var(--dsw-alias-bg-layer-2);
    box-shadow: var(--dsw-elevation-prominent);
  }
  .smk-picker-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
    padding: 12px 14px 8px;
  }
  .smk-picker-title {
    font-size: 13px;
    font-weight: 600;
    color: var(--dsw-alias-label-primary);
  }
  .smk-picker-count {
    font-size: 11.5px;
    color: var(--dsw-alias-label-tertiary);
  }
  .smk-picker-list {
    min-height: 0;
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
    flex: 0 0 auto;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--dsw-alias-status-success, #3fb950);
  }
  .smk-picker-hint {
    padding: 8px 14px 11px;
    border-top: 1px solid var(--dsw-alias-border-l1);
    color: var(--dsw-alias-label-tertiary);
    font-size: 11px;
  }
`;

export { SM_CSS };
