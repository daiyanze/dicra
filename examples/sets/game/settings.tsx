/** Settings. They, the rules and the keys are three pages of one place: page says which is open, and the game shows the screen it names. */
import type { Signal } from "dicranum";
import {
  BarButton,
  GameBar,
  type GameMenu,
  GameScreen,
  GameTabs,
  NumberRow,
  SwitchRow,
} from "dicranum/game";

const WORDS = {
  zh: {
    settings: "设置",
    rules: "规则",
    controls: "操作",
    back: "返回",
    before: "上一页",
    after: "下一页",
    volume: "音量",
    music: "音乐",
    mute: "静音",
    shake: "震动",
    reset: "恢复默认",
  },
  en: {
    settings: "Settings",
    rules: "Rules",
    controls: "Controls",
    back: "Back",
    before: "Previous page",
    after: "Next page",
    volume: "Volume",
    music: "Music",
    mute: "Mute",
    shake: "Vibration",
    reset: "Reset",
  },
  fr: {
    settings: "Réglages",
    rules: "Règles",
    controls: "Commandes",
    back: "Retour",
    before: "Page précédente",
    after: "Page suivante",
    volume: "Volume",
    music: "Musique",
    mute: "Muet",
    shake: "Vibrations",
    reset: "Réinitialiser",
  },
  de: {
    settings: "Einstellungen",
    rules: "Regeln",
    controls: "Steuerung",
    back: "Zurück",
    before: "Vorige Seite",
    after: "Nächste Seite",
    volume: "Lautstärke",
    music: "Musik",
    mute: "Stumm",
    shake: "Vibration",
    reset: "Zurücksetzen",
  },
  pt: {
    settings: "Ajustes",
    rules: "Regras",
    controls: "Controles",
    back: "Voltar",
    before: "Página anterior",
    after: "Próxima página",
    volume: "Volume",
    music: "Música",
    mute: "Sem som",
    shake: "Vibração",
    reset: "Restaurar",
  },
};

export default function Settings(p: {
  menu: GameMenu;
  lang: keyof typeof WORDS;
  page: Signal<string>;
  /** Yours to keep: each is written as the player changes it. */
  volume: Signal<number>;
  music: Signal<number>;
  mute: Signal<boolean>;
  shake: Signal<boolean>;
  onReset: () => void;
  onBack: () => void;
}) {
  const t = WORDS[p.lang],
    percent = (v: number) => `${v}%`;
  return (
    <GameScreen
      menu={p.menu}
      title={t.settings}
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
          <BarButton onClick={p.onReset}>{t.reset}</BarButton>
        </GameBar>
      }
    >
      <div class="gm-lines">
        <NumberRow hot="line1" label={t.volume} value={p.volume} text={percent} />
        <NumberRow hot="line2" label={t.music} value={p.music} text={percent} />
        <SwitchRow hot="line3" label={t.mute} value={p.mute} />
        {/* a keyboard does not shake */}
        {() => p.menu.device.value !== "keys" && <SwitchRow label={t.shake} value={p.shake} />}
      </div>
    </GameScreen>
  );
}
