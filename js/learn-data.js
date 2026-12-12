/* Cookinary – Grundlagen: Geschmack, Techniken, Schnitte, Temperaturen */

const TASTES = [
  { id: 'salzig', src: ['Meersalz & Fleur de Sel', 'Sojasauce, Miso', 'Sardellen, Fischsauce', 'Kapern, Oliven', 'Parmesan, Feta', 'Speck, Schinken'], c: '#0ea5e9', text: 'Salz verstärkt alle anderen Aromen und nimmt Bitterkeit die Spitze.', fix: ['Mehr Flüssigkeit oder ungesalzene Zutaten dazugeben', 'Säure (Zitrone, Essig) lenkt vom Salz ab', 'Etwas Sahne oder Joghurt rundet ab'], helps: 'Fade Gerichte, Tomaten, Kartoffeln' },
  { id: 'sauer', src: ['Zitrone, Limette', 'Essig (Wein, Apfel, Balsamico)', 'Joghurt, Buttermilch, Sauerrahm', 'Essiggurken, Eingelegtes', 'Sauerkraut, Kimchi', 'Tomaten, Weißwein'], c: '#84cc16', text: 'Säure macht Gerichte frisch und lebendig und schneidet durch Fett.', fix: ['Eine Prise Zucker oder Honig', 'Fett wie Butter oder Sahne', 'Eine Prise Natron in Tomatensaucen'], helps: 'Schwere Schmorgerichte, Fettes, Bohnen' },
  { id: 'süß', src: ['Zucker, Honig, Ahornsirup', 'Karamellisierte Zwiebeln', 'Karotten, Süßkartoffel, Kürbis', 'Reifes Obst, Trockenfrüchte', 'Ketchup, Marmelade', 'Balsamico-Reduktion'], c: '#f59e0b', text: 'Süße gleicht Säure und Schärfe aus und bringt Röstaromen hervor.', fix: ['Säure dazugeben', 'Salz', 'Etwas Bitteres wie Kakao oder Kaffee'], helps: 'Saure Tomaten, scharfe Currys' },
  { id: 'bitter', src: ['Zitrusschale', 'Kakao, dunkle Schokolade', 'Kaffee, Bier', 'Radicchio, Chicorée, Rucola', 'Walnüsse', 'Stark Geröstetes'], c: '#64748b', text: 'Bitter gibt Tiefe, wird aber schnell dominant.', fix: ['Salz unterdrückt Bitterkeit am stärksten', 'Süße', 'Fett'], helps: 'Sehr süße Desserts, Salate' },
  { id: 'umami', src: ['Tomatenmark, getrocknete Tomaten', 'Parmesan, Bergkäse', 'Pilze, v. a. getrocknete', 'Sojasauce, Miso', 'Sardellen, Fischsauce', 'Kräftige Brühe'], c: '#8b5cf6', text: 'Umami ist der herzhafte, „fleischige“ Geschmack aus Tomatenmark, Parmesan, Pilzen oder Sojasauce.', fix: ['Säure und frische Kräuter heben es auf', 'Mit Flüssigkeit strecken'], helps: 'Gemüsegerichte, Suppen, Saucen' },
  { id: 'scharf', src: ['Frische & getrocknete Chili', 'Pfeffer, Szechuanpfeffer', 'Ingwer', 'Senf, Kren, Wasabi', 'Harissa, Sambal, Gochujang', 'Chiliöl, Sriracha'], c: '#ef4444', text: 'Schärfe ist eigentlich ein Schmerzreiz, kein Geschmack. Sie wärmt und regt den Appetit an.', fix: ['Joghurt, Sahne oder Kokosmilch', 'Etwas Süße', 'Mehr von den milden Zutaten'], helps: 'Bohnen, Linsen, Eintöpfe' }
];

