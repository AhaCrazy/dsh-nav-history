/** Stable ids of the tools this bundle exposes. Never reuse one for another feature. */
export const TOOL_BASIC = 'basic';
export const TOOL_NAV = 'nav-history';
export const TOOL_PRESETS = 'model-presets';
export const TOOL_MARKS = 'session-marks';

/**
 * Persisted enable map. A missing entry means "enabled", so a tool added in a
 * later version shows up for users who already have a stored map.
 */
export const TOOLS_KEY = 'dsh.nav-history.tools.v1';

/** Status vocabulary shared by the tool definitions and the toolset card. */
export const STATUS_RUNNING = 'running';
export const STATUS_DISABLED = 'disabled';
export const STATUS_NEEDS_CONFIG = 'needs-config';
export const STATUS_UNAVAILABLE = 'unavailable';
