/* Cookinary – Rezepte
   SEED_RECIPES sind die Startrezepte. Beim ersten Öffnen werden sie einmalig zu „deinen“
   Rezepten (im Browser gespeichert). Danach kannst du sie in der App bearbeiten und löschen.
   Neue Rezepte legst du am einfachsten in der App über „Rezept hinzufügen“ an.

   Aufbau eines Rezepts:
   id      eindeutiger Kurzname ohne Leerzeichen
   img     Foto, z. B. 'img/shakshuka.jpg' (optional, sonst wird das Emoji gezeigt)
   kind    Kategorie (z. B. Hauptgericht, Frühstück, Suppe, Beilage, Dessert)
   time    Minuten insgesamt, serves = Portionen, level = Leicht / Mittel / Anspruchsvoll
   heat    Schärfe 0–4
   groups  Zutatengruppen; jede Zutat: q = Menge (Zahl oder null), u = Einheit, n = Name,
           cat = Einkaufsbereich (siehe SHOP_CATS), note = kleine Notiz
   steps   t = Überschrift, d = Text, min = Minuten für einen Timer (optional).
           {{anbraten}} im Text verlinkt eine Technik aus den Grundlagen. */

const SHOP_CATS = {
  gemuese: { name: 'Obst & Gemüse', icon: 'leaf' },
  fleisch: { name: 'Fleisch & Fisch', icon: 'flame' },
  milch: { name: 'Milch & Eier', icon: 'drop' },
  vorrat: { name: 'Vorrat', icon: 'pot' },
  gewuerz: { name: 'Gewürze', icon: 'salt' },
  brot: { name: 'Brot & Backen', icon: 'bowl' },
  sonst: { name: 'Sonstiges', icon: 'cart' }
};

const KINDS = ['Hauptgericht', 'Frühstück', 'Suppe', 'Beilage', 'Salat', 'Snack', 'Dessert', 'Getränk'];

// Fest eingebaute Rezepte (aktuell keine – alles liegt in deinen eigenen Rezepten)
const RECIPES = [];

