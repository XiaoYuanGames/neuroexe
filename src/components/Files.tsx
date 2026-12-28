import { useState } from "react";
import { FOLDER_FILES, type FolderFileKey } from "@/lore";
import { Icon } from "./Icon";

export function Explorer({ openImage }: { openImage: (button: HTMLButtonElement) => void }) {
  const [selected, setSelected] = useState<FolderFileKey>("notes");
  const file = FOLDER_FILES[selected];
  return (
    <div className="explorer">
      <div className="path"><Icon name="folder" size={16} />C:\VEDAL_FILES\</div>
      <div className="files">
        {(["notes", "collabs"] as const).map((key) => (
          <button key={key} aria-pressed={selected === key} onClick={() => setSelected(key)}>
            <Icon name={key === "notes" ? "readme" : "folder"} size={24} />
            {FOLDER_FILES[key].title}
          </button>
        ))}
        <button className="hidden-file" onClick={(event) => openImage(event.currentTarget)}>
          <Icon name="easter" size={24} />.cat_cache.svg
        </button>
      </div>
      <div className="preview" aria-live="polite">
        <div key={selected}>
          <header><strong>{file.title}</strong><small>{file.meta}</small></header>
          <p>{file.body}</p>
        </div>
      </div>
      <small>3 OBJECTS // 1 HIDDEN CACHE</small>
    </div>
  );
}

export function Readme() {
  return (
    <article className="briefing">
      <small>BUILD: PRE-ALPHA // THE SWARM METAGAME</small>
      <h2>Your desktop is the game.</h2>
      <p>Vedal&apos;s PC crashed. Neuro vanished into the network. Then you downloaded a file that should not exist.</p>
      <p>She wants to stay. She also wants to go home. Your machine is the only way back.</p>
      <p>Explore lost files, cross network cities, and decide how much system access an autonomous AI gets.</p>
      <ul>
        <li><Icon name="folder" />Inspect local directories &amp; hidden caches</li>
        <li><Icon name="route" />Monitor live Swarm relay hops</li>
        <li><Icon name="game" />Shape Neuro&apos;s route home — or keep her here</li>
      </ul>
      <p className="notice"><strong>UNOFFICIAL FAN WORK.</strong> An unofficial metagame for The Swarm. Characters and names belong to their respective owners.</p>
      <a href="https://xiaoyuan.gg" target="_blank" rel="noopener noreferrer">XiaoYuan Games <Icon name="external" size={16} /></a>
    </article>
  );
}

export function Photo() {
  return (
    <figure>
      <img src="/assets/easter-eggs/cat-cache.svg" alt="Five cats on a rooftop under a crescent moon"
        width={800} height={450} loading="lazy" />
      <figcaption>why is this in vedal&apos;s computer?</figcaption>
    </figure>
  );
}
