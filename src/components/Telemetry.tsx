import type { ChoiceProtocol } from "@/lore";
import { Icon } from "./Icon";

export function Meter({ protocol }: { protocol: ChoiceProtocol }) {
  const value = parseInt(protocol.progress, 10);
  return (
    <span className="meter">
      <span className="track" role="progressbar" aria-label={protocol.processName}
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
        <span style={{ transform: `scaleX(${value / 100})` }} />
      </span>
      <b>{protocol.processPct}</b>
    </span>
  );
}

export function Telemetry({ protocol }: { protocol: ChoiceProtocol }) {
  const [hops, route] = protocol.routeHop.split(" // ");
  const nodes = [
    ["computer", "Vedal PC", protocol.routeVedal],
    ["globe", "Swarm Network", protocol.routeNet],
    ["computer", "Local PC", protocol.routeLocal],
  ] as const;
  return (
    <div className="telemetry">
      <h2><Icon name="route" />Network topology</h2>
      <div className="topology" data-outbound={protocol.uplinkActive}>
        {nodes.map(([icon, label, state], index) => (
          <div className="node" key={label}>
            {index > 0 && (
              <svg viewBox="0 0 100 12" preserveAspectRatio="none" className="link" aria-hidden="true">
                <path d="M0 6H100" stroke="currentColor" strokeDasharray="3 4" />
                <path className="packet" d="M0 6h12" stroke="currentColor" strokeWidth="2" />
              </svg>
            )}
            <span><Icon name={icon} size={20} /></span>
            <strong>{label}</strong>
            <small key={state}>{state}</small>
          </div>
        ))}
      </div>
      <dl className="statistics">
        <div><dt>{hops}</dt><dd>{route}</dd></div>
        <div><dt>Packet stream</dt><dd>{protocol.routeState.replace("PACKET STREAM: ", "")}</dd></div>
      </dl>
      <h2><Icon name="pulse" />Process monitor</h2>
      <div className="process">
        <div><strong>{protocol.processName}</strong><Meter protocol={protocol} /></div>
        <small>{protocol.processSub}</small>
      </div>
    </div>
  );
}
