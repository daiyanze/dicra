/** The pause, over the picture of the game. To begin anew takes two presses; to leave, the question of confirm.tsx. */
import { GameItem, GameList, type GameMenu, GameScreen } from "dicranum/game";

const WORDS = {
  zh: {
    pause: "暂停",
    resume: "继续",
    anew: "重新开始",
    other: "换一场",
    settings: "设置",
    rules: "规则",
    controls: "操作",
    leave: "退出对局",
    sure: "再按一次",
  },
  en: {
    pause: "Paused",
    resume: "Resume",
    anew: "Restart",
    other: "Change match",
    settings: "Settings",
    rules: "Rules",
    controls: "Controls",
    leave: "Leave match",
    sure: "Press again",
  },
  fr: {
    pause: "Pause",
    resume: "Reprendre",
    anew: "Recommencer",
    other: "Changer de partie",
    settings: "Réglages",
    rules: "Règles",
    controls: "Commandes",
    leave: "Quitter la partie",
    sure: "Encore une fois",
  },
  de: {
    pause: "Pause",
    resume: "Weiter",
    anew: "Neu starten",
    other: "Andere Partie",
    settings: "Einstellungen",
    rules: "Regeln",
    controls: "Steuerung",
    leave: "Partie verlassen",
    sure: "Noch einmal",
  },
  pt: {
    pause: "Pausa",
    resume: "Continuar",
    anew: "Recomeçar",
    other: "Trocar partida",
    settings: "Ajustes",
    rules: "Regras",
    controls: "Controles",
    leave: "Sair da partida",
    sure: "De novo",
  },
};

export default function Pause(p: {
  menu: GameMenu;
  lang: keyof typeof WORDS;
  onResume: () => void;
  onAnew: () => void;
  onOther: () => void;
  onOpen: (page: "settings" | "rules" | "controls") => void;
  onLeave: () => void;
}) {
  const t = WORDS[p.lang];
  return (
    <GameScreen menu={p.menu} title={t.pause} ground="over">
      <div class="gm-split">
        <GameList label={t.pause}>
          <GameItem hot="back" go onClick={p.onResume}>
            {t.resume}
          </GameItem>
          <GameItem hot="anew" sure={t.sure} onClick={p.onAnew}>
            {t.anew}
          </GameItem>
          <GameItem hot="other" onClick={p.onOther}>
            {t.other}
          </GameItem>
          {(["settings", "rules", "controls"] as const).map((x) => (
            <GameItem hot={x} onClick={() => p.onOpen(x)}>
              {t[x]}
            </GameItem>
          ))}
          <GameItem onClick={p.onLeave}>{t.leave}</GameItem>
        </GameList>
      </div>
    </GameScreen>
  );
}
