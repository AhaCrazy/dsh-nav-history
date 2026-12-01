import { CSS } from './styles.js';
import {
  DEFAULT_ENTRY_WIDTH,
  DEFAULT_VISIBLE,
  INJECT,
  LIMIT,
  MAX_ENTRY_WIDTH,
  MAX_VISIBLE,
  MIN_ENTRY_WIDTH,
  MIN_VISIBLE,
  NS,
  PKG,
  VERSION,
} from './constants.js';
import { zh, en } from './locales.js';
import { navigateUserMessage, messageNavState, setMessageNavigationHost } from './conversation.js';
import { createNavHistory } from './history.js';
import {
  clampEntryWidth,
  clampVisible,
  entryKey,
  readLocation,
  resolvePanelLabel,
  resolveSessionLabel,
} from './utils.js';
import { loadHistory, loadSettings, saveHistory, saveSettings } from './storage.js';
import { installMouseButtons, installRepeatNavigation, registerShortcuts } from './shortcuts.js';
import { createConfigSection, createNavBar } from './view.js';
import { MP_NS } from './model-presets/constants.js';
import { MP_CSS } from './model-presets/styles.js';
import { mpEn, mpZh } from './model-presets/locales.js';
import { createPresetController } from './model-presets/controller.js';
import { registerPresetShortcuts } from './model-presets/shortcuts.js';
import {
  createPresetMenuSection,
  createPresetSettingsBlock,
  createPresetToast,
} from './model-presets/view.js';

/**
 * Build the client half of the plugin. React is injected instead of required
 * here so the whole module graph can be imported and tested without a bundler.
 */
