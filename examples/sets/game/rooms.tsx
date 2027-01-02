/** Playing together: the rooms nearby, a code to type for one that is locked or further away, and the room itself while it fills. */
import { computed, type ReadSignal, type Signal, signal } from "dicranum";
import {
  BarButton,
  CodePad,
  GameBar,
  type GameMenu,
  type GameRoom,
  GameScreen,
  GameTabs,
  RoomList,
  RoomPeople,
} from "dicranum/game";

const WORDS = {
  zh: {
    multi: "多人",
    near: "附近的房间",
    code: "输入房间码",
    before: "上一页",
    after: "下一页",
    back: "返回",
    host: "开房间",
    waits: "等人一起玩",
    needs: "要房间码",
    full: "满了",
    playing: "在玩",
    codeHow: "房间码是 4 位数字，房主的屏幕上有。",
    locked: "“{n}”的房间上锁了。输入房间码就能进。",
    wipe: "删掉一位",
    enter: "进去",
    room: "房间",
    lock: "上锁",
    unlock: "开锁",
    open: "同一个 Wi-Fi 里的人点一下就能进，也可以输入房间码。",
    shut: "上锁了，要输入房间码才能进。",
    leads: "房主",
    ready: "准备好了",
    notyet: "还没准备",
    begin: "开始",
    leaveRoom: "离开房间",
  },
  en: {
    multi: "Multiplayer",
    near: "Rooms nearby",
    code: "Enter a code",
    before: "Previous page",
    after: "Next page",
    back: "Back",
    host: "Open a room",
    waits: "waiting for players",
    needs: "needs the code",
    full: "full",
    playing: "playing",
    codeHow: "The code has 4 digits. It is on the host’s screen.",
    locked: "{n}’s room is locked. Enter its code.",
    wipe: "Delete a digit",
    enter: "Join",
    room: "Room",
    lock: "Lock",
    unlock: "Unlock",
    open: "Anyone on the same Wi-Fi joins with one press, or with the code.",
    shut: "Locked: joining takes the code.",
    leads: "host",
    ready: "ready",
    notyet: "not ready",
    begin: "Start",
    leaveRoom: "Leave room",
  },
  fr: {
    multi: "Multijoueur",
    near: "Salles proches",
    code: "Entrer un code",
    before: "Page précédente",
    after: "Page suivante",
    back: "Retour",
    host: "Ouvrir une salle",
    waits: "attend des joueurs",
    needs: "code demandé",
    full: "complète",
    playing: "en partie",
    codeHow: "Le code a 4 chiffres. Il est affiché chez l’hôte.",
    locked: "La salle de « {n} » est verrouillée. Entrez son code.",
    wipe: "Effacer",
    enter: "Entrer",
    room: "Salle",
    lock: "Verrouiller",
    unlock: "Ouvrir à tous",
    open: "Tous ceux du même Wi-Fi entrent d’un seul geste, ou avec le code.",
    shut: "Verrouillée : il faut le code pour entrer.",
    leads: "hôte",
    ready: "prêt",
    notyet: "pas prêt",
    begin: "Lancer",
    leaveRoom: "Quitter la salle",
  },
  de: {
    multi: "Mehrspieler",
    near: "In der Nähe",
    code: "Code eingeben",
    before: "Vorige Seite",
    after: "Nächste Seite",
    back: "Zurück",
    host: "Raum öffnen",
    waits: "wartet auf Mitspieler",
    needs: "nur mit Code",
    full: "voll",
    playing: "spielt gerade",
    codeHow: "Der Code hat 4 Ziffern. Er steht beim Gastgeber auf dem Bildschirm.",
    locked: "Der Raum von „{n}“ ist abgeschlossen. Gib den Code ein.",
    wipe: "Ziffer löschen",
    enter: "Beitreten",
    room: "Raum",
    lock: "Abschließen",
    unlock: "Aufschließen",
    open: "Alle im selben WLAN kommen mit einem Druck rein, oder mit dem Code.",
    shut: "Abgeschlossen: rein geht es nur mit dem Code.",
    leads: "Gastgeber",
    ready: "bereit",
    notyet: "nicht bereit",
    begin: "Starten",
    leaveRoom: "Raum verlassen",
  },
  pt: {
    multi: "Multijogador",
    near: "Salas por perto",
    code: "Digitar código",
    before: "Página anterior",
    after: "Próxima página",
    back: "Voltar",
    host: "Abrir uma sala",
    waits: "esperando gente",
    needs: "pede código",
    full: "cheia",
    playing: "jogando",
    codeHow: "O código tem 4 dígitos. Ele aparece na tela de quem abriu a sala.",
    locked: "A sala de “{n}” está trancada. Digite o código.",
    wipe: "Apagar",
    enter: "Entrar",
    room: "Sala",
    lock: "Trancar",
    unlock: "Destrancar",
    open: "Todos no mesmo Wi-Fi entram com um toque, ou com o código.",
    shut: "Trancada: só entra quem tem o código.",
    leads: "anfitrião",
    ready: "pronto",
    notyet: "não pronto",
    begin: "Começar",
    leaveRoom: "Sair da sala",
  },
};

