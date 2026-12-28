export interface Room {
  id: string;
  name: string;
  short: string;
  era: string;
  intro: string;
  story: string;
  meta: { label: string; value: string }[];
  /** SVG passage path (stroke) */
  path?: string;
  passageWidth?: number;
  /** SVG chamber rectangle */
  rect?: { x: number; y: number; w: number; h: number };
  /** Label anchor in the diagram */
  badge: { x: number; y: number };
}

/** Tour order; geometry is a schematic cross-section of a Great-Pyramid-like monument. */
export const ROOMS: Room[] = [
  {
    id: 'entree',
    name: 'De Ingang',
    short: 'Ingang',
    era: 'Noordzijde, ± 17 m boven de grond',
    intro: 'Een verborgen deur in een gladde kalksteenwand.',
    story:
      'Hier betrad het grafgevolg de piramide, voordat de deur voorgoed werd dichtgemetseld. De toegang zat met opzet onopvallend in het gepolijste mantelsteen, zodat grafrovers hem niet vonden. Het gat dat bezoekers nu gebruiken is later door een kalief uit de negende eeuw gehouwen; de echte ingang ligt er net boven.',
    meta: [
      { label: 'Ligging', value: 'Noordgevel' },
      { label: 'Hoogte', value: '± 17 m' },
      { label: 'Functie', value: 'Toegang' },
      { label: 'Bijzonder', value: 'Gekanteld steendak' },
    ],
    path: 'M234 250 L269 293',
    passageWidth: 16,
    badge: { x: 214, y: 238 },
  },
  {
    id: 'afdaling',
    name: 'De Afdaling',
    short: 'Afdaling',
    era: 'Een smalle gang van ± 105 m',
    intro: 'Bukkend de duisternis in, steeds dieper de rotsbodem in.',
    story:
      'De gang daalt onder een hoek van ruim 26 graden en is nauwelijks hoger dan een meter. Bouwers boorden hem met koperen gereedschap door kalksteen en de rots daaronder. Halverwege takt een tweede, stijgende gang af naar de bovenkamers, maar die was ooit afgesloten met enorme granietblokken.',
    meta: [
      { label: 'Lengte', value: '± 105 m' },
      { label: 'Helling', value: '± 26,5°' },
      { label: 'Hoogte', value: '± 1,2 m' },
      { label: 'Bijzonder', value: 'Vertakking naar boven' },
    ],
    path: 'M269 293 L440 505',
    passageWidth: 14,
    badge: { x: 330, y: 392 },
  },
  {
    id: 'onderaards',
    name: 'De Onderaardse Kamer',
    short: 'Onderaards',
    era: 'Ruim 30 m onder het maaiveld',
    intro: 'Een onaf vertrek, uitgehakt in rauwe rots.',
    story:
      'Aan het einde van de afdaling ligt een ruwe ruimte met een ongelijke vloer en een plafond dat nooit is gladgestreken. Waarschijnlijk veranderden de bouwers halverwege het plan: de koning zou hogerop worden bijgezet. Nu blijft dit de stilste plek van het hele monument.',
    meta: [
      { label: 'Afmeting', value: '± 14 × 8 m' },
      { label: 'Diepte', value: '± 30 m onder grond' },
      { label: 'Functie', value: 'Eerste grafplan?' },
      { label: 'Staat', value: 'Onvoltooid' },
    ],
    rect: { x: 440, y: 490, w: 100, h: 44 },
    badge: { x: 490, y: 512 },
  },
  {
    id: 'koningin',
    name: 'De Koninginnenkamer',
    short: 'Koninginnenkamer',
    era: 'Halverwege de piramide, ± 21 m hoog',
    intro: 'Een kleine, spitse ruimte aan het eind van een vlakke gang.',
    story:
      'Een horizontale gang leidt naar een kamer met een puntdak van kalksteen. Ondanks de naam lag hier waarschijnlijk geen koningin: de benaming is later bedacht. Twee smalle schachten, te nauw voor mensen, wijzen schuin omhoog; wat ze betekenden blijft een raadsel, misschien symbolisch voor de reis van de ziel.',
    meta: [
      { label: 'Afmeting', value: '± 5,8 × 5,2 m' },
      { label: 'Hoogte', value: '± 21 m boven basis' },
      { label: 'Dak', value: 'Spits kalksteen' },
      { label: 'Bijzonder', value: 'Twee smalle schachten' },
    ],
    path: 'M330 285 L400 285',
    passageWidth: 10,
    rect: { x: 400, y: 266, w: 58, h: 38 },
    badge: { x: 429, y: 285 },
  },
  {
    id: 'galerij',
    name: 'De Grote Galerij',
    short: 'Grote Galerij',
    era: 'Stijgende hal van ± 47 m',
    intro: 'Een hoge, trapsgewijs oplopende hal van geslepen steen.',
    story:
      'Zeven lagen kalksteen springen steeds iets naar binnen, zodat het gewelf als een omgekeerde trap boven je oprijst. Het is een van de meesterwerken van de Egyptische bouwkunst. Waarschijnlijk werden hier grote granietpluggen opgeslagen die na de begrafenis de gang achter de stoet afsloten.',
    meta: [
      { label: 'Lengte', value: '± 47 m' },
      { label: 'Hoogte', value: '± 8,6 m' },
      { label: 'Gewelf', value: '7 overkragende lagen' },
      { label: 'Helling', value: '± 26°' },
    ],
    path: 'M296 326 L330 285 L415 190',
    passageWidth: 22,
    badge: { x: 360, y: 252 },
  },
  {
    id: 'graf',
    name: 'De Grafkamer',
    short: 'Grafkamer',
    era: 'Het hart, ± 43 m boven de basis',
    intro: 'Rood graniet, een open sarcofaag en absolute stilte.',
    story:
      'In het hart van de piramide rust een rechthoekige kamer van gepolijst roze graniet. Boven het plafond liggen vijf lage ontlastingskamers om het gewicht van duizenden tonnen steen op te vangen. De lege sarcofaag zonder deksel is het enige meubilair: de koning en zijn schatten verdwenen al eeuwen geleden.',
    meta: [
      { label: 'Afmeting', value: '± 10,5 × 5,2 m' },
      { label: 'Hoogte', value: '± 5,8 m' },
      { label: 'Materiaal', value: 'Rood graniet' },
      { label: 'Bijzonder', value: 'Lege sarcofaag' },
    ],
    rect: { x: 412, y: 150, w: 64, h: 44 },
    badge: { x: 444, y: 172 },
  },
];
