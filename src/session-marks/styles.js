/** Inline CSS for the attention list, session row controls and toast. */
const SM_CSS = `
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
  .smk-attn-toggle-muted {
    min-width: 30px;
    padding: 0 8px;
    opacity: 0.72;
    color: var(--dsw-alias-label-tertiary);
  }
  .smk-attn-toggle-muted:hover,
  .smk-attn-toggle-muted:focus-visible {
    opacity: 1;
    color: var(--dsw-alias-label-secondary);
  }
  .smk-attn-muted-icon {
    display: block;
    flex: none;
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
  .smk-attn-stat-pending {
    color: var(--dsw-alias-state-warn-label, var(--dsw-alias-state-warn-primary, #d97706));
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
  .smk-state-dot[data-state='warning'] {
    color: var(--dsw-alias-state-warn-primary, #f59e0b);
  }
  .smk-attn-panel {
    /* DSH ships no global box-sizing reset; keep the declared width the outer
       width so the border never widens the panel past its column budget. */
    box-sizing: border-box;
    position: absolute;
    left: 0;
    bottom: 36px;
    z-index: 2300;
    width: min(404px, 88vw);
    max-height: min(560px, 82vh);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border: 1px solid var(--dsw-alias-border-l1);
    border-radius: 12px;
    background: var(--dsw-alias-bg-layer-2);
    box-shadow: var(--dsw-elevation-prominent);
    transition: width 140ms ease;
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
  .smk-attn-filters {
    display: flex;
    flex-wrap: nowrap;
    gap: 4px;
    padding: 0;
  }
  .smk-attn-filter-pill {
    appearance: none;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 24px;
    padding: 0 8px;
    border: 1px solid var(--dsw-alias-border-l1);
    border-radius: 999px;
    background: transparent;
    color: var(--dsw-alias-label-tertiary);
    font: inherit;
    font-size: 11px;
    line-height: 1;
    white-space: nowrap;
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
  .smk-attn-filter-flag {
    font-size: 11px;
    line-height: 1;
    color: inherit;
  }
  .smk-attn-filter-pill[aria-pressed='true'] .smk-attn-filter-flag {
    color: var(--dsw-alias-brand-primary);
  }
  .smk-attn-filter-ring {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    flex: 0 0 auto;
    border: 1.5px solid var(--dsw-alias-brand-primary);
  }
  .smk-attn-locate-group {
    display: inline-flex;
    align-items: center;
    padding-left: 8px;
    border-left: 1px solid var(--dsw-alias-border-l1);
  }
  .smk-attn-locate-pill[aria-pressed='false'] {
    border-style: dashed;
  }
  .smk-attn-locate-icon {
    display: block;
    flex: none;
    color: inherit;
  }
  .smk-attn-filter-pill[aria-pressed='true'] .smk-attn-locate-icon {
    color: var(--dsw-alias-brand-primary);
  }
  /* One step stronger than the native hover/selected fill, so the located row
     reads as the locator target even when it is already the native selection. */
  [data-row-key^="session:"][data-smk-sidebar-locate="true"] {
    background-color: var(--dsw-alias-interactive-bg-hover-accent, var(--dsw-alias-interactive-bg-hover));
  }
  .smk-attn-empty {
    flex: 1 1 auto;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 12px;
    color: var(--dsw-alias-label-tertiary);
    font-size: 12px;
    text-align: center;
  }
  .smk-picker-head {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    flex-wrap: wrap;
    gap: 8px;
    row-gap: 6px;
    min-height: 38px;
    padding: 8px 12px;
  }
  .smk-picker-title {
    font-size: 13px;
    font-weight: 600;
    color: var(--dsw-alias-label-primary);
    white-space: nowrap;
  }
  .smk-picker-pager {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 0 10px 6px;
    overflow-x: auto;
  }
  /* Several tiled pages widen the panel, so the strip shares the header row:
     it takes the leftover width after the title and pills, and never adds a
     line (no scrollbar height either, so the header cannot grow). */
  .smk-picker-pager.is-inline {
    flex: 1 1 0;
    min-width: 0;
    padding: 0;
    scrollbar-width: none;
  }
  .smk-picker-pager.is-inline::-webkit-scrollbar {
    width: 0;
    height: 0;
  }
  /* Bottom-left dock: the strip sits right above the pinned title row. */
  .smk-attn[data-anchor='bottom'] .smk-picker-pager:not(.is-inline) {
    padding: 6px 10px 0;
  }
  .smk-picker-pager-nav,
  .smk-picker-pager-tab {
    appearance: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 24px;
    height: 22px;
    padding: 0 6px;
    border: 1px solid var(--dsw-alias-border-l1);
    border-radius: 6px;
    background: transparent;
    color: var(--dsw-alias-label-tertiary);
    font: inherit;
    font-size: 11px;
    font-variant-numeric: tabular-nums;
    line-height: 1;
    cursor: pointer;
    user-select: none;
    transition: background 120ms ease, border-color 120ms ease, color 120ms ease;
  }
  .smk-picker-pager-nav:hover,
  .smk-picker-pager-tab:hover {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
  .smk-picker-pager-tab.is-visible {
    background: var(--dsw-alias-bg-layer-1);
    color: var(--dsw-alias-label-secondary);
  }
  .smk-picker-pager-tab.is-active {
    border-color: var(--dsw-alias-brand-primary);
    background: var(--dsw-alias-interactive-bg-active);
    color: var(--dsw-alias-brand-primary);
    font-weight: 600;
  }
  .smk-picker-pager-nav:focus-visible,
  .smk-picker-pager-tab:focus-visible {
    outline: 2px solid var(--dsw-alias-brand-primary);
    outline-offset: 1px;
  }
  .smk-picker-list {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    padding: 0 6px 6px;
  }
  .smk-picker-columns {
    display: flex;
    flex: 1 1 auto;
    min-height: 0;
    gap: 8px;
    padding: 0 8px 8px;
    overflow: hidden;
  }
  .smk-picker-col {
    flex: 1 1 0;
    min-width: 0;
    display: flex;
    flex-direction: column;
    min-height: 0;
    border: 1px solid var(--dsw-alias-border-l1);
    border-radius: 10px;
    background: var(--dsw-alias-bg-layer-1);
    overflow: hidden;
    transition: border-color 120ms ease, background 120ms ease;
  }
  .smk-picker-col.is-active {
    border-color: var(--dsw-alias-brand-primary);
    background: var(--dsw-alias-bg-layer-2);
  }
  .smk-picker-col-head {
    appearance: none;
    width: 100%;
    flex: none;
    display: flex;
    align-items: center;
    gap: 6px;
    height: 28px;
    padding: 0 9px;
    border: 0;
    border-bottom: 1px solid var(--dsw-alias-border-l1);
    background: transparent;
    color: var(--dsw-alias-label-tertiary);
    font: inherit;
    font-size: 11px;
    text-align: left;
    cursor: pointer;
    user-select: none;
  }
  .smk-picker-col-head:hover {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-secondary);
  }
  .smk-picker-col-head:focus-visible {
    outline: 2px solid var(--dsw-alias-brand-primary);
    outline-offset: -2px;
  }
  .smk-picker-col.is-active .smk-picker-col-head {
    color: var(--dsw-alias-brand-primary);
  }
  .smk-picker-col-title {
    font-weight: 600;
    white-space: nowrap;
  }
  .smk-picker-col-list {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    padding: 4px;
  }
  .smk-picker-item {
    appearance: none;
    width: 100%;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 7px 8px;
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
    color: var(--dsw-alias-label-secondary);
    font-size: 10.5px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    line-height: 18px;
    text-align: center;
  }
  .smk-picker-item-active .smk-picker-badge {
    color: var(--dsw-alias-brand-primary);
  }
  .smk-picker-badge-muted {
    background: transparent;
    color: var(--dsw-alias-label-tertiary);
    font-weight: 500;
    opacity: 0.42;
  }
  .smk-picker-item-title {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 12.5px;
  }
  /* A row whose session the client catalog cannot resolve yet. */
  .smk-picker-item-unresolved {
    color: var(--dsw-alias-label-tertiary);
  }
  .smk-picker-pending {
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    gap: 3px;
    white-space: nowrap;
  }
  .smk-picker-pending-label {
    font-size: 10.5px;
    font-weight: 500;
    line-height: 1;
    color: var(--dsw-alias-state-warn-label, var(--dsw-alias-state-warn-primary, #d97706));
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
    box-sizing: border-box;
    padding: 8px 14px 11px;
    border-top: 1px solid var(--dsw-alias-border-l1);
    color: var(--dsw-alias-label-tertiary);
    font-size: 11px;
  }
  /* Bottom-left dock: hint on top, title + filter pills pinned to the bottom
     edge that the panel grows away from. */
  .smk-attn[data-anchor='bottom'] .smk-picker-hint {
    border-top: 0;
    border-bottom: 1px solid var(--dsw-alias-border-l1);
    padding: 8px 14px 9px;
  }
  .smk-attn[data-anchor='bottom'] .smk-picker-head {
    border-top: 1px solid var(--dsw-alias-border-l1);
  }
`;

export { SM_CSS };
