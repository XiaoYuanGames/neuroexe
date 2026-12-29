import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { Icon, Mark } from "./Icon";

import { type App, titles, type Visibility } from "./windows";
type Point = { x: number; y: number };

export function Window({ id, state, active, order, modal, focus, hide, children }: {
  id: App;
  state: Visibility;
  active: boolean;
  order: number;
  modal: boolean;
  focus: () => void;
  hide: (state: "closed" | "minimized") => void;
  children: ReactNode;
}) {
  const [maximized, setMaximized] = useState(false);
  const frame = useRef<HTMLElement>(null);
  const drag = useRef<{ start: Point; min: Point; max: Point } | null>(null);
  const title = titles[id];

  useEffect(() => {
    function recenter() {
      frame.current?.style.removeProperty("translate");
    }
    window.addEventListener("resize", recenter);
    return () => window.removeEventListener("resize", recenter);
  }, []);

  function toggleSize() {
    frame.current?.style.removeProperty("translate");
    setMaximized(!maximized);
  }

  function startDrag(event: PointerEvent<HTMLElement>) {
    const node = frame.current;
    if (!node || maximized || event.button !== 0 || (event.target as Element).closest("button")
      || matchMedia("(max-width: 960px)").matches) return;
    const bounds = node.parentElement!.getBoundingClientRect();
    const rect = node.getBoundingClientRect();
    const [x, y] = node.style.translate.split(" ").map(parseFloat);
    const offsetX = x || 0;
    const offsetY = y || 0;
    drag.current = {
      start: { x: event.clientX - offsetX, y: event.clientY - offsetY },
      min: { x: bounds.left - rect.left + offsetX, y: bounds.top - rect.top + offsetY },
      max: { x: bounds.right - rect.right + offsetX, y: bounds.bottom - rect.bottom + offsetY },
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function move(event: PointerEvent<HTMLElement>) {
    if (!drag.current || !frame.current) return;
    const { start, min, max } = drag.current;
    const x = Math.min(max.x, Math.max(min.x, event.clientX - start.x));
    const y = Math.min(max.y, Math.max(min.y, event.clientY - start.y));
    frame.current.style.translate = `${x}px ${y}px`;
  }

  return (
    <section ref={frame} tabIndex={-1} id={id} aria-label={title}
      role={modal ? "dialog" : "region"} aria-modal={modal || undefined}
      className={`window ${id}-window`} style={{ zIndex: order }}
      data-window-state={state} data-maximized={maximized} data-active={active}
      inert={state !== "open" || (modal && !active)} onPointerDown={focus} onFocus={focus}>
      <div className="frame">
        <header className="titlebar" onPointerDown={startDrag} onPointerMove={move}
          onLostPointerCapture={() => { drag.current = null; }}
          onDoubleClick={(event) => {
            if (!(event.target as Element).closest("button")) toggleSize();
          }}>
          {id === "game" ? <Mark /> : <Icon name={id} />}
          <strong>{title}</strong>
          {id === "game" && <small title="Unverified process">PID 0727</small>}
          <div className="controls">
            <button aria-label={`Minimize ${title}`} onClick={() => hide("minimized")}><Icon name="minimize" /></button>
            <button aria-label={`${maximized ? "Restore" : "Maximize"} ${title}`} onClick={toggleSize}>
              <Icon name={maximized ? "restore" : "maximize"} size={16} />
            </button>
            <button aria-label={`Close ${title}`} onClick={() => {
              setMaximized(false);
              frame.current?.style.removeProperty("translate");
              hide("closed");
            }}><Icon name="close" /></button>
          </div>
        </header>
        <div className="contents">{children}</div>
      </div>
    </section>
  );
}