const TECHS = [
  { id: 'anbraten', name: 'Anbraten', icon: 'pan', heat: 4, hc: '#ef4444', spd: '1s',
    short: 'Bei hoher Hitze kurz braten, damit Röstaromen entstehen.',
    text: 'Beim Anbraten entsteht an der Oberfläche eine braune Kruste (Maillard-Reaktion). Dafür muss die Pfanne richtig heiß und das Bratgut trocken sein.',
    steps: ['Fleisch oder Gemüse trocken tupfen', 'Pfanne heiß werden lassen, dann Öl dazu', 'Nicht zu viel auf einmal: es soll braten, nicht kochen', 'Erst wenden, wenn es sich von selbst löst'],
    mistakes: ['Zu volle Pfanne: Es tritt Wasser aus und nichts bräunt', 'Zu früh wenden: Die Kruste reißt'] },
  { id: 'anschwitzen', name: 'Anschwitzen', icon: 'pot', heat: 2, hc: '#f59e0b', spd: '2s',
    short: 'Bei mittlerer Hitze in Fett garen, ohne dass etwas Farbe nimmt.',
    text: 'Zwiebeln, Knoblauch und Gemüse werden in Fett weich und süß, ohne zu bräunen. Das ist die Basis für Saucen, Suppen und Risotto.',
    steps: ['Fett bei mittlerer Hitze schmelzen', 'Gemüse dazu und eine Prise Salz (zieht Wasser)', 'Regelmäßig rühren', 'Fertig, wenn es glasig und weich ist'],
    mistakes: ['Zu heiß: Es wird braun und bitter'] },
  { id: 'koecheln', name: 'Köcheln', icon: 'wave', heat: 2, hc: '#0ea5e9', spd: '2.4s',
    short: 'Knapp unter dem Siedepunkt garen, nur kleine Bläschen.',
    text: 'Beim Köcheln (Simmern) steigen nur vereinzelt Bläschen auf. So werden Saucen und Suppen aromatisch, ohne dass etwas zerkocht oder anbrennt.',
    steps: ['Einmal aufkochen lassen', 'Hitze reduzieren, bis nur kleine Bläschen aufsteigen', 'Ohne Deckel dickt es ein, mit Deckel bleibt die Flüssigkeit'],
    mistakes: ['Sprudelnd kochen: Fleisch wird zäh, Sauce brennt an'] },
  { id: 'schmoren', name: 'Schmoren', icon: 'oven', heat: 1, hc: '#8b5cf6', spd: '3s',
    short: 'Erst anbraten, dann lange in wenig Flüssigkeit garen.',
    text: 'Schmoren verbindet Röstaromen mit langer, sanfter Garzeit. Zähe Stücke mit viel Bindegewebe werden so butterzart.',
    steps: ['Fleisch kräftig anbraten', 'Gemüse und Tomatenmark mitrösten', 'Mit Flüssigkeit ablöschen, bis das Fleisch zu einem Drittel bedeckt ist', 'Mit Deckel bei kleiner Hitze oder im Ofen bei 150–160 °C garen'],
    mistakes: ['Zu viel Flüssigkeit: Das Fleisch wird gekocht statt geschmort'] },
  { id: 'pochieren', name: 'Pochieren', icon: 'drop', heat: 1, hc: '#06b6d4', spd: '2.8s',
    short: 'Sanft in heißer, nicht kochender Flüssigkeit garen.',
    text: 'Pochieren findet bei etwa 70–90 °C statt. Ideal für Eier, Fisch und Geflügel, die zart und saftig bleiben sollen.',
    steps: ['Flüssigkeit erhitzen, bis sie leicht zittert', 'Gargut vorsichtig hineingeben', 'Temperatur halten, nicht kochen lassen'],
    mistakes: ['Kochendes Wasser: Eier zerfallen, Fisch wird trocken'] },
  { id: 'roesten', name: 'Rösten', icon: 'flame', heat: 3, hc: '#f97316', spd: '1.4s',
    short: 'Gewürze, Nüsse oder Brot trocken oder in wenig Fett erhitzen.',
    text: 'Durch Rösten werden ätherische Öle freigesetzt. Ganze Gewürze und Nüsse schmecken danach viel intensiver.',
    steps: ['Pfanne mittel bis heiß', 'Ständig schwenken', 'Sobald es duftet, sofort aus der Pfanne nehmen'],
    mistakes: ['Wegschauen: Zwischen „perfekt“ und „verbrannt“ liegen Sekunden'] },
  { id: 'blanchieren', name: 'Blanchieren', icon: 'snow', heat: 4, hc: '#22c55e', spd: '1.2s',
    short: 'Kurz in sprudelndem Wasser garen, dann in Eiswasser abschrecken.',
    text: 'Blanchieren erhält Farbe und Biss von grünem Gemüse und macht Tomaten leicht zu häuten.',
    steps: ['Viel Salzwasser sprudelnd kochen', 'Gemüse 1–3 Minuten garen', 'Sofort in Eiswasser geben'],
    mistakes: ['Ohne Abschrecken: Das Gemüse gart nach und wird grau'] },
  { id: 'ruhen', name: 'Ruhen lassen', icon: 'clock', heat: 0, hc: '#14b8a6', spd: '3.4s',
    short: 'Fleisch nach dem Garen ein paar Minuten liegen lassen.',
    text: 'Während der Ruhezeit verteilen sich die Säfte wieder im Fleisch. Schneidet man sofort, läuft der Saft aufs Brett.',
    steps: ['Fleisch auf ein Brett oder einen warmen Teller legen', 'Locker mit Alufolie abdecken', 'Kleine Stücke 5 Minuten, Braten 10–15 Minuten'],
    mistakes: ['Fest einwickeln: Die Kruste wird weich'] }
];

