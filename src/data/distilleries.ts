// Handmatig samengestelde profielen. Regio's en smaakindelingen zijn indicatief:
// - Regio's volgen de gangbare whiskyregio-indeling, niet een officiële grens.
// - Rokerigheid en smaak beschrijven de typische huisstijl van de standaardreeks, geen beoordeling.
// - Coördinaten zijn afgerond op ca. 1 km nauwkeurig (plaats van de distilleerderij).
// - Oprichtingsjaren zijn de algemeen vermelde jaren; bij twijfel is geen jaar opgenomen.

import { SWA_DISTILLERIES } from './swa-distilleries';

export type RegionId = 'speyside' | 'highland' | 'islay' | 'islands' | 'lowland' | 'campbeltown';
export type SmokeLevel = 'licht' | 'matig' | 'sterk';
export type FlavourId = 'fruitig' | 'bloemig' | 'zoet' | 'kruidig' | 'rijk' | 'maritiem';

export interface Whisky {
  name: string;
  note: string;
}

export interface Distillery {
  slug: string;
  name: string;
  region: RegionId;
  place: string;
  lon: number;
  lat: number;
  founded?: number;
  smoke?: SmokeLevel;
  flavours?: FlavourId[];
  summary?: string;
  whiskies?: Whisky[];
}

export const REGIONS: { id: RegionId; label: string; blurb: string }[] = [
  { id: 'speyside', label: 'Speyside', blurb: 'Dichte concentratie distilleerderijen rond de rivier Spey in het noordoosten; vaak zacht, fruitig en zoet.' },
  { id: 'highland', label: 'Highlands', blurb: 'Grote, gevarieerde regio; stijlen lopen uiteen van bloemig en fruitig tot rijk en kustachtig.' },
  { id: 'islay', label: 'Islay', blurb: 'Eiland aan de westkust, vooral bekend om getorfde, rokerige en maritieme whisky.' },
  { id: 'islands', label: 'Eilanden', blurb: 'Praktische verzamelgroep voor de overige eilanden (zoals Skye, Orkney, Jura en Arran); geen eenduidige stijl.' },
  { id: 'lowland', label: 'Lowlands', blurb: 'Zuidelijk Schotland; doorgaans lichter en zachter van karakter.' },
  { id: 'campbeltown', label: 'Campbeltown', blurb: 'Kleine regio op het schiereiland Kintyre, historisch een belangrijk whiskycentrum.' },
];

export const SMOKE_LEVELS: { id: SmokeLevel; label: string; hint: string }[] = [
  { id: 'licht', label: 'Licht of geen', hint: 'Weinig tot geen turfrook in de standaardreeks' },
  { id: 'matig', label: 'Matig', hint: 'Duidelijk merkbare, maar niet overheersende rook' },
  { id: 'sterk', label: 'Uitgesproken', hint: 'Rook en turf staan centraal' },
];

export const FLAVOURS: { id: FlavourId; label: string }[] = [
  { id: 'fruitig', label: 'Fruitig' },
  { id: 'bloemig', label: 'Bloemig' },
  { id: 'zoet', label: 'Zoet (honing, vanille)' },
  { id: 'kruidig', label: 'Kruidig' },
  { id: 'rijk', label: 'Rijk (sherry, gedroogd fruit)' },
  { id: 'maritiem', label: 'Maritiem (zout)' },
];

