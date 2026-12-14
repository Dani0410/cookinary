/* Cookinary – Nährwerttabelle: rechnet aus den Zutaten mit typischen Durchschnittswerten pro 100 g.
   Werte gerundet, Richtwerte wie in gängigen Nährwerttabellen; unbekannte Zutaten kann die KI ergänzen (gespeichert in ck_nutridb). */
(function () {
  const { $, esc, ic, store, toast, getR } = window.CK;
  // [Muster, kcal, Fett, ges. Fett, Kohlenhydrate, Zucker, Ballaststoffe, Eiweiß, Salz, { st: g pro Stück, el: g pro EL, ml: g pro ml }]
  const D = [
    // Wasser & Gewürze ohne Nährwert
    [/^(heißes |kaltes |lauwarmes )?wasser|schluck wasser|eiswürfel|^eis$/, 0, 0, 0, 0, 0, 0, 0, 0],
    [/brühe|fond|bouillon|suppe(?!ngrün)/, 5, 0.2, 0.1, 0.3, 0.2, 0, 0.5, 0.9],
    [/salz(?!.*(butter|erdnuss|cracker))/, 0, 0, 0, 0, 0, 0, 0, 100, { el: 18 }],
    // Fette
    [/butterschmalz|ghee/, 900, 99.5, 62, 0, 0, 0, 0, 0, { el: 13 }],
    [/erdnussbutter/, 590, 50, 10, 16, 6, 6, 25, 0.6, { el: 16 }],
    [/margarine/, 720, 80, 25, 0.4, 0.4, 0, 0.2, 0.3, { el: 12 }],
    [/butter/, 741, 83, 52, 0.6, 0.6, 0, 0.7, 0.03, { el: 12 }],
    [/kokosmilch/, 197, 21, 18, 2.8, 2, 0, 2, 0.05],
    [/kokosöl|kokosfett/, 890, 99, 85, 0, 0, 0, 0, 0, { el: 13 }],
    [/öl\b|öl$|^öl/, 884, 100, 14, 0, 0, 0, 0, 0, { el: 13, ml: 0.92 }],
    [/mayonnaise|mayo\b/, 700, 76, 6, 1, 1, 0, 1, 1.3, { el: 14 }],
    // Milchprodukte & Ei
    [/saure sahne|sauerrahm|schmand/, 136, 10, 6.5, 4, 4, 0, 3, 0.1, { el: 15 }],
    [/cr[eè]me fra[iî]che/, 290, 30, 20, 2.5, 2.5, 0, 2.4, 0.1, { el: 15 }],
    [/mascarpone/, 435, 45, 30, 3.5, 3.5, 0, 4.5, 0.1, { el: 15 }],
    [/schlagobers|sahne|obers|rahm\b/, 330, 35, 22, 3, 3, 0, 2.3, 0.1, { el: 15 }],
    [/griechisch.*joghurt|joghurt.*griechisch/, 120, 10, 7, 4, 4, 0, 6, 0.1, { el: 18 }],
    [/skyr|magerquark|magertopfen/, 65, 0.3, 0.2, 4, 4, 0, 12, 0.1, { el: 18 }],
    [/topfen|quark/, 110, 5, 3.3, 3.5, 3.5, 0, 12, 0.1, { el: 18 }],
    [/buttermilch/, 37, 0.5, 0.3, 4, 4, 0, 3.3, 0.1],
    [/joghurt|jogurt/, 64, 3.5, 2.3, 4.5, 4.5, 0, 3.5, 0.1, { el: 18 }],
    [/hafermilch|haferdrink/, 45, 1.5, 0.2, 6.7, 4, 0.8, 0.5, 0.1],
    [/sojamilch|sojadrink/, 39, 1.8, 0.3, 2.5, 2.5, 0.5, 3.3, 0.1],
    [/milch/, 64, 3.5, 2.3, 4.8, 4.8, 0, 3.3, 0.1],
    [/parmesan|parmigiano|grana|pecorino/, 392, 29, 18, 0, 0, 0, 35, 1.6, { el: 6 }],
    [/mozzarella|burrata/, 254, 19, 13, 1, 1, 0, 18, 0.5, { st: 125 }],
    [/feta|schafskäse|hirtenkäse/, 264, 21, 14, 1, 1, 0, 17, 2.7],
    [/frischkäse/, 250, 24, 15, 3, 3, 0, 6, 0.8, { el: 15 }],
    [/ricotta/, 150, 11, 7, 3, 3, 0, 9, 0.2, { el: 15 }],
    [/halloumi/, 320, 25, 17, 2, 2, 0, 22, 2.8],
    [/käse|gouda|emmentaler|cheddar|gruyère|bergkäse/, 360, 28, 18, 0, 0, 0, 26, 1.8],
    [/eigelb|dotter/, 322, 27, 9.6, 3.6, 0.6, 0, 16, 0.1, { st: 18 }],
    [/eiweiß|eiklar/, 48, 0.2, 0, 0.7, 0.7, 0, 11, 0.4, { st: 33 }],
    [/^ei$|^ei\s|^eier\b|\beier$|\beier\b/, 143, 9.5, 3.1, 0.7, 0.4, 0, 12.6, 0.35, { st: 60 }],
    // Fleisch & Fisch
    [/hack|faschiert/, 250, 18, 7.5, 0, 0, 0, 21, 0.2],
    [/speck|bacon|pancetta|guanciale/, 500, 45, 16, 0, 0, 0, 15, 3, { st: 15 }],
    [/schinken/, 120, 4, 1.3, 1, 1, 0, 20, 2.5, { st: 20 }],
    [/salami|chorizo|wurst|würst|kabanos|cabanossi/, 380, 32, 12, 1, 1, 0, 22, 3.5, { st: 100 }],
    [/schweinebauch/, 400, 38, 14, 0, 0, 0, 15, 0.15],
    [/schwein|kassler|schopf|karree/, 220, 15, 5.5, 0, 0, 0, 20, 0.15],
    [/schenkel|keule|haxe|flügel/, 210, 14, 4, 0, 0, 0, 19, 0.2, { st: 150 }],
    [/hähnchen|hühn|huhn|hendl|geflügel|pute|truthahn/, 110, 1.5, 0.4, 0, 0, 0, 24, 0.15, { st: 180 }],
    [/lamm/, 250, 19, 8, 0, 0, 0, 18, 0.2],
    [/rind|beef|steak|kalb|tafelspitz|gulasch/, 160, 7, 3, 0, 0, 0, 22, 0.15],
    [/lachs/, 200, 13, 3, 0, 0, 0, 20, 0.1, { st: 125 }],
    [/thunfisch/, 110, 1, 0.3, 0, 0, 0, 25, 0.9],
    [/garnele|shrimp|scampi|krabbe/, 80, 1, 0.2, 0, 0, 0, 18, 0.6],
    [/sardelle|anchovi/, 210, 10, 2, 0, 0, 0, 29, 9, { st: 4 }],
    [/fisch|kabeljau|dorsch|forelle|zander|saibling|seelachs|pangasius/, 90, 1.5, 0.3, 0, 0, 0, 19, 0.2, { st: 150 }],
    [/tofu/, 120, 7, 1, 2, 0.7, 0.5, 13, 0.02],
    // Getreide, Brot, Backen
    [/trockenhefe/, 325, 5, 0.6, 41, 0, 27, 40, 0.1, { el: 10, st: 7 }],
    [/hefe|germ\b/, 105, 1.2, 0.2, 11, 0, 7, 12, 0.1, { st: 42 }],
    [/backpulver|natron/, 50, 0, 0, 12, 0, 0, 0, 25, { el: 12, st: 15 }],
    [/reisnudel|glasnudel/, 360, 0.6, 0.2, 80, 0, 1.5, 6, 0.05],
    [/gnocchi/, 150, 0.5, 0.1, 32, 1, 2, 4, 1.2],
    [/nudel|pasta|spaghetti|pappardelle|penne|tagliatelle|fusilli|lasagne|makkaroni|linguine|rigatoni|farfalle|orzo|spätzle/, 355, 1.5, 0.3, 71, 3, 3, 12.5, 0.01],
    [/reis\b|reis$|basmati|jasmin|risotto|arborio|milchreis/, 350, 0.6, 0.2, 78, 0.2, 1.3, 7, 0, { el: 15 }],
    [/couscous|bulgur/, 355, 1.5, 0.3, 72, 0.5, 5, 12, 0.02, { el: 12 }],
    [/quinoa/, 368, 6, 0.7, 64, 0, 7, 14, 0, { el: 12 }],
    [/polenta|maisgrieß/, 360, 1.5, 0.2, 77, 1, 4, 8, 0, { el: 12 }],
    [/hartweizengrieß|semola|grieß/, 350, 1.2, 0.2, 70, 0.5, 4, 12.5, 0, { el: 11 }],
    [/stärke|maizena|mondamin/, 350, 0.1, 0, 86, 0, 0.9, 0.3, 0, { el: 10 }],
    [/haferflocken/, 370, 7, 1.2, 59, 1, 10, 13.5, 0, { el: 8 }],
    [/semmelbrösel|paniermehl|brösel|panko/, 370, 2.5, 0.5, 73, 4, 4, 12, 1.2, { el: 8 }],
    [/mehl|w480|w700|caputo/, 345, 1, 0.2, 72, 0.5, 3, 10.5, 0, { el: 10 }],
    [/brioche|burgerbrötchen|burger-brötchen|bun/, 340, 10, 5, 52, 9, 2, 9, 1, { st: 60 }],
    [/fladenbrot|pita|naan|tortilla|wrap/, 275, 1.5, 0.3, 55, 2, 2.5, 9, 1.2, { st: 80 }],
    [/semmel|brötchen|weckerl|baguette|ciabatta|toast|brot\b|brot$/, 255, 1.5, 0.3, 50, 3, 4, 8.5, 1.2, { st: 55 }],
    [/blätterteig|strudelteig|filoteig|mürbteig/, 390, 25, 12, 36, 2, 1.5, 6, 0.9],
    // Süßes
    [/schokolade|kuvertüre/, 540, 33, 20, 46, 29, 11, 7, 0],
    [/kakao/, 350, 21, 13, 15, 1, 30, 20, 0.05, { el: 7 }],
    [/honig/, 320, 0, 0, 80, 80, 0, 0.4, 0, { el: 20 }],
    [/ahornsirup|sirup|agavendicksaft/, 260, 0, 0, 67, 60, 0, 0, 0, { el: 20 }],
    [/marmelade|konfitüre/, 250, 0, 0, 62, 60, 1, 0.4, 0, { el: 20 }],
    [/vanillezucker/, 400, 0, 0, 100, 100, 0, 0, 0, { st: 8 }],
    [/zucker/, 400, 0, 0, 100, 100, 0, 0, 0, { el: 12 }],
    [/rosinen|sultaninen|datteln|getrocknete (aprikosen|feigen|cranberries)/, 300, 0.5, 0.1, 72, 70, 3.5, 3, 0.05],
    // Nüsse & Samen
    [/mandel/, 600, 52, 4, 6, 4, 12, 22, 0, { el: 8 }],
    [/walnuss|walnüss/, 670, 65, 6, 7, 3, 6, 15, 0, { el: 8 }],
    [/haselnuss|haselnüss/, 640, 61, 4.5, 10, 4, 8, 15, 0, { el: 8 }],
    [/cashew/, 580, 44, 8, 30, 6, 3, 18, 0, { el: 9 }],
    [/erdnüss|erdnuss/, 585, 49, 7, 12, 4, 8, 26, 0, { el: 9 }],
    [/pinienkern/, 690, 68, 5, 13, 3.6, 3.7, 14, 0, { el: 9 }],
    [/sesam|tahin/, 600, 52, 7, 12, 0.3, 12, 18, 0.1, { el: 10 }],
    [/kürbiskern|sonnenblumenkern|leinsamen|chiasamen/, 560, 45, 6, 10, 1.4, 15, 27, 0, { el: 9 }],
    [/kokosraspel|kokosflocken/, 660, 64, 57, 7, 7, 16, 6, 0, { el: 6 }],
    // Hülsenfrüchte
    [/getrocknet.*(bohnen|kichererbsen)|(bohnen|kichererbsen).*getrocknet/, 330, 1.5, 0.3, 45, 3, 20, 21, 0],
    [/linsen/, 340, 1.5, 0.2, 51, 2, 11, 25, 0],
    [/kidney|bohnen|kichererbsen|borlotti|cannellini/, 100, 0.5, 0.1, 13, 1, 6, 7, 0.5],
    [/erbsen|edamame/, 80, 0.4, 0.1, 10, 4, 5, 5.4, 0, { el: 10 }],
    [/mais/, 85, 1.2, 0.2, 15, 4, 3, 3, 0.5, { el: 15 }],
    // Saucen & Würzflüssigkeiten
    [/tomatenmark/, 85, 0.5, 0.1, 15, 12, 4, 4.5, 0.1, { el: 16 }],
    [/paprikamark|ajvar/, 70, 1, 0.1, 10, 8, 3, 2.5, 2.5, { el: 16 }],
    [/sojasauce|sojasoße|shoyu|tamari/, 60, 0.1, 0, 6, 2, 0.8, 8, 16, { el: 16 }],
    [/fischsauce/, 35, 0, 0, 3.6, 3.6, 0, 5, 23, { el: 18 }],
    [/sriracha|chilisauce|sambal/, 90, 1, 0.1, 19, 15, 1, 2, 6, { el: 16 }],
    [/bbq|barbecue/, 160, 0.5, 0.1, 38, 32, 0.7, 1, 2, { el: 17 }],
    [/ketchup/, 110, 0.2, 0, 25, 22, 0.4, 1.4, 2.2, { el: 17 }],
    [/senf/, 90, 5, 0.3, 5, 3, 2, 6, 3, { el: 15 }],
    [/pesto/, 450, 45, 7, 5, 2, 2, 5, 2.5, { el: 15 }],
    [/worcester/, 80, 0, 0, 19, 10, 0, 0, 2.5, { el: 16 }],
    [/balsamico/, 110, 0, 0, 24, 17, 0, 0.5, 0, { el: 16 }],
    [/essig/, 20, 0, 0, 0.5, 0.5, 0, 0, 0, { el: 15 }],
    [/pizzasauce|tomatensauce|passata|passiert|stückige tomaten|geschälte tomaten|pelati|dosentomaten|tomaten aus der dose/, 25, 0.2, 0, 4, 3.5, 1.2, 1.2, 0.05, { st: 400 }],
    [/kapern/, 25, 0.9, 0.2, 1.7, 0.4, 3, 2.4, 6.5, { el: 10 }],
    [/oliven(?!öl)/, 140, 14, 2, 1, 0, 3, 1, 2.5, { st: 4 }],
    // Getränke
    [/rotwein|weißwein|wein\b|marsala|portwein/, 80, 0, 0, 2.6, 0.6, 0, 0.1, 0],
    [/bier/, 43, 0, 0, 3, 0, 0, 0.5, 0],
    [/saft/, 46, 0, 0, 11, 10, 0, 0.3, 0, { el: 15 }],
    // Trockene Gewürze (vor frischem Gemüse/Kräutern)
    [/knoblauchpulver|zwiebelpulver|knoblauchgranulat/, 330, 0.7, 0.2, 70, 2.4, 9, 17, 0.1, { el: 9 }],
    [/paprikapulver|paprikaflocken|pul biber|chilipulver|chiliflocken|cayenne|getrocknete chili|chili.*getrocknet/, 300, 13, 2, 35, 10, 35, 14, 0.1, { el: 7, st: 0.5 }],
    [/pfeffer(?!oni)|kümmel|kurkuma|zimt|kardamom|gemahlen|muskat|nelke|piment|curry|garam|sternanis|fenchelsamen|senfsaat|bockshornklee|ras el hanout|za.?atar|gewürz|lorbeer|oregano|majoran|getrocknet/, 320, 10, 1, 40, 3, 30, 12, 0.1, { el: 6, st: 0.2 }],
    [/vanille/, 290, 0, 0, 13, 13, 0, 0, 0, { st: 2 }],
    // Gemüse
    [/süßkartoffel/, 86, 0.1, 0, 18, 4.2, 3, 1.6, 0.1, { st: 250 }],
    [/kartoffel|erdäpfel|erdapfel/, 75, 0.1, 0, 15, 0.8, 2, 2, 0, { st: 120 }],
    [/frühlingszwiebel|lauchzwiebel/, 30, 0.2, 0, 5, 2, 2.5, 1.8, 0, { st: 15 }],
    [/schalotte/, 72, 0.1, 0, 15, 8, 3, 2.5, 0, { st: 30 }],
    [/zwiebel/, 40, 0.1, 0, 8, 6, 1.7, 1.1, 0, { st: 100 }],
    [/knoblauch/, 140, 0.5, 0.1, 28, 1, 2, 6, 0, { st: 4 }],
    [/ingwer/, 80, 0.8, 0.2, 16, 1.7, 2, 1.8, 0, { st: 20 }],
    [/spitzpaprika|pfefferoni/, 30, 0.3, 0, 5, 4, 2, 1, 0, { st: 60 }],
    [/paprika/, 30, 0.3, 0, 5, 4.5, 2, 1, 0, { st: 160 }],
    [/chili|jalape|peperoncin/, 40, 0.4, 0, 7, 5, 1.5, 2, 0, { st: 10 }],
    [/kirschtomate|cherrytomate|cocktailtomate|datteltomate/, 20, 0.3, 0, 3, 3, 1.2, 1, 0, { st: 15 }],
    [/tomate|paradeiser/, 18, 0.2, 0, 3, 2.6, 1.2, 0.9, 0, { st: 120 }],
    [/karotte|möhre|mohrrübe/, 36, 0.2, 0, 7, 5, 3, 0.9, 0.1, { st: 80 }],
    [/staudensellerie|stangensellerie|sellerie.*stange/, 16, 0.2, 0, 2, 1.3, 1.6, 0.7, 0.2, { st: 50 }],
    [/sellerie/, 30, 0.3, 0, 3, 2, 4, 1.5, 0.2, { st: 500 }],
    [/lauch|porree/, 30, 0.3, 0, 4, 3, 2, 2, 0, { st: 200 }],
    [/kohl|kraut|wirsing|pak.?choi/, 28, 0.2, 0, 4, 3.5, 3, 1.3, 0, { st: 1000 }],
    [/brokkoli|broccoli|karfiol|blumenkohl|rosenkohl|kohlsprossen/, 32, 0.3, 0.1, 4, 2, 3, 3, 0, { st: 500 }],
    [/zucchini|zucchetti/, 18, 0.3, 0.1, 2, 2, 1, 1.6, 0, { st: 250 }],
    [/aubergine|melanzani/, 22, 0.2, 0, 3, 3, 3, 1.2, 0, { st: 300 }],
    [/gurke|gurkerl/, 13, 0.1, 0, 2, 2, 0.5, 0.6, 0, { st: 400 }],
    [/spinat|mangold|grünkohl/, 20, 0.4, 0.1, 0.6, 0.4, 2.5, 2.7, 0.15],
    [/rucola|salat|eisberg|romana|vogerl|feldsalat|radicchio|endivie/, 20, 0.5, 0.1, 2, 1.8, 1.6, 2, 0, { st: 300 }],
    [/champignon|pilz|schwammerl|steinpilz|eierschwammerl|shiitake/, 22, 0.3, 0.1, 0.6, 0.3, 2, 3, 0, { st: 20 }],
    [/kürbis/, 25, 0.1, 0, 4.5, 3, 2, 1, 0, { st: 1000 }],
    [/rote rübe|rote bete|rote beete|randig/, 42, 0.1, 0, 8, 8, 2.5, 1.5, 0.2, { st: 150 }],
    [/fenchel/, 25, 0.2, 0, 3, 3, 3, 1.2, 0.1, { st: 250 }],
    [/radieschen|rettich/, 15, 0.1, 0, 2, 2, 1.5, 1, 0, { st: 10 }],
    [/spargel/, 20, 0.1, 0, 2, 2, 1.5, 2, 0, { st: 20 }],
    [/avocado/, 200, 20, 4, 1.5, 0.5, 6.5, 2, 0, { st: 150 }],
    // Obst
    [/zitronensaft|limettensaft/, 25, 0, 0, 2.5, 2.5, 0, 0.4, 0, { el: 15 }],
    [/zitrone/, 35, 0.3, 0, 3, 2.5, 3, 0.7, 0, { st: 80 }],
    [/limette/, 35, 0.2, 0, 2, 1.7, 3, 0.7, 0, { st: 50 }],
    [/apfel|äpfel/, 54, 0.2, 0, 12, 10, 2, 0.3, 0, { st: 150 }],
    [/birne/, 55, 0.3, 0, 12, 10, 3, 0.4, 0, { st: 160 }],
    [/banane/, 93, 0.2, 0.1, 20, 17, 2, 1.1, 0, { st: 120 }],
    [/orange|mandarine/, 47, 0.2, 0, 9, 9, 2, 1, 0, { st: 160 }],
    [/beere|himbeer|erdbeer|heidelbeer|brombeer|johannisbeer|ribisel/, 40, 0.4, 0, 7, 6, 3, 1, 0],
    [/mango/, 62, 0.4, 0.1, 13, 13, 1.6, 0.6, 0, { st: 300 }],
    [/ananas/, 55, 0.2, 0, 12, 11, 1.2, 0.5, 0],
    [/marille|aprikose|pfirsich|nektarine|zwetschke|pflaume|kirsche/, 45, 0.2, 0, 10, 9, 2, 0.9, 0, { st: 50 }],
    // Frische Kräuter (zum Schluss: kaum Nährwert)
    [/petersilie|dill|minze|basilikum|koriander|schnittlauch|rosmarin|thymian|salbei|estragon|kerbel|kräuter|liebstöckel|bärlauch|zitronengras|kaffir|curryblätter/, 40, 0.8, 0.1, 4, 1, 4, 3.5, 0, { st: 1 }]
  ];
  const REF = { kcal: 2000, fat: 70, sat: 20, carb: 260, sugar: 90, fiber: 30, prot: 50, salt: 6 }; // EU-Referenzmengen
  const FIELDS = ['kcal', 'fat', 'sat', 'carb', 'sugar', 'fiber', 'prot', 'salt'];
  // Einheiten ohne passendes Stückgewicht
  const UNIT_G = { prise: 0.4, msp: 0.3, messerspitze: 0.3, bund: 30, handvoll: 25, zweig: 1, zweige: 1, blatt: 0.3, 'blätter': 0.3, scheibe: 30, scheiben: 30, becher: 200, dose: 400, dosen: 400, glas: 350, packung: 250, pkg: 250, päckchen: 10, pck: 10, tasse: 150, tassen: 150, schuss: 10, spritzer: 3, stange: null, stangen: null, kugel: 125 };

  const custom = () => store.get('nutridb', {});
  const norm = name => String(name).toLowerCase().replace(/\(.*?\)/g, ' ').split(/\s+oder\s+|,/)[0].replace(/\s+/g, ' ').trim();
  function find(name, builtinOnly) {
    const t = norm(name);
    const c = !builtinOnly && custom()[t]; if (c) return { v: c.v, o: c.o || {}, src: c.src || 'ai' };
    for (const d of D) if (d[0].test(t)) return { v: d.slice(1, 9), o: d[9] || {}, src: 'db' };
    return null;
  }
  // Menge in Gramm, oder null wenn nicht bestimmbar
  function grams(it, f) {
    const q = it.q, u = String(it.u || '').toLowerCase().replace(/\.$/, '');
    if (q == null) return null;
    const o = f.o;
    if (u === 'g') return q; if (u === 'kg') return q * 1000;
    if (u === 'ml') return q * (o.ml || 1); if (u === 'l' || u === 'liter') return q * 1000 * (o.ml || 1);
    if (u === 'cl') return q * 10 * (o.ml || 1); if (u === 'dl') return q * 100 * (o.ml || 1);
    if (u === 'el') return q * (o.el || 15); if (u === 'tl') return q * (o.el || 15) / 3;
    if (/^zehen?$/.test(u)) return q * 4;
    if (u === 'cm') return q * 5;
    if (u === '' || /^(stück|stk|st|kopf|knolle|knollen|stange|stangen|filet|filets|schote|schoten|zehe)$/.test(u)) return o.st ? q * o.st : null;
    if (u in UNIT_G) return UNIT_G[u] != null ? q * UNIT_G[u] : (o.st ? q * o.st : null);
    return null;
  }
  const negligible = n => /salz|pfeffer|gewürz|kräuter|petersilie|schnittlauch|basilikum|koriander|minze|dill|nach (wunsch|geschmack)|zum (bestreuen|garnieren)|belag/.test(String(n).toLowerCase());

  function calc(r) {
    const sum = Object.fromEntries(FIELDS.map(k => [k, 0]));
    let g = 0, used = 0, total = 0;
    const unknown = [], noqty = [], rows = [];
    r.groups.forEach(gr => gr.items.forEach(it => {
      const f = find(it.n);
      if (f && f.v.every(x => x === 0) && f.src === 'db') return; // Wasser
      total++;
      if (!f) { if (it.q == null && negligible(it.n + ' ' + (it.note || ''))) total--; else { unknown.push(it.n); rows.push({ n: it.n, src: 'none' }); } return; }
      const m = grams(it, f);
      if (m == null) { if (!negligible(it.n + ' ' + (it.note || '')) || /salz/i.test(it.n) && it.q != null) { noqty.push(it.n); rows.push({ n: it.n, src: f.src, noq: true, kcal100: f.v[0] }); } else total--; return; }
      used++; g += m; rows.push({ n: it.n, src: f.src, g: m, kcal: f.v[0] * m / 100, kcal100: f.v[0] });
      FIELDS.forEach((k, i) => { sum[k] += f.v[i] * m / 100; });
    }));
    const serves = r.serves || 1;
    const per = Object.fromEntries(FIELDS.map(k => [k, sum[k] / serves]));
    const p100 = g ? Object.fromEntries(FIELDS.map(k => [k, sum[k] / g * 100])) : null;
    return { per, p100, portionG: g / serves, used, total, unknown, noqty, serves, rows };
  }

  let view = 'p', busy = null, detOpen = false;
  document.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('nudet')) detOpen = e.target.open; }, true);
  const f1 = v => (v >= 100 ? Math.round(v) : v >= 10 ? Math.round(v) : Math.round(v * 10) / 10).toString().replace('.', ',');
  function section(r) {
    if (!r || !r.groups) return '';
    const c = calc(r);
    if (!c.used) return '';
    const d = view === 'h' && c.p100 ? c.p100 : c.per, pct = view === 'p';
    const row = (l, k, u, sub) => '<tr class="' + (sub ? 'sub' : '') + '"><th>' + l + '</th><td>' + f1(d[k]) + ' ' + u + '</td>' + (pct ? '<td class="pct"><i style="width:' + Math.min(100, d[k] / REF[k] * 100) + '%"></i><span>' + Math.round(d[k] / REF[k] * 100) + ' %</span></td>' : '') + '</tr>';
    const miss = c.unknown.concat(c.noqty);
    const kcalP = c.per.kcal, mac = c.per.fat * 9 + c.per.carb * 4 + c.per.prot * 4 || 1;
    let s = '<div class="sec"><div><h2>Nährwerte</h2><p class="seclead">Berechnet aus ' + c.used + ' von ' + c.total + ' Zutaten mit Durchschnittswerten – ein Richtwert, keine Laboranalyse.</p></div>' +
      '<div class="seg small"><button data-nu="v" data-v="p" class="' + (view === 'p' ? 'on' : '') + '">Pro Portion</button><button data-nu="v" data-v="h" class="' + (view === 'h' ? 'on' : '') + '">Pro 100 g</button></div></div>' +
      '<div class="nutab lpanel"><div class="nutop"><div class="nukcal"><b>' + Math.round(d.kcal) + '</b><span>kcal</span><small>' + Math.round(d.kcal * 4.184) + ' kJ' + (view === 'p' ? ' · ca. ' + Math.round(c.portionG / 10) * 10 + ' g pro Portion' : '') + '</small></div>' +
      '<div class="numac"><div class="numacbar"><i class="f" style="width:' + (c.per.fat * 9 / mac * 100) + '%"></i><i class="c" style="width:' + (c.per.carb * 4 / mac * 100) + '%"></i><i class="p" style="width:' + (c.per.prot * 4 / mac * 100) + '%"></i></div>' +
      '<div class="numacl"><span class="f">Fett ' + Math.round(c.per.fat * 9 / mac * 100) + ' %</span><span class="c">Kohlenhydrate ' + Math.round(c.per.carb * 4 / mac * 100) + ' %</span><span class="p">Eiweiß ' + Math.round(c.per.prot * 4 / mac * 100) + ' %</span></div></div></div>' +
      '<table><thead><tr><th></th><th>' + (view === 'p' ? 'pro Portion' : 'pro 100 g') + '</th>' + (pct ? '<th>% Tagesbedarf*</th>' : '') + '</tr></thead><tbody>' +
      row('Energie', 'kcal', 'kcal') + row('Fett', 'fat', 'g') + row('davon gesättigte Fettsäuren', 'sat', 'g', 1) + row('Kohlenhydrate', 'carb', 'g') + row('davon Zucker', 'sugar', 'g', 1) + row('Ballaststoffe', 'fiber', 'g') + row('Eiweiß', 'prot', 'g') + row('Salz', 'salt', 'g') +
      '</tbody></table>' +
      (pct ? '<p class="sidenote">* Referenzmenge für einen durchschnittlichen Erwachsenen (2000 kcal).' + (view === 'h' ? '' : ' Bezogen auf ' + c.serves + ' Portion' + (c.serves === 1 ? '' : 'en') + ' laut Rezept.') + '</p>' : '<p class="sidenote">Bezogen auf das Gewicht der rohen Zutaten.</p>') +
      (miss.length ? '<div class="numiss"><span>' + ic('info') + '<span><b>Nicht eingerechnet:</b> ' + miss.map(n => '<button class="nuname" data-nu="edit" data-n="' + esc(n) + '" title="Werte selbst eintragen">' + esc(n) + ic('edit') + '</button>').join(' ') + (c.noqty.length ? ' <small>(ohne genaue Menge – trag ein Stückgewicht ein oder gib im Rezept eine Menge an)</small>' : '') + '</span></span>' +
        '<span class="nubtns">' + (c.unknown.length ? '<button class="btn small" data-nu="edit" data-n="' + esc(c.unknown[0]) + '">' + ic('edit') + 'Selbst eintragen</button>' : '') +
        (c.unknown.length && window.CKAI && CKAI.ready() ? '<button class="btn small" data-nu="ai" data-id="' + esc(r.id) + '"' + (busy ? ' disabled' : '') + '>' + ic('sparkles') + (busy ? 'KI sucht …' : 'Mit KI ergänzen') + '</button>' : '') + '</span></div>' : '') +
      '<details class="nudet"' + (detOpen ? ' open' : '') + '><summary>Werte je Zutat ansehen und ändern</summary><div class="nurows">' + c.rows.map(x => '<button class="nurow" data-nu="edit" data-n="' + esc(x.n) + '"><span><b>' + esc(x.n) + '</b><small>' + (x.src === 'none' ? 'unbekannt' : (x.g != null ? (x.g >= 10 ? Math.round(x.g) : f1(x.g)) + ' g · ' : 'Menge fehlt · ') + Math.round(x.kcal100) + ' kcal/100 g') + '</small></span><em class="nusrc ' + x.src + '">' + ({ me: 'Eigene Werte', ai: 'KI', db: 'Durchschnitt', none: 'fehlt' })[x.src] + '</em>' + (x.kcal != null ? '<i>' + Math.round(x.kcal / c.serves) + ' kcal</i>' : '<i>–</i>') + ic('edit') + '</button>').join('') + '</div><p class="sidenote">kcal-Spalte = pro Portion. Tippe auf eine Zutat, um die Werte von der Packung einzutragen.</p></details>' +
      '</div>';
    return s;
  }

  const LBL = [['kcal', 'Energie', 'kcal'], ['fat', 'Fett', 'g'], ['sat', 'davon gesättigte Fettsäuren', 'g'], ['carb', 'Kohlenhydrate', 'g'], ['sugar', 'davon Zucker', 'g'], ['fiber', 'Ballaststoffe', 'g'], ['prot', 'Eiweiß', 'g'], ['salt', 'Salz', 'g']];
  function editDialog(name) {
    const k = norm(name), cur = find(name), mine = custom()[k], base = find(name, true);
    const v = cur ? cur.v : [], o = cur ? cur.o : {};
    const num = x => x == null || x === '' ? '' : String(Math.round(x * 100) / 100).replace('.', ',');
    CK.openOverlay('<div class="modal small"><div class="mhead"><div><span class="eyebrow">Nährwerte pro 100 g</span><h2>' + esc(name) + '</h2></div><button class="iconbtn flat" data-act="close" aria-label="Schließen">' + ic('x') + '</button></div>' +
      '<form id="nuform" class="tmscroll" data-k="' + esc(k) + '" autocomplete="off"><p class="sidenote">Am einfachsten von der Packung abschreiben (Spalte „pro 100 g“). ' + (cur ? 'Vorausgefüllt mit ' + (cur.src === 'me' ? 'deinen Werten' : cur.src === 'ai' ? 'den KI-Werten' : 'Durchschnittswerten') + '.' : 'Leere Felder zählen als 0.') + '</p>' +
      '<div class="nufields">' + LBL.map(([f, l, u], i) => '<label class="' + (/^davon/.test(l) ? 'sub' : '') + '"><span>' + l + '</span><span class="nuin"><input name="' + f + '" inputmode="decimal" value="' + num(v[i]) + '" placeholder="0"' + (i ? '' : ' required') + '><em>' + u + '</em></span></label>').join('') + '</div>' +
      '<h4 class="nuh">Umrechnung <small>(optional)</small></h4><div class="nufields">' +
      '<label><span>Gewicht pro Stück</span><span class="nuin"><input name="st" inputmode="decimal" value="' + num(o.st) + '" placeholder="–"><em>g</em></span></label>' +
      '<label><span>1 Esslöffel wiegt</span><span class="nuin"><input name="el" inputmode="decimal" value="' + num(o.el) + '" placeholder="15"><em>g</em></span></label></div>' +
      '<div class="btns"><button class="btn main" type="submit">' + ic('check') + 'Speichern</button>' + (mine ? '<button class="btn" type="button" data-nu="reset" data-k="' + esc(k) + '">' + (base ? 'Durchschnittswerte nehmen' : 'Eigene Werte löschen') + '</button>' : '') + '</div>' +
      '<p class="sidenote">Gilt für alle Rezepte mit „' + esc(k) + '“ und wird mit deinen Geräten synchronisiert.</p></form></div>');
    setTimeout(() => { const i = $('#nuform input[name=kcal]'); if (i && !i.value) i.focus(); }, 80);
  }
  document.addEventListener('submit', e => {
    if (e.target.id !== 'nuform') return;
    e.preventDefault();
    const fd = new FormData(e.target), n = x => { const y = parseFloat(String(fd.get(x) || '').replace(',', '.')); return isFinite(y) && y >= 0 ? y : 0; };
    const v = LBL.map(([f]) => n(f));
    if (!(v[0] > 0) && !v.some(x => x > 0)) { toast('Bitte mindestens die Energie (kcal) eintragen', 'info'); return; }
    if (v[2] > v[1] || v[4] > v[3]) { toast('„davon …“ kann nicht größer sein als der Gesamtwert', 'info'); return; }
    const o = {}; if (n('st') > 0) o.st = n('st'); if (n('el') > 0) o.el = n('el');
    const db = custom(); db[e.target.dataset.k] = { v, o, src: 'me' }; store.set('nutridb', db);
    CK.closeOverlay(); toast('Werte gespeichert', 'check'); CK.refresh();
  });

  async function aiFill(id) {
    const r = getR(id); if (!r || busy) return;
    const names = [...new Set(calc(r).unknown.map(norm))];
    if (!names.length) return;
    busy = id; CK.refresh();
    try {
      const j = await CKAI.json('Du bist Ernährungswissenschaftler. Gib für jede Zutat typische Nährwerte pro 100 g (roh bzw. wie gekauft) nach gängigen Nährwerttabellen an, außerdem das typische Gewicht eines Stücks in Gramm (0 wenn nicht sinnvoll) und das Gewicht eines Esslöffels in Gramm. ' +
        'Antworte nur als JSON: {"items": [{"name": "genau wie angefragt", "kcal": 0, "fat": 0, "sat": 0, "carb": 0, "sugar": 0, "fiber": 0, "prot": 0, "salt": 0, "piece": 0, "el": 0}]}', 'Zutaten: ' + names.join('; '), { max: 1500 });
      const db = custom(); let n = 0;
      (Array.isArray(j && j.items) ? j.items : []).forEach(x => {
        const k = String(x.name || '').toLowerCase().trim(); if (!names.includes(k)) return;
        const v = FIELDS.map(f => Math.max(0, +String(x[f]).replace(',', '.') || 0)); if (!(v[0] >= 0)) return;
        if (db[k] && db[k].src === 'me') return;
        db[k] = { v, o: Object.assign({}, +x.piece > 0 ? { st: +x.piece } : {}, +x.el > 0 ? { el: +x.el } : {}), src: 'ai' }; n++;
      });
      store.set('nutridb', db);
      toast(n ? n + ' Zutat' + (n === 1 ? '' : 'en') + ' ergänzt' : 'Die KI kannte die Zutaten nicht', n ? 'check' : 'info');
    } catch (e) { toast('Hat nicht geklappt: ' + e.message, 'info'); }
    busy = null; CK.refresh();
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-nu]'); if (!b) return;
    e.preventDefault();
    if (b.dataset.nu === 'v') { view = b.dataset.v; CK.refresh(); }
    else if (b.dataset.nu === 'ai') aiFill(b.dataset.id);
    else if (b.dataset.nu === 'edit') editDialog(b.dataset.n);
    else if (b.dataset.nu === 'reset') { const db = custom(); delete db[b.dataset.k]; store.set('nutridb', db); CK.closeOverlay(); toast('Zurückgesetzt', 'check'); CK.refresh(); }
  });

  window.CKNUTRI = { section, calc, find };
})();