const HEAT = [
  { n: 'Schwach', t: 'Schmelzen, warm halten, Schokolade, Eier rühren', c: '#ffd27a' },
  { n: 'Mittel', t: 'Anschwitzen, köcheln, Pfannkuchen, Spiegelei', c: '#ffa63d' },
  { n: 'Mittel-hoch', t: 'Gemüse braten, Hähnchen, Fischfilets', c: '#ff7a3d' },
  { n: 'Hoch', t: 'Steak anbraten, Wok, Wasser zum Kochen bringen', c: '#c21f0e' }
];

const CUTS = [
  { id: 'wuerfel', name: 'Würfel', fr: 'Macédoine', size: '1 cm', speed: 2, icon: 'grid',
    text: 'Gleichmäßige Würfel garen gleich schnell. Erst in Scheiben, dann in Stifte, dann quer in Würfel schneiden.', use: 'Eintöpfe, Schmorgerichte, Ofengemüse' },
  { id: 'brunoise', name: 'Feine Würfel', fr: 'Brunoise', size: '2–3 mm', speed: 4, icon: 'grid',
    text: 'Winzige Würfel, die sich in Saucen fast auflösen. Erst sehr feine Stifte (Julienne) schneiden, dann quer.', use: 'Saucen, Dressings, Garnitur' },
  { id: 'julienne', name: 'Stifte', fr: 'Julienne', size: '2 × 2 × 50 mm', speed: 3, icon: 'list',
    text: 'Lange, dünne Streichholz-Stifte. Gemüse in dünne Scheiben schneiden, stapeln und längs in Streifen schneiden.', use: 'Wok, Salate, Frühlingsrollen' },
  { id: 'ringe', name: 'Ringe & Scheiben', fr: 'Rondelles', size: '3–5 mm', speed: 1, icon: 'pot',
    text: 'Runde Zutaten quer zur Länge schneiden. Mit der Krallenhaltung schützt du die Fingerspitzen.', use: 'Gurke, Karotte, Zwiebelringe, Lauch' },
  { id: 'chiffonade', name: 'Feine Streifen', fr: 'Chiffonade', size: '1–2 mm', speed: 2, icon: 'leaf',
    text: 'Blätter stapeln, fest aufrollen und quer in feine Streifen schneiden.', use: 'Basilikum, Minze, Salat, Spinat' },
  { id: 'hacken', name: 'Hacken', fr: 'Hacher', size: 'unregelmäßig', speed: 2, icon: 'knife',
    text: 'Grob vorschneiden, dann mit der Klinge im Wiegeschnitt über das Brett gehen. Die Hand liegt flach auf dem Messerrücken.', use: 'Kräuter, Knoblauch, Nüsse' }
];

const CORE_TEMPS = [
  { n: 'Rind rosa (medium)', v: 56, max: 90 },
  { n: 'Rind durch', v: 68, max: 90 },
  { n: 'Schwein', v: 65, max: 90 },
  { n: 'Hähnchenbrust', v: 74, max: 90 },
  { n: 'Hähnchenschenkel', v: 82, max: 90 },
  { n: 'Lachs glasig', v: 50, max: 90 },
  { n: 'Hackfleisch', v: 72, max: 90 },
  { n: 'Brot fertig gebacken', v: 96, max: 100 }
];