export function createClientModule(React) {
  function apply(ctx) {
    // Hot-reloaded client bundles can leave a previous instance mounted. Tear
    // it down first so shortcut handlers and observers never run twice.
    try {
      if (typeof window !== 'undefined' && typeof window.__dshNavHistoryDispose === 'function') {
        window.__dshNavHistoryDispose();
      }
    } catch (error) {
      // ignore
    }
    const owned = [];
    const keep = (disposer) => {
      if (typeof disposer === 'function') owned.push(disposer);
      return disposer;
    };

    keep(ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'nav-history: dictionaries'));
    keep(ctx.effect(() => ctx.locale.register(MP_NS, { zh: mpZh, en: mpEn }), 'nav-history: model-presets dictionaries'));
    const fallbackT = (key) => {
      try {
        const t = ctx.locale.bind(NS);
        return t(key);
      } catch (error) {
        return key;
      }
    };
    const presetT = (key) => {
      try {
        const t = ctx.locale.bind(MP_NS);
        return t(key);
      } catch (error) {
        return key;
      }
    };

    keep(ctx.effect(() => {
      const style = document.createElement('style');
      style.setAttribute('data-dsh-nav-history', '');
      style.textContent = CSS + MP_CSS;
      document.head.appendChild(style);
      return () => style.remove();
    }, 'nav-history: styles'));

    const settings = loadSettings();
    const controller = createNavHistory({
      limit: LIMIT,
      maxVisible: settings.maxVisible,
      entryWidth: settings.entryWidth,
      readLocation: () => readLocation(ctx),
      openSession: (sessionId) => {
        if (ctx.uiWorkspace && typeof ctx.uiWorkspace.openSession === 'function') {
          ctx.uiWorkspace.openSession(sessionId);
        }
      },
      selectPanel: (panelId) => {
        if (ctx.layout && typeof ctx.layout.selectPanel === 'function') {
          ctx.layout.selectPanel(panelId);
        }
      },
      panelLabel: (panelId) => resolvePanelLabel(ctx, panelId),
      sessionLabel: (sessionId) => resolveSessionLabel(ctx, sessionId),
      load: loadHistory,
      persist: saveHistory,
      persistSettings: saveSettings,
      onError: (error) => console.warn('[nav-history] restore dropped one entry:', error),
    });

    const presets = createPresetController({ ctx, t: presetT });

    const NavBar = createNavBar(React, controller, fallbackT);
    const ConfigSection = createConfigSection(React, controller, fallbackT, [
      createPresetSettingsBlock(React, presets, presetT),
    ]);

    // Same call the chat's own "load earlier" button makes: session.loadOlder().
    // Preferring the service over a guessed DOM button removes a whole class of
    // failures (button moved into another transcript, hidden, or re-rendered).
    setMessageNavigationHost({
      loadOlder: () => {
        try {
          const location = readLocation(ctx);
          const sessions = ctx.sessions;
          if (!location.sessionId) {
            console.info('[nav-history] loadOlder: no active session');
            return false;
          }
          if (!sessions || typeof sessions.binding !== 'function') {
            console.info('[nav-history] loadOlder: sessions.binding unavailable');
            return false;
          }
          const binding = sessions.binding(location.sessionId);
          const session = binding && binding.session;
          if (!session) {
            console.info('[nav-history] loadOlder: no session binding for', location.sessionId);
            return false;
          }
          if (typeof session.loadOlder !== 'function') {
            console.info('[nav-history] loadOlder: session has no loadOlder()');
            return false;
          }
          const result = session.loadOlder();
          if (result && typeof result.catch === 'function') result.catch(() => {});
          return true;
        } catch (error) {
          return false;
        }
      },
    });

    /** Register into an optional host seat without taking the plugin down if it is taken. */
    const registerIntoSlot = (name, options, component) => {
      try {
        return ctx.slots.register({ name, ...options }, component);
      } catch (error) {
        console.warn(`[nav-history] slot ${name} registration failed:`, error);
        return () => {};
      }
    };

    keep(ctx.slots.inject('shell.bottom', () =>
      registerIntoSlot('shell.bottom', { locale: NS, registrant: PKG }, NavBar),
    ));

    keep(ctx.slots.inject('plugins.bundle.config', () =>
      registerIntoSlot('plugins.bundle.config', { key: PKG, order: 10, locale: NS, registrant: PKG }, ConfigSection),
    ));

    // Model presets live in the composer's model menu and in the frame-wide
    // overlay (its confirmation toast); both are owned by this same bundle.
    const PresetMenu = createPresetMenuSection(React, presets, presetT);
    const PresetToast = createPresetToast(React, presets);
    keep(ctx.slots.inject('conversation.input.model.options', () =>
      registerIntoSlot('conversation.input.model.options', { id: 'nav-history.model-presets', locale: MP_NS }, PresetMenu),
    ));
    keep(ctx.slots.inject('shell.overlay', () =>
      registerIntoSlot('shell.overlay', { id: 'nav-history.model-presets.toast', locale: MP_NS }, PresetToast),
    ));

    keep(ctx.effect(() => {
      const disposers = [];
      try {
        if (ctx.layout && ctx.layout.panelInfo && typeof ctx.layout.panelInfo.subscribe === 'function') {
          disposers.push(ctx.layout.panelInfo.subscribe(() => controller.onChange()));
        }
      } catch (error) {
        console.warn('[nav-history] panel tracking unavailable:', error);
      }
      try {
        const selection = ctx.uiWorkspace && ctx.uiWorkspace.selection;
        if (selection && typeof selection.subscribe === 'function') {
          disposers.push(selection.subscribe(() => controller.onChange()));
        }
      } catch (error) {
        console.warn('[nav-history] session tracking unavailable:', error);
      }
      try {
        if (ctx.sessions && ctx.sessions.list && typeof ctx.sessions.list.subscribe === 'function') {
          disposers.push(ctx.sessions.list.subscribe(() => controller.refresh()));
        }
      } catch (error) {
        console.warn('[nav-history] session labels unavailable:', error);
      }
      disposers.push(installMouseButtons(controller));
      disposers.push(installRepeatNavigation(ctx));
      disposers.push(registerShortcuts(ctx, controller, fallbackT));
      disposers.push(registerPresetShortcuts(ctx.shortcuts, presets, presetT));
      return () => {
        for (const dispose of disposers) {
          try {
            dispose();
          } catch (error) {
            // ignore
          }
        }
      };
    }, 'nav-history: tracking'));

    // The model-presets capability needs the active session's model directory;
    // both services belong to the same client root, so inject and follow the
    // workspace selection to rebind on every session switch.
    if (typeof ctx.inject === 'function') {
      keep(ctx.inject(['uiWorkspace', 'modelDirectories'], (scope) => {
        scope.effect(() => {
          presets.setScope(scope);
          let offSelection = null;
          try {
            const selection = scope.uiWorkspace.selection;
            if (selection && typeof selection.subscribe === 'function') {
              offSelection = selection.subscribe(() => presets.bind());
            }
          } catch (error) {
            console.warn('[nav-history] model presets session tracking unavailable:', error);
          }
          presets.bind();
          return () => {
            if (typeof offSelection === 'function') {
              try {
                offSelection();
              } catch (error) {
                // ignore
              }
            }
            presets.detach();
          };
        }, 'nav-history: model presets binding');
      }));
    } else {
      presets.setScope(ctx);
      presets.bind();
    }

    controller.start();
    console.info('[nav-history] ready', {
      version: VERSION,
      entries: controller.getSnapshot().length,
      maxVisible: controller.getMaxVisible(),
      entryWidth: controller.getEntryWidth(),
    });
    if (typeof window !== 'undefined') {
      try {
        // Read-only diagnostics for troubleshooting a reported navigation path.
        window.__dshNavHistory = {
          version: VERSION,
          dump: () => ({
            index: controller.index(),
            maxVisible: controller.getMaxVisible(),
            entryWidth: controller.getEntryWidth(),
            entries: controller.entries(),
          }),
          back: controller.back,
          forward: controller.forward,
          messageNav: (direction) => navigateUserMessage(direction),
          state: () => messageNavState(),
          presets: {
            dump: () => presets.getSnapshot(),
            diag: () => ({
              shortcuts: Boolean(ctx.get && ctx.get('shortcuts')),
              sessions: Boolean(ctx.get && ctx.get('sessions')),
              uiWorkspace: Boolean(ctx.get && ctx.get('uiWorkspace')),
              modelDirectories: Boolean(ctx.get && ctx.get('modelDirectories')),
              sessionId: presets.currentSessionId(),
            }),
            apply: (slot) => presets.applySlot(slot, { fromShortcut: true }),
            effortUp: () => presets.stepEffort(1),
            effortDown: () => presets.stepEffort(-1),
          },
        };
      } catch (error) {
        // diagnostics are optional
      }
    }
    const cleanup = () => {
      setMessageNavigationHost(null);
      presets.dispose();
      for (const dispose of owned.splice(0)) {
        try {
          dispose();
        } catch (error) {
          // ignore
        }
      }
      try {
        if (typeof window !== 'undefined' && window.__dshNavHistoryDispose === cleanup) {
          delete window.__dshNavHistoryDispose;
        }
      } catch (error) {
        // ignore
      }
    };
    try {
      if (typeof window !== 'undefined') window.__dshNavHistoryDispose = cleanup;
    } catch (error) {
      // ignore
    }
  }

  return {
    name: PKG,
    inject: INJECT,
    apply,
    internals: {
      createNavHistory,
      readLocation,
      resolvePanelLabel,
      resolveSessionLabel,
      entryKey,
      clampVisible,
      clampEntryWidth,
      MIN_VISIBLE,
      MAX_VISIBLE,
      DEFAULT_VISIBLE,
      MIN_ENTRY_WIDTH,
      MAX_ENTRY_WIDTH,
      DEFAULT_ENTRY_WIDTH,
      zh,
      en,
    },
  };
}
