/** What stands in for a game in app.tsx: characters, maps, and what one does in it with which key. All of it was made up for this page. */
export const HEROES = (
  "Ada Bo Cleo Dario Emmy Finn Gus Hana Ivo June Kai Lotte Milo Nia Otto Pia Quinn Rosa " +
  "Sam Tove Uma Vito Wren Xenia Yuri Zoe Arlo Bea Cosmo Dot Elio Fern Gil Maximiliana Iris Jasper"
).split(" ");
export const MAPS = [
  {
    zh: ["码头", "三条路，中间一条最窄"],
    en: ["Harbour", "Three ways, the middle one narrow"],
    fr: ["Port", "Trois chemins, celui du milieu est étroit"],
    de: ["Hafen", "Drei Wege, der mittlere ist schmal"],
    pt: ["Porto", "Três caminhos, o do meio é estreito"],
  },
  {
    zh: ["车站", "两个站台，一条地下通道"],
    en: ["Station", "Two platforms and a way under them"],
    fr: ["Gare", "Deux quais et un passage en dessous"],
    de: ["Bahnhof", "Zwei Bahnsteige und ein Weg darunter"],
    pt: ["Estação", "Duas plataformas e uma passagem por baixo"],
  },
  {
    zh: ["集市", "摊位排成格子，到处能拐弯"],
    en: ["Market", "Stalls in rows, corners everywhere"],
    fr: ["Marché", "Des étals en rangées, des coins partout"],
    de: ["Markt", "Stände in Reihen, überall Ecken"],
    pt: ["Mercado", "Barracas em fileiras, esquinas por toda parte"],
  },
  {
    zh: ["屋顶", "几块平台，用窄桥连着"],
    en: ["Rooftops", "Flat roofs with narrow bridges"],
    fr: ["Toits", "Des toits plats et des ponts étroits"],
    de: ["Dächer", "Flache Dächer mit schmalen Brücken"],
    pt: ["Telhados", "Telhados planos com pontes estreitas"],
  },
  {
    zh: ["花园", "一大片空地，四周是树篱"],
    en: ["Garden", "One wide lawn with hedges round it"],
    fr: ["Jardin", "Une grande pelouse entourée de haies"],
    de: ["Garten", "Eine weite Wiese, von Hecken umgeben"],
    pt: ["Jardim", "Um gramado amplo cercado de sebes"],
  },
];
export const ACTIONS = [
  {
    id: "use",
    key: "KeyE",
    pad: "west",
    /** What its button in the picture says. */
    button: { zh: "操作", en: "Use", fr: "Agir", de: "Aktion", pt: "Usar" },
    label: {
      zh: "按住插旗、拔旗",
      en: "Hold to raise or take down",
      fr: "Maintenir : hisser, retirer",
      de: "Halten: hissen, einholen",
      pt: "Segurar: hastear, retirar",
    },
  },
  {
    id: "reload",
    key: "KeyR",
    pad: "north",
    label: { zh: "换弹", en: "Reload", fr: "Recharger", de: "Nachladen", pt: "Recarregar" },
  },
  {
    id: "jump",
    key: "Space",
    pad: "south",
    label: { zh: "跳", en: "Jump", fr: "Sauter", de: "Springen", pt: "Pular" },
  },
  {
    id: "buy",
    key: "KeyB",
    pad: "view",
    label: {
      zh: "买装备",
      en: "Buy gear",
      fr: "Acheter",
      de: "Ausrüstung kaufen",
      pt: "Comprar equipamento",
    },
  },
  {
    id: "duck",
    key: "KeyC",
    pad: "east",
    label: { zh: "蹲", en: "Crouch", fr: "S’accroupir", de: "Ducken", pt: "Agachar" },
  },
  {
    id: "walk",
    key: "ShiftLeft",
    pad: "l1",
    label: {
      zh: "轻走，没有脚步声",
      en: "Walk without a sound",
      fr: "Marcher sans bruit",
      de: "Lautlos gehen",
      pt: "Andar sem barulho",
    },
  },
  {
    id: "flip",
    key: "KeyV",
    pad: "r1",
    label: {
      zh: "换视角",
      en: "Change view",
      fr: "Changer de vue",
      de: "Ansicht wechseln",
      pt: "Mudar a visão",
    },
  },
  {
    id: "pause",
    key: "KeyP",
    pad: "menu",
    label: { zh: "暂停", en: "Pause", fr: "Pause", de: "Pause", pt: "Pausar" },
  },
] as const;
