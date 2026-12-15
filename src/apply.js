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
import { installMouseButtons, registerShortcuts } from './shortcuts.js';
import { createBasicSettings, createNavBar, createNavHistorySettings } from './view.js';
import { createShortcutPreferences } from './toolset/shortcut-preferences.js';
import { createComposerFocus } from './basic/composer-focus.js';
import { registerBasicShortcuts } from './basic/shortcuts.js';
import { MP_NS } from './model-presets/constants.js';
import { MP_CSS } from './model-presets/styles.js';
import { mpEn, mpZh } from './model-presets/locales.js';
import { createPresetController } from './model-presets/controller.js';
import { registerPresetShortcuts } from './model-presets/shortcuts.js';
import { orderedPresetSlots } from './model-presets/engine.js';
import {
  createPresetMenuSection,
  createPresetSettingsBlock,
  createPresetToast,
} from './model-presets/view.js';
import { SM_NS, SM_TOGGLE_ID } from './session-marks/constants.js';
import { SM_CSS } from './session-marks/styles.js';
import { marksEn, marksZh } from './session-marks/locales.js';
import { createSessionMarks } from './session-marks/controller.js';
import { registerSessionMarkShortcuts } from './session-marks/shortcuts.js';
import {
  createSessionAttentionHud,
  createSessionMarkIndicator,
  createSessionMarkMenuIcon,
  createSessionMarkRowButton,
  createSessionMarksSettings,
  createSessionMarkToast,
} from './session-marks/view.js';
import { TS_CSS } from './toolset/styles.js';
import { toolEn, toolZh } from './toolset/locales.js';
import {
  STATUS_NEEDS_CONFIG,
  STATUS_RUNNING,
  STATUS_UNAVAILABLE,
  TOOL_BASIC,
  TOOL_MARKS,
  TOOL_NAV,
  TOOL_PRESETS,
} from './toolset/constants.js';
import { createToolStore } from './toolset/store.js';
import { createToolGate, createToolIcon, createToolsetCard } from './toolset/view.js';