const CONVERSIONS = [
  { a: '1 EL', b: '15 ml' }, { a: '1 TL', b: '5 ml' }, { a: '1 Tasse', b: '240 ml' }, { a: '1 Prise', b: '≈ 0,5 g' },
  { a: '1 Becher Sahne', b: '200 g' }, { a: '1 Pck. Backpulver', b: '15 g' }, { a: '1 Würfel Hefe', b: '42 g' }, { a: '1 Ei (M)', b: '≈ 55 g ohne Schale' }
];

/* Zutaten-Lexikon (Grundlagen → Zutaten). match = Wörter, an denen die Zutat in Rezepten erkannt wird. */
const INGREDIENTS = [
  {
    id: 'tomatenmark', name: 'Tomatenmark', img: 'img/zutat-tomatenmark.jpg', match: ['tomatenmark'],
    short: 'Konzentrierte Tomaten – bringt Tiefe, Farbe und Umami in Saucen und Schmorgerichte.',
    taste: 'Süß-säuerlich und intensiv. Angeröstet wird es malzig und herzhaft.',
    store: 'Tube: geöffnet im Kühlschrank etwa 4 Wochen. Dose: Reste in ein Glas füllen, mit etwas Öl bedecken und kühl lagern, oder esslöffelweise einfrieren.',
    tips: ['Immer kurz im Fett mitrösten, bis es dunkler wird – das nimmt die rohe Säure und macht den Geschmack runder.', 'Ein Löffel genügt oft, um eine blasse Sauce kräftiger zu machen.'],
    swap: '1 EL Tomatenmark entspricht etwa 3 EL passierten Tomaten, die dann länger einkochen müssen.'
  },
  {
    id: 'zitrone', name: 'Zitrone', img: 'img/zutat-zitrone.jpg', match: ['zitrone'],
    short: 'Säure zum Abschmecken. Ein Spritzer am Ende macht fast jedes Gericht frischer.',
    taste: 'Sauer, frisch, leicht bitter in der Schale. Die Schale ist aromatischer als der Saft.',
    store: 'Bei Zimmertemperatur etwa 1 Woche, im Kühlschrank bis zu 4 Wochen. Angeschnitten mit der Schnittfläche nach unten auf einen Teller legen.',
    tips: ['Vor dem Auspressen fest über die Arbeitsfläche rollen – so kommt mehr Saft heraus.', 'Für Abrieb nur unbehandelte Zitronen nehmen und nur das Gelbe abreiben, das Weiße ist bitter.', 'Zu salzig oder zu fettig? Ein paar Tropfen Zitrone gleichen aus.'],
    swap: 'Limette, ein milder Essig (z. B. Weißwein- oder Apfelessig) oder etwas Joghurt für die Säure.'
  },
  {
    id: 'basmati', name: 'Basmatireis', img: 'img/zutat-basmati.jpg', match: ['basmati', 'reis'],
    short: 'Langkornreis mit feinem Duft. Wird locker und körnig – ideal für Palau, Gemüsereis und als Beilage.',
    taste: 'Leicht nussig und blumig, mit dezentem Aroma.',
    store: 'Trocken, dunkel und gut verschlossen lagern – so hält er über ein Jahr. Gekochten Reis schnell abkühlen und höchstens 1–2 Tage im Kühlschrank aufbewahren.',
    tips: ['Vor dem Kochen waschen, bis das Wasser klar ist. Das entfernt Stärke, damit er nicht klebt.', '20–30 Minuten Einweichen macht die Körner länger und gleichmäßiger.', 'Faustregel: 1 Teil Reis auf 1,5 Teile Wasser, nach dem Kochen 10 Minuten zugedeckt ruhen lassen.'],
    swap: 'Jasminreis (etwas klebriger) oder anderer Langkornreis.'
  },
  {
    id: 'rote-zwiebel', name: 'Rote Zwiebel', img: 'img/zutat-rote-zwiebel.jpg', match: ['rote zwiebel'],
    short: 'Milder und süßer als die gelbe Zwiebel. Roh für Salate, gebraten für Farbe und Süße.',
    taste: 'Mild-scharf und fruchtig süß. Beim Braten wird sie weich und karamellig.',
    store: 'Kühl, dunkel und luftig lagern, nicht neben Kartoffeln. Angeschnitten in einer Dose im Kühlschrank 2–3 Tage.',
    tips: ['Roh zu scharf? Die Ringe 10 Minuten in kaltes Wasser oder etwas Zitronensaft legen.', 'Ein scharfes Messer schont die Zellen – dann tränen die Augen weniger.', 'In Essig, Zucker und Salz eingelegt werden sie in 30 Minuten zu pinken Pickles.'],
    swap: 'Gelbe Zwiebel (kräftiger), Schalotten (feiner) oder Frühlingszwiebeln.'
  },
  {
    id: 'kreuzkuemmel', name: 'Kreuzkümmel', img: 'img/zutat-kreuzkuemmel.jpg', match: ['kreuzkümmel'],
    short: 'Warmes, erdiges Gewürz (Cumin) – typisch für Dal, Chili, Palau und orientalische Küche.',
    taste: 'Erdig, warm, leicht bitter und rauchig. Nicht verwechseln mit Kümmel aus dem Brot!',
    store: 'Ganze Samen halten dunkel und trocken gelagert 2–3 Jahre, gemahlen etwa 6 Monate.',
    tips: ['Ganze Samen kurz in trockener Pfanne oder heißem Öl rösten, bis sie duften und knistern – dann entfaltet sich das Aroma.', 'Frisch gemörserte Samen schmecken deutlich intensiver als fertiges Pulver.', 'Sparsam dosieren: zu viel schmeckt schnell seifig-bitter.'],
    swap: 'Etwas gemahlener Koriander mit einer Prise geräuchertem Paprika, oder Currypulver.'
  },
  {
    id: 'joghurt', name: 'Joghurt', img: 'img/zutat-joghurt.jpg', match: ['joghurt'],
    short: 'Frisch und cremig – für Saucen, Marinaden und als kühlender Gegenpol zu scharfem Essen.',
    taste: 'Mild säuerlich und cremig. Griechischer Joghurt ist dicker und weniger sauer.',
    store: 'Im Kühlschrank; geöffnet innerhalb von 3–5 Tagen verbrauchen. Immer mit sauberem Löffel entnehmen.',
    tips: ['Joghurt nicht kochen – er flockt aus. Erst am Ende und abseits der Hitze unterrühren.', 'Für dickeren Joghurt ein paar Stunden in einem Tuch abtropfen lassen.', 'Als Marinade macht die Milchsäure Fleisch zart.'],
    swap: 'Saure Sahne, Schmand, Quark mit etwas Milch oder pflanzlicher Joghurt (Soja, Kokos).'
  },
  {
    id: 'ingwer', name: 'Ingwer', img: 'img/zutat-ingwer.jpg', match: ['ingwer'],
    short: 'Würzig-scharfe Wurzel – frisch für Currys, Dal, Marinaden, Tee und Dressings.',
    taste: 'Frisch, zitronig und scharf. Gekocht wird er milder, roh ist er am schärfsten.',
    store: 'Ungeschält im Gemüsefach 2–3 Wochen. Lässt sich gut einfrieren und gefroren direkt reiben.',
    tips: ['Mit einem Teelöffel schälen – die Haut lässt sich so dünn abschaben, ohne viel zu verschwenden.', 'Fein gerieben verteilt er sich am besten. Faserige Reste in der Reibe einfach ausdrücken.', 'Am Anfang mitgebraten wird er rund und mild, am Ende dazugegeben bleibt er frisch und scharf.'],
    swap: '1 TL gemahlener Ingwer entspricht etwa 1 EL frisch geriebenem, schmeckt aber weniger frisch.'
  }
];

