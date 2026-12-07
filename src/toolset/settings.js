/** Common markup for the tool pages inside the plugin settings slot. */
export function settingsSection(h, key, title, description, ...children) {
  return h('section', { key, className: 'dnt-group' },
    h('header', { className: 'dnt-group-head' },
      h('h4', { className: 'dnt-group-title' }, title),
      description ? h('p', { className: 'dnt-hint' }, description) : null,
    ),
    ...children,
  );
}

export function settingsField(h, key, label, description, control) {
  return h('div', { key, className: 'dnt-field' },
    h('div', { className: 'dnt-field-copy' },
      h('span', { className: 'dnt-label' }, label),
      description ? h('p', { className: 'dnt-hint' }, description) : null,
    ),
    h('div', { className: 'dnt-field-control' }, control),
  );
}

export function createSettingsSwitch(React) {
  const h = React.createElement;
  return function SettingsSwitch({ checked, label, onChange, disabled }) {
    return h('button', {
      type: 'button',
      role: 'switch',
      'aria-checked': Boolean(checked),
      'aria-label': label,
      className: 'dnt-switch',
      disabled: Boolean(disabled),
      onClick: (event) => {
        // On the tools list the surrounding row opens the settings page.
        if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
        if (!disabled) onChange(!checked);
      },
    }, h('span', { className: 'dnt-knob', 'aria-hidden': 'true' }));
  };
}
