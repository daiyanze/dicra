/** The rules, a paragraph each. Where they name a key it is the one the player has, on the device in hand. */
import type { Signal } from "dicranum";
import { BarButton, GameBar, type GameMenu, GameScreen, GameTabs } from "dicranum/game";

const WORDS = {
  zh: {
    settings: "设置",
    rules: "规则",
    controls: "操作",
    back: "返回",
    before: "上一页",
    after: "下一页",
    told: [
      "一边把旗子带到 A 点或 B 点插上，另一边守住或拔掉它。",
      "旗子在你身上时，去 A 点或 B 点按住 {use} 插上。",
      "守的一方：旗子插上后按住 {use} 拔掉。",
      "蓝色 ▼ 是队友，红色 ◆ 是敌人。",
    ],
  },
  en: {
    settings: "Settings",
    rules: "Rules",
    controls: "Controls",
    back: "Back",
    before: "Previous page",
    after: "Next page",
    told: [
      "One team raises its flag at A or B, the other holds the places or takes it down.",
      "With the flag on you, go to A or B and hold {use} to raise it.",
      "Defending: once the flag is up, hold {use} to take it down.",
      "Blue ▼ is your team, red ◆ is the enemy.",
    ],
  },
  fr: {
    settings: "Réglages",
    rules: "Règles",
    controls: "Commandes",
    back: "Retour",
    before: "Page précédente",
    after: "Page suivante",
    told: [
      "Une équipe hisse son drapeau en A ou en B, l’autre défend les lieux ou le retire.",
      "Si vous portez le drapeau, allez en A ou en B et maintenez {use} pour le hisser.",
      "En défense : une fois le drapeau hissé, maintenez {use} pour le retirer.",
      "▼ bleu : votre équipe, ◆ rouge : l’ennemi.",
    ],
  },
  de: {
    settings: "Einstellungen",
    rules: "Regeln",
    controls: "Steuerung",
    back: "Zurück",
    before: "Vorige Seite",
    after: "Nächste Seite",
    told: [
      "Ein Team hisst seine Flagge bei A oder B, das andere hält die Plätze oder holt sie ein.",
      "Hast du die Flagge, geh zu A oder B und halte {use}, um sie zu hissen.",
      "In der Abwehr: Ist die Flagge oben, halte {use}, um sie einzuholen.",
      "Blau ▼ ist dein Team, Rot ◆ ist der Gegner.",
    ],
  },
  pt: {
    settings: "Ajustes",
    rules: "Regras",
    controls: "Controles",
    back: "Voltar",
    before: "Página anterior",
    after: "Próxima página",
    told: [
      "Um time hasteia a bandeira em A ou B, o outro defende os pontos ou retira a bandeira.",
      "Com a bandeira, vá até A ou B e segure {use} para hastear.",
      "Na defesa: com a bandeira no alto, segure {use} para retirar.",
      "▼ azul é o seu time, ◆ vermelho é o inimigo.",
    ],
  },
};

export default function Rules(p: {
  menu: GameMenu;
  lang: keyof typeof WORDS;
  page: Signal<string>;
  /** What the key for "use" is called now. Read in a function, it follows the device. */
  use: () => string;
  onBack: () => void;
}) {
  const t = WORDS[p.lang];
  return (
    <GameScreen
      menu={p.menu}
      title={t.rules}
      tabs={
        <GameTabs
          label={t.settings}
          before={t.before}
          after={t.after}
          value={p.page}
          items={[
            { value: "settings", label: t.settings },
            { value: "rules", label: t.rules },
            { value: "controls", label: t.controls },
          ]}
        />
      }
      bar={
        <GameBar>
          <BarButton hot="back" kind="back" onClick={p.onBack}>
            {t.back}
          </BarButton>
        </GameBar>
      }
    >
      <div class="gm-told">
        {t.told.map((text) => {
          const [before, after] = text.split("{use}");
          return (
            <p>
              {before}
              {after !== undefined && <kbd class="gm-cap">{p.use}</kbd>}
              {after}
            </p>
          );
        })}
      </div>
    </GameScreen>
  );
}
