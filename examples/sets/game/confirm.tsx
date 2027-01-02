/** A question before something that cannot be undone, over the screen that asks. Going back is staying, and staying has the focus. */
import { BarButton, GameAsk, type GameMenu } from "dicranum/game";

const WORDS = {
  zh: {
    title: "退出这一局？",
    text: "这一局的进度不会保存。",
    stay: "接着玩",
    yes: "退出",
  },
  en: {
    title: "Leave this match?",
    text: "Your progress in this match is not saved.",
    stay: "Keep playing",
    yes: "Leave",
  },
  fr: {
    title: "Quitter cette partie ?",
    text: "La progression de cette partie ne sera pas gardée.",
    stay: "Continuer",
    yes: "Quitter",
  },
  de: {
    title: "Diese Partie verlassen?",
    text: "Der Stand dieser Partie wird nicht gespeichert.",
    stay: "Weiterspielen",
    yes: "Verlassen",
  },
  pt: {
    title: "Sair desta partida?",
    text: "O progresso desta partida não será salvo.",
    stay: "Continuar",
    yes: "Sair",
  },
};

export default function Confirm(p: {
  menu: GameMenu;
  lang: keyof typeof WORDS;
  onStay: () => void;
  onLeave: () => void;
}) {
  const t = WORDS[p.lang];
  return (
    <GameAsk
      menu={p.menu}
      title={t.title}
      buttons={
        <>
          <BarButton hot="back" onClick={p.onStay}>
            {t.stay}
          </BarButton>
          <BarButton kind="go" onClick={p.onLeave}>
            {t.yes}
          </BarButton>
        </>
      }
    >
      {t.text}
    </GameAsk>
  );
}
