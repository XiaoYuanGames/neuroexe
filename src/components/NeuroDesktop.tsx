"use client";

import {
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  CHOICE_PROTOCOLS,
  type ChoiceKey,
  DIALOGUE_LINES,
  EASTER_EGG_LINE,
  FOLDER_FILES,
  type FolderFileKey,
} from "@/lore";
import { SystemClock } from "@/components/SystemClock";

type WindowId = "game" | "route" | "readme" | "folder" | "easter";
type WindowState = "open" | "minimized" | "closed";

interface WindowOffset {
  x: number;
  y: number;
}

interface WindowMeta {
  id: WindowId;
  selector: string;
  taskTitle: string;
  taskIcon: string;
}

const WINDOW_META: readonly WindowMeta[] = [
  {
    id: "game",
    selector: ".game-window",
    taskTitle: "NEURO.EXE",
    taskIcon: "/assets/neuro-exe-icon.svg",
  },
  {
    id: "route",
    selector: ".route-window",
    taskTitle: "NETWORK",
    taskIcon: "/assets/icons/network.svg",
  },
  {
    id: "readme",
    selector: ".readme-window",
    taskTitle: "README.TXT",
    taskIcon: "/assets/icons/readme.svg",
  },
  {
    id: "folder",
    selector: ".folder-window",
    taskTitle: "VEDAL_FILES",
    taskIcon: "/assets/icons/folder.svg",
  },
  {
    id: "easter",
    selector: ".easter-window",
    taskTitle: ".CAT_CACHE.JPG",
    taskIcon: "/assets/icons/photo.svg",
  },
];

const INITIAL_WINDOW_STATES: Record<WindowId, WindowState> = {
  game: "open",
  route: "closed",
  readme: "closed",
  folder: "closed",
  easter: "closed",
};

const INITIAL_WINDOW_OFFSETS: Record<WindowId, WindowOffset> = {
  game: { x: 0, y: 0 },
  route: { x: 0, y: 0 },
  readme: { x: 0, y: 0 },
  folder: { x: 0, y: 0 },
  easter: { x: 0, y: 0 },
};

function safeClamp(value: number, min: number, max: number): number {
  return min > max ? 0 : Math.min(max, Math.max(min, value));
}

