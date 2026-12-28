const paths = {
  game: "M3 17V3l14 14V3M8 17v-4m4-6V3",
  computer: "M7 17h6m-3-3v3M3 3.5h14a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5H3A1.5 1.5 0 0 1 1.5 12V5A1.5 1.5 0 0 1 3 3.5Z",
  route: "M7.5 2h5v4.5h-5zM2 13.5h5V18H2zm11 0h5V18h-5zM10 6.5V10m-5.5 3.5V10h11v3.5",
  folder: "M2 15V4.5A1.5 1.5 0 0 1 3.5 3H8l2 2h6.5A1.5 1.5 0 0 1 18 6.5V15a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 2 15Zm0-7h16",
  readme: "M5 2h6l5 5v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Zm6 0v5h5m-9 3h6m-6 3.5h4.5",
  easter: "M4 3h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm-2 11 4-4 4 4 4-5 4 5M7 6.5a.7.7 0 1 0 0 1.4.7.7 0 0 0 0-1.4Z",
  start: "M3 3h5v5H3zm9 0h5v5h-5zm-9 9h5v5H3zm9 0h5v5h-5z",
  minimize: "M4 10h12",
  maximize: "M4 4h12v12H4z",
  restore: "M3 7h10v10H3zm4-3.5h9.5V13",
  close: "M4.5 4.5l11 11m0-11-11 11",
  stay: "M10 17S2 12.4 2 7.4C2 3 7.6 1.6 10 5.7 12.4 1.6 18 3 18 7.4 18 12.4 10 17 10 17Z",
  home: "M2 9.5 10 3l8 6.5M4 8v9h4v-5h4v5h4V8",
  reset: "M3 4v5h5M3 9a7 7 0 1 1 1.2 5",
  arrow: "M4 10h12m-5-5 5 5-5 5",
  external: "M5 15 15 5M6 5h9v9",
  advance: "m4 5 5 5-5 5m7-10 5 5-5 5",
  wave: "M2 9v2m4-6v10m4-13v16m4-12v8m4-6v4",
  pulse: "M1.5 10H6l2-7 4 14 2-7h4.5",
  shield: "M10 2c2.5 2 4.5 2.5 7 3v4q0 6-7 9-7-3-7-9V5c2.5-.5 4.5-1 7-3Zm-3 8 2 2 4-4",
  wifi: "M1.5 7a13 13 0 0 1 17 0M4.5 10a8.5 8.5 0 0 1 11 0m-8 3a4 4 0 0 1 5 0m-2.5 3h.01",
  globe: "M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM2 10h16m-5 0c0 4-1.5 8-3 8s-3-4-3-8 1.5-8 3-8 3 4 3 8Z",
  alert: "M8.6 3.5a1.6 1.6 0 0 1 2.8 0l6.8 12A1.5 1.5 0 0 1 17 17H3a1.5 1.5 0 0 1-1.3-2.2ZM10 7.5v3.6m0 2.7v.1",
  flip: "M8 5c-4 .5-6.5 2.5-6.5 5 0 2 2 4 5 4.5M12 15c4-.5 6.5-2.5 6.5-5 0-2-2-4-5-4.5M5 2l3 3-3 3m10 4-3 3 3 3",
  check: "m3 10 4.5 4.5L17 5",
};

export function Icon({ name, size = 18 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none"
      stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function Mark() {
  return <Icon name="game" size={24} />;
}
