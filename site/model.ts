/** What the build writes in data.json and the site reads. */
export interface Member {
  type: string;
  optional?: true;
  /** What it is when left out. */ first?: string;
  doc?: string;
}
export interface Export {
  kind: "component" | "function" | "type" | "value";
  /** In src/, without its ending: "components/button" */
  file: string;
  /** Where it is imported from, when that is not "dicranum". */
  from?: string;
  doc?: string;
  /** A function's or a value's type, a type's own text. For one with members only its name. */
  sig: string;
  members?: Record<string, Member>;
  /** It takes the attributes of its HTML element too. */
  html?: true;
}
export type Api = Record<string, Export>;

export interface Line {
  what: "added" | "removed" | "changed";
  name: string;
  was?: string;
  now?: string;
  /** Code written for the version before may have to change. */ care?: true;
}
export interface ApiChange {
  name: string;
  what: Line["what"];
  kind: Export["kind"];
  file: string;
  care?: true;
  lines: Line[];
  /** CHANGES.md says its name. */ told: boolean;
}
export interface SizeChange {
  name: string;
  was: number | null;
  now: number | null;
}

/** One version next to the one before it. */
export interface Change {
  /** "0.1.0", or "next" for what is not released. */
  version: string;
  from: string;
  day: string;
  /** Its part of CHANGES.md. */
  notes: string;
  /** What it asks to look at, as CHANGES.md has it in Chinese: a tick is kept under it in both languages. */
  asks: string[];
  /** Its number is written down, but no tag has it yet. */
  pending?: true;
  /** The themes both versions have. */
  looks: string[];
  api: ApiChange[];
  vars: Line[];
  sizes: SizeChange[];
  /** States of the gallery that the version before does not have: "table/no rows" */
  states: string[];
  pulls: { number: number; title: string }[];
}
/** A state's own code, and the helpers of examples/gallery/parts.tsx it uses. */
export interface Code {
  code: string;
  uses: string;
}
/** Those that have dicranum's parts as components of their own, and how a sample's file ends there. */
export const FRAMEWORKS = [
  { id: "react", label: "React", end: "tsx" },
  { id: "preact", label: "Preact", end: "tsx" },
  { id: "vue", label: "Vue", end: "vue" },
  { id: "svelte", label: "Svelte", end: "svelte" },
] as const;
export type FrameworkId = (typeof FRAMEWORKS)[number]["id"];
export interface SiteData {
  version: string;
  day: string;
  repo: string;
  api: Api;
  /** By part, then by the state's name. */
  code: Record<string, Record<string, Code>>;
  /** The comment at the top of each file under src/. */
  heads: Record<string, string>;
  /** By shape: the variables of its own. */
  vars: Record<string, string[]>;
  /** size.json: bytes of each part bundled alone, gzipped. */
  sizes: Record<string, number>;
  docs: { rules: string; themes: string; frameworks: string; kits: string };
  /** By part, then by framework: how it is written there. */
  uses: Record<string, Record<FrameworkId, string>>;
  /** The files of examples/blocks, by name without the ending. */
  blocks: Record<string, string>;
  /** The files of each folder in examples/sets that are there to be copied, by name without the ending. */
  sets: Record<string, Record<string, string>>;
  /** The newest first. */
  changes: Change[];
  /** The versions with a frame to look at: v/<version>/index.html */
  frames: string[];
}