const CURATED_DISTILLERIES: Distillery[] = [
  {
    slug: 'glenfiddich', name: 'Glenfiddich', region: 'speyside', place: 'Dufftown', lon: -3.129, lat: 57.454, founded: 1887,
    smoke: 'licht', flavours: ['fruitig', 'bloemig', 'zoet'],
    summary: 'Speyside-distilleerderij in Dufftown met een zachte, fruitige huisstijl.',
    whiskies: [
      { name: 'Glenfiddich 12 Year Old', note: 'Toegankelijke standaardfles; vaak omschreven met peer en lichte vanille.' },
      { name: 'Glenfiddich 15 Year Old', note: 'Gerijpt volgens een solera-systeem.' },
      { name: 'Glenfiddich 18 Year Old', note: 'Ouder en dieper, met meer eikenhout.' },
    ],
  },
  {
    slug: 'the-macallan', name: 'The Macallan', region: 'speyside', place: 'Craigellachie', lon: -3.208, lat: 57.482, founded: 1824,
    smoke: 'licht', flavours: ['rijk', 'kruidig', 'zoet'],
    summary: 'Speyside-distilleerderij bij Craigellachie, bekend om rijping op sherryvaten.',
    whiskies: [
      { name: 'Sherry Oak 12 Years Old', note: 'Rijpe sherrystijl met gedroogd fruit en kruiden.' },
      { name: 'Double Cask 12 Years Old', note: 'Rijping op zowel Amerikaanse als Europese sherryvaten.' },
      { name: 'Sherry Oak 18 Years Old', note: 'Rijker en dieper dan de jongere uitvoeringen.' },
    ],
  },
  {
    slug: 'the-glenlivet', name: 'The Glenlivet', region: 'speyside', place: 'Ballindalloch', lon: -3.365, lat: 57.341, founded: 1824,
    smoke: 'licht', flavours: ['fruitig', 'bloemig', 'zoet'],
    summary: 'Distilleerderij in Glenlivet; algemeen genoemd als een van de eerste officieel gelicentieerde distilleerderijen in de Highlands.',
    whiskies: [
      { name: 'The Glenlivet 12 Year Old', note: 'Licht en fruitig, met bloemige tonen.' },
      { name: 'The Glenlivet 15 Year Old', note: 'Gerijpt deels op Franse eik.' },
      { name: 'The Glenlivet 18 Year Old', note: 'Voller van smaak met meer houtinvloed.' },
    ],
  },
  {
    slug: 'aberlour', name: 'Aberlour', region: 'speyside', place: 'Aberlour', lon: -3.229, lat: 57.465, founded: 1879,
    smoke: 'licht', flavours: ['rijk', 'zoet', 'kruidig'],
    summary: 'Speyside-distilleerderij in het plaatsje Aberlour met een sherryachtige, zoete stijl.',
    whiskies: [
      { name: 'Aberlour 12 Year Old Double Cask', note: 'Rijping op ex-bourbon- en sherryvaten.' },
      { name: "Aberlour A'bunadh", note: 'Cask strength-whisky op sherryvaten; krachtig en rijk.' },
      { name: 'Aberlour 16 Year Old Double Cask', note: 'Ouder, rond en zoet.' },
    ],
  },
  {
    slug: 'glenmorangie', name: 'Glenmorangie', region: 'highland', place: 'Tain', lon: -4.065, lat: 57.815, founded: 1843,
    smoke: 'licht', flavours: ['bloemig', 'fruitig', 'zoet'],
    summary: 'Noordelijke Highland-distilleerderij bij Tain met een licht en bloemig profiel.',
    whiskies: [
      { name: 'Glenmorangie The Original (10 jaar)', note: 'Fris, citrus en vanille.' },
      { name: 'Glenmorangie Lasanta', note: 'Afgerond op sherryvaten.' },
      { name: 'Glenmorangie Quinta Ruban', note: 'Afgerond op portvaten.' },
      { name: "Glenmorangie Nectar d'Or", note: 'Afgerond op Sauternes-wijnvaten.' },
    ],
  },
  {
    slug: 'dalmore', name: 'The Dalmore', region: 'highland', place: 'Alness', lon: -4.249, lat: 57.69, founded: 1839,
    smoke: 'licht', flavours: ['rijk', 'kruidig', 'fruitig'],
    summary: 'Distilleerderij aan de Cromarty Firth met een rijke, vaak sherrygetinte stijl.',
    whiskies: [
      { name: 'The Dalmore 12 Year Old', note: 'Rijping deels op sherryvaten; vaak omschreven met sinaasappel en chocolade.' },
      { name: 'The Dalmore 15 Year Old', note: 'Meerdere vattypes, voller en donkerder.' },
      { name: 'The Dalmore Cigar Malt', note: 'Rijke, krachtige uitvoering.' },
    ],
  },
  {
    slug: 'oban', name: 'Oban', region: 'highland', place: 'Oban', lon: -5.474, lat: 56.413, founded: 1794,
    smoke: 'licht', flavours: ['maritiem', 'fruitig', 'kruidig'],
    summary: 'Kleine kustdistilleerderij in het centrum van Oban, aan de westkust van de Highlands.',
    whiskies: [
      { name: 'Oban 14 Year Old', note: 'Mix van fruit, zeezout en een vleugje rook.' },
      { name: 'Oban Little Bay', note: 'Rijping op kleinere vaten; zachter en zoeter.' },
    ],
  },
  {
    slug: 'edradour', name: 'Edradour', region: 'highland', place: 'Pitlochry', lon: -3.72, lat: 56.716, founded: 1825,
    smoke: 'licht', flavours: ['rijk', 'zoet', 'kruidig'],
    summary: 'Kleine distilleerderij bij Pitlochry in Perthshire, vaak genoemd als een van de kleinste van Schotland.',
    whiskies: [
      { name: 'Edradour 10 Year Old', note: 'Ronde, noterige stijl met sherryinvloed.' },
      { name: 'Ballechin 10 Year Old', note: 'Aparte, zwaar getorfde stijl van dezelfde distilleerderij.' },
    ],
  },
  {
    slug: 'old-pulteney', name: 'Old Pulteney', region: 'highland', place: 'Wick', lon: -3.088, lat: 58.439, founded: 1826,
    smoke: 'licht', flavours: ['maritiem', 'zoet', 'fruitig'],
    summary: 'Distilleerderij in Wick, een van de noordelijkste op het Schotse vasteland; geliefd om een zilte, kustachtige toets.',
    whiskies: [
      { name: 'Old Pulteney 12 Year Old', note: 'Zoete maltigheid met een lichte zilte afdronk.' },
      { name: 'Old Pulteney 18 Year Old', note: 'Voller, met rijker eikenhout en gedroogd fruit.' },
    ],
  },
  {
    slug: 'laphroaig', name: 'Laphroaig', region: 'islay', place: 'Port Ellen, Islay', lon: -6.152, lat: 55.628, founded: 1815,
    smoke: 'sterk', flavours: ['maritiem', 'kruidig'],
    summary: 'Distilleerderij aan de zuidkust van Islay met een uitgesproken rokerige en medicinale stijl.',
    whiskies: [
      { name: 'Laphroaig 10 Year Old', note: 'Turfrook, zeewier en iodium.' },
      { name: 'Laphroaig Quarter Cask', note: 'Gerijpt op kleinere vaten; vaak iets zachter en zoeter.' },
    ],
  },
  {
    slug: 'ardbeg', name: 'Ardbeg', region: 'islay', place: 'Port Ellen, Islay', lon: -6.109, lat: 55.641, founded: 1815,
    smoke: 'sterk', flavours: ['maritiem', 'zoet'],
    summary: 'Zuidkust van Islay; krachtig getorfd, maar met een opvallende zoete kant.',
    whiskies: [
      { name: 'Ardbeg Ten', note: 'Rook, citrus en vanille.' },
      { name: 'Ardbeg Uigeadail', note: 'Mix van oudere whisky en sherryvaten.' },
      { name: 'Ardbeg Corryvreckan', note: 'Cask strength; krachtig en kruidig.' },
    ],
  },
  {
    slug: 'bowmore', name: 'Bowmore', region: 'islay', place: 'Bowmore, Islay', lon: -6.29, lat: 55.757, founded: 1779,
    smoke: 'matig', flavours: ['maritiem', 'zoet', 'fruitig'],
    summary: 'Distilleerderij in het gelijknamige dorp aan Loch Indaal; een balans tussen rook, citrus en honing.',
    whiskies: [
      { name: 'Bowmore 12 Year Old', note: 'Matige rook, citrus en honing.' },
      { name: 'Bowmore 15 Year Old Darkest', note: 'Extra rijping op sherryvaten; zachter en rijker.' },
      { name: 'Bowmore 18 Year Old', note: 'Ronder, minder scherp, met gedroogd fruit.' },
    ],
  },
  {
    slug: 'bunnahabhain', name: 'Bunnahabhain', region: 'islay', place: 'Port Askaig, Islay', lon: -6.128, lat: 55.887, founded: 1881,
    smoke: 'licht', flavours: ['rijk', 'maritiem', 'zoet'],
    summary: 'Noordoostkust van Islay; de standaardreeks is bekend als ongetorfd en zacht, met een kustachtige noot.',
    whiskies: [
      { name: 'Bunnahabhain 12 Year Old', note: 'Noterig en licht zilt, vrijwel zonder turfrook.' },
      { name: 'Bunnahabhain 18 Year Old', note: 'Rijker, met sherryachtige tonen.' },
    ],
  },
  {
    slug: 'talisker', name: 'Talisker', region: 'islands', place: 'Carbost, Isle of Skye', lon: -6.357, lat: 57.303, founded: 1830,
    smoke: 'matig', flavours: ['maritiem', 'kruidig'],
    summary: 'Distilleerderij op Skye, aan Loch Harport; peperig en zilt met rook.',
    whiskies: [
      { name: 'Talisker 10 Year Old', note: 'Peper, zeezout en rook.' },
      { name: 'Talisker Storm', note: 'Krachtiger en meer rokerig.' },
      { name: 'Talisker 18 Year Old', note: 'Ouder en zachter, met rijker fruit.' },
    ],
  },
  {
    slug: 'highland-park', name: 'Highland Park', region: 'islands', place: 'Kirkwall, Orkney', lon: -2.96, lat: 58.969, founded: 1798,
    smoke: 'matig', flavours: ['zoet', 'kruidig', 'rijk'],
    summary: 'Distilleerderij bij Kirkwall op Orkney; algemeen bekend om honing en heiderook.',
    whiskies: [
      { name: 'Highland Park 12 Year Old', note: 'Honing, rook en wat kruiden.' },
      { name: 'Highland Park 18 Year Old', note: 'Voller en rijker van smaak.' },
    ],
  },
  {
    slug: 'jura', name: 'Jura', region: 'islands', place: 'Craighouse, Isle of Jura', lon: -5.945, lat: 55.832,
    smoke: 'licht', flavours: ['fruitig', 'zoet', 'kruidig'],
    summary: 'Enige distilleerderij van Jura, in het dorp Craighouse. De reeks bevat ook licht getorfde uitvoeringen.',
    whiskies: [
      { name: 'Jura Origin (10 jaar)', note: 'Licht, fruitig en zacht.' },
      { name: 'Jura Superstition', note: 'Licht getorfde uitvoering in de reeks.' },
    ],
  },
  {
    slug: 'arran', name: 'Arran', region: 'islands', place: 'Lochranza, Isle of Arran', lon: -5.296, lat: 55.709, founded: 1995,
    smoke: 'licht', flavours: ['fruitig', 'zoet'],
    summary: 'Relatief jonge distilleerderij in Lochranza; de standaardreeks is fris en fruitig.',
    whiskies: [
      { name: 'Arran 10 Year Old', note: 'Fruitig met vanille.' },
      { name: 'Arran Machrie Moor', note: 'Getorfde uitvoering van dezelfde distilleerderij.' },
    ],
  },
  {
    slug: 'springbank', name: 'Springbank', region: 'campbeltown', place: 'Campbeltown', lon: -5.607, lat: 55.424, founded: 1828,
    smoke: 'matig', flavours: ['maritiem', 'fruitig', 'kruidig'],
    summary: 'Distilleerderij in Campbeltown met een zilte, complexe huisstijl; ook Longrow (getorfd) en Hazelburn (ongetorfd) komen hier vandaan.',
    whiskies: [
      { name: 'Springbank 10 Year Old', note: 'Licht getorfd, zilt en fruitig.' },
      { name: 'Longrow', note: 'Sterker getorfde stijl van Springbank.' },
      { name: 'Hazelburn', note: 'Ongetorfde stijl van Springbank.' },
    ],
  },
  {
    slug: 'auchentoshan', name: 'Auchentoshan', region: 'lowland', place: 'Clydebank', lon: -4.442, lat: 55.926, founded: 1823,
    smoke: 'licht', flavours: ['fruitig', 'zoet', 'bloemig'],
    summary: 'Lowland-distilleerderij bij Glasgow, bekend om drievoudige distillatie en een lichte, zachte stijl.',
    whiskies: [
      { name: 'Auchentoshan American Oak', note: 'Rijping op ex-bourbonvaten; fris en zacht.' },
      { name: 'Auchentoshan 12 Year Old', note: 'Licht met citrus en noten.' },
      { name: 'Auchentoshan Three Wood', note: 'Rijping op drie vattypes; rijker.' },
    ],
  },
  {
    slug: 'glenkinchie', name: 'Glenkinchie', region: 'lowland', place: 'Pencaitland, East Lothian', lon: -2.899, lat: 55.868, founded: 1837,
    smoke: 'licht', flavours: ['bloemig', 'kruidig'],
    summary: 'Lowland-distilleerderij ten zuidoosten van Edinburgh met een lichte, bloemige stijl.',
    whiskies: [
      { name: 'Glenkinchie 12 Year Old', note: 'Gras, bloemen en een droge afdronk.' },
      { name: 'Glenkinchie Distillers Edition', note: 'Afgerond op amontilladovaten.' },
    ],
  },
  {
    slug: 'bladnoch', name: 'Bladnoch', region: 'lowland', place: 'Bladnoch, Wigtown', lon: -4.437, lat: 54.859, founded: 1817,
    smoke: 'licht', flavours: ['bloemig', 'fruitig', 'zoet'],
    summary: 'Distilleerderij in Dumfries and Galloway, de zuidelijkste distilleerderij in deze atlas.',
    whiskies: [
      { name: 'Bladnoch Samsara', note: 'Rijping op ex-bourbon en rode wijnvaten.' },
      { name: 'Bladnoch Talia', note: 'Licht en zacht van karakter.' },
    ],
  },
];

export const DISTILLERIES: Distillery[] = [
  ...CURATED_DISTILLERIES,
  ...SWA_DISTILLERIES.filter((source) =>
    !CURATED_DISTILLERIES.some((curated) => curated.slug === source.slug),
  ),
];

export const getDistillery = (slug: string | undefined) => DISTILLERIES.find((d) => d.slug === slug);
export const regionLabel = (id: RegionId) => REGIONS.find((r) => r.id === id)!.label;
export const smokeLabel = (id: SmokeLevel) => SMOKE_LEVELS.find((s) => s.id === id)!.label;
export const flavourLabel = (id: FlavourId) => FLAVOURS.find((f) => f.id === id)!.label;