const SEED_RECIPES = [
  {
    id: 'shakshuka', img: 'img/shakshuka.jpg',
    title: 'Shakshuka', kind: 'Frühstück', emoji: '🍳', c1: '#34d399', c2: '#2563eb',
    desc: 'Eier, sanft gegart in einer würzigen Tomaten-Paprika-Sauce. Ein Pfannengericht für Frühstück oder Abendessen.',
    time: 30, serves: 2, level: 'Leicht', heat: 2, tags: ['Vegetarisch', 'Eine Pfanne'], techs: ['anschwitzen', 'koecheln', 'pochieren'],
    groups: [
      { name: 'Sauce', items: [
        { q: 2, u: 'EL', n: 'Olivenöl', cat: 'vorrat' },
        { q: 1, u: '', n: 'Zwiebel', cat: 'gemuese', note: 'in Streifen' },
        { q: 2, u: '', n: 'rote Paprika', cat: 'gemuese', note: 'in Streifen' },
        { q: 2, u: 'Zehen', n: 'Knoblauch', cat: 'gemuese' },
        { q: 1, u: 'TL', n: 'Kreuzkümmel', cat: 'gewuerz' },
        { q: 1, u: 'TL', n: 'Paprikapulver edelsüß', cat: 'gewuerz' },
        { q: 1, u: 'EL', n: 'Tomatenmark', cat: 'vorrat' },
        { q: 400, u: 'g', n: 'stückige Tomaten', cat: 'vorrat', note: '1 Dose' }
      ] },
      { name: 'Zum Fertigstellen', items: [
        { q: 4, u: '', n: 'Eier', cat: 'milch' },
        { q: 0.5, u: 'Bund', n: 'Petersilie', cat: 'gemuese' },
        { q: null, u: '', n: 'Salz & Pfeffer', cat: 'gewuerz', note: 'nach Geschmack' }
      ] }
    ],
    steps: [
      { t: 'Gemüse anschwitzen', d: 'Öl in einer Pfanne erhitzen. Zwiebel und Paprika bei mittlerer Hitze {{anschwitzen}}, bis sie weich sind.', min: 8 },
      { t: 'Würzen', d: 'Knoblauch, Kreuzkümmel, Paprikapulver und Tomatenmark dazugeben und eine Minute mitrösten, bis es duftet.' },
      { t: 'Sauce köcheln', d: 'Tomaten dazugeben, salzen und pfeffern. Ohne Deckel {{koecheln}}, bis die Sauce etwas eindickt.', min: 10 },
      { t: 'Eier garen', d: 'Mit einem Löffel vier Mulden formen, die Eier hineinschlagen. Deckel drauf und die Eier in der Sauce {{pochieren}}, bis das Eiweiß fest und das Eigelb noch weich ist.', min: 6 },
      { t: 'Servieren', d: 'Mit gehackter Petersilie bestreuen und direkt aus der Pfanne mit Brot servieren.' }
    ],
    tips: [
      { h: 'Eigelb weich halten', p: 'Pfanne vom Herd nehmen, sobald das Eiweiß nicht mehr glasig ist. Die Resthitze gart weiter.' },
      { h: 'Mehr Tiefe', p: 'Eine Prise Zucker oder ein Spritzer Zitrone gleicht saure Tomaten aus.' }
    ],
    swaps: [
      { h: 'Vegan', p: 'Statt Eiern Kichererbsen und Tofuwürfel in der Sauce erwärmen.' },
      { h: 'Mit Käse', p: 'Zum Schluss Feta darüberbröseln.' }
    ]
  },
  {
    id: 'linsen-dal', img: 'img/linsen-dal.jpg',
    title: 'Roter Linsen-Dal', kind: 'Hauptgericht', emoji: '🍲', c1: '#22c55e', c2: '#0ea5e9',
    desc: 'Cremiger Dal aus roten Linsen mit Ingwer, Kurkuma und einem knisternden Gewürzöl obendrauf.',
    time: 35, serves: 4, level: 'Leicht', heat: 2, tags: ['Vegan', 'Günstig', 'Meal Prep'], techs: ['anschwitzen', 'koecheln', 'roesten'],
    groups: [
      { name: 'Dal', items: [
        { q: 250, u: 'g', n: 'rote Linsen', cat: 'vorrat' },
        { q: 1, u: '', n: 'Zwiebel', cat: 'gemuese', note: 'fein gewürfelt' },
        { q: 20, u: 'g', n: 'Ingwer', cat: 'gemuese', note: 'gerieben' },
        { q: 3, u: 'Zehen', n: 'Knoblauch', cat: 'gemuese' },
        { q: 1, u: 'TL', n: 'Kurkuma', cat: 'gewuerz' },
        { q: 400, u: 'ml', n: 'Kokosmilch', cat: 'vorrat' },
        { q: 600, u: 'ml', n: 'Wasser oder Brühe', cat: 'vorrat' }
      ] },
      { name: 'Gewürzöl', items: [
        { q: 2, u: 'EL', n: 'Öl', cat: 'vorrat' },
        { q: 1, u: 'TL', n: 'Kreuzkümmel ganz', cat: 'gewuerz' },
        { q: 2, u: '', n: 'getrocknete Chilis', cat: 'gewuerz' },
        { q: 0.5, u: '', n: 'Zitrone', cat: 'gemuese', note: 'Saft' }
      ] }
    ],
    steps: [
      { t: 'Linsen waschen', d: 'Linsen in einem Sieb abspülen, bis das Wasser klar ist.' },
      { t: 'Aromaten', d: 'Zwiebel in etwas Öl {{anschwitzen}}. Ingwer, Knoblauch und Kurkuma kurz mitbraten.', min: 6 },
      { t: 'Köcheln', d: 'Linsen, Kokosmilch und Wasser dazugeben. Sanft {{koecheln}}, bis die Linsen zerfallen. Ab und zu umrühren.', min: 20 },
      { t: 'Gewürzöl', d: 'Öl in einer kleinen Pfanne heiß werden lassen, Kreuzkümmel und Chilis darin {{roesten}}, bis es knistert und duftet.', min: 1 },
      { t: 'Abschmecken', d: 'Dal mit Salz und Zitronensaft abschmecken, das Gewürzöl darübergießen und mit Reis servieren.' }
    ],
    tips: [ { h: 'Konsistenz', p: 'Dal dickt beim Stehen nach. Zum Aufwärmen einen Schuss Wasser zugeben.' } ],
    swaps: [ { h: 'Ohne Kokos', p: 'Kokosmilch durch mehr Brühe ersetzen und am Ende 1 EL Butter einrühren.' } ]
  },
  {
    id: 'kraeuter-haehnchen', img: 'img/kraeuter-haehnchen.jpg',
    title: 'Knuspriges Hähnchen mit Joghurt-Kräuter-Sauce', kind: 'Hauptgericht', emoji: '🍗', c1: '#10b981', c2: '#1d4ed8',
    desc: 'Hähnchenschenkel mit krosser Haut, dazu eine frische, grüne Joghurtsauce.',
    time: 40, serves: 2, level: 'Mittel', heat: 0, tags: ['Proteinreich', 'Ofen'], techs: ['anbraten', 'ruhen'],
    groups: [
      { name: 'Hähnchen', items: [
        { q: 4, u: '', n: 'Hähnchenschenkel mit Haut', cat: 'fleisch', note: 'ohne Knochen' },
        { q: 1, u: 'EL', n: 'Öl', cat: 'vorrat' },
        { q: 1, u: 'TL', n: 'Paprikapulver', cat: 'gewuerz' },
        { q: null, u: '', n: 'Salz & Pfeffer', cat: 'gewuerz' }
      ] },
      { name: 'Sauce', items: [
        { q: 200, u: 'g', n: 'griechischer Joghurt', cat: 'milch' },
        { q: 1, u: 'Bund', n: 'Kräuter (Petersilie, Dill, Minze)', cat: 'gemuese' },
        { q: 1, u: 'Zehe', n: 'Knoblauch', cat: 'gemuese' },
        { q: 0.5, u: '', n: 'Zitrone', cat: 'gemuese' }
      ] }
    ],
    steps: [
      { t: 'Vorbereiten', d: 'Hähnchen trocken tupfen und rundum mit Salz, Pfeffer und Paprika würzen. Ofen auf 200 °C vorheizen.' },
      { t: 'Haut knusprig braten', d: 'Schenkel mit der Hautseite nach unten in eine kalte Pfanne mit Öl legen, dann bei mittlerer Hitze {{anbraten}}, bis die Haut goldbraun ist.', min: 10 },
      { t: 'Im Ofen fertig garen', d: 'Wenden und im Ofen garen, bis das Fleisch innen 80 °C erreicht.', min: 12 },
      { t: 'Sauce', d: 'Kräuter fein hacken und mit Joghurt, geriebenem Knoblauch, Zitronensaft und Salz verrühren.' },
      { t: 'Ruhen lassen', d: 'Hähnchen kurz {{ruhen}} lassen, dann mit der Sauce servieren.', min: 5 }
    ],
    tips: [ { h: 'Kalte Pfanne', p: 'Startet die Haut in der kalten Pfanne, schmilzt das Fett langsam aus und sie wird gleichmäßig knusprig.' } ],
    swaps: [ { h: 'Vegetarisch', p: 'Statt Hähnchen dicke Blumenkohlscheiben braten und im Ofen garen.' } ]
  },
  {
    id: 'rinder-ragu', img: 'img/rinder-ragu.jpg',
    title: 'Geschmortes Rinder-Ragù mit Rosmarin', kind: 'Hauptgericht', emoji: '🥘', c1: '#14b8a6', c2: '#1e40af',
    desc: 'Rindfleisch, stundenlang in Rotwein und Tomaten geschmort, bis es zerfällt. Mit Rosmarin, zu breiten Nudeln oder Polenta.',
    time: 190, serves: 4, level: 'Mittel', heat: 0, tags: ['Schmorgericht', 'Wochenende', 'Proteinreich'], techs: ['anbraten', 'anschwitzen', 'schmoren'],
    groups: [
      { name: 'Ragù', items: [
        { q: 1000, u: 'g', n: 'Rindfleisch zum Schmoren', cat: 'fleisch', note: 'Schulter oder Wade, in 3-cm-Würfeln' },
        { q: 3, u: 'EL', n: 'Olivenöl', cat: 'vorrat' },
        { q: 2, u: '', n: 'Zwiebeln', cat: 'gemuese', note: 'fein gewürfelt' },
        { q: 2, u: '', n: 'Karotten', cat: 'gemuese', note: 'fein gewürfelt' },
        { q: 2, u: 'Stangen', n: 'Staudensellerie', cat: 'gemuese', note: 'fein gewürfelt' },
        { q: 4, u: 'Zehen', n: 'Knoblauch', cat: 'gemuese' },
        { q: 2, u: 'EL', n: 'Tomatenmark', cat: 'vorrat' },
        { q: 250, u: 'ml', n: 'trockener Rotwein', cat: 'sonst' },
        { q: 800, u: 'g', n: 'stückige Tomaten', cat: 'vorrat', note: '2 Dosen' },
        { q: 300, u: 'ml', n: 'Rinderbrühe', cat: 'vorrat' },
        { q: 3, u: 'Zweige', n: 'Rosmarin', cat: 'gemuese' },
        { q: 2, u: '', n: 'Lorbeerblätter', cat: 'gewuerz' },
        { q: null, u: '', n: 'Salz & Pfeffer', cat: 'gewuerz', note: 'nach Geschmack' }
      ] },
      { name: 'Dazu', items: [
        { q: 400, u: 'g', n: 'Pappardelle', cat: 'vorrat', note: 'oder Polenta' },
        { q: 40, u: 'g', n: 'Parmesan', cat: 'milch', note: 'frisch gerieben' }
      ] }
    ],
    steps: [
      { t: 'Fleisch anbraten', d: 'Fleisch trocken tupfen und salzen. In einem schweren Topf im heißen Öl portionsweise rundum kräftig {{anbraten}}, dann herausnehmen. Nicht zu viel auf einmal, sonst kocht es statt zu bräunen.', min: 12 },
      { t: 'Gemüse anschwitzen', d: 'Zwiebeln, Karotten und Sellerie im Bratfett {{anschwitzen}}, bis sie weich sind und leicht Farbe nehmen. Knoblauch kurz mitbraten.', min: 8 },
      { t: 'Tomatenmark rösten', d: 'Tomatenmark einrühren und unter Rühren mitbraten, bis es dunkler wird. Mit dem Rotwein ablöschen und den Bratensatz vom Boden lösen. Fast vollständig einkochen lassen.', min: 4 },
      { t: 'Schmoren', d: 'Fleisch samt Saft zurück in den Topf geben. Tomaten, Brühe, Rosmarin und Lorbeer dazu. Aufkochen, dann zugedeckt bei kleinster Hitze {{schmoren}}, bis das Fleisch mit der Gabel zerfällt. Ab und zu umrühren.', min: 150 },
      { t: 'Zerzupfen & einkochen', d: 'Rosmarinzweige und Lorbeer entfernen. Fleisch im Topf mit zwei Gabeln zerzupfen. Ohne Deckel noch etwas einkochen, bis die Sauce sämig ist. Mit Salz und Pfeffer abschmecken.', min: 15 },
      { t: 'Servieren', d: 'Pappardelle in Salzwasser bissfest kochen, mit dem Ragù mischen und mit Parmesan servieren.' }
    ],
    tips: [
      { h: 'Am Vortag kochen', p: 'Ragù schmeckt am nächsten Tag noch besser. Abkühlen lassen, kalt stellen und langsam aufwärmen.' },
      { h: 'Im Ofen schmoren', p: 'Statt auf dem Herd zugedeckt bei 150 °C in den Ofen stellen. So brennt nichts an.' }
    ],
    swaps: [
      { h: 'Ohne Wein', p: 'Rotwein durch Brühe mit 1 EL Balsamico ersetzen.' },
      { h: 'Mit Lamm', p: 'Lammschulter statt Rind verwenden, dann etwas mehr Rosmarin nehmen.' }
    ]
  },
  {
    id: 'gemuesereis', img: 'img/gemuesereis.jpg',
    title: 'Bunter Gemüsereis', kind: 'Beilage', emoji: '🍚', c1: '#4ade80', c2: '#0284c7',
    desc: 'Lockerer Basmatireis mit dreierlei Paprika, Erbsen und Petersilie. Als Beilage oder schnelles Hauptgericht.',
    time: 35, serves: 4, level: 'Leicht', heat: 0, tags: ['Vegetarisch', 'Schnell', 'Günstig'], techs: ['anschwitzen', 'ruhen'],
    groups: [
      { name: 'Reis', items: [
        { q: 300, u: 'g', n: 'Basmatireis', cat: 'vorrat' },
        { q: 450, u: 'ml', n: 'Wasser', cat: 'vorrat' },
        { q: 1, u: 'TL', n: 'Salz', cat: 'gewuerz' }
      ] },
      { name: 'Gemüse', items: [
        { q: 2, u: 'EL', n: 'Öl', cat: 'vorrat' },
        { q: 1, u: '', n: 'rote Zwiebel', cat: 'gemuese', note: 'fein gewürfelt' },
        { q: 1, u: '', n: 'rote Paprika', cat: 'gemuese', note: 'gewürfelt' },
        { q: 1, u: '', n: 'gelbe Paprika', cat: 'gemuese', note: 'gewürfelt' },
        { q: 1, u: '', n: 'grüne Paprika', cat: 'gemuese', note: 'gewürfelt' },
        { q: 150, u: 'g', n: 'Erbsen', cat: 'gemuese', note: 'tiefgekühlt' },
        { q: 1, u: 'Zehe', n: 'Knoblauch', cat: 'gemuese' },
        { q: 1, u: 'EL', n: 'Butter', cat: 'milch' },
        { q: 0.5, u: 'Bund', n: 'Petersilie', cat: 'gemuese', note: 'gehackt' },
        { q: null, u: '', n: 'Pfeffer', cat: 'gewuerz' }
      ] }
    ],
    steps: [
      { t: 'Reis waschen', d: 'Reis in einem Sieb abspülen, bis das Wasser klar bleibt. So wird er locker und klebt nicht.' },
      { t: 'Reis garen', d: 'Reis mit Wasser und Salz aufkochen, dann zugedeckt bei kleinster Hitze garen, bis das Wasser aufgesogen ist. Deckel nicht anheben.', min: 12 },
      { t: 'Ruhen lassen', d: 'Topf vom Herd ziehen und den Reis zugedeckt {{ruhen}} lassen.', min: 10 },
      { t: 'Gemüse braten', d: 'Währenddessen Zwiebel im Öl {{anschwitzen}}. Paprika und Knoblauch dazugeben und bei mittlerer Hitze braten, bis die Paprika bissfest ist.', min: 5 },
      { t: 'Erbsen', d: 'Erbsen dazugeben und mitbraten, bis sie heiß sind.', min: 3 },
      { t: 'Mischen', d: 'Reis mit einer Gabel auflockern, mit Butter und dem Gemüse mischen. Petersilie unterheben, mit Salz und Pfeffer abschmecken.' }
    ],
    tips: [ { h: 'Reste vom Vortag', p: 'Mit kaltem, gekochtem Reis vom Vortag wird das Gericht noch lockerer. Dann einfach alles zusammen in der Pfanne braten.' } ],
    swaps: [
      { h: 'Als Hauptgericht', p: 'Zwei Rühreier oder gebratene Hähnchenstreifen untermischen.' },
      { h: 'Vegan', p: 'Butter durch einen Schuss Olivenöl ersetzen.' }
    ]
  },
  {
    id: 'hack-paprika-pfanne', img: 'img/hack-paprika-pfanne.jpg',
    title: 'Hackfleisch-Paprika-Pfanne', kind: 'Hauptgericht', emoji: '🫑', c1: '#2dd4bf', c2: '#3b82f6',
    desc: 'Rinderhack mit reichlich Zwiebeln, Paprika und Knoblauch in Tomatensauce. Schnell, deftig, alles in einer Pfanne.',
    time: 30, serves: 3, level: 'Leicht', heat: 1, tags: ['Eine Pfanne', 'Schnell', 'Proteinreich'], techs: ['anbraten', 'anschwitzen', 'koecheln'],
    groups: [
      { name: 'Pfanne', items: [
        { q: 500, u: 'g', n: 'Rinderhack', cat: 'fleisch' },
        { q: 2, u: 'EL', n: 'Öl', cat: 'vorrat' },
        { q: 3, u: '', n: 'Zwiebeln', cat: 'gemuese', note: 'in groben Stücken' },
        { q: 2, u: '', n: 'rote Paprika', cat: 'gemuese', note: 'in Streifen' },
        { q: 4, u: 'Zehen', n: 'Knoblauch', cat: 'gemuese', note: 'in Scheiben' },
        { q: 1, u: 'EL', n: 'Tomatenmark', cat: 'vorrat' },
        { q: 400, u: 'g', n: 'stückige Tomaten', cat: 'vorrat', note: '1 Dose' },
        { q: 1, u: 'TL', n: 'Paprikapulver edelsüß', cat: 'gewuerz' },
        { q: 1, u: 'TL', n: 'Oregano getrocknet', cat: 'gewuerz' },
        { q: 0.5, u: 'TL', n: 'Chiliflocken', cat: 'gewuerz' },
        { q: null, u: '', n: 'Salz & Pfeffer', cat: 'gewuerz', note: 'nach Geschmack' }
      ] },
      { name: 'Dazu', items: [
        { q: 0.5, u: 'Bund', n: 'Petersilie', cat: 'gemuese' },
        { q: null, u: '', n: 'Reis oder Fladenbrot', cat: 'sonst' }
      ] }
    ],
    steps: [
      { t: 'Hack anbraten', d: 'Öl in einer großen Pfanne stark erhitzen. Hack darin krümelig {{anbraten}}, bis es braun ist und die Flüssigkeit verdampft. Salzen.', min: 7 },
      { t: 'Gemüse dazu', d: 'Zwiebeln und Paprika dazugeben und bei mittlerer Hitze {{anschwitzen}}, bis die Zwiebeln glasig sind.', min: 6 },
      { t: 'Würzen', d: 'Knoblauch, Tomatenmark, Paprikapulver, Oregano und Chili einrühren und eine Minute mitbraten.', min: 1 },
      { t: 'Köcheln', d: 'Tomaten dazugeben, einmal aufkochen und ohne Deckel {{koecheln}}, bis die Sauce eingedickt ist.', min: 12 },
      { t: 'Servieren', d: 'Mit Salz und Pfeffer abschmecken, mit Petersilie bestreuen und mit Reis oder Fladenbrot servieren.' }
    ],
    tips: [ { h: 'Richtig braun', p: 'Das Hack erst wenden, wenn es unten eine Kruste hat. Die Röststoffe machen den Geschmack.' } ],
    swaps: [
      { h: 'Vegetarisch', p: 'Hack durch 250 g rote Linsen (gekocht) oder Sojahack ersetzen.' },
      { h: 'Überbacken', p: 'Zum Schluss Käse darüberstreuen und zugedeckt schmelzen lassen.' }
    ]
  },
  {
    id: 'pulled-pork-burger', img: 'img/pulled-pork-burger.jpg',
    title: 'Pulled-Pork-Burger mit Rucola und Krautsalat', kind: 'Hauptgericht', emoji: '🍔', c1: '#06b6d4', c2: '#6366f1',
    desc: 'Schweineschulter, langsam im Ofen gegart, bis sie zerfällt. Im Brioche-Brötchen mit Krautsalat, Rucola und scharfer Mayo.',
    time: 360, serves: 6, level: 'Mittel', heat: 1, tags: ['Ofen', 'Wochenende', 'Für Gäste'], techs: ['schmoren', 'ruhen'],
    groups: [
      { name: 'Pulled Pork', items: [
        { q: 1500, u: 'g', n: 'Schweineschulter ohne Knochen', cat: 'fleisch' },
        { q: 2, u: 'EL', n: 'brauner Zucker', cat: 'brot' },
        { q: 1, u: 'EL', n: 'Paprikapulver geräuchert', cat: 'gewuerz' },
        { q: 2, u: 'TL', n: 'Salz', cat: 'gewuerz' },
        { q: 1, u: 'TL', n: 'Knoblauchpulver', cat: 'gewuerz' },
        { q: 1, u: 'TL', n: 'Pfeffer', cat: 'gewuerz' },
        { q: 0.5, u: 'TL', n: 'Chilipulver', cat: 'gewuerz' },
        { q: 200, u: 'ml', n: 'Apfelsaft', cat: 'sonst' },
        { q: 150, u: 'ml', n: 'BBQ-Sauce', cat: 'vorrat' }
      ] },
      { name: 'Krautsalat', items: [
        { q: 300, u: 'g', n: 'Weißkohl', cat: 'gemuese', note: 'fein gehobelt' },
        { q: 1, u: '', n: 'Karotte', cat: 'gemuese', note: 'geraspelt' },
        { q: 3, u: 'EL', n: 'Mayonnaise', cat: 'vorrat' },
        { q: 1, u: 'EL', n: 'Apfelessig', cat: 'vorrat' },
        { q: 1, u: 'TL', n: 'Zucker', cat: 'brot' }
      ] },
      { name: 'Zum Belegen', items: [
        { q: 6, u: '', n: 'Brioche-Burgerbrötchen', cat: 'brot', note: 'mit Sesam' },
        { q: 2, u: 'Handvoll', n: 'Rucola', cat: 'gemuese' },
        { q: 4, u: 'EL', n: 'Mayonnaise', cat: 'vorrat' },
        { q: 1, u: 'TL', n: 'Sriracha', cat: 'vorrat', note: 'oder andere Chilisauce' }
      ] }
    ],
    steps: [
      { t: 'Einreiben', d: 'Zucker und alle Gewürze mischen. Das Fleisch rundum kräftig damit einreiben. Am besten zugedeckt über Nacht im Kühlschrank ziehen lassen, mindestens aber 1 Stunde.' },
      { t: 'Langsam garen', d: 'Ofen auf 140 °C vorheizen. Fleisch in einen Bräter legen, Apfelsaft angießen, Deckel drauf und {{schmoren}}, bis es innen 92–95 °C erreicht und sich leicht zerzupfen lässt.', min: 300 },
      { t: 'Krautsalat', d: 'Kohl mit etwas Salz kräftig durchkneten, bis er weicher wird. Karotte, Mayonnaise, Essig und Zucker untermischen und ziehen lassen.' },
      { t: 'Ruhen lassen', d: 'Fleisch aus dem Ofen nehmen und zugedeckt {{ruhen}} lassen.', min: 15 },
      { t: 'Zerzupfen', d: 'Fett entfernen, das Fleisch mit zwei Gabeln zerzupfen. Mit BBQ-Sauce und etwas Bratensaft aus dem Bräter mischen.' },
      { t: 'Brötchen rösten', d: 'Brötchen aufschneiden und mit der Schnittfläche in einer trockenen Pfanne goldbraun rösten.', min: 2 },
      { t: 'Belegen', d: 'Mayonnaise mit Sriracha verrühren und auf die Brötchen streichen. Rucola, reichlich Pulled Pork und Krautsalat daraufgeben, Deckel drauf.' }
    ],
    tips: [
      { h: 'Geduld lohnt sich', p: 'Bei 70–80 °C Kerntemperatur stockt die Temperatur oft lange. Nicht höher drehen: genau dann wird das Bindegewebe weich.' },
      { h: 'Reste', p: 'Pulled Pork lässt sich portionsweise einfrieren und passt auch in Wraps oder auf Nachos.' }
    ],
    swaps: [
      { h: 'Schneller', p: 'Im Schnellkochtopf mit Apfelsaft etwa 75 Minuten garen.' },
      { h: 'Mit Rind', p: 'Rinderschulter statt Schwein verwenden (Pulled Beef), gleiche Zeit.' }
    ]
  },
  {
    id: 'chili-con-carne', img: 'img/chili-con-carne.jpg',
    title: 'Chili con Carne', kind: 'Hauptgericht', emoji: '🌶️', c1: '#22c55e', c2: '#1d4ed8',
    desc: 'Würziges Chili mit Rinderhack, Kidneybohnen und einem Stück Zartbitterschokolade für die Tiefe.',
    time: 75, serves: 4, level: 'Leicht', heat: 3, tags: ['Eintopf', 'Meal Prep', 'Proteinreich'], techs: ['anbraten', 'anschwitzen', 'roesten', 'koecheln'],
    groups: [
      { name: 'Chili', items: [
        { q: 500, u: 'g', n: 'Rinderhack', cat: 'fleisch' },
        { q: 2, u: 'EL', n: 'Öl', cat: 'vorrat' },
        { q: 2, u: '', n: 'Zwiebeln', cat: 'gemuese', note: 'gewürfelt' },
        { q: 1, u: '', n: 'rote Paprika', cat: 'gemuese', note: 'gewürfelt' },
        { q: 3, u: 'Zehen', n: 'Knoblauch', cat: 'gemuese' },
        { q: 2, u: 'EL', n: 'Tomatenmark', cat: 'vorrat' },
        { q: 2, u: 'TL', n: 'Kreuzkümmel gemahlen', cat: 'gewuerz' },
        { q: 2, u: 'TL', n: 'Paprikapulver geräuchert', cat: 'gewuerz' },
        { q: 1, u: 'TL', n: 'Chilipulver', cat: 'gewuerz' },
        { q: 1, u: 'TL', n: 'Oregano getrocknet', cat: 'gewuerz' },
        { q: 800, u: 'g', n: 'stückige Tomaten', cat: 'vorrat', note: '2 Dosen' },
        { q: 200, u: 'ml', n: 'Rinderbrühe', cat: 'vorrat' },
        { q: 2, u: 'Dosen', n: 'Kidneybohnen', cat: 'vorrat', note: 'je 400 g, abgespült' },
        { q: 20, u: 'g', n: 'Zartbitterschokolade', cat: 'sonst' },
        { q: null, u: '', n: 'Salz & Pfeffer', cat: 'gewuerz', note: 'nach Geschmack' }
      ] },
      { name: 'Toppings', items: [
        { q: 150, u: 'g', n: 'saure Sahne', cat: 'milch' },
        { q: 1, u: '', n: 'Limette', cat: 'gemuese' },
        { q: 0.5, u: 'Bund', n: 'Koriander', cat: 'gemuese', note: 'oder Frühlingszwiebeln' }
      ] }
    ],
    steps: [
      { t: 'Hack anbraten', d: 'Öl in einem großen Topf stark erhitzen. Hack darin krümelig {{anbraten}}, bis es kräftig braun ist.', min: 8 },
      { t: 'Gemüse', d: 'Zwiebeln und Paprika dazugeben und {{anschwitzen}}, bis die Zwiebeln weich sind.', min: 5 },
      { t: 'Gewürze rösten', d: 'Knoblauch, Tomatenmark und alle Gewürze dazugeben und unter Rühren kurz {{roesten}}, bis es duftet.', min: 1 },
      { t: 'Köcheln', d: 'Tomaten und Brühe dazugeben, salzen. Halb zugedeckt bei kleiner Hitze {{koecheln}}, ab und zu umrühren.', min: 40 },
      { t: 'Bohnen & Schokolade', d: 'Bohnen und Schokolade unterrühren und weitere Minuten köcheln, bis das Chili schön dick ist.', min: 10 },
      { t: 'Servieren', d: 'Mit Salz, Pfeffer und etwas Limettensaft abschmecken. Mit saurer Sahne und Koriander servieren, dazu Reis, Brot oder Tortillachips.' }
    ],
    tips: [
      { h: 'Schärfe steuern', p: 'Lieber mit wenig Chili anfangen und am Ende nachschärfen. Zu scharf? Mehr saure Sahne und ein Spritzer Limette helfen.' },
      { h: 'Am nächsten Tag', p: 'Wie die meisten Schmorgerichte schmeckt Chili aufgewärmt noch besser.' }
    ],
    swaps: [
      { h: 'Sin Carne', p: 'Hack durch eine Mischung aus Linsen und gewürfelter Süßkartoffel ersetzen.' },
      { h: 'Mit Mais', p: 'Eine Dose Mais zusammen mit den Bohnen dazugeben.' }
    ]
  },
  {
    id: 'kabuli-palau', img: 'img/kabuli-palau.jpg',
    title: 'Kabuli Palau mit Rind', kind: 'Hauptgericht', emoji: '🍛', c1: '#10b981', c2: '#2563eb',
    desc: 'Afghanischer Festtagsreis: zartes Rindfleisch unter würzigem Basmati, obendrauf karamellisierte Karotten und Rosinen.',
    time: 150, serves: 4, level: 'Mittel', heat: 0, tags: ['Afghanisch', 'Für Gäste', 'Wochenende'], techs: ['anbraten', 'schmoren', 'ruhen'],
    groups: [
      { name: 'Fleisch', items: [
        { q: 700, u: 'g', n: 'Rindfleisch zum Schmoren', cat: 'fleisch', note: 'Schulter, in großen Würfeln' },
        { q: 4, u: 'EL', n: 'Öl', cat: 'vorrat' },
        { q: 2, u: '', n: 'Zwiebeln', cat: 'gemuese', note: 'fein gewürfelt' },
        { q: 1000, u: 'ml', n: 'Wasser', cat: 'vorrat' },
        { q: 1.5, u: 'TL', n: 'Salz', cat: 'gewuerz' }
      ] },
      { name: 'Reis', items: [
        { q: 400, u: 'g', n: 'Basmatireis', cat: 'vorrat' },
        { q: 1, u: 'TL', n: 'Kreuzkümmel gemahlen', cat: 'gewuerz' },
        { q: 1, u: 'TL', n: 'Kardamom gemahlen', cat: 'gewuerz' },
        { q: 0.5, u: 'TL', n: 'Zimt', cat: 'gewuerz' },
        { q: 0.5, u: 'TL', n: 'schwarzer Pfeffer', cat: 'gewuerz' }
      ] },
      { name: 'Topping', items: [
        { q: 3, u: '', n: 'Karotten', cat: 'gemuese', note: 'in feinen Stiften' },
        { q: 80, u: 'g', n: 'Rosinen', cat: 'vorrat' },
        { q: 1, u: 'EL', n: 'Zucker', cat: 'brot' },
        { q: 2, u: 'EL', n: 'Öl', cat: 'vorrat' },
        { q: 40, u: 'g', n: 'Mandelstifte', cat: 'vorrat', note: 'optional' }
      ] }
    ],
    steps: [
      { t: 'Reis einweichen', d: 'Reis mehrmals waschen, bis das Wasser klar ist, dann in kaltem Wasser einweichen.', min: 30 },
      { t: 'Zwiebeln bräunen', d: 'Öl in einem schweren Topf erhitzen, Zwiebeln darin dunkelbraun braten. Sie geben dem Palau seine Farbe, also nicht zu früh aufhören, aber nicht verbrennen lassen.', min: 12 },
      { t: 'Fleisch anbraten', d: 'Fleisch dazugeben und rundum {{anbraten}}.', min: 8 },
      { t: 'Schmoren', d: 'Wasser und Salz dazugeben, aufkochen und zugedeckt bei kleiner Hitze {{schmoren}}, bis das Fleisch weich ist.', min: 75 },
      { t: 'Topping', d: 'Karotten im Öl mit dem Zucker bei mittlerer Hitze braten, bis sie weich sind und leicht karamellisieren. Rosinen und Mandeln eine Minute mitbraten, bis die Rosinen aufgehen. Beiseitestellen.', min: 6 },
      { t: 'Reis kochen', d: 'Fleisch aus der Brühe nehmen. Die Brühe auf etwa 650 ml auffüllen oder einkochen, Gewürze einrühren und aufkochen. Abgetropften Reis hineingeben und offen kochen, bis die Flüssigkeit fast verschwunden ist.', min: 8 },
      { t: 'Dämpfen', d: 'Fleisch in den Reis drücken, Karotten und Rosinen obendrauf verteilen. Deckel mit einem Küchentuch umwickeln, fest auflegen und bei kleinster Hitze dämpfen.', min: 25 },
      { t: 'Servieren', d: 'Kurz {{ruhen}} lassen. Reis mit dem Fleisch auf eine große Platte geben, Karotten und Rosinen obenauf anrichten.', min: 5 }
    ],
    tips: [
      { h: 'Locker statt klebrig', p: 'Waschen und Einweichen sind wichtig. Beim Dämpfen den Deckel nicht anheben.' },
      { h: 'Farbe', p: 'Je dunkler die Zwiebeln, desto brauner und aromatischer wird der Reis.' }
    ],
    swaps: [
      { h: 'Mit Lamm', p: 'Klassisch wird Kabuli Palau mit Lamm gekocht. Gleiche Zeiten.' },
      { h: 'Vegetarisch', p: 'Fleisch weglassen, Reis in Gemüsebrühe kochen und Kichererbsen untermischen.' }
    ]
  },
  {
    id: 'mantu', img: 'img/mantu.jpg',
    title: 'Mantu – Teigtaschen mit Joghurt und Tomatensauce', kind: 'Hauptgericht', emoji: '🥟', c1: '#2dd4bf', c2: '#1e40af',
    desc: 'Gedämpfte afghanische Teigtaschen mit Rinderhack-Zwiebel-Füllung, dazu Knoblauchjoghurt, Tomatensauce und getrocknete Minze.',
    time: 110, serves: 4, level: 'Anspruchsvoll', heat: 1, tags: ['Afghanisch', 'Für Gäste'], techs: ['ruhen', 'anschwitzen', 'koecheln'],
    groups: [
      { name: 'Teig', items: [
        { q: 300, u: 'g', n: 'Mehl', cat: 'brot' },
        { q: 1, u: '', n: 'Ei', cat: 'milch' },
        { q: 120, u: 'ml', n: 'Wasser', cat: 'vorrat', note: 'lauwarm' },
        { q: 0.5, u: 'TL', n: 'Salz', cat: 'gewuerz' }
      ] },
      { name: 'Füllung', items: [
        { q: 400, u: 'g', n: 'Rinderhack', cat: 'fleisch' },
        { q: 2, u: '', n: 'Zwiebeln', cat: 'gemuese', note: 'sehr fein gewürfelt' },
        { q: 1, u: 'TL', n: 'Koriander gemahlen', cat: 'gewuerz' },
        { q: 1, u: 'TL', n: 'Salz', cat: 'gewuerz' },
        { q: 0.5, u: 'TL', n: 'Pfeffer', cat: 'gewuerz' }
      ] },
      { name: 'Tomatensauce', items: [
        { q: 2, u: 'EL', n: 'Öl', cat: 'vorrat' },
        { q: 1, u: '', n: 'Zwiebel', cat: 'gemuese', note: 'fein gewürfelt' },
        { q: 2, u: 'EL', n: 'Tomatenmark', cat: 'vorrat' },
        { q: 200, u: 'g', n: 'passierte Tomaten', cat: 'vorrat' },
        { q: 1, u: 'TL', n: 'Paprikapulver', cat: 'gewuerz' },
        { q: 100, u: 'ml', n: 'Wasser', cat: 'vorrat' }
      ] },
      { name: 'Joghurt & Topping', items: [
        { q: 300, u: 'g', n: 'Joghurt', cat: 'milch', note: 'am besten griechisch' },
        { q: 1, u: 'Zehe', n: 'Knoblauch', cat: 'gemuese', note: 'gerieben' },
        { q: 1, u: 'EL', n: 'getrocknete Minze', cat: 'gewuerz' },
        { q: 1, u: 'TL', n: 'Paprikapulver oder Chiliflocken', cat: 'gewuerz' }
      ] }
    ],
    steps: [
      { t: 'Teig kneten', d: 'Mehl, Ei, Salz und Wasser zu einem glatten, festen Teig kneten. In Folie gewickelt {{ruhen}} lassen.', min: 30 },
      { t: 'Füllung', d: 'Hack mit den Zwiebeln, Koriander, Salz und Pfeffer gut verkneten.' },
      { t: 'Formen', d: 'Teig sehr dünn ausrollen und in Quadrate von etwa 10 cm schneiden. Je einen Teelöffel Füllung in die Mitte setzen, zwei gegenüberliegende Ecken zusammendrücken, dann die anderen beiden Ecken daran festdrücken.' },
      { t: 'Dämpfen', d: 'Dämpfeinsatz einölen, Mantu mit etwas Abstand hineinsetzen und über kochendem Wasser zugedeckt dämpfen, bis die Füllung gar ist.', min: 30 },
      { t: 'Tomatensauce', d: 'Währenddessen die Zwiebel im Öl {{anschwitzen}}. Tomatenmark und Paprika kurz mitbraten, Tomaten und Wasser dazugeben und {{koecheln}}. Salzen.', min: 10 },
      { t: 'Joghurt', d: 'Joghurt mit Knoblauch und einer Prise Salz glatt rühren.' },
      { t: 'Anrichten', d: 'Etwas Joghurt auf eine Platte streichen, Mantu daraufsetzen, mit Tomatensauce und dem restlichen Joghurt beträufeln. Mit Minze und Paprika bestreuen.' }
    ],
    tips: [
      { h: 'Dünner Teig', p: 'Je dünner der Teig, desto feiner die Mantu. Er sollte fast durchscheinend sein.' },
      { h: 'Einfrieren', p: 'Ungegarte Mantu auf einem Blech einfrieren, dann in einen Beutel geben. Gefroren 5 Minuten länger dämpfen.' }
    ],
    swaps: [
      { h: 'Abkürzung', p: 'Statt selbst gemachtem Teig fertige Wan-Tan-Blätter aus dem Asialaden verwenden.' },
      { h: 'Klassische Sauce', p: 'In Afghanistan kommen oft gekochte gelbe Linsen oder etwas Hack mit in die Tomatensauce.' }
    ]
  },
  {
    id: 'weisse-bohnen', img: 'img/weisse-bohnen.jpg',
    title: 'Weiße Bohnen in Tomatensauce mit Rind', kind: 'Hauptgericht', emoji: '🫘', c1: '#34d399', c2: '#0ea5e9',
    desc: 'Cremige weiße Bohnen mit zartem Rindfleisch, Spitzpaprika und Tomatenmark – ein einfacher, wärmender Eintopf.',
    time: 120, serves: 4, level: 'Leicht', heat: 1, tags: ['Eintopf', 'Günstig', 'Vorbereiten am Vortag'], techs: ['anbraten', 'anschwitzen', 'koecheln'],
    groups: [
      { name: 'Eintopf', items: [
        { q: 300, u: 'g', n: 'getrocknete weiße Bohnen', cat: 'vorrat', note: 'über Nacht eingeweicht' },
        { q: 250, u: 'g', n: 'Rindfleisch', cat: 'fleisch', note: 'in kleinen Würfeln' },
        { q: 2, u: 'EL', n: 'Öl', cat: 'vorrat' },
        { q: 1, u: '', n: 'Zwiebel', cat: 'gemuese', note: 'gewürfelt' },
        { q: 2, u: '', n: 'grüne Spitzpaprika', cat: 'gemuese', note: 'in Stücken' },
        { q: 2, u: 'EL', n: 'Tomatenmark', cat: 'vorrat' },
        { q: 1, u: 'EL', n: 'Paprikamark', cat: 'vorrat', note: 'optional' },
        { q: 1, u: 'TL', n: 'Paprikaflocken (Pul Biber)', cat: 'gewuerz' },
        { q: 1000, u: 'ml', n: 'heißes Wasser', cat: 'vorrat' },
        { q: null, u: '', n: 'Salz & Pfeffer', cat: 'gewuerz', note: 'erst am Ende' }
      ] },
      { name: 'Dazu', items: [
        { q: null, u: '', n: 'Reis oder frisches Brot', cat: 'sonst' }
      ] }
    ],
    steps: [
      { t: 'Bohnen vorbereiten', d: 'Die eingeweichten Bohnen abgießen und abspülen.' },
      { t: 'Fleisch anbraten', d: 'Öl in einem Topf erhitzen und das Fleisch darin rundum {{anbraten}}.', min: 6 },
      { t: 'Gemüse', d: 'Zwiebel und Spitzpaprika dazugeben und {{anschwitzen}}, bis die Zwiebel weich ist.', min: 5 },
      { t: 'Tomatenmark', d: 'Tomatenmark, Paprikamark und Paprikaflocken einrühren und eine Minute mitbraten.', min: 1 },
      { t: 'Köcheln', d: 'Bohnen und heißes Wasser dazugeben. Zugedeckt bei kleiner Hitze {{koecheln}}, bis die Bohnen weich und cremig sind. Bei Bedarf Wasser nachgießen.', min: 75 },
      { t: 'Abschmecken', d: 'Erst jetzt salzen und pfeffern und noch ein paar Minuten ziehen lassen. Mit Reis oder Brot servieren.', min: 5 }
    ],
    tips: [
      { h: 'Erst am Ende salzen', p: 'Salz zu Beginn kann die Bohnenschale fest halten. Deshalb erst würzen, wenn die Bohnen weich sind.' },
      { h: 'Cremiger', p: 'Eine Kelle Bohnen zerdrücken und wieder einrühren, das bindet die Sauce.' }
    ],
    swaps: [
      { h: 'Schnelle Version', p: '2 Dosen weiße Bohnen (abgespült) nehmen und nur 25 Minuten köcheln.' },
      { h: 'Vegetarisch', p: 'Fleisch weglassen und am Ende einen Schuss Olivenöl und Zitronensaft dazugeben.' }
    ]
  },
  // ---- Ab Version 3: Pizza (aus deinen Gemini-Versuchen) ----
  {
    id: 'pizza-biga', since: 3,
    title: 'Neapolitanische Pizza – 100 % Biga', kind: 'Hauptgericht', emoji: '🍕', c1: '#22c55e', c2: '#0ea5e9',
    desc: 'Dein finaler Pizzateig: 63 % Hydratation, Ballen à 270 g, Caputo Cuoco. Das ganze Mehl steckt im Biga – über 68 Stunden kalt geführt, für tiefes Aroma und starken Ofentrieb.',
    time: 4080, serves: 6, level: 'Anspruchsvoll', heat: 0, tags: ['Pizza', 'Teig', 'Vegetarisch', 'Vorbereiten'], techs: [],
    groups: [
      { name: 'Biga (Tag 1)', items: [
        { q: 1000, u: 'g', n: 'Caputo Cuoco Mehl', cat: 'brot', note: 'die komplette Mehlmenge' },
        { q: 460, u: 'g', n: 'Wasser', cat: 'vorrat', note: 'kalt – 46 % Hydratation' },
        { q: 1, u: 'g', n: 'Trockenhefe', cat: 'brot' }
      ] },
      { name: 'Hauptteig (Tag 3)', items: [
        { q: 170, u: 'g', n: 'Wasser', cat: 'vorrat', note: 'eiskalt' },
        { q: 25, u: 'g', n: 'Salz', cat: 'gewuerz' }
      ] },
      { name: 'Zum Backen (Tag 4)', items: [
        { q: null, u: '', n: 'Semola (Hartweizengrieß)', cat: 'brot', note: 'zum Ausziehen' },
        { q: null, u: '', n: 'Pizzasauce', cat: 'sonst', note: 'siehe Rezept „Pizzasauce (roh)“' },
        { q: null, u: '', n: 'Belag nach Wunsch', cat: 'sonst' }
      ] }
    ],
    steps: [
      { t: 'Tag 1 · Hefe lösen', d: 'Die Trockenhefe im kalten Wasser für den Biga (46 % der Mehlmenge) vollständig auflösen.' },
      { t: 'Tag 1 · Biga grob mischen', d: 'Das Hefewasser zum Mehl geben und 3–5 Minuten mit den Händen vermengen. Nicht glatt kneten! Die Masse soll trocken, bröselig und unfertig aussehen – wie grobe Streusel. Lose Mehlreste am Schüsselboden sind normal.', min: 5 },
      { t: 'Tag 1 · Anspringen lassen', d: 'Schüssel oder Box abdecken und 2 Stunden bei Raumtemperatur stehen lassen, damit die Hefe leicht aktiv wird.', min: 120 },
      { t: 'Tag 1–3 · Kalt reifen', d: 'Den Biga bei konstant 3 °C in den Kühlschrank stellen und bis Tag 3 ruhen lassen. Kein Eingreifen nötig – die Hefe arbeitet sehr langsam, Glutengerüst und Gäraromen entwickeln sich.' },
      { t: 'Tag 3 · Biga zerkleinern', d: 'Den kalten Biga in walnussgroße Stücke in die Rührschüssel zupfen.' },
      { t: 'Tag 3 · Anlösen', d: 'Das eiskalte Restwasser dazugeben, die Biga-Stücke darin einweichen und verkneten, bis sie sich verbinden.' },
      { t: 'Tag 3 · Kneten', d: 'Das Salz dazugeben und alles kräftig zu einem glatten, kompakten, geschmeidigen Teig auskneten.' },
      { t: 'Tag 3 · Ruhen & Falten', d: 'Den Teig abgedeckt 20 Minuten bei Raumtemperatur ruhen lassen. Danach 1–2 Durchgänge Stretch & Fold (dehnen und falten), um Spannung aufzubauen.', min: 20 },
      { t: 'Tag 3 · Ballen formen', d: 'Den Teig in 270-g-Stücke teilen, stramm rund schleifen und mit etwas Abstand in eine geschlossene Teigbox legen. Sofort wieder bei 3 °C in den Kühlschrank (kalte Stückgare).' },
      { t: 'Tag 4 · Akklimatisieren', d: 'Die Teigbox 2 bis 2,5 Stunden vor dem Backen aus dem Kühlschrank holen und geschlossen bei Raumtemperatur stehen lassen. Erst jetzt erwacht die Hefe: Die Ballen entspannen sich, werden weich und gewinnen an Volumen.', min: 120 },
      { t: 'Tag 4 · Garprobe', d: 'Leicht mit dem Finger auf einen Teigling drücken: Bleibt eine Delle, die langsam zurückfedert, ist der Teig startklar.' },
      { t: 'Tag 4 · Ausziehen & backen', d: 'Die Ballen vorsichtig auf Semola ausziehen, dabei den Rand nicht plattdrücken. Belegen und bei maximaler Hitze (ca. 450–475 °C) im Pizzaofen backen.' }
    ],
    tips: [
      { h: 'Kaltstarre', p: 'Bei 3 °C gehen die Ballen im Kühlschrank kaum sichtbar auf. Das ist richtig so – das Volumen kommt erst beim Akklimatisieren.' },
      { h: 'Teigboxen statt Folie', p: 'Für die Kühlschrankgare geschlossene Teigboxen nutzen, keine Frischhaltefolie – so breiten sich die Ballen ungehindert flach und rund aus.' },
      { h: 'Einfrieren', p: 'Geformte Ballen 15–20 Minuten anspringen lassen, rundherum dünn mit Öl bestreichen, locker luftdicht in Folie wickeln und sofort einfrieren. Durch das Öl lässt sich die Folie später rückstandslos abziehen.' },
      { h: 'Zeitplan', p: 'Beispiel: Dienstag 18:30 Biga ansetzen, Donnerstag 16:00 Hauptteig, Freitag 12:00 aus dem Kühlschrank, 14:00 backen. Im Bereich „Teig“ rechnet der Zeitplaner das für deinen Backtermin aus.' }
    ],
    swaps: [
      { h: 'Frischhefe', p: 'Statt 1 g Trockenhefe etwa 3 g Frischhefe pro kg Mehl verwenden.' },
      { h: 'Große Menge (3 kg)', p: 'Für 18 Ballen einfach die Portionen auf 18 stellen: 3.000 g Mehl, 1.380 g + 510 g Wasser, 3 g Hefe, 75 g Salz.' }
    ]
  },
  {
    id: 'pizzasauce-roh', since: 3,
    title: 'Pizzasauce (roh)', kind: 'Beilage', emoji: '🍅', c1: '#34d399', c2: '#2563eb',
    desc: 'Die neapolitanische Sauce ohne Kochen: nur geschälte Tomaten, genau 1 % Salz und Basilikum. Sie gart in 90 Sekunden im Ofen auf der Pizza.',
    time: 5, serves: 1, level: 'Leicht', heat: 0, tags: ['Pizza', 'Vegan', 'Ohne Kochen'], techs: [],
    groups: [
      { name: 'Sauce (1 Dose)', items: [
        { q: 400, u: 'g', n: 'geschälte Tomaten (Pelati)', cat: 'vorrat', note: 'Mutti oder Oro di Parma' },
        { q: 4, u: 'g', n: 'Salz', cat: 'gewuerz', note: 'genau 1 % vom Tomatengewicht' },
        { q: null, u: '', n: 'frisches Basilikum', cat: 'gemuese', note: 'nach Wunsch, gezupft' }
      ] }
    ],
    steps: [
      { t: 'Mischen', d: 'Tomaten in eine Schüssel geben, Salz und nach Wunsch gezupfte Basilikumblätter dazugeben.' },
      { t: 'Zerdrücken', d: 'Nur grob mit den Händen oder einer Gabel zerdrücken. Niemals pürieren – zerschlagene Kerne machen die Sauce bitter und wässrig.' },
      { t: 'Roh auftragen', d: 'Die Sauce kalt auf den ausgezogenen Teig streichen. Sie kocht im Ofen in rund 90 Sekunden perfekt durch.' }
    ],
    tips: [
      { h: 'Tomatenwahl', p: 'Mutti Pelati haben die beste Balance aus Süße und Säure und sind sämig, ohne viel wässrigen Saft.' },
      { h: 'Salz rechnen', p: 'Immer 1 % vom Tomatengewicht: 4 g auf eine 400-g-Dose, 50 g auf 5 kg Pelati. Mit den Portionen (= Dosen) rechnet das Rezept automatisch mit.' }
    ],
    swaps: []
  },
  // ---- Ab Version 4: Pizza mit Poolish und mit Autolyse ----
  {
    id: 'pizza-poolish', since: 4,
    title: 'Pizza – Poolish', kind: 'Hauptgericht', emoji: '🫧', c1: '#2dd4bf', c2: '#3b82f6',
    desc: 'Pizzateig mit 1:1-Vorteig: 300 g Mehl + 300 g Wasser reifen über Nacht, am Backtag kommen 700 g Mehl, 330 g Wasser und Salz dazu. 63 % Hydratation, 6 Ballen à 270 g.',
    time: 1230, serves: 6, level: 'Mittel', heat: 0, tags: ['Pizza', 'Teig', 'Vegetarisch', 'Vorbereiten'], techs: [],
    groups: [
      { name: 'Poolish (Vortag)', items: [
        { q: 300, u: 'g', n: 'Caputo Cuoco Mehl', cat: 'brot' },
        { q: 300, u: 'g', n: 'Wasser', cat: 'vorrat', note: 'Raumtemperatur' },
        { q: 1, u: 'g', n: 'Trockenhefe', cat: 'brot', note: '1–1,5 g (oder 3–4 g Frischhefe)' }
      ] },
      { name: 'Hauptteig (Backtag)', items: [
        { q: 700, u: 'g', n: 'Caputo Cuoco Mehl', cat: 'brot', note: 'Restmehl' },
        { q: 330, u: 'g', n: 'Wasser', cat: 'vorrat', note: 'kalt – gesamt 630 g' },
        { q: 25, u: 'g', n: 'Salz', cat: 'gewuerz' }
      ] },
      { name: 'Zum Backen', items: [
        { q: null, u: '', n: 'Semola (Hartweizengrieß)', cat: 'brot', note: 'zum Ausziehen' },
        { q: null, u: '', n: 'Pizzasauce', cat: 'sonst', note: 'siehe Rezept „Pizzasauce (roh)“' },
        { q: null, u: '', n: 'Belag nach Wunsch', cat: 'sonst' }
      ] }
    ],
    steps: [
      { t: 'Vortag · Poolish ansetzen', d: 'Trockenhefe im Wasser verrühren, die 300 g Mehl einrühren, bis ein dickflüssiger, blasiger Teig entsteht.' },
      { t: 'Vortag · Anspringen lassen', d: 'Abgedeckt 1–2 Stunden bei Raumtemperatur anspringen lassen.', min: 90 },
      { t: 'Vortag · Kalt reifen', d: '12–18 Stunden in den Kühlschrank stellen (alternativ komplett 12–16 Stunden bei kühler Raumtemperatur). Reif ist er, wenn er viele Bläschen hat, kuppelartig gewölbt ist und leicht wieder einfällt.' },
      { t: 'Backtag · Hauptteig mischen', d: 'Den reifen Poolish mit dem kalten Restwasser (330 g) verrühren. Das restliche Mehl (700 g) dazugeben und grob vermengen.' },
      { t: 'Backtag · Kurz ruhen', d: 'Den Teig 10–15 Minuten ruhen lassen.', min: 15 },
      { t: 'Backtag · Salz einkneten', d: 'Das Salz (25 g) dazugeben und alles zu einem glatten, geschmeidigen Teig auskneten.' },
      { t: 'Backtag · Stockgare', d: 'Den Teig 30–60 Minuten ruhen lassen, optional 1–2× Stretch & Fold.', min: 45 },
      { t: 'Backtag · Ballen formen', d: 'In 6 Ballen à ca. 270 g teilen, rund schleifen und in die Teigbox legen.' },
      { t: 'Backtag · Stückgare', d: 'Je nach Hefemenge und Temperatur 2–4 Stunden bis zur Backreife gehen lassen – oder für eine längere Führung kalt stellen und rechtzeitig akklimatisieren.', min: 180 },
      { t: 'Backen', d: 'Die Ballen auf Semola ausziehen, belegen und im Pizzaofen backen.' }
    ],
    tips: [
      { h: 'Reife erkennen', p: 'Viele Bläschen, kuppelartig gewölbt und fällt leicht wieder ein – dann ist der Poolish bereit.' },
      { h: 'Im Vergleich', p: 'Poolish bringt Süße, gute Dehnbarkeit und eine schöne Kruste, ist aber weicher und klebriger zu handhaben als Biga.' }
    ],
    swaps: [
      { h: 'Frischhefe', p: 'Statt 1–1,5 g Trockenhefe etwa 3–4 g Frischhefe verwenden.' },
      { h: 'Ohne Kühlschrank', p: 'Den Poolish komplett 12–16 Stunden bei kühler Raumtemperatur reifen lassen – je wärmer, desto kürzer.' }
    ]
  },
  {
    id: 'pizza-autolyse', since: 4,
    title: 'Pizza – Autolyse', kind: 'Hauptgericht', emoji: '💧', c1: '#06b6d4', c2: '#6366f1',
    desc: 'Pizzateig ohne Vorteig: Mehl und Wasser ruhen erst, dann kommen Hefe und Salz dazu. Spart Knetzeit und macht den Teig sehr dehnbar. 63 % Hydratation, 6 Ballen à 270 g.',
    time: 300, serves: 6, level: 'Mittel', heat: 0, tags: ['Pizza', 'Teig', 'Vegetarisch', 'Am selben Tag'], techs: [],
    groups: [
      { name: 'Teig', items: [
        { q: 1000, u: 'g', n: 'Caputo Cuoco Mehl', cat: 'brot' },
        { q: 630, u: 'g', n: 'Wasser', cat: 'vorrat', note: '63 % Hydratation' },
        { q: 2, u: 'g', n: 'Trockenhefe', cat: 'brot', note: '2–3 g, je nach Dauer und Temperatur' },
        { q: 25, u: 'g', n: 'Salz', cat: 'gewuerz' },
        { q: null, u: '', n: 'Schluck Wasser', cat: 'vorrat', note: 'optional, 10–20 ml zum Anrühren der Hefe' }
      ] },
      { name: 'Zum Backen', items: [
        { q: null, u: '', n: 'Semola (Hartweizengrieß)', cat: 'brot', note: 'zum Ausziehen' },
        { q: null, u: '', n: 'Pizzasauce', cat: 'sonst', note: 'siehe Rezept „Pizzasauce (roh)“' },
        { q: null, u: '', n: 'Belag nach Wunsch', cat: 'sonst' }
      ] }
    ],
    steps: [
      { t: 'Autolyse starten', d: 'Mehl und Wasser nur so lange mischen, bis kein trockenes Mehl mehr zu sehen ist – es muss kein glatter Teig sein.' },
      { t: 'Ruhen lassen', d: 'Abgedeckt 30 Minuten bis 2 Stunden ruhen lassen.', min: 60 },
      { t: 'Hefe & Salz einarbeiten', d: 'Die Trockenhefe (evtl. mit einem winzigen Schluck Wasser angerührt) und das Salz auf den Teig geben und gründlich einkneten, bis ein glatter, straffer Teig entsteht.' },
      { t: 'Stockgare & Falten', d: 'Abgedeckt ruhen lassen und zwischendurch 1–2× Stretch & Fold machen, damit der Teig Spannung aufbaut.' },
      { t: 'Ballen formen', d: 'In 6 Ballen à ca. 270 g portionieren, rund schleifen und in die Teigbox setzen.' },
      { t: 'Stückgare', d: 'Bis zur gewünschten Lockerheit gehen lassen – bei Raumtemperatur meist 2–4 Stunden, je nach Hefe und Raumtemperatur.', min: 180 },
      { t: 'Backen', d: 'Die Ballen ausziehen, belegen und im Pizzaofen backen.' }
    ],
    tips: [
      { h: 'Im Vergleich', p: 'Autolyse spart Knetzeit und macht den Teig super dehnbar und geschmeidig – ideal, wenn du unkompliziert und ohne mehrtägigen Vorteig backen willst.' }
    ],
    swaps: []
  },
  {
    id: 'banhmi', since: 5,
    title: 'Bánh mì', kind: 'Beilage', emoji: '🥖', c1: '#f59e0b', c2: '#ef4444',
    desc: 'Vietnamesisches Baguette mit Poolish und Autolyse (Test 2): außen glasig-splitternd, innen watteweich. 8 Stück – passend für ein Blech mit 4 Rillen in 2 Durchgängen.',
    time: 1050, serves: 8, level: 'Mittel', heat: 0, tags: ['Brot', 'Teig', 'Vegetarisch', 'Über Nacht'], techs: [],
    groups: [
      { name: 'Poolish (Vortag)', items: [
        { q: 130, u: 'g', n: 'Backfein Weizenmehl glatt (W480)', cat: 'brot' },
        { q: 70, u: 'g', n: 'Caputo Cuoco Mehl', cat: 'brot' },
        { q: 200, u: 'g', n: 'Wasser', cat: 'vorrat', note: 'lauwarm' },
        { q: 1, u: 'g', n: 'Trockenhefe', cat: 'brot', note: '1–2 g' }
      ] },
      { name: 'Autolyse (Backtag)', items: [
        { q: 260, u: 'g', n: 'Backfein Weizenmehl glatt (W480)', cat: 'brot' },
        { q: 140, u: 'g', n: 'Caputo Cuoco Mehl', cat: 'brot' },
        { q: 240, u: 'g', n: 'Wasser', cat: 'vorrat' }
      ] },
      { name: 'Hauptteig', items: [
        { q: 8, u: 'g', n: 'Trockenhefe', cat: 'brot' },
        { q: 10, u: 'g', n: 'Zucker', cat: 'vorrat' },
        { q: 9, u: 'g', n: 'Salz', cat: 'gewuerz', note: '9–10 g' },
        { q: 20, u: 'g', n: 'Butter', cat: 'milch', note: 'weich, 15–20 g' }
      ] }
    ],
    steps: [
      { t: 'Poolish ansetzen (Vortag)', d: 'Mehl, lauwarmes Wasser und Hefe klumpenfrei verrühren. Abgedeckt bei Raumtemperatur anspringen lassen.', min: 120 },
      { t: 'Über Nacht kühlen', d: 'Den Poolish über Nacht in den Kühlschrank stellen. Am Backtag ist er voller Bläschen und duftet säuerlich-malzig.' },
      { t: 'Autolyse', d: 'Mehl und Wasser für die Autolyse nur grob mischen – ohne Hefe, Salz, Zucker und Butter. Abgedeckt ruhen lassen (45–60 Min.).', min: 50 },
      { t: 'Hauptteig kneten', d: 'Poolish, restliche Hefe, Zucker und Salz zur Autolyse geben und 6–8 Minuten kneten. Die weiche Butter erst in den letzten 3–4 Minuten einarbeiten.', min: 7 },
      { t: 'Stockgare', d: 'Abgedeckt warm gehen lassen, bis sich der Teig deutlich vergrößert hat (45–60 Min.).', min: 50 },
      { t: 'Teilen', d: 'In 8 gleich große Stücke teilen, rund schleifen und abgedeckt entspannen lassen.', min: 10 },
      { t: 'Formen', d: 'Ohne Nudelholz: mit den Händen sanft oval drücken (ca. 1 cm), von der langen Seite straff aufrollen, Naht festdrücken und die Enden spitz rollen (22–25 cm). 4 Stück in die Rillen des Blechs, 4 auf Backpapier.' },
      { t: 'Stückgare & Ofen vorheizen', d: 'Richtig „puffy“ werden lassen (45–55 Min.). Inzwischen den Ofen auf 230 °C Ober-/Unterhitze vorheizen, eine leere feuerfeste Schale ganz unten mit aufheizen.', min: 50 },
      { t: 'Backen (1. Ladung)', d: 'Längs einschneiden, kräftig mit Wasser einsprühen, Blech in den Ofen und 100 ml kochendes Wasser in die Schale gießen, Tür sofort zu. Nach 10 Minuten kurz öffnen, Dampf ablassen und 5–7 Minuten goldbraun fertig backen.', min: 10 },
      { t: 'Backen (2. Ladung)', d: 'Die Teiglinge vom Backpapier aufs heiße Blech ziehen und genauso backen (Dampf nicht vergessen).', min: 10 },
      { t: 'Abkühlen', d: 'Auf einem Gitter 10–15 Minuten abkühlen lassen – erst dann knistert die Kruste.', min: 15 }
    ],
    tips: [
      { h: 'Mehl-Mischung', p: 'Caputo allein wird zäh, W480 allein zu schwach – die Mischung (65/35) bringt Elastizität und trotzdem eine zarte Krume.' },
      { h: 'Glasige Kruste', p: 'Viel Dampf in den ersten Minuten, danach Dampf ablassen. So wird die Kruste dünn und splittert.' }
    ],
    swaps: []
  }
];
