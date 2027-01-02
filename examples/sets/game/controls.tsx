/** The keys of the game and another one for each: press a line, then the key. The game hears that key and keeps it; the menus wait until it has. */
import { type Signal, signal } from "dicranum";
import { BarButton, GameBar, type GameMenu, GameScreen, GameTabs, KeyRow } from "dicranum/game";

const WORDS = {
  zh: {
    settings: "设置",
    rules: "规则",
    controls: "操作",
    back: "返回",
    before: "上一页",
    after: "下一页",
    pick: "选一个键，就能换成别的",
    press: "按一个键…",
    touchKeys: "触屏的按钮都在画面上，不用改键。接上键盘或手柄后，这里能换键。",
    reset: "恢复默认",
  },
  en: {
    settings: "Settings",
    rules: "Rules",
    controls: "Controls",
    back: "Back",
    before: "Previous page",
    after: "Next page",
    pick: "Choose a key to change it",
    press: "Press a key…",
    touchKeys:
      "On a touch screen the buttons are in the picture. Connect a keyboard or a gamepad to change keys here.",
    reset: "Reset",
  },
  fr: {
    settings: "Réglages",
    rules: "Règles",
    controls: "Commandes",
    back: "Retour",
    before: "Page précédente",
    after: "Page suivante",
    pick: "Choisissez une touche pour la changer",
    press: "Appuyez…",
    touchKeys:
      "Sur écran tactile, les boutons sont à l’image. Branchez un clavier ou une manette pour changer les touches ici.",
    reset: "Réinitialiser",
  },
  de: {
    settings: "Einstellungen",
    rules: "Regeln",
    controls: "Steuerung",
    back: "Zurück",
    before: "Vorige Seite",
    after: "Nächste Seite",
    pick: "Wähle eine Taste, um sie zu ändern",
    press: "Taste drücken…",
    touchKeys:
      "Auf dem Touchscreen sind die Tasten im Bild. Mit Tastatur oder Gamepad kannst du sie hier ändern.",
    reset: "Zurücksetzen",
  },
  pt: {
    settings: "Ajustes",
    rules: "Regras",
    controls: "Controles",
    back: "Voltar",
    before: "Página anterior",
    after: "Próxima página",
    pick: "Escolha uma tecla para trocá-la",
    press: "Aperte…",
    touchKeys:
      "Na tela de toque, os botões ficam na imagem. Conecte um teclado ou controle para trocar as teclas aqui.",
    reset: "Restaurar",
  },
};

export default function Controls(p: {
  menu: GameMenu;
  lang: keyof typeof WORDS;
  page: Signal<string>;
  actions: readonly { id: string; label: string }[];
  /** What the key of an action is called now, on the device in hand. */
  name: (action: string) => string;
  /** Waits for the next key and puts it on the action; done when it has, or when the player gave up. */
  ask: (action: string) => Promise<unknown>;
  onReset: () => void;
  onBack: () => void;
}) {
  const t = WORDS[p.lang],
    waits = signal(""),
    // names are written anew when a key has changed
    changed = signal(0);
  const change = async (id: string) => {
    waits.value = id;
    await p.ask(id);
    waits.value = "";
    changed.value++;
  };
  const keys = () => (
    <div class="gm-keys">
      <p class="gm-note">{t.pick}</p>
      {p.actions.map((a) => (
        <KeyRow
          label={a.label}
          name={() => {
            changed.value;
            return p.name(a.id);
          }}
          wait={() => waits.value === a.id && t.press}
          onClick={() => change(a.id)}
        />
      ))}
    </div>
  );
  return (
    <GameScreen
      menu={p.menu}
      title={t.controls}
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
          {() =>
            p.menu.device.value !== "touch" && (
              <BarButton
                onClick={() => {
                  p.onReset();
                  changed.value++;
                }}
              >
                {t.reset}
              </BarButton>
            )
          }
        </GameBar>
      }
    >
      {() => (p.menu.device.value === "touch" ? <p class="gm-note">{t.touchKeys}</p> : keys())}
    </GameScreen>
  );
}
