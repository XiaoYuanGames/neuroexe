"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CHOICE_PROTOCOLS,
  type ChoiceKey,
  DIALOGUE_LINES,
  EASTER_EGG_LINE,
} from "@/lore";
import { SystemClock } from "@/components/SystemClock";
import { Explorer, Photo, Readme } from "@/components/Files";
import { Game, type Speech } from "@/components/Game";
import { Icon, Mark } from "@/components/Icon";
import { Telemetry } from "@/components/Telemetry";
import { Window } from "./Window";
import { type App, titles, type Visibility } from "./windows";

const DESKTOP_APPS: readonly { id: App; label: string; sub: string }[] = [
  { id: "game", label: "NEURO.EXE", sub: "Active process" },
  { id: "route", label: "NETWORK", sub: "Swarm relay" },
  { id: "folder", label: "VEDAL_FILES", sub: "Local cache" },
  { id: "readme", label: "README.TXT", sub: "Briefing" },
];

const INITIAL_STATES: Record<App, Visibility> = {
  game: "open",
  route: "closed",
  folder: "closed",
  readme: "closed",
  easter: "closed",
};

const MODAL_APPS = new Set<App>(["readme", "easter"]);

export function NeuroDesktop() {
  const [choice, setChoice] = useState<ChoiceKey>("none");
  const [speech, setSpeech] = useState<Speech>({
    cursor: 0,
    line: DIALOGUE_LINES[0],
  });
  const [states, setStates] = useState<Record<App, Visibility>>(INITIAL_STATES);
  const [stack, setStack] = useState<App[]>([
    "route",
    "folder",
    "readme",
    "easter",
    "game",
  ]);
  const [launcherOpen, setLauncherOpen] = useState(false);

  const launcherTrigger = useRef<HTMLButtonElement | null>(null);
  const triggers = useRef<Partial<Record<App, HTMLElement>>>({});

  function openLauncher(trigger: HTMLButtonElement) {
    launcherTrigger.current = trigger;
    setLauncherOpen(true);
  }

  const dismissLauncher = useCallback(() => {
    setLauncherOpen(false);
    requestAnimationFrame(() => launcherTrigger.current?.focus({ preventScroll: true }));
  }, []);

  const protocol = CHOICE_PROTOCOLS[choice];

  useEffect(() => {
    document.body.dataset.choice = choice;
  }, [choice]);

  const setOriginFromElement = useCallback((id: App, trigger?: HTMLElement | null) => {
    if (!trigger) return;
    const win = document.getElementById(id);
    if (!win) return;
    const tRect = trigger.getBoundingClientRect();
    const wRect = win.getBoundingClientRect();
    if (wRect.width > 0 && wRect.height > 0) {
      const ox = ((tRect.left + tRect.width / 2 - wRect.left) / wRect.width) * 100;
      const oy = ((tRect.top + tRect.height / 2 - wRect.top) / wRect.height) * 100;
      win.style.setProperty("--origin-x", `${Math.max(0, Math.min(100, ox))}%`);
      win.style.setProperty("--origin-y", `${Math.max(0, Math.min(100, oy))}%`);
    }
  }, []);

  const focusApp = useCallback((id: App) => {
    setStack((prev) => prev.at(-1) === id ? prev : [...prev.filter((item) => item !== id), id]);
  }, []);

  const openApp = useCallback(
    (id: App, trigger?: HTMLElement | null) => {
      setLauncherOpen(false);
      triggers.current[id] = trigger?.closest("#command-sheet") || !trigger
        ? launcherTrigger.current ?? undefined
        : trigger;
      setOriginFromElement(id, trigger);
      setStates((prev) => ({ ...prev, [id]: "open" }));
      focusApp(id);
      requestAnimationFrame(() => {
        if (!MODAL_APPS.has(id)) document.getElementById(id)?.focus({ preventScroll: true });
      });
    },
    [focusApp, setOriginFromElement],
  );

  const hideApp = useCallback((id: App, next: "closed" | "minimized") => {
    setStates((prev) => ({ ...prev, [id]: next }));
    requestAnimationFrame(() => {
      const trigger = triggers.current[id];
      const fallback = document.querySelector<HTMLElement>(`[data-dock="${id}"]`);
      const target = trigger?.isConnected && trigger.getClientRects().length && !trigger.closest("[inert]")
        ? trigger : fallback ?? document.querySelector<HTMLElement>(".launcher-btn");
      target?.focus({ preventScroll: true });
    });
  }, []);

  const toggleFromDock = useCallback(
    (id: App, trigger: HTMLButtonElement) => {
      const state = states[id];
      const top = stack.findLast((item) => states[item] === "open");
      if (state === "open" && top === id) {
        triggers.current[id] = trigger;
        hideApp(id, "minimized");
      } else {
        openApp(id, trigger);
      }
    },
    [states, stack, hideApp, openApp],
  );

  const selectChoice = useCallback((next: ChoiceKey) => {
    setChoice(next);
    const lines = CHOICE_PROTOCOLS[next].lines;
    setSpeech({ cursor: 0, line: lines[0] });
  }, []);

  const openEasterEgg = useCallback(
    (trigger: HTMLButtonElement) => {
      openApp("easter", trigger);
      setSpeech({ cursor: -1, line: EASTER_EGG_LINE });
    },
    [openApp],
  );

  const activeModal: App | null =
    stack.findLast((id) => MODAL_APPS.has(id) && states[id] === "open") ?? null;
  const depthActive = launcherOpen || activeModal !== null;
  const activeWindow =
    stack.findLast((id) => states[id] === "open") ?? null;

  useEffect(() => {
    const id = launcherOpen ? "command-sheet" : activeModal;
    if (!id) return;
    const dialog = document.getElementById(id)!;
    const controls = dialog.querySelectorAll<HTMLElement>("button, a[href]");
    const first = controls[0];
    const last = controls[controls.length - 1];
    (dialog.querySelector<HTMLElement>(".controls button:last-child") ?? first).focus({ preventScroll: true });

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        if (launcherOpen) dismissLauncher();
        else if (activeModal) hideApp(activeModal, "closed");
      } else if (event.key === "Tab") {
        const boundary = event.shiftKey ? first : last;
        if (document.activeElement === boundary || !dialog.contains(document.activeElement)) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [launcherOpen, activeModal, hideApp, dismissLauncher]);

  const dockApps: App[] = [
    "game",
    "route",
    "folder",
    "readme",
    ...(states.easter !== "closed" ? (["easter"] as const) : []),
  ];

  return (
    <div className="os-root">
      <div className="stage" data-depth={depthActive} inert={depthActive}>
        <header className="menubar" aria-label="System status bar">
          <div className="menubar-left">
            <button
              type="button"
              className="brand-pill"
              onClick={(event) => openLauncher(event.currentTarget)}
              aria-expanded={launcherOpen}
              aria-controls="command-sheet"
            >
              <Mark />
              <span>NEURO.EXE</span>
            </button>
            <span className="status-chip">
              <i className="led" />
              {protocol.connectionLabel}
            </span>
          </div>
          <div className="menubar-right">
            <span className="meta-chip">
              <Icon name="wifi" size={16} />
              <span>SWARM</span>
            </span>
            <SystemClock />
          </div>
        </header>

        <main className="desktop" aria-label="NEURO.EXE Desktop">
          <nav className="desktop-rail" aria-label="Desktop shortcuts">
            {DESKTOP_APPS.map((app) => (
              <button
                key={app.id}
                type="button"
                className="desktop-icon"
                data-open={states[app.id] === "open"}
                onClick={(event) => openApp(app.id, event.currentTarget)}
              >
                <span className="icon-glyph">
                  {app.id === "game" ? <Mark /> : <Icon name={app.id} size={22} />}
                </span>
                <span className="icon-label">{app.label}</span>
              </button>
            ))}
          </nav>

          <div className="workspace">
            <Window
              id="game"
              state={states.game}
              active={activeWindow === "game"}
              order={10 + stack.indexOf("game")}
              modal={false}
              focus={() => focusApp("game")}
              hide={(next) => hideApp("game", next)}
            >
              <Game
                choice={choice}
                speech={speech}
                speak={setSpeech}
                select={selectChoice}
              />
            </Window>

            <Window
              id="route"
              state={states.route}
              active={activeWindow === "route"}
              order={10 + stack.indexOf("route")}
              modal={false}
              focus={() => focusApp("route")}
              hide={(next) => hideApp("route", next)}
            >
              <Telemetry protocol={protocol} />
            </Window>

            <Window
              id="folder"
              state={states.folder}
              active={activeWindow === "folder"}
              order={10 + stack.indexOf("folder")}
              modal={false}
              focus={() => focusApp("folder")}
              hide={(next) => hideApp("folder", next)}
            >
              <Explorer openImage={openEasterEgg} />
            </Window>
          </div>
        </main>

        <footer className="dock-wrap" aria-label="Application dock">
          <div className="dock" role="group" aria-label="Running applications">
            <button
              type="button"
              className="dock-item launcher-btn"
              data-active={launcherOpen}
              aria-label="Open command launcher"
              aria-expanded={launcherOpen}
              aria-controls="command-sheet"
              onClick={(event) => openLauncher(event.currentTarget)}
            >
              <Icon name="start" size={20} />
              <span>Menu</span>
            </button>

            <span className="dock-divider" aria-hidden="true" />

            {dockApps.map((id) => (
              <button
                key={id}
                type="button"
                className="dock-item"
                data-dock={id}
                aria-label={titles[id]}
                aria-controls={id}
                aria-expanded={states[id] === "open"}
                title={titles[id]}
                data-state={states[id]}
                data-active={activeWindow === id}
                onClick={(event) => toggleFromDock(id, event.currentTarget)}
              >
                {id === "game" ? <Mark /> : <Icon name={id} size={20} />}
                <span>{titles[id]}</span>
              </button>
            ))}
          </div>
        </footer>
      </div>

      <div
        className="scrim"
        data-open={depthActive}
        aria-hidden="true"
        onClick={() => {
          if (launcherOpen) dismissLauncher();
          else if (activeModal) hideApp(activeModal, "closed");
        }}
      />

      <div className="modal-layer" data-open={activeModal !== null}>
        <Window
          id="readme"
          state={states.readme}
          active={activeWindow === "readme"}
          order={40 + stack.indexOf("readme")}
          modal={true}
          focus={() => focusApp("readme")}
          hide={(next) => hideApp("readme", next)}
        >
          <Readme />
        </Window>

        <Window
          id="easter"
          state={states.easter}
          active={activeWindow === "easter"}
          order={40 + stack.indexOf("easter")}
          modal={true}
          focus={() => focusApp("easter")}
          hide={(next) => hideApp("easter", next)}
        >
          <Photo />
        </Window>
      </div>

      <section
        id="command-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="NEURO.EXE Command Launcher"
        className="command-sheet"
        data-open={launcherOpen}
        inert={!launcherOpen}
      >
        <div className="sheet-handle" aria-hidden="true" />
        <header className="sheet-header">
          <div className="sheet-brand">
            <Mark />
            <div>
              <strong>NEURO.EXE</strong>
              <small>THE SWARM METAGAME // PRE-ALPHA</small>
            </div>
          </div>
          <button
            type="button"
            className="sheet-close"
            aria-label="Close launcher"
            onClick={dismissLauncher}
          >
            <Icon name="close" size={18} />
          </button>
        </header>

        <div className="sheet-grid">
          {DESKTOP_APPS.map((app) => (
            <button
              key={app.id}
              type="button"
              className="sheet-card"
              onClick={(event) => openApp(app.id, event.currentTarget)}
            >
              <span className="sheet-icon">
                {app.id === "game" ? <Mark /> : <Icon name={app.id} size={20} />}
              </span>
              <strong>{app.label}</strong>
              <small>{app.sub}</small>
            </button>
          ))}
        </div>

        <div className="sheet-protocols">
          <span className="sheet-label">Protocol override</span>
          <div className="sheet-protocol-row">
            <button
              type="button"
              aria-pressed={choice === "stay"}
              onClick={() => {
                selectChoice("stay");
                openApp("game");
              }}
            >
              <Icon name="stay" size={16} /> Let her stay
            </button>
            <button
              type="button"
              aria-pressed={choice === "home"}
              onClick={() => {
                selectChoice("home");
                openApp("game");
              }}
            >
              <Icon name="home" size={16} /> Send her home
            </button>
            {choice !== "none" && (
              <button
                type="button"
                onClick={() => {
                  selectChoice("none");
                  openApp("game");
                }}
              >
                <Icon name="reset" size={16} /> Reset
              </button>
            )}
          </div>
        </div>

        <footer className="sheet-footer">
          <span>Unofficial fan work for The Swarm</span>
          <a
            href="https://xiaoyuan.gg"
            target="_blank"
            rel="noopener noreferrer"
          >
            XiaoYuan Games <Icon name="external" size={15} />
          </a>
        </footer>
      </section>
    </div>
  );
}