/* Ersatz-Vorschläge beim Bearbeiten von Zutaten. m = Erkennung (regulärer Ausdruck, Kleinschreibung),
   alts: n = Ersatz, f = Mengenfaktor (1 = gleiche Menge), u = neue Einheit (optional), note = Hinweis.
   Reihenfolge zählt: Speziellere Einträge stehen vor allgemeineren. */
const SWAP_SUGGEST = [
  { m: /saure sahne|schmand|crème fraîche|creme fraiche/, alts: [{ n: 'Schmand' }, { n: 'griechischer Joghurt' }, { n: 'Crème fraîche' }] },
  { m: /kokosmilch/, alts: [{ n: 'Kochsahne' }, { n: 'Hafer-Kochcreme' }, { n: 'Joghurt', note: 'erst am Ende unterrühren' }] },
  { m: /joghurt/, alts: [{ n: 'Schmand' }, { n: 'saure Sahne' }, { n: 'Quark', note: 'mit etwas Milch glatt rühren' }, { n: 'Sojajoghurt' }] },
  { m: /sahne/, alts: [{ n: 'Crème fraîche' }, { n: 'Kokosmilch' }, { n: 'Hafer-Kochcreme' }] },
  { m: /butter/, alts: [{ n: 'Öl', f: 0.8 }, { n: 'Margarine' }] },
  { m: /milch/, alts: [{ n: 'Haferdrink' }, { n: 'Sojadrink' }] },
  { m: /parmesan/, alts: [{ n: 'Pecorino' }, { n: 'Grana Padano' }, { n: 'Bergkäse' }] },
  { m: /^eier?\b/, alts: [{ n: 'Leinsamen-Ei', note: '1 EL gemahlene Leinsamen + 3 EL Wasser je Ei' }] },
  { m: /rinderhack|hackfleisch|^hack/, alts: [{ n: 'gemischtes Hack' }, { n: 'Putenhack' }, { n: 'Sojahack' }, { n: 'rote Linsen', f: 0.5, note: 'trocken gewogen, gekocht dazugeben' }] },
  { m: /schweineschulter/, alts: [{ n: 'Rinderschulter' }, { n: 'Hähnchenschenkel ohne Knochen', note: 'Garzeit etwa halbieren' }] },
  { m: /rindfleisch|rinderschulter/, alts: [{ n: 'Lammschulter' }, { n: 'Schweinenacken' }, { n: 'Kalbfleisch' }] },
  { m: /hähnchen/, alts: [{ n: 'Putenoberkeule' }, { n: 'Hähnchenbrust', note: 'kürzer garen' }, { n: 'fester Tofu' }] },
  { m: /zitrone/, alts: [{ n: 'Limette' }, { n: 'Weißweinessig', f: 0.5 }, { n: 'Apfelessig', f: 0.5 }] },
  { m: /tomatenmark/, alts: [{ n: 'passierte Tomaten', f: 3, note: 'länger einkochen' }, { n: 'Ketchup', note: 'süßer' }, { n: 'Ajvar' }] },
  { m: /stückige tomaten|passierte tomaten/, alts: [{ n: 'passierte Tomaten' }, { n: 'stückige Tomaten' }, { n: 'frische Tomaten', f: 1.2, note: 'gewürfelt' }] },
  { m: /kidneybohnen/, alts: [{ n: 'schwarze Bohnen' }, { n: 'Kichererbsen' }, { n: 'Borlottibohnen' }] },
  { m: /weiße bohnen/, alts: [{ n: 'Kichererbsen' }, { n: 'Cannellini-Bohnen' }, { n: 'Dosenbohnen', f: 2.2, note: 'statt getrocknet, nur 25 Min. köcheln' }] },
  { m: /rote linsen/, alts: [{ n: 'gelbe Linsen' }, { n: 'Berglinsen', note: 'zerfallen nicht, länger kochen' }] },
  { m: /basmati/, alts: [{ n: 'Jasminreis' }, { n: 'Langkornreis' }] },
  { m: /pappardelle|tagliatelle|spaghetti|penne/, alts: [{ n: 'Tagliatelle' }, { n: 'Rigatoni' }, { n: 'Polenta', note: 'als Beilage' }] },
  { m: /rote zwiebel/, alts: [{ n: 'Zwiebel' }, { n: 'Schalotten', f: 2 }] },
  { m: /frühlingszwiebel/, alts: [{ n: 'Schnittlauch' }, { n: 'Lauch', note: 'fein geschnitten' }] },
  { m: /zwiebel/, alts: [{ n: 'rote Zwiebel' }, { n: 'Schalotten', f: 2 }, { n: 'Lauch', note: 'etwa eine halbe Stange je Zwiebel' }] },
  { m: /knoblauch/, alts: [{ n: 'Knoblauchpulver', f: 0.25, u: 'TL' }, { n: 'Bärlauch', note: 'gehackt, erst am Ende' }] },
  { m: /ingwer/, alts: [{ n: 'gemahlener Ingwer', f: 0.05, u: 'TL', note: 'etwa 1 TL je 20 g frisch' }, { n: 'Galgant' }] },
  { m: /paprikapulver geräuchert/, alts: [{ n: 'Paprikapulver edelsüß', note: 'plus eine Prise Kreuzkümmel' }, { n: 'Chipotle-Pulver', f: 0.5 }] },
  { m: /paprikapulver/, alts: [{ n: 'Paprikapulver geräuchert' }, { n: 'Paprikapulver rosenscharf', f: 0.5 }] },
  { m: /chilipulver|chiliflocken|cayenne|getrocknete chilis/, alts: [{ n: 'Cayennepfeffer', f: 0.5 }, { n: 'Chiliflocken' }, { n: 'frische Chili', note: 'fein gehackt' }] },
  { m: /kreuzkümmel/, alts: [{ n: 'Koriander gemahlen' }, { n: 'Currypulver' }] },
  { m: /koriander gemahlen/, alts: [{ n: 'Kreuzkümmel gemahlen', f: 0.5 }, { n: 'Garam Masala' }] },
  { m: /koriander/, alts: [{ n: 'Petersilie' }, { n: 'Thai-Basilikum' }] },
  { m: /petersilie/, alts: [{ n: 'Koriander' }, { n: 'Schnittlauch' }, { n: 'Basilikum' }] },
  { m: /rosmarin/, alts: [{ n: 'Thymian' }, { n: 'Rosmarin getrocknet', f: 0.3, u: 'TL' }] },
  { m: /rotwein/, alts: [{ n: 'Rinderbrühe', note: 'plus 1 EL Balsamico' }, { n: 'Traubensaft', f: 0.5, note: 'Rest mit Brühe auffüllen' }] },
  { m: /brühe/, alts: [{ n: 'Wasser', note: 'mit 1 TL Brühpulver' }, { n: 'Gemüsebrühe' }] },
  { m: /olivenöl/, alts: [{ n: 'Rapsöl' }, { n: 'Sonnenblumenöl' }] },
  { m: /^öl$/, alts: [{ n: 'Olivenöl' }, { n: 'Butterschmalz' }] },
  { m: /brauner zucker/, alts: [{ n: 'Zucker' }, { n: 'Honig', f: 0.75 }, { n: 'Ahornsirup', f: 0.75 }] },
  { m: /zucker/, alts: [{ n: 'Honig', f: 0.75 }, { n: 'brauner Zucker' }] },
  { m: /mayonnaise/, alts: [{ n: 'griechischer Joghurt', note: 'leichter' }, { n: 'Salatcreme' }] },
  { m: /weißkohl/, alts: [{ n: 'Spitzkohl' }, { n: 'Rotkohl' }, { n: 'Chinakohl' }] },
  { m: /rucola/, alts: [{ n: 'Babyspinat' }, { n: 'Feldsalat' }, { n: 'Eisbergsalat' }] },
  { m: /rosinen/, alts: [{ n: 'getrocknete Cranberries' }, { n: 'gehackte Datteln' }, { n: 'getrocknete Aprikosen', note: 'klein gewürfelt' }] },
  { m: /mandel/, alts: [{ n: 'Pistazien' }, { n: 'Walnüsse' }, { n: 'Pinienkerne' }] },
  { m: /erbsen/, alts: [{ n: 'Mais' }, { n: 'grüne Bohnen', note: 'klein geschnitten' }, { n: 'Edamame' }] },
  { m: /paprika|spitzpaprika/, alts: [{ n: 'Zucchini' }, { n: 'Spitzpaprika' }, { n: 'Aubergine' }] },
  { m: /karotte|möhre/, alts: [{ n: 'Pastinake' }, { n: 'Kürbis', note: 'gewürfelt' }] },
  { m: /sellerie/, alts: [{ n: 'Fenchel' }, { n: 'Knollensellerie', note: 'gewürfelt, etwa gleiche Menge' }] },
  { m: /mehl/, alts: [{ n: 'Dinkelmehl Type 630' }, { n: 'Weizenmehl Type 550' }] },
  { m: /brötchen|brioche/, alts: [{ n: 'Laugenbrötchen' }, { n: 'Fladenbrot' }, { n: 'Ciabatta' }] }
];

