/**
 * Toolset card styles. Everything inherits the host theme through the
 * `--dsw-alias-*` tokens; only layout lives here.
 */
const TS_CSS = `
  .dnt-card {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 14px 16px;
    border: 1px solid var(--dsw-alias-border-l1);
    border-radius: 10px;
    background: var(--dsw-alias-bg-layer-1);
  }
  .dnt-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
  }
  .dnt-title {
    margin: 0;
    font-size: 14px;
    line-height: 1.3;
    font-weight: 600;
    color: var(--dsw-alias-label-primary);
  }
  .dnt-count {
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    color: var(--dsw-alias-label-tertiary);
  }
  .dnt-desc {
    margin: 0;
    font-size: 12px;
    line-height: 1.6;
    color: var(--dsw-alias-label-secondary);
  }
  .dnt-list {
    display: flex;
    flex-direction: column;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .dnt-row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 2px;
    border-top: 1px solid var(--dsw-alias-border-l1);
    border-radius: 8px;
    cursor: pointer;
  }
  .dnt-row:first-child {
    border-top: 0;
  }
  .dnt-row:hover {
    background: var(--dsw-alias-interactive-bg-hover);
  }
  .dnt-row-main {
    appearance: none;
    display: flex;
    align-items: center;
    gap: 12px;
    flex: 1 1 auto;
    min-width: 0;
    padding: 2px 4px;
    margin: 0 -4px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    text-align: left;
    font: inherit;
    color: inherit;
    cursor: pointer;
  }
  .dnt-row-main:focus-visible {
    outline: 2px solid var(--dsw-alias-brand-primary);
    outline-offset: 1px;
  }
  .dnt-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 28px;
    height: 28px;
    border-radius: 8px;
    border: 1px solid var(--dsw-alias-border-l1);
    background: var(--dsw-alias-bg-base);
    color: var(--dsw-alias-label-secondary);
  }
  .dnt-text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .dnt-name {
    font-size: 13.5px;
    line-height: 1.35;
    font-weight: 550;
    color: var(--dsw-alias-label-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .dnt-summary {
    font-size: 12px;
    line-height: 1.4;
    color: var(--dsw-alias-label-secondary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .dnt-aside {
    display: flex;
    align-items: center;
    gap: 10px;
    flex: none;
  }
  .dnt-status {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 12px;
    line-height: 1;
    color: var(--dsw-alias-label-tertiary);
    white-space: nowrap;
  }
  .dnt-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--dsw-alias-label-tertiary);
  }
  .dnt-status-running .dnt-dot {
    background: var(--dsw-alias-brand-primary);
  }
  .dnt-status-needs-config .dnt-dot {
    background: var(--dsw-alias-label-secondary);
  }
  .dnt-status-unavailable .dnt-dot {
    background: var(--dsw-alias-label-tertiary);
  }
  .dnt-status-unavailable .dnt-status-text {
    opacity: 0.7;
  }
  .dnt-status-disabled {
    opacity: 0.7;
  }
  .dnt-chev {
    width: 12px;
    font-size: 14px;
    line-height: 1;
    color: var(--dsw-alias-label-tertiary);
    opacity: 0.8;
  }
  .dnt-switch {
    appearance: none;
    position: relative;
    flex: none;
    width: 28px;
    height: 16px;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));
    cursor: pointer;
    transition: background 150ms ease;
  }
  .dnt-switch:focus-visible {
    outline: 2px solid var(--dsw-alias-brand-primary);
    outline-offset: 2px;
  }
  /* The switch sits next to a clickable row: widen its hit area so a slightly
     off-centre tap still toggles instead of opening the tool page. */
  .dnt-switch::before {
    content: '';
    position: absolute;
    inset: -7px;
    border-radius: 999px;
  }
  .dnt-switch-on {
    background: var(--dsw-alias-brand-primary);
  }
  .dnt-knob {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: var(--dsw-alias-switch-thumb, var(--dsw-alias-bg-base));
    transition: transform 150ms ease;
  }
  .dnt-switch-on .dnt-knob {
    transform: translateX(12px);
    background: var(--dsw-alias-label-primary-foreground, var(--dsw-alias-bg-base));
  }
  .dnt-body {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .dnt-crumb {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .dnt-back {
    appearance: none;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 6px;
    margin-left: -6px;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--dsw-alias-label-secondary);
    font: inherit;
    font-size: 12px;
    line-height: 1.4;
    cursor: pointer;
  }
  .dnt-back:hover {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
  .dnt-back:focus-visible {
    outline: 2px solid var(--dsw-alias-brand-primary);
    outline-offset: 1px;
  }
  .dnt-tool-head {
    display: flex;
    align-items: flex-start;
    gap: 12px;
  }
  .dnt-tool-text {
    display: flex;
    flex-direction: column;
    gap: 3px;
    flex: 1 1 auto;
    min-width: 0;
  }
  .dnt-tool-actions {
    display: flex;
    align-items: center;
    gap: 10px;
    flex: none;
  }
  .dnt-settings {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .dnt-group {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-top: 12px;
    border-top: 1px solid var(--dsw-alias-border-l1);
  }
  .dnt-group:first-child {
    padding-top: 0;
    border-top: 0;
  }
  .dnt-group-title {
    margin: 0;
    font-size: 12px;
    line-height: 1.4;
    font-weight: 600;
    letter-spacing: 0.02em;
    color: var(--dsw-alias-label-tertiary);
  }
  .dnt-row-inline {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
  }
  .dnt-label {
    font-size: 12.5px;
    color: var(--dsw-alias-label-primary);
  }
  .dnt-hint {
    margin: 0;
    font-size: 12px;
    line-height: 1.6;
    color: var(--dsw-alias-label-secondary);
    opacity: 0.85;
  }
  .dnt-footer {
    display: flex;
    justify-content: flex-start;
  }
  .dnt-link {
    appearance: none;
    padding: 2px 0;
    border: 0;
    background: transparent;
    color: var(--dsw-alias-label-secondary);
    font: inherit;
    font-size: 12px;
    line-height: 1.5;
    cursor: pointer;
    text-decoration: underline;
    text-underline-offset: 2px;
  }
  .dnt-link:hover {
    color: var(--dsw-alias-label-primary);
  }
  .dnt-link:focus-visible {
    outline: 2px solid var(--dsw-alias-brand-primary);
    outline-offset: 1px;
  }
  @media (max-width: 520px) {
    .dnt-aside .dnt-status-text,
    .dnt-tool-actions .dnt-status-text {
      display: none;
    }
    .dnt-chev {
      display: none;
    }
  }
`;

export { TS_CSS };
