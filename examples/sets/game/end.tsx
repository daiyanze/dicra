/** The end of a match: how it went, and the next one. */
import { GameItem, GameList, type GameMenu, GameScreen } from "dicranum/game";

const WORDS = {
  zh: {
    won: "赢了",
    again: "再来一局",
    other: "换一场",
    back: "返回",
    stats: ["用时", "击倒", "插上旗子"],
  },
  en: {
    won: "Victory",
    again: "Play again",
    other: "Change match",
    back: "Back",
    stats: ["Time", "Knockouts", "Flags raised"],
  },
  fr: {
    won: "Victoire",
    again: "Rejouer",
    other: "Changer de partie",
    back: "Retour",
    stats: ["Durée", "Éliminations", "Drapeaux hissés"],
  },
  de: {
    won: "Gewonnen",
    again: "Noch eine Runde",
    other: "Andere Partie",
    back: "Zurück",
    stats: ["Zeit", "Ausgeschaltet", "Flaggen gehisst"],
  },
  pt: {
    won: "Vitória",
    again: "Jogar de novo",
    other: "Trocar partida",
    back: "Voltar",
    stats: ["Tempo", "Eliminações", "Bandeiras hasteadas"],
  },
};

export default function End(p: {
  menu: GameMenu;
  lang: keyof typeof WORDS;
  score: string;
  /** In the order of the words: the time, who was knocked out, the flags. */
  stats: readonly [time: string, out: string, flags: string];
  onAgain: () => void;
  onOther: () => void;
  onBack: () => void;
}) {
  const t = WORDS[p.lang];
  return (
    <GameScreen menu={p.menu} title={t.won} ground="over">
      <div class="gm-split">
        <GameList label={t.won}>
          <GameItem hot="start" go onClick={p.onAgain}>
            {t.again}
          </GameItem>
          <GameItem hot="other" onClick={p.onOther}>
            {t.other}
          </GameItem>
          <GameItem hot="back" onClick={p.onBack}>
            {t.back}
          </GameItem>
        </GameList>
        <div class="gm-side">
          <b>{p.score}</b>
          <dl>
            {t.stats.map((name, i) => (
              <>
                <dt>{name}</dt>
                <dd>{p.stats[i]}</dd>
              </>
            ))}
          </dl>
        </div>
      </div>
    </GameScreen>
  );
}