/**
 * Build the client half of the plugin. React is injected instead of required
 * here so the whole module graph can be imported and tested without a bundler.
 *
 * The bundle ships several capabilities ("tools"). They share one plugin-detail
 * configuration slot — the host keys `plugins.bundle.config` by package name —
 * so the slot renders a toolset card that lists the tools and opens one page per
 * tool instead of stacking every field on the bundle page.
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

    keep(ctx.effect(
      () => ctx.locale.register(NS, { zh: { ...zh, ...toolZh }, en: { ...en, ...toolEn } }),
      'nav-history: dictionaries',
    ));
    keep(ctx.effect(() => ctx.locale.register(MP_NS, { zh: mpZh, en: mpEn }), 'nav-history: model-presets dictionaries'));
    keep(ctx.effect(() => ctx.locale.register(SM_NS, { zh: marksZh, en: marksEn }), 'nav-history: session-marks dictionaries'));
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
    const marksT = (key) => {
      try {
        const t = ctx.locale.bind(SM_NS);
        return t(key);
      } catch (error) {
        return key;
      }
    };

    keep(ctx.effect(() => {
      const style = document.createElement('style');
      style.setAttribute('data-dsh-nav-history', '');
      style.textContent = CSS + MP_CSS + SM_CSS + TS_CSS;
      document.head.appendChild(style);
      return () => style.remove();
    }, 'nav-history: styles'));

    const settings = loadSettings();
    const toolStore = createToolStore([TOOL_BASIC, TOOL_NAV, TOOL_PRESETS, TOOL_MARKS]);
    keep(ctx.effect(() => () => toolStore.dispose(), 'nav-history: tool store'));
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

    const composer = createComposerFocus(ctx);
    keep(ctx.effect(() => composer.install(), 'nav-history: composer focus'));
    const presets = createPresetController({
      ctx, composer,
      t: presetT,
      isEnabled: () => toolStore.getEnabled(TOOL_PRESETS),
    });
    const preferences = createShortcutPreferences(ctx.shortcuts);
    keep(ctx.effect(() => () => preferences.dispose(), 'nav-history: shortcut preferences'));
    const marks = createSessionMarks({ ctx, t: marksT });
    keep(ctx.effect(() => () => marks.dispose(), 'nav-history: session marks'));

    /** One gate per tool: every user-facing surface and shortcut checks it. */
    const navGate = {
      enabled: () => toolStore.getEnabled(TOOL_NAV),
      subscribe: (listener) => toolStore.subscribe(listener),
    };
    const presetsGate = {
      enabled: () => toolStore.getEnabled(TOOL_PRESETS),
      subscribe: (listener) => toolStore.subscribe(listener),
    };
    const marksGate = {
      enabled: () => toolStore.getEnabled(TOOL_MARKS),
      subscribe: (listener) => toolStore.subscribe(listener),
    };

    const countPresets = () => {
      try {
        return orderedPresetSlots(presets.getSnapshot()).length;
      } catch (error) {
        return 0;
      }
    };
    const countMarks = () => {
      try {
        return marks.getSnapshot().entries.length;
      } catch (error) {
        return 0;
      }
    };

    /** The preset tool can only act when the client's model directory exists. */
    const modelDirectoryAvailable = () => {
      try {
        return Boolean(ctx.get && ctx.get('modelDirectories'));
      } catch (error) {
        return false;
      }
    };

    const BasicSettings = createBasicSettings(React, fallbackT);
    const NavBar = createNavBar(React, controller, fallbackT, navGate, preferences);
    const NavSettings = createNavHistorySettings(React, controller, fallbackT);
    const PresetSettings = createPresetSettingsBlock(React, presets, presetT);
    const PresetMenuSurface = createPresetMenuSection(React, presets, presetT, ctx.shortcuts);
    const PresetMenu = createToolGate(React, PresetMenuSurface, presetsGate);
    const PresetToastSurface = createPresetToast(React, presets);
    const PresetToast = createToolGate(React, PresetToastSurface, presetsGate);
    const MarkSettings = createSessionMarksSettings(React, marks, marksT);
    const MarkMenuIcon = createSessionMarkMenuIcon(React);
    const MarkRowButton = createToolGate(React, createSessionMarkRowButton(React, marks, marksT), marksGate);
    const MarkIndicator = createToolGate(React, createSessionMarkIndicator(React, marks, marksT), marksGate);
    const MarkToast = createToolGate(React, createSessionMarkToast(React, marks), marksGate);
    const MarkAttentionHud = createToolGate(React, createSessionAttentionHud(React, marks, marksT, preferences, ctx.shortcuts), marksGate);

    const tools = [
      {
        id: TOOL_BASIC,
        order: 0,
        alwaysOn: true,
        Icon: createToolIcon(React, TOOL_BASIC),
        titleKey: 'tool.basic.title',
        descKey: 'tool.basic.desc',
        summaryKey: 'tool.basic.summary',
        status: () => STATUS_RUNNING,
        Settings: BasicSettings,
      },
      {
        id: TOOL_NAV,
        order: 10,
        Icon: createToolIcon(React, TOOL_NAV),
        titleKey: 'tool.nav.title',
        descKey: 'tool.nav.desc',
        summaryKey: 'tool.nav.summary',
        summaryVars: () => ({
          count: controller.getMaxVisible(),
          width: controller.getEntryWidth(),
        }),
        status: () => STATUS_RUNNING,
        subscribe: (listener) => controller.subscribe(listener),
        Settings: NavSettings,
      },
      {
        id: TOOL_PRESETS,
        order: 20,
        Icon: createToolIcon(React, TOOL_PRESETS),
        titleKey: 'tool.presets.title',
        descKey: 'tool.presets.desc',
        summaryKey: () => (countPresets() === 0 ? 'tool.presets.summaryEmpty' : 'tool.presets.summary'),
        summaryVars: () => ({ count: countPresets() }),
        status: () => {
          if (!modelDirectoryAvailable()) return STATUS_UNAVAILABLE;
          return countPresets() === 0 ? STATUS_NEEDS_CONFIG : STATUS_RUNNING;
        },
        subscribe: (listener) => presets.subscribe(listener),
        Settings: PresetSettings,
      },
      {
        id: TOOL_MARKS,
        order: 30,
        Icon: createToolIcon(React, TOOL_MARKS),
        titleKey: 'tool.marks.title',
        descKey: 'tool.marks.desc',
        summaryKey: () => (countMarks() === 0 ? 'tool.marks.summaryEmpty' : 'tool.marks.summary'),
        summaryVars: () => ({ count: countMarks() }),
        // The attention list also works before a session is manually marked.
        status: () => STATUS_RUNNING,
        subscribe: (listener) => marks.subscribe(listener),
        Settings: MarkSettings,
      },
    ];

    const ToolsetCard = createToolsetCard(React, { tools, store: toolStore, t: fallbackT, shortcutPreferences: preferences });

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

    /**
     * Install a group of listeners/shortcuts atomically: when one installer
     * throws, the ones already installed are rolled back, so a half-applied
     * tool can never leave a live listener without a disposer.
     */
    const installSequence = (installers) => {
      const disposers = [];
      try {
        for (const install of installers) {
          const disposer = install();
          if (typeof disposer === 'function') disposers.push(disposer);
        }
      } catch (error) {
        for (const dispose of disposers.splice(0).reverse()) {
          try {
            dispose();
          } catch (failure) {
            // ignore
          }
        }
        throw error;
      }
      return () => {
        for (const dispose of disposers.splice(0)) {
          try {
            dispose();
          } catch (error) {
            // ignore
          }
        }
      };
    };

    /** Install a capability while its tool is on, dispose it while the tool is off. */
    const installGated = (gate, install) => {
      let dispose = null;
      const sync = () => {
        const wanted = gate.enabled();
        if (wanted && dispose === null) {
          try {
            dispose = install() || (() => {});
          } catch (error) {
            console.warn('[nav-history] tool install failed:', error);
            dispose = () => {};
          }
        } else if (!wanted && dispose !== null) {
          try {
            dispose();
          } catch (error) {
            // ignore
          }
          dispose = null;
        }
      };
      const offGate = gate.subscribe(sync);
      sync();
      return () => {
        try {
          offGate();
        } catch (error) {
          // ignore
        }
        if (dispose !== null) {
          try {
            dispose();
          } catch (error) {
            // ignore
          }
          dispose = null;
        }
      };
    };

    keep(ctx.slots.inject('shell.bottom', () =>
      registerIntoSlot('shell.bottom', { locale: NS, registrant: PKG }, NavBar),
    ));

    keep(ctx.slots.inject('plugins.bundle.config', () =>
      registerIntoSlot('plugins.bundle.config', { key: PKG, order: 10, locale: NS, registrant: PKG }, ToolsetCard),
    ));

    // Model presets live in the composer's model menu and in the frame-wide
    // overlay (its confirmation toast); both are owned by this same bundle.
    keep(ctx.slots.inject('conversation.input.model.options', () =>
      registerIntoSlot(
        'conversation.input.model.options',
        { id: 'nav-history.model-presets', locale: MP_NS },
        PresetMenu,
      ),
    ));
    keep(ctx.slots.inject('shell.overlay', () =>
      registerIntoSlot(
        'shell.overlay',
        { id: 'nav-history.model-presets.toast', locale: MP_NS },
        PresetToast,
      ),
    ));
    keep(ctx.slots.inject('shell.overlay', () =>
      registerIntoSlot(
        'shell.overlay',
        { id: 'nav-history.session-marks.toast', locale: SM_NS },
        MarkToast,
      ),
    ));
    keep(ctx.slots.inject('shell.overlay', () =>
      registerIntoSlot(
        'shell.overlay',
        { id: 'nav-history.session-marks.attention', locale: SM_NS },
        MarkAttentionHud,
      ),
    ));
    keep(ctx.slots.inject('contextMenu.icon', () =>
      registerIntoSlot(
        'contextMenu.icon',
        { name: 'contextMenu.icon', key: 'nav-history.session-mark' },
        MarkMenuIcon,
      ),
    ));
    keep(ctx.slots.inject('sidebar.workspaces.session.row.action', () =>
      registerIntoSlot(
        'sidebar.workspaces.session.row.action',
        { id: 'nav-history.session-mark-toggle', order: 50, locale: SM_NS },
        MarkRowButton,
      ),
    ));
    keep(ctx.slots.inject('sidebar.session.row.trailing', () =>
      registerIntoSlot(
        'sidebar.session.row.trailing',
        { id: 'nav-history.session-mark-indicator', order: 10, locale: SM_NS },
        MarkIndicator,
      ),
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
          disposers.push(ctx.sessions.list.subscribe(() => marks.refresh()));
        }
      } catch (error) {
        console.warn('[nav-history] session labels unavailable:', error);
      }
      try {
        const workspaces = ctx.get && ctx.get('workspaces');
        if (workspaces && workspaces.list && typeof workspaces.list.subscribe === 'function') {
          disposers.push(workspaces.list.subscribe(() => marks.refresh()));
        }
      } catch (error) {
        console.warn('[nav-history] workspace tracking unavailable:', error);
      }
      // Basic tools own the always-on commands, including message navigation
      // and its Page-key/repeat layers; the navigation tool only owns the
      // history strip plus back/forward.
      disposers.push(registerBasicShortcuts(ctx, composer, fallbackT, preferences));
      disposers.push(installGated(navGate, () => installSequence([
        () => installMouseButtons(controller),
        () => registerShortcuts(ctx, controller, fallbackT, preferences),
      ])));
      disposers.push(installGated(
        presetsGate,
        () => registerPresetShortcuts(ctx.shortcuts, presets, presetT, preferences),
      ));
      disposers.push(installGated(
        marksGate,
        () => registerSessionMarkShortcuts(ctx.shortcuts, marks, marksT, preferences),
      ));
      /* Native session context-menu row: the shared menu supplies the row
         style, separators and keyboard handling, so the mark action matches
         the built-in entries and sits above Pin. */
      disposers.push(installGated(marksGate, () => {
        if (!ctx.contextMenus || typeof ctx.contextMenus.register !== 'function') return () => {};
        try {
          return ctx.contextMenus.register({
            id: 'nav-history.session-mark',
            target: 'session',
            order: 50,
            resolve: (target) => {
              const marked = marks.isMarked(target.sessionId);
              return [{
                id: 'toggle',
                label: marksT(marked ? 'menu.unmark' : 'menu.mark'),
                commandId: SM_TOGGLE_ID,
                icon: { key: 'nav-history.session-mark' },
                run: () => { marks.toggle(target.sessionId); },
              }];
            },
          });
        } catch (error) {
          console.warn('[nav-history] session mark menu registration failed:', error);
          return () => {};
        }
      }));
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
      tools: toolStore.snapshot(),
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
          tools: {
            snapshot: () => toolStore.snapshot(),
            set: (id, value) => toolStore.setEnabled(id, value),
          },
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
          marks: {
            dump: () => marks.getSnapshot(),
            attentionData: () => marks.attentionSummary(),
            toggle: () => {
              const sessionId = marks.currentSessionId();
              return sessionId === null ? false : marks.toggle(sessionId);
            },
            attention: () => marks.openMarkPicker(),
            picker: () => marks.getMarkPicker(),
            pickerMove: (delta) => marks.moveMarkPicker(delta),
            pickerPage: (delta) => marks.moveMarkPickerPage(delta),
            pickerSelectPage: (page) => marks.selectMarkPickerPage(page),
            pickerPageKey: (key) => marks.selectMarkPickerPageKey(String(key)),
            pickerMark: () => marks.toggleMarkPickerItem(),
            pickerConfirm: (index) => marks.confirmMarkPicker(index),
            pickerNumber: (key) => marks.confirmMarkPickerNumber(String(key)),
            pickerCancel: () => marks.closeMarkPicker(),
            clear: () => marks.clear(),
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
