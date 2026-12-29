import { useEffect, useState } from "react";
import { CHOICE_PROTOCOLS, DIALOGUE_LINES, type ChoiceKey } from "@/lore";
import { useParallax } from "./useParallax";
import { Icon } from "./Icon";
import { Meter, Telemetry } from "./Telemetry";

export interface Speech {
  line: string;
  cursor: number;
}

function Dialogue({ speech, advance }: { speech: Speech; advance: () => void }) {
  const [display, setDisplay] = useState(speech.line);
  const [finished, setFinished] = useState(speech);
  const typing = finished !== speech;
  useEffect(() => {
    if (!typing) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number;
    let cursor = 0;
    function type() {
      cursor++;
      if (motion.matches || cursor >= speech.line.length) {
        setFinished(speech);
        return;
      }
      setDisplay(speech.line.slice(0, cursor));
      timer = window.setTimeout(type, ".?!,".includes(speech.line[cursor - 1]) ? 52 : 18);
    }
    type();
    return () => clearTimeout(timer);
  }, [speech, typing]);

  return (
    <button className="dialogue" onClick={() => typing ? setFinished(speech) : advance()}
      aria-label={`Neuro-sama: ${speech.line} ${typing ? "Finish typing" : "Next line"}`}>
      <span className="dialogue-head">
        <span><Icon name="wave" /> Neuro-sama</span>
        <small>{typing ? "Skip" : "Next"}<Icon name="advance" size={16} /></small>
      </span>
      <span className="line" aria-hidden="true">{typing ? display : speech.line}<i /></span>
      <span className="sr-only" aria-live="polite">{speech.line}</span>
    </button>
  );
}

function Hero({ choice, speech, advance }: {
  choice: ChoiceKey;
  speech: Speech;
  advance: () => void;
}) {
  const [flipped, setFlipped] = useState(false);
  const { card, art } = useParallax(!flipped);
  return (
    <div className="hero" ref={card}>
      <div className="rotor" data-flipped={flipped}>
        <div className="face front" inert={flipped}>
          <div className="radar" aria-hidden="true">
            <svg viewBox="0 0 500 500" fill="none" stroke="currentColor">
              <circle cx="250" cy="250" r="232" />
              <circle cx="250" cy="250" r="222" strokeDasharray="1 9" strokeWidth="6" />
              <circle cx="250" cy="250" r="187" />
              <path d="M250 0v40m0 420v40M0 250h40m420 0h40M70 70l25 25m310 310 25 25m0-360-25 25M95 405l-25 25" />
              <path d="M18 250A232 232 0 0 1 58 120M330 32A232 232 0 0 1 454 140" strokeWidth="2" />
              <g fill="currentColor"><circle cx="67" cy="107" r="4"/><circle cx="469" cy="327" r="4"/></g>
            </svg>
          </div>
          <img className="portrait" ref={art} src="/assets/neuro-swarm-hero.svg"
            alt="Neuro-sama and two Swarm drones" width={520} height={560}
            draggable={false} fetchPriority="high" />
          <Dialogue speech={speech} advance={advance} />
        </div>
        <div id="card-telemetry" className="face back" inert={!flipped} tabIndex={flipped ? 0 : -1}
          role="region" aria-label="Network telemetry">
          <Telemetry protocol={CHOICE_PROTOCOLS[choice]} />
        </div>
      </div>
      <button className="flip" onClick={() => setFlipped(!flipped)} aria-controls="card-telemetry" aria-pressed={flipped}
        title={flipped ? "Front view" : "Inspect telemetry"}
        aria-label="Inspect telemetry">
        <Icon name={flipped ? "flip" : "pulse"} size={20} />
      </button>
    </div>
  );
}

export function Game({ choice, speech, speak, select }: {
  choice: ChoiceKey;
  speech: Speech;
  speak: (speech: Speech) => void;
  select: (choice: ChoiceKey) => void;
}) {
  const protocol = CHOICE_PROTOCOLS[choice];
  function advance() {
    const pool = choice === "none" ? DIALOGUE_LINES : [...protocol.lines, ...DIALOGUE_LINES.slice(1)];
    const cursor = (speech.cursor + 1) % pool.length;
    speak({ cursor, line: pool[cursor] });
  }
  return (
    <>
      <div className="game-body">
        <div className="story">
          <div className="alert" key={choice}>
            <Icon name={choice === "none" ? "alert" : "pulse"} size={16} />
            {protocol.alertText}
          </div>
          <h1>She&apos;s inside<br />your <span>computer.</span></h1>
          <div className="synopsis">
            <p>Vedal&apos;s PC crashed. Neuro vanished into the network. Then you downloaded a file that should not exist.</p>
            <p>She wants to stay. She also wants to go home. Your machine is the only way back.</p>
          </div>
        </div>
        <Hero choice={choice} speech={speech} advance={advance} />
        <div className="decision">
          <div className="decision-head">
            <span>{choice === "none" ? "Select protocol" : protocol.pill}</span>
            {choice === "none" ? <small><i className="led" />Awaiting input</small> :
              <button onClick={() => select("none")}><Icon name="reset" size={16} /> Reset</button>}
          </div>
          <div className="choices">
            {(["stay", "home"] as const).map((id) => (
              <button key={id} data-choice-btn={id} aria-pressed={choice === id}
                className={choice === id || (choice === "none" && id === "stay") ? "primary" : ""}
                onClick={() => select(id)}>
                <strong>
                  <Icon name={choice === id ? "check" : id} size={20} />
                  {id === "stay" ? "Let her stay" : "Send her home"}
                </strong>
                <small>{id === "stay" ? "Grant local residency" : "Trace route to Vedal-PC"}</small>
              </button>
            ))}
          </div>
          <p className="feedback" role="status"><span key={choice}>{protocol.feedback}</span></p>
        </div>
      </div>
      <div className="statusbar">
        <span><i className="led" />{protocol.statusRun}</span>
        <span><Icon name="shield" size={16} />{protocol.statusAccess}</span>
        <span><Icon name="computer" size={16} />{protocol.statusUser}</span>
        <span className="progress">{protocol.processName}<Meter protocol={protocol} /></span>
      </div>
    </>
  );
}
