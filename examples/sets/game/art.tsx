/** The pictures of app.tsx, drawn here so that no file with one comes along. A game has its own. */
const INKS = ["#ffb14a", "#6fd08c", "#63b3f4", "#f2788f", "#b493f5", "#4fd1c5"];
const BODIES = [
  "M9 60V30a20 20 0 0 1 40 0v30z",
  "M10 60V16h38v44z",
  "M29 9 52 60H6z",
  "M29 10a25 25 0 1 1 0 50 25 25 0 0 1 0-50z",
  "M17 12h24l11 22-8 26H14L6 34z",
  "M8 60V12l11 11h20l11-11v48z",
];

/** One of 36: six shapes in six colours. */
export const face = (i: number) =>
  (
    <svg viewBox="0 0 58 68" aria-hidden="true">
      <path d={BODIES[i % 6]} fill={INKS[(i + 2 + Math.floor(i / 6)) % 6]} />
      <g fill="#141c2e">
        <circle cx="22" cy="38" r="3.5" />
        <circle cx="36" cy="38" r="3.5" />
        <path d={i % 4 < 2 ? "M23 47h12v3H23z" : "M22 46h14a7 7 0 0 1-14 0z"} />
      </g>
    </svg>
  ) as Node;

const PLANS = [
  "M20 30h60v34H20zM20 88h60v36H20zM121 30h60v34h-60zM121 88h60v36h-60z",
  "M20 24h161v32H20zM20 98h161v32H20zM90 66h21v22H90z",
  "M20 24h34v26H20zM74 24h34v26H74zM128 24h34v26h-34zM38 64h34v26H38zM92 64h34v26H92zM146 64h34v26h-34zM20 104h34v26H20zM74 104h34v26H74zM128 104h34v26h-34z",
  "M20 24h56v46H20zM125 24h56v46h-56zM72 90h56v42H72zM76 42h49v8H76zM48 70h8v42h16v8H48zM145 70h8v50h-25v-8h17z",
  "M16 20h169v12H16zM16 122h169v12H16zM16 32h12v34H16zM173 32h12v34h-12zM16 88h12v34H16zM173 88h12v34h-12z",
];

/** One of 5: a map from above. */
export const plan = (i: number) =>
  (
    <svg viewBox="0 0 201 154" aria-hidden="true">
      <path d="M0 0h201v154H0z" fill={["#24506b", "#4a4f63", "#7a5636", "#5b4a72", "#2f6146"][i]} />
      <path d={PLANS[i]} fill="#fff" fill-opacity=".32" />
      <g fill="#ffd23f">
        <circle cx="50" cy="77" r="6" />
        <circle cx="151" cy="77" r="6" />
      </g>
    </svg>
  ) as Node;

const file = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
/** Where the game would be drawn. */
export const play = file(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720"><path fill="#35506e" d="M0 0h1280v720H0z"/><path fill="#4a6a8a" d="M0 300 210 130l190 170 220-210 260 210 180-140 220 140v420H0z"/><path fill="#3f7a5c" d="M0 430h1280v290H0z"/><path fill="#c9a26b" d="M560 430h160l240 290H320z"/><path fill="#8a4b3c" d="M90 300h220v210H90zM990 280h210v230H990z"/><path fill="#1f2b3f" d="M170 400h60v110h-60zM1060 390h60v120h-60z"/></svg>`,
);
/** What lies under the menus: soft already, so that nothing is blurred while the game runs. */
export const ground = file(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" preserveAspectRatio="none"><defs><radialGradient id="a"><stop stop-color="#3f7a8c"/><stop offset="1" stop-color="#3f7a8c" stop-opacity="0"/></radialGradient><radialGradient id="b"><stop stop-color="#7a4b6c"/><stop offset="1" stop-color="#7a4b6c" stop-opacity="0"/></radialGradient></defs><path fill="#26344f" d="M0 0h320v180H0z"/><ellipse cx="70" cy="50" rx="150" ry="100" fill="url(#a)"/><ellipse cx="260" cy="140" rx="150" ry="100" fill="url(#b)"/></svg>`,
);