export interface Room {
  id: string;
  name: string;
  players: readonly [now: number, most: number];
  locked?: boolean;
  playing?: boolean;
}
export interface Person {
  id: string;
  name: string;
  art?: Node;
  is: "leads" | "ready" | "notyet";
}

export default function Rooms(p: {
  menu: GameMenu;
  lang: keyof typeof WORDS;
  /** Those that are found; a new list when one comes or goes. */
  rooms: ReadSignal<readonly Room[]>;
  /** The room the player is in, null for none. */
  room: ReadSignal<{ code: string; locked: boolean; people: readonly Person[] } | null>;
  page: Signal<string>;
  onJoin: (room: Room | { code: string }) => void;
  onHost: () => void;
  onLock: (locked: boolean) => void;
  onLeave: () => void;
  onStart: () => void;
  onBack: () => void;
}) {
  const t = WORDS[p.lang],
    code = signal(""),
    /** The locked room that was pressed: the code is for that one. */
    wanted = signal("");
  const tabs = () => (
      <GameTabs
        label={t.multi}
        before={t.before}
        after={t.after}
        value={p.page}
        items={[
          { value: "near", label: t.near },
          { value: "code", label: t.code },
        ]}
      />
    ),
    back = (
      <BarButton hot="back" kind="back" onClick={p.onBack}>
        {t.back}
      </BarButton>
    );
  const note = (r: Room) =>
    [
      r.players[0] >= r.players[1] ? t.full : r.playing ? t.playing : t.waits,
      ...(r.locked ? [t.needs] : []),
    ].join(" · ");
  const rooms = computed(() =>
    p.rooms.value.map((r) => ({ ...r, note: note(r), disabled: r.players[0] >= r.players[1] })),
  );
  const join = ({ id }: GameRoom) => {
    const r = p.rooms.peek().find((x) => x.id === id)!;
    if (!r.locked) return p.onJoin(r);
    wanted.value = r.name;
    code.value = "";
    p.page.value = "code";
  };
  const near = () => (
    <GameScreen
      menu={p.menu}
      title={t.multi}
      tabs={tabs()}
      bar={
        <GameBar>
          {back}
          <BarButton hot="start" kind="go" onClick={p.onHost}>
            {t.host}
          </BarButton>
        </GameBar>
      }
    >
      <RoomList label={t.near} rooms={rooms} onJoin={join} />
    </GameScreen>
  );
  const typed = () => (
    <GameScreen
      menu={p.menu}
      title={t.multi}
      tabs={tabs()}
      bar={
        <GameBar>
          {back}
          <BarButton
            hot="start"
            kind="go"
            disabled={() => code.value.length < 4}
            onClick={() => p.onJoin({ code: code.value })}
          >
            {t.enter}
          </BarButton>
        </GameBar>
      }
    >
      <CodePad label={t.code} value={code} wipe={t.wipe} hot="wipe">
        <p>{() => (wanted.value ? t.locked.replace("{n}", wanted.value) : t.codeHow)}</p>
      </CodePad>
    </GameScreen>
  );
  const inside = () => (
    <GameScreen
      menu={p.menu}
      title={t.room}
      bar={
        <GameBar>
          <BarButton hot="back" kind="back" onClick={p.onLeave}>
            {t.leaveRoom}
          </BarButton>
          <BarButton
            hot="lock"
            pressed={() => !!p.room.value?.locked}
            onClick={() => p.onLock(!p.room.peek()!.locked)}
          >
            {() => (p.room.value?.locked ? t.unlock : t.lock)}
          </BarButton>
          <BarButton hot="start" kind="go" first onClick={p.onStart}>
            {t.begin}
          </BarButton>
        </GameBar>
      }
    >
      <div class="gm-room">
        <div class="gm-big">
          <b>{() => p.room.value?.code}</b>
          <p>{() => (p.room.value?.locked ? t.shut : t.open)}</p>
        </div>
        <RoomPeople label={t.room} people={people} />
      </div>
    </GameScreen>
  );
  const people = computed(() => p.room.value?.people.map((x) => ({ ...x, end: t[x.is] })) ?? []);
  const isIn = computed(() => p.room.value !== null);
  return <>{() => (isIn.value ? inside() : p.page.value === "code" ? typed() : near())}</>;
}
