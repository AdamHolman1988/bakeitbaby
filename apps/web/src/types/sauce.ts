export type SauceBase = 'tomato' | 'cream' | 'herb' | 'vegetable';

export const SAUCE_BASES: SauceBase[] = ['tomato', 'cream', 'herb', 'vegetable'];

export interface SauceIngredient {
  name: string;
  amount: string;
}

export interface SauceItem {
  id: number;
  name: string;
  description?: string | null;
  base: SauceBase;
  prepTimeMinutes: number;
  /** 0 means the sauce is used raw. */
  cookTimeMinutes: number;
  yieldText?: string | null;
  ingredients: SauceIngredient[];
  instructions: string[];
  isPreset: boolean;
  createdAt?: string;
  updatedAt?: string;
}

/** Offline fallback; mirrors apps/api/src/Command/SeedSaucesCommand.php. */
export const PRESET_SAUCES: SauceItem[] = [
  {
    id: 1,
    name: 'Neapolská rajčatová omáčka (Pomodoro crudo)',
    base: 'tomato',
    description: 'Klasika podle AVPN: syrová loupaná rajčata, mořská sůl a bazalka. Žádné vaření, žádný česnek ani cukr. Rajčata se dovaří až v peci.',
    prepTimeMinutes: 5,
    cookTimeMinutes: 0,
    yieldText: 'cca 5 pizz (80 g na pizzu)',
    ingredients: [
      { name: 'Loupaná rajčata San Marzano D.O.P. (plechovka)', amount: '400 g' },
      { name: 'Jemná mořská sůl', amount: '6 g' },
      { name: 'Čerstvá bazalka', amount: '4 lístky' },
      { name: 'Extra panenský olivový olej (volitelně)', amount: '1 lžíce' },
    ],
    instructions: [
      'Rajčata nechte krátce okapat na sítu, šťávu si nechte stranou.',
      'Rozmačkejte je rukama nebo protlačte pasírkou. Nemixujte, rozdrcená semínka omáčku zhořknou a provzdušní ji do oranžova.',
      'Vmíchejte sůl a natrhanou bazalku. Pokud je omáčka moc hustá, vraťte trochu šťávy.',
      'Nechte 30 minut odležet v lednici, ať se sůl rozpustí. Na pizzu dávejte studenou, cca 70–80 g na 30cm pizzu, spirálou od středu.',
    ],
    isPreset: true,
  },
  {
    id: 2,
    name: 'Sicilská omáčka na sfincione',
    base: 'tomato',
    description: 'Palermská omáčka na sfincione: pomalu dušená cibule, ančovičky, rajčata a oregano. Sladká, slaná a hustá, patří na vysoké těsto z plechu a navrch přijde caciocavallo a opražená strouhanka.',
    prepTimeMinutes: 15,
    cookTimeMinutes: 45,
    yieldText: '1 plech 30 × 40 cm',
    ingredients: [
      { name: 'Cibule na tenké plátky', amount: '2 ks (300 g)' },
      { name: 'Extra panenský olivový olej', amount: '60 ml' },
      { name: 'Ančovičky v oleji', amount: '4–6 ks' },
      { name: 'Loupaná rajčata, rozmačkaná', amount: '800 g' },
      { name: 'Sušené oregano', amount: '1 lžička' },
      { name: 'Cukr', amount: '1 špetka' },
      { name: 'Sůl a černý pepř', amount: 'dle chuti' },
    ],
    instructions: [
      'Cibuli duste na oleji s trochou soli na mírném ohni 15 minut, dokud nezměkne a nezesklovatí. Nesmí zhnědnout.',
      'Přidejte ančovičky a míchejte, dokud se v oleji nerozpustí.',
      'Vsypte rajčata, oregano, cukr a pepř. Vařte bez pokličky 30 minut, dokud omáčka nezhoustne.',
      'Dochuťte solí (ančovičky už jsou slané) a nechte vychladnout.',
      'Těsto na plechu pokryjte kostičkami caciocavalla, zalijte omáčkou, posypte strouhankou s oreganem a zakápněte olejem.',
    ],
    isPreset: true,
  },
  {
    id: 3,
    name: 'Newyorská pizza omáčka',
    base: 'tomato',
    description: 'Hladká, výrazně kořeněná syrová omáčka newyorských pizzerií: rajčata, oregano, česnek a špetka cukru. Peče se pod nízkovlhkou mozzarellou.',
    prepTimeMinutes: 10,
    cookTimeMinutes: 0,
    yieldText: 'cca 5 pizz (40 cm)',
    ingredients: [
      { name: 'Loupaná rajčata (plechovka)', amount: '800 g' },
      { name: 'Extra panenský olivový olej', amount: '2 lžíce' },
      { name: 'Česnek, nastrouhaný', amount: '2 stroužky' },
      { name: 'Sušené oregano', amount: '1 lžička' },
      { name: 'Cukr', amount: '1 lžička' },
      { name: 'Jemná mořská sůl', amount: '10 g' },
      { name: 'Chilli vločky', amount: '1 špetka' },
    ],
    instructions: [
      'Rajčata krátce rozmixujte tyčovým mixérem, jen do hladka. Dlouhé mixování omáčku provzdušní.',
      'Vmíchejte olej, česnek, oregano, cukr, sůl a chilli.',
      'Nechte alespoň hodinu v lednici, ať se chutě propojí. Nevařte, dovaří se v peci.',
      'Natírejte ji v tenké vrstvě skoro k okraji a navrch dejte nízkovlhkou mozzarellu.',
    ],
    isPreset: true,
  },
  {
    id: 4,
    name: 'Vodka omáčka',
    base: 'cream',
    description: 'Moderní newyorská klasika: rajčatový protlak opražený na másle, vodka, smetana a parmazán. Hustá, krémová a růžová. Dává se po lžících přes mozzarellu nebo jako celý základ.',
    prepTimeMinutes: 10,
    cookTimeMinutes: 25,
    yieldText: 'cca 6 pizz',
    ingredients: [
      { name: 'Máslo', amount: '30 g' },
      { name: 'Šalotka nebo malá cibule, nadrobno', amount: '1 ks' },
      { name: 'Česnek, nastrouhaný', amount: '2 stroužky' },
      { name: 'Chilli vločky', amount: '1/2 lžičky' },
      { name: 'Rajčatový protlak (dvojitý koncentrát)', amount: '70 g' },
      { name: 'Vodka', amount: '50 ml' },
      { name: 'Drcená rajčata', amount: '400 g' },
      { name: 'Smetana ke šlehání 33 %', amount: '120 ml' },
      { name: 'Parmigiano Reggiano, nastrouhaný', amount: '30 g' },
      { name: 'Sůl', amount: 'dle chuti' },
    ],
    instructions: [
      'Na másle 3 minuty duste šalotku. Přidejte česnek a chilli na 30 sekund.',
      'Přidejte protlak a za stálého míchání ho opékejte 3–4 minuty, dokud neztmavne do cihlové barvy.',
      'Zalijte vodkou a nechte ji minutu vyvařit.',
      'Přidejte rajčata a vařte 15 minut na mírném ohni.',
      'Vmíchejte smetanu a vařte, dokud omáčka nezhoustne natolik, že drží na lžíci. Řídká omáčka pizzu rozmočí.',
      'Stáhněte z ohně, vmíchejte parmazán, dosolte a nechte úplně vychladnout.',
    ],
    isPreset: true,
  },
  {
    id: 5,
    name: 'Pesto alla Genovese',
    base: 'herb',
    description: 'Janovské bazalkové pesto. Bazalka v peci zhnědne a zhořkne, proto ho dávejte až na upečenou pizzu, nebo pod mozzarellu na bílou pizzu.',
    prepTimeMinutes: 15,
    cookTimeMinutes: 0,
    yieldText: 'cca 4 pizzy',
    ingredients: [
      { name: 'Čerstvá bazalka (lístky)', amount: '50 g' },
      { name: 'Piniové oříšky', amount: '15 g' },
      { name: 'Česnek', amount: '1 stroužek' },
      { name: 'Hrubá mořská sůl', amount: '1 špetka' },
      { name: 'Parmigiano Reggiano, nastrouhaný', amount: '30 g' },
      { name: 'Pecorino Fiore Sardo, nastrouhané', amount: '15 g' },
      { name: 'Extra panenský olivový olej (ligurský)', amount: '80 ml' },
    ],
    instructions: [
      'V hmoždíři rozetřete česnek se solí na pastu.',
      'Přidávejte bazalku po hrstech a krouživými pohyby ji roztírejte, netlučte.',
      'Přidejte piniové oříšky, pak oba sýry.',
      'Nakonec po troškách vmíchejte olej, dokud není pesto krémové.',
      'S mixérem pracujte v pulzech a nádobu předem vychlaďte, teplo bazalku zčerná.',
      'Na pizzu ho dávejte až po upečení, lžičkou přes sýr.',
    ],
    isPreset: true,
  },
  {
    id: 6,
    name: 'Dýňový krém s máslem a šalvějí',
    base: 'vegetable',
    description: 'Podzimní základ místo rajčat. Dýně Hokkaido se peče i se slupkou a rozmixuje se s máslem, šalvějí a smetanou do hustého sametového krému. Hodí se k fior di latte, gorgonzole, pancettě a praženým dýňovým semínkům.',
    prepTimeMinutes: 15,
    cookTimeMinutes: 40,
    yieldText: 'cca 6 pizz (70 g na pizzu)',
    ingredients: [
      { name: 'Dýně Hokkaido se slupkou, na měsíčky', amount: '600 g' },
      { name: 'Extra panenský olivový olej', amount: '2 lžíce' },
      { name: 'Sůl a černý pepř', amount: 'dle chuti' },
      { name: 'Máslo', amount: '30 g' },
      { name: 'Šalvěj (čerstvá, nebo 1 lžička sušené)', amount: '6 lístků' },
      { name: 'Smetana ke šlehání 33 %', amount: '100 ml' },
    ],
    instructions: [
      'Dýni zbavte semínek, nakrájejte na měsíčky i se slupkou, pokapejte olejem, osolte a opepřete.',
      'Pečte na plechu při 200 °C 30–35 minut, dokud nezměkne a okraje nezkaramelizují.',
      'Na másle nechte zpěnit šalvěj, dokud máslo nezačne vonět po oříšcích.',
      'Dýni rozmixujte se šalvějovým máslem a smetanou do hladka. Krém má být hustý jako hummus, řídký by pizzu rozmočil.',
      'Dochuťte solí a pepřem a nechte vychladnout.',
      'Rozetřete na těsto místo rajčatové omáčky.',
    ],
    isPreset: true,
  },
];