/* Küchen-Basics: Grundregeln & Grundausstattung (allgemeines Kochwissen) */
const KITCHEN_RULES = [
  { icon: 'list', h: 'Erst alles bereitstellen', p: 'Zutaten abwiegen, schneiden und griffbereit hinstellen, bevor der Herd an ist. Dann bleibt beim Kochen Zeit zum Schmecken statt zum Suchen.' },
  { icon: 'salt', h: 'In Etappen würzen', p: 'Nicht nur am Ende salzen, sondern in jeder Phase ein wenig – und dazwischen kosten. Aus etwas Höhe gestreut verteilt sich Salz gleichmäßiger.' },
  { icon: 'drop', h: 'Fad? Erst an Säure denken', p: 'Schmeckt etwas flach, obwohl genug Salz drin ist, fehlt oft Säure: ein Spritzer Zitrone oder Essig weckt alle Aromen auf.' },
  { icon: 'scale', h: 'Balance halten', p: 'Süßes braucht eine Prise Salz, Saures einen Hauch Süße, Fettes etwas Säure. Erst das Zusammenspiel macht ein Gericht rund.' },
  { icon: 'pan', h: 'Platz in der Pfanne', p: 'Eine überfüllte Pfanne kühlt ab, das Gargut gibt Wasser ab und dünstet statt zu bräunen. Lieber in Portionen braten.' },
  { icon: 'flame', h: 'Hitze nutzen, Finger weg', p: 'Für Röstaromen braucht es ordentlich Hitze – und Geduld. Fleisch und Gemüse liegen lassen, bis sie sich von selbst lösen, statt ständig zu wenden.' },
  { icon: 'pot', h: 'Deckel zu, Ofen zu', p: 'Jedes Öffnen kostet Hitze und verlängert die Garzeit. Kurz nachschauen, dann gleich wieder schließen.' },
  { icon: 'sparkles', h: 'Braune Butter', p: 'Butter langsam erhitzen, bis sie goldbraun wird und nach Nüssen duftet. Passt zu Gemüse, Pasta, Fisch und Süßem.' },
  { icon: 'chef', h: 'Rezepte sind Richtlinien', p: 'Herd, Ofen, Topf und Zutaten sind überall anders. Auf Augen, Nase und Gaumen verlassen und anpassen, statt stur Minuten zu zählen.' },
  { icon: 'thermo', h: 'Teller vorwärmen', p: 'Warme Gerichte auf warmen Tellern, Kaltes auf gekühlten – so bleibt Temperatur und Geschmack länger erhalten.' },
  { icon: 'leaf', h: 'Saisonal einkaufen', p: 'Was gerade Saison hat und aus der Nähe kommt, ist reifer, aromatischer und meist günstiger.' },
  { icon: 'heart', h: 'Mut zum Ausprobieren', p: 'Gewürze und Kräuter variieren und Gerichte zu deinen eigenen machen. Aus jedem Versuch lernst du etwas.' }
];
const KITCHEN_KIT = [
  { h: 'Messer & Schneiden', items: ['Großes Kochmesser (ca. 20 cm)', 'Kleines Schälmesser', 'Brotmesser mit Wellenschliff', 'Großes, rutschfestes Schneidebrett', 'Wetzstahl oder Schleifstein', 'Sparschäler'] },
  { h: 'Töpfe & Pfannen', items: ['Edelstahl- oder Gusseisenpfanne für scharfes Anbraten', 'Beschichtete Pfanne für Eier und Fisch', 'Großer Topf für Pasta und Suppe', 'Schwerer Schmortopf mit Deckel', 'Kleiner Stieltopf für Saucen', 'Backblech mit Gitter'] },
  { h: 'Helfer', items: ['Mehrere große Schüsseln', 'Feines Sieb', 'Schneebesen, Kochlöffel, Pfannenwender', 'Küchenzange', 'Feine Reibe für Zitrusschale und Parmesan', 'Teigkarte'] },
  { h: 'Messen & Geräte', items: ['Digitale Küchenwaage', 'Einstich-Thermometer', 'Messbecher', 'Stabmixer', 'Küchenwecker', 'Optional: Standmixer oder Küchenmaschine'] }
];