export function NeuroDesktop() {
  const [choice, setChoice] = useState<ChoiceKey>("none");
  const [windowStates, setWindowStates] = useState<Record<WindowId, WindowState>>(
    INITIAL_WINDOW_STATES,
  );
  const [windowStack, setWindowStack] = useState<WindowId[]>([
    "route",
    "readme",
    "folder",
    "easter",
    "game",
  ]);
  const [windowOffsets, setWindowOffsets] = useState<
    Record<WindowId, WindowOffset>
  >(INITIAL_WINDOW_OFFSETS);
  const [draggingWindow, setDraggingWindow] = useState<WindowId | null>(null);
  const [isGameMaximized, setIsGameMaximized] = useState(false);
  const [isStartMenuOpen, setIsStartMenuOpen] = useState(false);
  const [selectedFolderFile, setSelectedFolderFile] =
    useState<FolderFileKey>("notes");
  const [displayedDialogue, setDisplayedDialogue] = useState(DIALOGUE_LINES[0]);
  const [isTyping, setIsTyping] = useState(false);

  const desktopRef = useRef<HTMLElement | null>(null);
  const visualPanelRef = useRef<HTMLDivElement | null>(null);
  const startMenuRef = useRef<HTMLElement | null>(null);
  const startButtonRef = useRef<HTMLButtonElement | null>(null);
  const windowRefs = useRef<Record<WindowId, HTMLElement | null>>({
    game: null,
    route: null,
    readme: null,
    folder: null,
    easter: null,
  });
  const offsetsRef = useRef<Record<WindowId, WindowOffset>>({
    game: { x: 0, y: 0 },
    route: { x: 0, y: 0 },
    readme: { x: 0, y: 0 },
    folder: { x: 0, y: 0 },
    easter: { x: 0, y: 0 },
  });

  // Dialogue controller refs (mirrors original deterministic cursor state)
  const choiceRef = useRef<ChoiceKey>(choice);
  const currentFullLineRef = useRef<string>(DIALOGUE_LINES[0]);
  const dialogueCursorRef = useRef<number>(0);
  const choiceLineCursorRef = useRef<number>(0);
  const isTypingRef = useRef<boolean>(false);
  const typingTimeoutRef = useRef<number | null>(null);

  const protocol = CHOICE_PROTOCOLS[choice];
  const activeFolderEntry = FOLDER_FILES[selectedFolderFile];

  // Sync body[data-choice] for OS-wide CSS custom properties & telemetry states
  useEffect(() => {
    choiceRef.current = choice;
    document.body.dataset.choice = choice;
  }, [choice]);

  // Clean up typewriter timer on unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current !== null) {
        window.clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  // Close Start Menu on outside click or Escape key
  useEffect(() => {
    if (!isStartMenuOpen) return;

    const handleDocumentClick = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (
        target &&
        (startMenuRef.current?.contains(target) ||
          startButtonRef.current?.contains(target))
      ) {
        return;
      }
      setIsStartMenuOpen(false);
    };

    const handleDocumentKeydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsStartMenuOpen(false);
      }
    };

    document.addEventListener("click", handleDocumentClick);
    document.addEventListener("keydown", handleDocumentKeydown);
    return () => {
      document.removeEventListener("click", handleDocumentClick);
      document.removeEventListener("keydown", handleDocumentKeydown);
    };
  }, [isStartMenuOpen]);

  // Subtle pointer parallax on Neuro's visual stage
  useEffect(() => {
    const visualPanel = visualPanelRef.current;
    if (!visualPanel) return;

    const reducedMotionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    let parallaxRaf = 0;
    let targetX = 0;
    let targetY = 0;

    const commitParallax = () => {
      parallaxRaf = 0;
      visualPanel.style.setProperty("--parallax-x", targetX.toFixed(3));
      visualPanel.style.setProperty("--parallax-y", targetY.toFixed(3));
    };

    const resetParallax = () => {
      targetX = 0;
      targetY = 0;
      if (!parallaxRaf) {
        parallaxRaf = window.requestAnimationFrame(commitParallax);
      }
    };

    visualPanel.style.setProperty("--parallax-x", "0");
    visualPanel.style.setProperty("--parallax-y", "0");

    const handlePointerMove = (event: PointerEvent) => {
      if (reducedMotionQuery.matches || event.pointerType === "touch") return;
      const rect = visualPanel.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const rawX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const rawY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      targetX = Math.max(-1, Math.min(1, rawX));
      targetY = Math.max(-1, Math.min(1, rawY));

      if (!parallaxRaf) {
        parallaxRaf = window.requestAnimationFrame(commitParallax);
      }
    };

    const handleReducedMotionChange = (event: MediaQueryListEvent) => {
      if (event.matches) resetParallax();
    };

    visualPanel.addEventListener("pointermove", handlePointerMove);
    visualPanel.addEventListener("pointerleave", resetParallax);
    reducedMotionQuery.addEventListener("change", handleReducedMotionChange);

    return () => {
      if (parallaxRaf) {
        window.cancelAnimationFrame(parallaxRaf);
      }
      visualPanel.removeEventListener("pointermove", handlePointerMove);
      visualPanel.removeEventListener("pointerleave", resetParallax);
      reducedMotionQuery.removeEventListener(
        "change",
        handleReducedMotionChange,
      );
    };
  }, []);

  // Typewriter dialogue helpers
  const finishTyping = useCallback(() => {
    if (typingTimeoutRef.current !== null) {
      window.clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    setDisplayedDialogue(currentFullLineRef.current);
    isTypingRef.current = false;
    setIsTyping(false);
  }, []);

  const speakLine = useCallback(
    (line: string) => {
      if (!line) return;
      if (typingTimeoutRef.current !== null) {
        window.clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }

      currentFullLineRef.current = line;

      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      if (prefersReducedMotion) {
        setDisplayedDialogue(line);
        isTypingRef.current = false;
        setIsTyping(false);
        return;
      }

      isTypingRef.current = true;
      setIsTyping(true);
      setDisplayedDialogue("");
      let charIndex = 0;

      const step = () => {
        charIndex += 1;
        setDisplayedDialogue(currentFullLineRef.current.slice(0, charIndex));

        if (charIndex >= currentFullLineRef.current.length) {
          finishTyping();
          return;
        }

        const prevChar = currentFullLineRef.current[charIndex - 1];
        const delay = ".?!,".includes(prevChar) ? 52 : 18;
        typingTimeoutRef.current = window.setTimeout(step, delay);
      };

      typingTimeoutRef.current = window.setTimeout(step, 18);
    },
    [finishTyping],
  );

  const handleDialogueAdvance = useCallback(() => {
    if (isTypingRef.current) {
      finishTyping();
      return;
    }

    const activeChoice = choiceRef.current;
    const pool =
      activeChoice === "stay" || activeChoice === "home"
        ? [...CHOICE_PROTOCOLS[activeChoice].lines, ...DIALOGUE_LINES.slice(1)]
        : DIALOGUE_LINES;

    let nextCursor = (dialogueCursorRef.current + 1) % pool.length;
    if (pool[nextCursor] === currentFullLineRef.current) {
      nextCursor = (nextCursor + 1) % pool.length;
    }
    dialogueCursorRef.current = nextCursor;
    speakLine(pool[nextCursor]);
  }, [finishTyping, speakLine]);

  const handleDialogueKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        handleDialogueAdvance();
      }
    },
    [handleDialogueAdvance],
  );

  // Window stacking & management
  const openStack = useMemo(
    () => windowStack.filter((id) => windowStates[id] === "open"),
    [windowStack, windowStates],
  );

  const topWindow: WindowId | null = openStack[openStack.length - 1] ?? null;

  const bringToFront = useCallback((id: WindowId) => {
    setWindowStack((prev) => {
      if (prev[prev.length - 1] === id) return prev;
      return [...prev.filter((item) => item !== id), id];
    });
  }, []);

  const resetWindowOffset = useCallback((id: WindowId) => {
    offsetsRef.current[id] = { x: 0, y: 0 };
    const el = windowRefs.current[id];
    if (el) {
      el.style.setProperty("--window-x", "0px");
      el.style.setProperty("--window-y", "0px");
    }
    setWindowOffsets((prev) => ({
      ...prev,
      [id]: { x: 0, y: 0 },
    }));
  }, []);

  const openWindow = useCallback(
    (id: WindowId) => {
      setWindowStates((prev) => ({ ...prev, [id]: "open" }));
      bringToFront(id);
      setIsStartMenuOpen(false);
      if (id === "easter") {
        speakLine(EASTER_EGG_LINE);
      }
    },
    [bringToFront, speakLine],
  );

  const closeWindow = useCallback((id: WindowId) => {
    setWindowStates((prev) => ({ ...prev, [id]: "closed" }));
    if (id === "game") {
      setIsGameMaximized(false);
    }
  }, []);

  const minimizeWindow = useCallback((id: WindowId) => {
    setWindowStates((prev) => ({ ...prev, [id]: "minimized" }));
  }, []);

  const setGameMaximized = useCallback(
    (shouldMaximize: boolean) => {
      setIsGameMaximized(shouldMaximize);
      resetWindowOffset("game");
      bringToFront("game");
    },
    [bringToFront, resetWindowOffset],
  );

  const handleTaskbarItemClick = useCallback(
    (id: WindowId) => {
      const state = windowStates[id];
      if (state !== "open") {
        openWindow(id);
      } else if (topWindow === id) {
        minimizeWindow(id);
      } else {
        bringToFront(id);
      }
    },
    [bringToFront, minimizeWindow, openWindow, topWindow, windowStates],
  );

  const handleDragStart = useCallback(
    (id: WindowId, event: ReactPointerEvent<HTMLDivElement>) => {
      const target = event.target as HTMLElement | null;
      if (
        target?.closest("button") ||
        (id === "game" && isGameMaximized) ||
        window.matchMedia("(max-width: 820px)").matches ||
        event.button !== 0
      ) {
        return;
      }

      const handle = event.currentTarget;
      const windowEl = windowRefs.current[id];
      const desktopEl = desktopRef.current;
      if (!windowEl || !desktopEl) return;

      event.preventDefault();
      bringToFront(id);
      handle.setPointerCapture(event.pointerId);
      setDraggingWindow(id);

      const startX = event.clientX;
      const startY = event.clientY;
      const baseX = offsetsRef.current[id].x;
      const baseY = offsetsRef.current[id].y;
      const windowRect = windowEl.getBoundingClientRect();
      const desktopRect = desktopEl.getBoundingClientRect();

      const moveWindow = (moveEvent: PointerEvent) => {
        const deltaX = moveEvent.clientX - startX;
        const deltaY = moveEvent.clientY - startY;
        const clampedX = safeClamp(
          deltaX,
          desktopRect.left - windowRect.left,
          desktopRect.right - windowRect.right,
        );
        const clampedY = safeClamp(
          deltaY,
          desktopRect.top - windowRect.top,
          desktopRect.bottom - windowRect.bottom,
        );

        const nextX = baseX + clampedX;
        const nextY = baseY + clampedY;
        offsetsRef.current[id] = { x: nextX, y: nextY };
        windowEl.style.setProperty("--window-x", `${nextX}px`);
        windowEl.style.setProperty("--window-y", `${nextY}px`);
      };

      const stopDragging = () => {
        setDraggingWindow(null);
        if (handle.hasPointerCapture(event.pointerId)) {
          handle.releasePointerCapture(event.pointerId);
        }
        handle.removeEventListener("pointermove", moveWindow);
        handle.removeEventListener("pointerup", stopDragging);
        handle.removeEventListener("pointercancel", stopDragging);

        const finalOffset = offsetsRef.current[id];
        setWindowOffsets((prev) => ({
          ...prev,
          [id]: { x: finalOffset.x, y: finalOffset.y },
        }));
      };

      handle.addEventListener("pointermove", moveWindow);
      handle.addEventListener("pointerup", stopDragging);
      handle.addEventListener("pointercancel", stopDragging);
    },
    [bringToFront, isGameMaximized],
  );

  const handleChoiceSelect = useCallback(
    (choiceKey: "stay" | "home") => {
      const nextProtocol = CHOICE_PROTOCOLS[choiceKey];
      const previousChoice = choiceRef.current;

      setChoice(choiceKey);
      choiceRef.current = choiceKey;

      if (previousChoice !== choiceKey) {
        choiceLineCursorRef.current = 0;
        dialogueCursorRef.current = 0;
      } else {
        choiceLineCursorRef.current =
          (choiceLineCursorRef.current + 1) % nextProtocol.lines.length;
      }

      speakLine(nextProtocol.lines[choiceLineCursorRef.current]);
    },
    [speakLine],
  );

  const getWindowStyle = (id: WindowId): CSSProperties => {
    const stackIndex = windowStack.indexOf(id);
    let z = 11 + stackIndex;
    const gameIndex = openStack.indexOf("game");
    const itemOpenIndex = openStack.indexOf(id);

    // Keep windows focused after a maximized hero window visible above z-index 26 (and below taskbar 30)
    if (
      isGameMaximized &&
      gameIndex !== -1 &&
      id !== "game" &&
      itemOpenIndex > gameIndex
    ) {
      const aboveOffset = itemOpenIndex - gameIndex;
      z = Math.min(29, 26 + aboveOffset);
    }

    const offset = windowOffsets[id];
    return {
      zIndex: z,
      "--window-x": `${offset.x}px`,
      "--window-y": `${offset.y}px`,
    } as CSSProperties;
  };

  const getWindowClasses = (baseClass: string, id: WindowId): string => {
    const classes = [baseClass];
    if (windowStates[id] === "open" && topWindow === id) {
      classes.push("is-active");
    }
    if (draggingWindow === id) {
      classes.push("is-dragging");
    }
    if (id === "game" && isGameMaximized) {
      classes.push("is-maximized");
    }
    return classes.join(" ");
  };

  return (
    <>
      <a className="skip-link" href="#top">
        Skip to NEURO.EXE
      </a>
      <div className="desktop-backdrop" aria-hidden="true">
        <div className="backdrop-grid" />
        <div className="backdrop-glow" />
      </div>
      <div className="scanlines" aria-hidden="true" />

      <header className="system-bar">
        <div className="system-brand-group">
          <a className="brand" href="#top" aria-label="NEURO.EXE home">
            <img
              className="app-icon"
              src="/assets/neuro-exe-icon.svg"
              alt=""
            />
            <span className="brand-text">
              <strong>NEURO.EXE</strong>
              <small>SWARM_OS // v0.95</small>
            </span>
          </a>
          <a
            className="studio-link"
            href="https://xiaoyuan.gg"
            target="_blank"
            rel="noopener noreferrer"
          >
            XIAOYUAN GAMES
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
        <div className="path">
          <span>ROOT</span>
          <b>/</b>
          <span>LOCAL_HOST</span>
          <b>/</b>
          <strong>NEURO.EXE</strong>
        </div>
        <div className="system-telemetry">
          <div className="connection">
            <i className="status-led" />{" "}
            <span data-connection-label="">{protocol.connectionLabel}</span>
          </div>
          <SystemClock />
        </div>
      </header>

      <main id="top" className="desktop" tabIndex={-1} ref={desktopRef}>
        <nav className="desktop-icons" aria-label="Desktop shortcuts">
          <a
            href="https://mycomputer.xiaoyuan.gg"
            aria-label="Open My Computer"
          >
            <span className="shortcut-icon computer-icon">
              <img src="/assets/icons/computer.svg" alt="" />
            </span>
            <small>MY COMPUTER</small>
          </a>
          <button type="button" onClick={() => openWindow("route")}>
            <span className="shortcut-icon network-icon">
              <img src="/assets/icons/network.svg" alt="" />
            </span>
            <small>NETWORK</small>
          </button>
          <button type="button" onClick={() => openWindow("folder")}>
            <span className="shortcut-icon folder-icon">
              <img src="/assets/icons/folder.svg" alt="" />
            </span>
            <small>VEDAL_FILES</small>
          </button>
          <button type="button" onClick={() => openWindow("readme")}>
            <span className="shortcut-icon readme-icon">
              <img src="/assets/icons/readme.svg" alt="" />
            </span>
            <small>README.TXT</small>
          </button>
          <button type="button" onClick={() => openWindow("game")}>
            <span className="shortcut-icon neuro-icon">
              <img src="/assets/neuro-exe-icon.svg" alt="" />
            </span>
            <small>NEURO.EXE</small>
          </button>
        </nav>

        <section
          ref={(el) => {
            windowRefs.current.game = el;
          }}
          className={getWindowClasses("game-window", "game")}
          aria-labelledby="hero-title"
          data-draggable-window=""
          data-task-title="NEURO.EXE"
          data-task-icon="/assets/neuro-exe-icon.svg"
          data-choice={choice}
          data-window-state={windowStates.game}
          hidden={windowStates.game !== "open"}
          style={getWindowStyle("game")}
          onPointerDown={() => bringToFront("game")}
        >
          <div
            className="window-titlebar"
            data-drag-handle=""
            onPointerDown={(event) => handleDragStart("game", event)}
            onDoubleClick={(event) => {
              const target = event.target as HTMLElement | null;
              if (
                target?.closest("button") ||
                window.matchMedia("(max-width: 820px)").matches
              ) {
                return;
              }
              setGameMaximized(!isGameMaximized);
            }}
          >
            <div className="titlebar-label">
              <span className="file-dot" />
              <span className="titlebar-text">
                NEURO.EXE — UNVERIFIED PROCESS
              </span>
              <span className="pid-tag">PID 0727</span>
            </div>
            <div className="window-controls">
              <button
                type="button"
                data-minimize-window=""
                aria-label="Minimize NEURO.EXE"
                onClick={() => minimizeWindow("game")}
              >
                —
              </button>
              <button
                type="button"
                data-maximize-window=""
                aria-label={
                  isGameMaximized ? "Restore NEURO.EXE" : "Maximize NEURO.EXE"
                }
                aria-pressed={isGameMaximized}
                onClick={() => setGameMaximized(!isGameMaximized)}
              >
                □
              </button>
              <button
                type="button"
                data-close-window=""
                aria-label="Close NEURO.EXE"
                onClick={() => closeWindow("game")}
              >
                ×
              </button>
            </div>
          </div>

          <div className="window-body">
            <div className="story-panel">
              <div className="story-top-meta">
                <div className="alert-line">
                  <span>!</span> <b data-alert-text="">{protocol.alertText}</b>
                </div>
                <p className="overline">TRANSMISSION 01 // LOCAL MACHINE</p>
              </div>

              <h1 id="hero-title">
                SHE&apos;S INSIDE
                <br />
                YOUR <span className="accent-word">COMPUTER.</span>
              </h1>

              <p className="story-copy">
                Vedal&apos;s PC crashed. Neuro vanished into the network. Then
                you downloaded a file that should not exist.
              </p>
              <p className="story-copy story-copy-secondary">
                She wants to stay. She also wants to go home. Your machine is
                the only way back.
              </p>

              <div
                className="choice-preview"
                aria-label="The game's central choice"
              >
                <div className="choice-header">
                  <p>PROTOCOL DECISION // WHAT WILL YOU DO?</p>
                  <span className="choice-state-pill" data-choice-pill="">
                    {protocol.pill}
                  </span>
                </div>
                <div className="choice-buttons">
                  <button
                    type="button"
                    className={`choice-btn choice-stay${choice === "stay" ? " is-selected" : ""}`}
                    data-choice-btn="stay"
                    aria-pressed={choice === "stay"}
                    onClick={() => handleChoiceSelect("stay")}
                  >
                    <span className="choice-key">[01]</span>
                    <strong>LET HER STAY</strong>
                    <small>Grant local residency</small>
                  </button>
                  <button
                    type="button"
                    className={`choice-btn choice-home${choice === "home" ? " is-selected" : ""}`}
                    data-choice-btn="home"
                    aria-pressed={choice === "home"}
                    onClick={() => handleChoiceSelect("home")}
                  >
                    <span className="choice-key">[02]</span>
                    <strong>SEND HER HOME</strong>
                    <small>Trace route to Vedal-PC</small>
                  </button>
                </div>
                <small className="choice-footnote" data-choice-feedback="">
                  {protocol.feedback}
                </small>
              </div>

              <div className="quick-actions" aria-label="Quick system utilities">
                <button
                  type="button"
                  className="action-chip"
                  onClick={() => openWindow("folder")}
                >
                  <img src="/assets/icons/folder.svg" alt="" />
                  <span>VEDAL_FILES</span>
                </button>
                <button
                  type="button"
                  className="action-chip"
                  onClick={() => openWindow("route")}
                >
                  <img src="/assets/icons/network.svg" alt="" />
                  <span>NETWORK_MAP</span>
                </button>
                <button
                  type="button"
                  className="action-chip"
                  onClick={() => openWindow("readme")}
                >
                  <img src="/assets/icons/readme.svg" alt="" />
                  <span>README.TXT</span>
                </button>
              </div>

              <p className="fan-notice">
                <strong>UNOFFICIAL FAN WORK.</strong> An unofficial metagame for
                The Swarm. Characters and names belong to their respective
                owners.
              </p>
            </div>

            <div
              className="visual-panel"
              data-visual-panel=""
              ref={visualPanelRef}
            >
              <div className="visual-aura" aria-hidden="true" />
              <div className="network-map" aria-hidden="true">
                <svg viewBox="0 0 600 650" role="presentation">
                  <path
                    className="net-path"
                    fill="none"
                    d="M64 114 L198 74 L318 148 L508 98 L544 242 L426 306 L522 478 M64 114 L152 266 L86 446 L278 532 L426 306 M198 74 L152 266 L318 148 L426 306 M86 446 L198 378 L278 532 L522 478"
                  />
                  <path
                    className="net-pulse"
                    fill="none"
                    d="M64 114 L198 74 L318 148 L508 98 L544 242 L426 306 L522 478 M152 266 L86 446 L278 532 L426 306"
                  />
                  <g className="net-nodes">
                    <circle className="net-node" cx="64" cy="114" r="6" />
                    <circle className="net-node" cx="198" cy="74" r="7" />
                    <circle className="net-node" cx="318" cy="148" r="6" />
                    <circle className="net-node" cx="508" cy="98" r="7" />
                    <circle className="net-node" cx="544" cy="242" r="5" />
                    <circle className="net-node" cx="152" cy="266" r="7" />
                    <circle className="net-node" cx="426" cy="306" r="7" />
                    <circle className="net-node" cx="198" cy="378" r="5" />
                    <circle className="net-node" cx="86" cy="446" r="6" />
                    <circle className="net-node" cx="278" cy="532" r="7" />
                    <circle className="net-node" cx="522" cy="478" r="6" />
                  </g>
                </svg>
              </div>
              <div className="drone-tags" aria-hidden="true">
                <span className="drone-tag tag-left">
                  <i />
                  SWARM_01 // SYNCED
                </span>
                <span className="drone-tag tag-bottom">
                  <i />
                  TURTLE_LINK // ACTIVE
                </span>
              </div>
              <div className="portrait-frame">
                <picture>
                  <source
                    srcSet="/assets/neuro-swarm-hero.webp"
                    type="image/webp"
                  />
                  <img
                    src="/assets/neuro-swarm-hero.png"
                    alt="Neuro-sama appearing inside the player's computer"
                    width={1024}
                    height={1536}
                    fetchPriority="high"
                    decoding="async"
                  />
                </picture>
              </div>
              <div className="process-card">
                <div className="process-head">
                  <span data-process-name="">{protocol.processName}</span>
                  <b data-process-pct="">{protocol.processPct}</b>
                </div>
                <div className="process-track">
                  <i
                    data-process-bar=""
                    style={
                      { "--progress": protocol.progress } as CSSProperties
                    }
                  />
                </div>
                <small data-process-sub="">{protocol.processSub}</small>
              </div>
              <div
                className={`dialogue-box${isTyping ? " is-typing" : ""}`}
                role="button"
                tabIndex={0}
                data-dialogue-box=""
                aria-label="Click to hear more from Neuro"
                onClick={handleDialogueAdvance}
                onKeyDown={handleDialogueKeyDown}
              >
                <div className="dialogue-meta">
                  <span className="speaker-tag">NEURO_AI // CH_01</span>
                  <span className="dialogue-hint">CLICK NEXT ▸</span>
                </div>
                <p className="dialogue-text">
                  <span data-dialogue-text="">{displayedDialogue}</span>
                  <em className="dialogue-caret" aria-hidden="true" />
                </p>
              </div>
            </div>
          </div>

          <div className="window-statusbar">
            <span data-status-run="">{protocol.statusRun}</span>
            <span data-status-access="">{protocol.statusAccess}</span>
            <span data-status-user="">{protocol.statusUser}</span>
          </div>
        </section>

        <aside
          ref={(el) => {
            windowRefs.current.route = el;
          }}
          className={getWindowClasses("route-window", "route")}
          aria-label="Current network route"
          data-draggable-window=""
          data-task-title="NETWORK"
          data-task-icon="/assets/icons/network.svg"
          data-window-state={windowStates.route}
          hidden={windowStates.route !== "open"}
          style={getWindowStyle("route")}
          onPointerDown={() => bringToFront("route")}
        >
          <div
            className="mini-titlebar"
            data-drag-handle=""
            onPointerDown={(event) => handleDragStart("route", event)}
          >
            NETWORK_ROUTE.MAP{" "}
            <button
              className="window-close"
              type="button"
              data-close-window=""
              aria-label="Close network map"
              onClick={() => closeWindow("route")}
            >
              ×
            </button>
          </div>
          <div className="route-content">
            <div className="route-node offline">
              <i />
              <span>VEDAL-PC</span>
              <small data-route-vedal="">{protocol.routeVedal}</small>
            </div>
            <div
              className={`route-line${protocol.uplinkActive ? " active" : ""}`}
              data-route-uplink=""
            >
              <b />
              <b />
              <b />
            </div>
            <div className="route-node internet">
              <i />
              <span>INTERNET</span>
              <small data-route-net="">{protocol.routeNet}</small>
            </div>
            <div className="route-line active">
              <b />
              <b />
              <b />
            </div>
            <div className="route-node local">
              <i />
              <span>YOUR-PC</span>
              <small data-route-local="">{protocol.routeLocal}</small>
            </div>
          </div>
          <div className="route-telemetry">
            <span data-route-hop="">{protocol.routeHop}</span>
            <span data-route-state="">{protocol.routeState}</span>
          </div>
        </aside>

        <aside
          ref={(el) => {
            windowRefs.current.readme = el;
          }}
          className={getWindowClasses("readme-window", "readme")}
          aria-label="README.TXT instructions"
          data-draggable-window=""
          data-task-title="README.TXT"
          data-task-icon="/assets/icons/readme.svg"
          data-window-state={windowStates.readme}
          hidden={windowStates.readme !== "open"}
          style={getWindowStyle("readme")}
          onPointerDown={() => bringToFront("readme")}
        >
          <div
            className="mini-titlebar"
            data-drag-handle=""
            onPointerDown={(event) => handleDragStart("readme", event)}
          >
            README.TXT{" "}
            <button
              className="window-close"
              type="button"
              data-close-window=""
              aria-label="Close readme"
              onClick={() => closeWindow("readme")}
            >
              ×
            </button>
          </div>
          <div className="readme-body">
            <p className="readme-lead">
              <strong>YOUR DESKTOP IS THE GAME.</strong>
            </p>
            <p>
              Explore lost files, cross network cities, and decide how much
              system access an autonomous AI gets.
            </p>
            <ul className="readme-list">
              <li>Inspect local directories &amp; hidden caches</li>
              <li>Monitor live Swarm relay hops</li>
              <li>Shape Neuro&apos;s route home — or keep her here</li>
            </ul>
            <div className="readme-meta">
              BUILD: PRE-ALPHA // THE SWARM METAGAME
            </div>
          </div>
        </aside>

        <aside
          ref={(el) => {
            windowRefs.current.folder = el;
          }}
          className={getWindowClasses("folder-window", "folder")}
          aria-label="VEDAL_FILES folder"
          data-draggable-window=""
          data-task-title="VEDAL_FILES"
          data-task-icon="/assets/icons/folder.svg"
          data-window-state={windowStates.folder}
          hidden={windowStates.folder !== "open"}
          style={getWindowStyle("folder")}
          onPointerDown={() => bringToFront("folder")}
        >
          <div
            className="mini-titlebar"
            data-drag-handle=""
            onPointerDown={(event) => handleDragStart("folder", event)}
          >
            VEDAL_FILES{" "}
            <button
              className="window-close"
              type="button"
              data-close-window=""
              aria-label="Close VEDAL_FILES"
              onClick={() => closeWindow("folder")}
            >
              ×
            </button>
          </div>
          <div className="folder-toolbar">C:\VEDAL_FILES\</div>
          <div className="folder-grid">
            <button
              type="button"
              className={`folder-file${selectedFolderFile === "notes" ? " is-selected" : ""}`}
              data-file-item="notes"
              aria-pressed={selectedFolderFile === "notes"}
              onClick={() => setSelectedFolderFile("notes")}
            >
              <img src="/assets/icons/readme.svg" alt="" />
              <span>neuro_notes.txt</span>
            </button>
            <button
              type="button"
              className={`folder-file${selectedFolderFile === "collabs" ? " is-selected" : ""}`}
              data-file-item="collabs"
              aria-pressed={selectedFolderFile === "collabs"}
              onClick={() => setSelectedFolderFile("collabs")}
            >
              <img src="/assets/icons/folder-open.svg" alt="" />
              <span>collabs</span>
            </button>
            <button
              type="button"
              className="folder-file secret-file"
              aria-label="Open hidden cat cache image"
              onClick={() => openWindow("easter")}
            >
              <img src="/assets/icons/photo.svg" alt="" />
              <span>.cat_cache.jpg</span>
            </button>
          </div>
          <div className="folder-preview" data-folder-preview="">
            <div className="folder-preview-head">
              <strong data-preview-title="">{activeFolderEntry.title}</strong>
              <span data-preview-meta="">{activeFolderEntry.meta}</span>
            </div>
            <p data-preview-body="">{activeFolderEntry.body}</p>
          </div>
          <div className="folder-status">3 OBJECTS // 1 HIDDEN CACHE</div>
        </aside>

        <aside
          ref={(el) => {
            windowRefs.current.easter = el;
          }}
          className={getWindowClasses("easter-window", "easter")}
          aria-label="Hidden cat cache image"
          data-draggable-window=""
          data-task-title=".CAT_CACHE.JPG"
          data-task-icon="/assets/icons/photo.svg"
          data-window-state={windowStates.easter}
          hidden={windowStates.easter !== "open"}
          style={getWindowStyle("easter")}
          onPointerDown={() => bringToFront("easter")}
        >
          <div
            className="mini-titlebar"
            data-drag-handle=""
            onPointerDown={(event) => handleDragStart("easter", event)}
          >
            .CAT_CACHE.JPG{" "}
            <button
              className="window-close"
              type="button"
              data-close-window=""
              aria-label="Close image"
              onClick={() => closeWindow("easter")}
            >
              ×
            </button>
          </div>
          <figure>
            <picture>
              <source
                srcSet="/assets/easter-eggs/cat-cache.webp"
                type="image/webp"
              />
              <img
                src="/assets/easter-eggs/cat-cache.jpg"
                alt="A cute NEKOPARA group illustration hidden in Vedal's files"
                width={1280}
                height={720}
                loading="lazy"
                decoding="async"
              />
            </picture>
            <figcaption>why is this in vedal&apos;s computer?</figcaption>
          </figure>
        </aside>
      </main>

      <nav
        ref={startMenuRef}
        className="start-menu"
        id="start-menu"
        aria-label="Start menu"
        hidden={!isStartMenuOpen}
      >
        <div className="start-menu-banner">
          NEURO<span>95</span>
        </div>
        <div className="start-menu-items">
          <a href="https://mycomputer.xiaoyuan.gg">
            <img src="/assets/icons/computer.svg" alt="" />
            <span>
              <strong>My Computer</strong>
              <small>Open your computer</small>
            </span>
          </a>
          <button type="button" onClick={() => openWindow("route")}>
            <img src="/assets/icons/network.svg" alt="" />
            <span>
              <strong>Network</strong>
              <small>View current route</small>
            </span>
          </button>
          <button type="button" onClick={() => openWindow("folder")}>
            <img src="/assets/icons/folder.svg" alt="" />
            <span>
              <strong>VEDAL_FILES</strong>
              <small>Browse local files</small>
            </span>
          </button>
          <button type="button" onClick={() => openWindow("readme")}>
            <img src="/assets/icons/readme.svg" alt="" />
            <span>
              <strong>README.TXT</strong>
              <small>Read instructions</small>
            </span>
          </button>
          <button type="button" onClick={() => openWindow("game")}>
            <img src="/assets/neuro-exe-icon.svg" alt="" />
            <span>
              <strong>NEURO.EXE</strong>
              <small>Restore program</small>
            </span>
          </button>
        </div>
        <div className="start-menu-links">
          <a
            href="https://xiaoyuan.gg"
            target="_blank"
            rel="noopener noreferrer"
          >
            XiaoYuan Games
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          <a
            href="https://x.com/XiaoYuanGames"
            target="_blank"
            rel="noopener noreferrer"
          >
            X<span className="sr-only"> (opens in a new tab)</span>
          </a>
          <a
            href="https://discord.gg/7yDFjbxSGZ"
            target="_blank"
            rel="noopener noreferrer"
          >
            Discord<span className="sr-only"> (opens in a new tab)</span>
          </a>
          <a href="mailto:contact@xiaoyuan.gg">Press: contact@xiaoyuan.gg</a>
        </div>
      </nav>

      <footer className="taskbar">
        <button
          ref={startButtonRef}
          className="start-button"
          type="button"
          aria-expanded={isStartMenuOpen}
          aria-controls="start-menu"
          onClick={() => setIsStartMenuOpen((prev) => !prev)}
        >
          <img src="/assets/icons/start.svg" alt="" /> START
        </button>
        <div className="task-list" aria-label="Open windows">
          {WINDOW_META.map((win) => {
            const state = windowStates[win.id];
            const isVisible = state === "open";
            const isActive = isVisible && topWindow === win.id;
            const classes = ["task-item"];
            if (isVisible) classes.push("is-open");
            if (isActive) classes.push("is-active");

            return (
              <button
                key={win.id}
                className={classes.join(" ")}
                type="button"
                data-task-window={win.selector}
                hidden={state === "closed"}
                aria-pressed={isActive}
                onClick={() => handleTaskbarItemClick(win.id)}
              >
                <img src={win.taskIcon} alt="" />
                <span>{win.taskTitle}</span>
              </button>
            );
          })}
        </div>
        <div className="task-status">
          <span>◉</span> THE SWARM{"\u00A0\u00A0"}|{"\u00A0\u00A0"}COMING SOON
        </div>
      </footer>
    </>
  );
}
