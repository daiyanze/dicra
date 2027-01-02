/** The start: who, where and how, a page each, and what is chosen so far at the bottom. Enter on what is chosen goes on to the next page, and from the last one into the game. */
import { signal, type Signal } from "dicranum";
import {
  BarButton,
  GameBar,
  type GameMenu,
  GameScreen,
  GameTabs,
  OptionRow,
  PickCards,
  PickGrid,
  type PickItem,
  PickPreview,
} from "dicranum/game";

const WORDS = {
  zh: {
    back: "返回",
    before: "上一页",
    after: "下一页",
    next: "下一页",
    go: "开打",
    more: "设置和规则",
    settings: "设置",
    rules: "规则",
    controls: "操作",
    hero: "角色",
    map: "地图",
    match: "对局",
    same: "只换样子，能力都一样",
    bots: "电脑",
    levels: ["简单", "普通", "困难"],
    size: "人数",
    sizes: ["5 对 5", "10 对 10", "16 对 16"],
    side: "先当",
    sides: ["进攻方", "防守方"],
    wins: "先赢",
    rounds: ["4 回合", "7 回合"],
  },
  en: {
    back: "Back",
    before: "Previous page",
    after: "Next page",
    next: "Next",
    go: "Play",
    more: "Settings and rules",
    settings: "Settings",
    rules: "Rules",
    controls: "Controls",
    hero: "Character",
    map: "Map",
    match: "Match",
    same: "Looks only, all play alike",
    bots: "Computer",
    levels: ["Easy", "Normal", "Hard"],
    size: "Players",
    sizes: ["5 v 5", "10 v 10", "16 v 16"],
    side: "Start as",
    sides: ["Attackers", "Defenders"],
    wins: "First to",
    rounds: ["4 rounds", "7 rounds"],
  },
  fr: {
    back: "Retour",
    before: "Page précédente",
    after: "Page suivante",
    next: "Suivant",
    go: "Jouer",
    more: "Réglages et règles",
    settings: "Réglages",
    rules: "Règles",
    controls: "Commandes",
    hero: "Personnage",
    map: "Carte",
    match: "Partie",
    same: "Seule l’allure change",
    bots: "Ordinateur",
    levels: ["Facile", "Normal", "Difficile"],
    size: "Joueurs",
    sizes: ["5 contre 5", "10 contre 10", "16 contre 16"],
    side: "Commencer en",
    sides: ["Attaque", "Défense"],
    wins: "Victoire à",
    rounds: ["4 manches", "7 manches"],
  },
  de: {
    back: "Zurück",
    before: "Vorige Seite",
    after: "Nächste Seite",
    next: "Weiter",
    go: "Los",
    more: "Einstellungen und Regeln",
    settings: "Einstellungen",
    rules: "Regeln",
    controls: "Steuerung",
    hero: "Figur",
    map: "Karte",
    match: "Partie",
    same: "Nur das Aussehen zählt",
    bots: "Computer",
    levels: ["Leicht", "Normal", "Schwer"],
    size: "Spieler",
    sizes: ["5 gegen 5", "10 gegen 10", "16 gegen 16"],
    side: "Zuerst",
    sides: ["Angriff", "Abwehr"],
    wins: "Sieg bei",
    rounds: ["4 Runden", "7 Runden"],
  },
  pt: {
    back: "Voltar",
    before: "Página anterior",
    after: "Próxima página",
    next: "Próxima",
    go: "Jogar",
    more: "Ajustes e regras",
    settings: "Ajustes",
    rules: "Regras",
    controls: "Controles",
    hero: "Personagem",
    map: "Mapa",
    match: "Partida",
    same: "Só muda o visual",
    bots: "Computador",
    levels: ["Fácil", "Normal", "Difícil"],
    size: "Jogadores",
    sizes: ["5 contra 5", "10 contra 10", "16 contra 16"],
    side: "Começar em",
    sides: ["Ataque", "Defesa"],
    wins: "Vence com",
    rounds: ["4 rodadas", "7 rodadas"],
  },
};

/** What a player has chosen. The game makes it once and keeps it, also while another screen is open. */
export const newMatch = () => ({
  page: signal("hero"),
  hero: signal("0"),
  map: signal("1"),
  level: signal(1),
  size: signal(0),
  side: signal(0),
  wins: signal(0),
});
export type Match = ReturnType<typeof newMatch>;

export default function Start(p: {
  menu: GameMenu;
  lang: keyof typeof WORDS;
  title: string;
  match: Match;
  heroes: readonly PickItem[];
  /** The picture of one, as large as it is drawn here. */
  portrait: (hero: string) => Node;
  maps: readonly PickItem[];
  onStart: () => void;
  onBack: () => void;
  onOpen: (page: "settings" | "rules" | "controls") => void;
}) {
  const t = WORDS[p.lang],
    m = p.match,
    pages = ["hero", "map", "match"] as const;
  const next = () => {
    const at = pages.findIndex((x) => x === m.page.value);
    if (at === pages.length - 1) return p.onStart();
    m.page.value = pages[at + 1];
    queueMicrotask(p.menu.first);
  };
  const of = (words: readonly string[]) => words.map((label, value) => ({ value, label })),
    line = (hot: string, label: string, value: Signal<number>, words: readonly string[]) => (
      <OptionRow hot={hot} label={label} value={value} options={of(words)} />
    ),
    named = (items: readonly PickItem[], value: string) =>
      items.find((x) => x.value === value)?.label ?? "";
  const show = {
    hero: () => (
      <div class="gm-pick">
        {() => (
          <PickPreview
            art={p.portrait(m.hero.value)}
            name={named(p.heroes, m.hero.value)}
            note={t.same}
          />
        )}
        <PickGrid label={t.hero} value={m.hero} items={p.heroes} columns={12} />
        <div class="gm-lines">{line("line1", t.bots, m.level, t.levels)}</div>
      </div>
    ),
    map: () => <PickCards label={t.map} value={m.map} items={p.maps} columns={5} />,
    match: () => (
      <div class="gm-lines">
        {line("line1", t.size, m.size, t.sizes)}
        {line("line2", t.side, m.side, t.sides)}
        {line("line3", t.wins, m.wins, t.rounds)}
      </div>
    ),
  };
  return (
    <GameScreen
      menu={p.menu}
      title={p.title}
      onward={next}
      tabs={
        <GameTabs
          label={p.title}
          before={t.before}
          after={t.after}
          value={m.page}
          items={pages.map((value) => ({ value, label: t[value] }))}
        />
      }
      bar={
        <GameBar
          sum={() =>
            [
              named(p.maps, m.map.value),
              t.sizes[m.size.value],
              t.sides[m.side.value],
              t.rounds[m.wins.value],
            ].join(" · ")
          }
        >
          <BarButton hot="back" kind="back" onClick={p.onBack}>
            {t.back}
          </BarButton>
          <BarButton kind="more" onClick={() => p.onOpen("settings")}>
            {t.more}
          </BarButton>
          {(["settings", "rules", "controls"] as const).map((x) => (
            <BarButton hot={x} kind="extra" onClick={() => p.onOpen(x)}>
              {t[x]}
            </BarButton>
          ))}
          {() =>
            m.page.value !== "match" && (
              <BarButton hot="press" kind="next" onClick={next}>
                {t.next}
              </BarButton>
            )
          }
          <BarButton hot="start" kind="go" onClick={p.onStart}>
            {t.go}
          </BarButton>
        </GameBar>
      }
    >
      {() => show[m.page.value as keyof typeof show]()}
    </GameScreen>
  );
}
