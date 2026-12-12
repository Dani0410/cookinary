/* Cookinary – Bereich „Teig“
   Übersicht mit Teig-Ordnern (Biga, Poolish, Autolyse, Bánh mì … und eigene).
   Jeder Ordner hat Rechner, Zeitplan, Wissen, verknüpfte Rezepte und eigene Versuche mit Fotos.
   Gespeichert unter „teig“ (wird synchronisiert): { notes, del, doughs, ddel }.
   Die Start-Ordner stehen unten in SEED – geänderte Ordner landen in „doughs“. */
(function () {
  'use strict';
  const { $, $$, esc, store, ic, toast, iso, openOverlay, closeOverlay, addToShop, planAdd, getR, allRecipes, saveUserRecipe, normalizeRecipe, ingLine, fmtTime } = window.CK;
  const nf = (v, d) => Number(v).toLocaleString('de-AT', { maximumFractionDigits: d || 0, minimumFractionDigits: 0 });
  const num = (v, d) => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : d; };
  const TABS = [['rechner', 'scale', 'Rechner'], ['zeitplan', 'clock', 'Zeitplan'], ['wissen', 'learn', 'Wissen'], ['rezept', 'book', 'Rezept'], ['prozess', 'list', 'Prozess'], ['versuche', 'camera', 'Versuche']];
  const METHODS = {
    biga: { name: 'Biga', pf: 100, ph: 46, pre: 'Biga', main: 'Hauptteig' },
    poolish: { name: 'Poolish', pf: 30, ph: 100, pre: 'Poolish', main: 'Hauptteig' },
    direkt: { name: 'Direkt', pf: 0, ph: 0, pre: '', main: 'Teig' },
    sauer: { name: 'Sauerteig', pf: 40, ph: 100, pre: 'Sauerteig (Vorstufe)', main: 'Hauptteig' }
  };
  const CALC0 = { mode: 'mehl', flour: 1000, n: 6, w: 270, hyd: 63, salt: 2.5, yeast: 0.1, ytype: 'trocken', method: 'biga', pf: 100, ph: 46, yp: 100, liq: 'Wasser', extras: [], ag: 10 };

  /* ---------- Start-Ordner ---------- */
  const SEED = [
    {
      id: 'biga', name: 'Biga', emoji: '🍕', unit: 'Ballen', c1: '#22c55e', c2: '#0ea5e9',
      desc: 'Dein Favorit: 100 % Biga, 63 % Hydratation, Ballen à 270 g, Caputo Cuoco – rund 68 Stunden kalt geführt.',
      calc: Object.assign({}, CALC0),
      plan: [
        { h: 67.5, t: 'Biga ansetzen', d: 'Hefe im kalten Wasser lösen, mit dem Mehl nur grob zu Streuseln mischen.' },
        { h: 65.5, t: 'Biga in den Kühlschrank', d: 'Nach 2 Std. bei Raumtemperatur ab zu konstant 3 °C.' },
        { h: 22, t: 'Hauptteig machen', d: 'Biga zupfen, eiskaltes Restwasser, dann Salz – glatt kneten. 20 Min. ruhen, 1–2× falten.' },
        { h: 21, t: 'Ballen formen & kalt stellen', d: 'Ballen schleifen, in die Teigbox, zurück zu 3 °C.' },
        { h: 2, t: 'Teigbox aus dem Kühlschrank', d: '2–2,5 Std. geschlossen bei Raumtemperatur akklimatisieren lassen.' },
        { h: 0, t: 'Backen', d: 'Garprobe machen, auf Semola ausziehen, bei 450–475 °C backen.' }
      ],
      know: [
        { h: 'Was es ist', p: 'Fester Vorteig: das ganze Mehl mit 46 % Wasser und der Hefe nur grob zu Streuseln gemischt – nicht kneten. Reift kalt bei 3 °C.' },
        { h: 'Wirkung im Versuch', p: 'Mehr Struktur, tieferes Gäraroma, stärkster Ofentrieb und sehr bekömmlich.' },
        { h: 'Erkenntnis', p: 'Bester Ablauf: Die Ballen werden am Vortag geformt, am Backtag holst du nur noch die Box aus dem Kühlschrank.' },
        { h: 'Kaltstarre', p: 'Bei 3 °C gehen die Ballen kaum auf – das Volumen kommt erst beim Akklimatisieren bei Raumtemperatur.' },
        { h: 'Garprobe', p: 'Fingerdruck hinterlässt eine Delle, die langsam zurückfedert → startklar.' },
        { h: 'Kühlschrankgare', p: 'Geschlossene Teigboxen statt Frischhaltefolie – die Ballen können sich flach und rund ausbreiten.' },
        { h: 'Einfrieren', p: 'Geformte Ballen 15–20 Min. anspringen lassen, rundherum dünn mit Öl bestreichen, locker aber luftdicht in Folie wickeln und sofort einfrieren. Durch das Öl geht die Folie später rückstandslos ab.' },
        { h: 'Kurzvergleich', p: 'Biga: stärkster Ofentrieb, tiefstes Aroma, entspanntester Ablauf über mehrere Tage. Poolish: Süße, Dehnbarkeit, schöne Kruste – aber weicher und klebriger. Autolyse: spart Knetzeit, sehr dehnbar – ohne mehrtägigen Vorteig.' }
      ],
      proc: {
        stages: [
          { id: 's-biga-1', title: 'Autolyse-Technik', date: '', status: 'getestet', link: 'autolyse', change: 'Mehl und Wasser vorab ohne Hefe und Salz ruhen lassen.', result: 'Teig spürbar dehnbarer, reißt beim Ausziehen nicht – fürs volle Aroma fehlt aber ein Vorteig.' },
          { id: 's-biga-2', title: 'Poolish', date: '', status: 'verworfen', link: 'poolish', change: 'Flüssiger Vorteig 1:1, 12–24 Stunden gereift.', result: 'Sehr dehnbar, knusprige Kruste, mild-süßlich – aber viel frisches Mehl im Hauptteig, weicher und klebriger zu handhaben.' }
        ],
        now: { title: '100 % Biga (68 Std.)', status: 'final', date: '', change: 'Das ganze Mehl in einen festen Vorteig (46 %), kalt bei 3 °C geführt, Ballen am Vortag geformt.' }
      },
      recipes: ['pizza-biga', 'pizzasauce-roh']
    },
    {
      id: 'poolish', name: 'Poolish', emoji: '🫧', unit: 'Ballen', c1: '#2dd4bf', c2: '#3b82f6',
      desc: 'Flüssiger Vorteig 1:1 – 300 g Mehl + 300 g Wasser über Nacht, am Backtag der Hauptteig. 63 % Hydratation, Ballen à 270 g.',
      calc: Object.assign({}, CALC0, { method: 'poolish', pf: 30, ph: 100 }),
      plan: [
        { h: 20.5, t: 'Poolish ansetzen', d: 'Hefe im Wasser verrühren, 300 g Mehl einrühren – dickflüssig und blasig. 1–2 Std. bei Raumtemperatur anspringen lassen.' },
        { h: 19, t: 'Poolish in den Kühlschrank', d: '12–18 Std. kalt reifen lassen, bis er blasig, gewölbt ist und leicht einfällt.' },
        { h: 4, t: 'Hauptteig machen', d: 'Poolish mit 330 g kaltem Wasser verrühren, 700 g Mehl grob einmischen, 10–15 Min. ruhen, dann Salz einkneten.' },
        { h: 3, t: 'Ballen formen', d: 'Nach 30–60 Min. Stockgare (optional 1–2× falten) 6 Ballen à 270 g schleifen, in die Teigbox.' },
        { h: 0, t: 'Backen', d: 'Nach 2–4 Std. Stückgare ausziehen, belegen und backen.' }
      ],
      know: [
        { h: 'Was es ist', p: 'Ein flüssiger Vorteig im Verhältnis 1:1 (gleich viel Mehl und Wasser, 100 % Hydratation) mit wenig Hefe, der 12–24 Stunden reift. Danach kommen restliches Mehl, Wasser und Salz dazu.' },
        { h: 'Wirkung im Versuch', p: 'Sehr gute Dehnbarkeit, knusprige Kruste und ein mild-süßliches Aroma.' },
        { h: 'Reife erkennen', p: 'Viele Bläschen, kuppelartig gewölbt und fällt leicht wieder ein.' },
        { h: 'Erkenntnis', p: 'Im Hauptteig muss noch viel frisches Mehl eingeknetet werden und der Teig ist weicher und klebriger – deshalb hast du für Pizza zu Biga gewechselt.' },
        { h: 'Kurzvergleich', p: 'Biga: stärkster Ofentrieb, tiefstes Aroma, entspanntester Ablauf über mehrere Tage. Poolish: Süße, Dehnbarkeit, schöne Kruste – aber weicher und klebriger. Autolyse: spart Knetzeit, sehr dehnbar – ohne mehrtägigen Vorteig.' }
      ],
      proc: { stages: [], now: { title: 'Ausgangsrezept', status: '', date: '', change: '300 g Mehl + 300 g Wasser als Poolish, 700 g Mehl + 330 g Wasser im Hauptteig – 63 % Hydratation.' } },
      recipes: ['pizza-poolish', 'pizzasauce-roh']
    },
    {
      id: 'autolyse', name: 'Autolyse', emoji: '💧', unit: 'Ballen', c1: '#06b6d4', c2: '#6366f1',
      desc: 'Mehl und Wasser ruhen erst ohne Hefe und Salz – geschmeidiger, sehr dehnbarer Teig am selben Tag. 63 % Hydratation, Ballen à 270 g.',
      calc: Object.assign({}, CALC0, { method: 'direkt', pf: 0, ph: 0, yeast: 0.2 }),
      plan: [
        { h: 5, t: 'Autolyse starten', d: '1.000 g Mehl und 630 g Wasser mischen, bis kein trockenes Mehl mehr da ist. 30 Min.–2 Std. abgedeckt ruhen lassen.' },
        { h: 4, t: 'Hefe & Salz einkneten', d: 'Hefe (evtl. mit einem Schluck Wasser) und 25 g Salz gründlich einkneten, bis der Teig glatt und straff ist. Stockgare mit 1–2× Stretch & Fold.' },
        { h: 3, t: 'Ballen formen', d: '6 Ballen à 270 g rund schleifen, in die Teigbox setzen.' },
        { h: 0, t: 'Backen', d: 'Nach 2–4 Std. Stückgare ausziehen, belegen und backen.' }
      ],
      know: [
        { h: 'Was es ist', p: 'Mehl und Wasser ohne Hefe und Salz nur grob vermischen und ruhen lassen – meist 30 Minuten bis mehrere Stunden. Hefe und Salz kommen erst danach dazu.' },
        { h: 'Wirkung im Versuch', p: 'Das Mehl nimmt das Wasser vollständig auf, Enzyme wandeln Stärke in Zucker um, das Glutengerüst bildet sich ohne langes Kneten. Der Teig wird dehnbarer und reißt nicht.' },
        { h: 'Erkenntnis', p: 'Super Basis für geschmeidige Teige – fürs volle, komplexe Aroma braucht es zusätzlich einen guten Vorteig.' },
        { h: 'Kurzvergleich', p: 'Biga: stärkster Ofentrieb, tiefstes Aroma, entspanntester Ablauf über mehrere Tage. Poolish: Süße, Dehnbarkeit, schöne Kruste – aber weicher und klebriger. Autolyse: spart Knetzeit, sehr dehnbar – ohne mehrtägigen Vorteig.' }
      ],
      proc: { stages: [], now: { title: 'Ausgangsrezept', status: '', date: '', change: '1.000 g Mehl + 630 g Wasser als Autolyse, danach 2–3 g Hefe und 25 g Salz – 63 % Hydratation.' } },
      recipes: ['pizza-autolyse', 'pizzasauce-roh']
    },
    {
      id: 'banhmi', name: 'Bánh mì', emoji: '🥖', unit: 'Brote', c1: '#f59e0b', c2: '#ef4444',
      desc: 'Vietnamesisches Baguette – außen glasig-splitternd, innen watteweich. Aktuell: Test 2 mit Poolish + Autolyse und Caputo-Mischung, 8 Stück für das 4-Rillen-Blech.',
      calc: Object.assign({}, CALC0, { mode: 'mehl', flour: 600, w: 132, hyd: 73.3, salt: 1.5, yeast: 1.5, ytype: 'trocken', method: 'poolish', pf: 33.3, ph: 100, yp: 11 }),
      calcNote: 'Dazu kommen noch 10 g Zucker und 20 g weiche Butter (im Rechner nicht enthalten).',
      plan: [
        { h: 17.25, t: 'Poolish ansetzen', d: '200 g Mehl-Mischung, 200 g lauwarmes Wasser und 1–2 g Hefe klumpenfrei verrühren, 2 Std. bei Raumtemperatur anspringen lassen.' },
        { h: 15.25, t: 'Poolish in den Kühlschrank', d: 'Über Nacht kalt stellen – am Backtag voller Bläschen, duftet säuerlich-malzig.' },
        { h: 3.25, t: 'Autolyse ansetzen', d: '400 g Mehl-Mischung + 240 g Wasser grob mischen – ohne Hefe, Salz, Zucker, Butter. 45–60 Min. ruhen.' },
        { h: 2.4, t: 'Hauptteig kneten', d: 'Poolish, restliche Hefe, Zucker und Salz dazu, 6–8 Min. kneten, dann die Butter 3–4 Min. einarbeiten. 45–60 Min. Stockgare.' },
        { h: 1.25, t: 'Teilen & formen', d: '8 Stücke, rund schleifen, 10 Min. entspannen. Von Hand oval drücken, straff aufrollen, spitze Enden (22–25 cm). 4 aufs Blech, 4 auf Backpapier.' },
        { h: 0.5, t: 'Ofen vorheizen', d: '230 °C Ober-/Unterhitze, leere feuerfeste Schale ganz unten mit aufheizen. Stückgare 45–55 Min. – richtig „puffy“ werden lassen.' },
        { h: 0, t: 'Backen', d: 'Einschneiden, nass sprühen, kochendes Wasser in die Schale. 10 Min., Dampf ablassen, 5–7 Min. fertig. Zweite Ladung genauso. 10–15 Min. auf dem Gitter abkühlen.' }
      ],
      know: [
        { h: 'Mehl', p: 'Rotes Caputo allein ist zu stark (zäh, dicke Kruste), Haushaltsmehl W480 allein zu schwach (zu wenig Elastizität, siehe Prototyp 1). Ziel: Mischung aus 60–70 % hellem Mehl und 30–40 % Caputo Cuoco – im Rezept 65/35. Reines Brotmehl (Type 700) wird eher brotartig.' },
        { h: 'Stärke / Reismehl', p: '10–20 % Stärke oder Reismehl statt Mehl schwächen das Gluten ab – zartere, splitternde Kruste und fluffigere Krume. In Prototyp 1 waren es 80 g auf 600 g Mehl.' },
        { h: 'Dampf', p: 'Die ersten Minuten brauchen extrem viel Dampf: Teiglinge nass sprühen, kochendes Wasser in die mitgeheizte Schale, Tür sofort zu. Nach 10 Min. kurz öffnen, damit die Kruste dünn und knusprig wird. Die Schale bleibt drin.' },
        { h: 'Butter spät', p: 'Butter erst in den letzten 3–4 Minuten einkneten. Fett von Anfang an hindert das Gluten am Aufbau.' },
        { h: 'Formen ohne Nudelholz', p: 'Mit den Händen sanft oval drücken (ca. 1 cm), von der langen Seite straff aufrollen, Naht festdrücken, Enden spitz rollen. Ein Nudelholz drückt die Gärgase heraus.' },
        { h: '4-Rillen-Blech', p: 'Pro Durchgang 4 Stück. Die zweiten 4 gehen auf Backpapier und werden dann aufs heiße Blech gezogen. Mit Umluft (210–220 °C) gehen zwei Bleche gleichzeitig.' },
        { h: 'Trockenhefe', p: 'Muss nicht vorgären – im lauwarmen Wasser auflösen reicht. 2–3 Min. stehen lassen schadet nicht.' },
        { h: 'Garprobe', p: 'Fertig für den Ofen, wenn sie deutlich größer sind und eine Delle langsam zurückfedert.' }
      ],
      proc: {
        stages: [
          {
            id: 's-banhmi-1', title: 'Prototyp 1', date: '2026-10-17', status: 'getestet',
            change: 'Erster Versuch: direkter Teig mit Haushaltsmehl Backfein W480 und Speisestärke, 8 Stück à ca. 140 g.',
            result: 'Schon ganz gut – erinnert aber eher an ein Baguette (als Baguette 8–9/10). Etwas zu salzig, zu wenig Fluff, Kruste matt statt glasig-splitternd, Struktur nicht elastisch genug (Mehl zu schwach).',
            recipe: { groups: [
              { name: 'Teig', items: [
                { q: 600, u: 'g', n: 'Backfein Weizenmehl glatt (W480)' }, { q: 80, u: 'g', n: 'Speisestärke' }, { q: 440, u: 'ml', n: 'Wasser', note: 'lauwarm' },
                { q: 10, u: 'g', n: 'Trockenhefe' }, { q: 12, u: 'g', n: 'Salz' }, { q: 12, u: 'g', n: 'Zucker' }, { q: 20, u: 'g', n: 'Butter', note: 'weich' }
              ] }
            ], steps: [
              { t: 'Kneten', d: 'Hefe und Zucker im lauwarmen Wasser lösen, mit Mehl, Stärke und Salz 8–10 Min. kneten, Butter in den letzten 3–4 Min.' },
              { t: 'Stockgare', d: '45–60 Min. warm, bis sich der Teig verdoppelt hat.' },
              { t: 'Formen', d: '8 Stücke à ca. 140 g, schleifen, 10 Min. entspannen, oval drücken, straff aufrollen, spitze Enden.' },
              { t: 'Stückgare', d: '30–45 Min. – 4 aufs Blech, 4 auf Backpapier.' },
              { t: 'Backen', d: '230 °C Ober-/Unterhitze mit Dampf, 2 Durchgänge: 10 Min., Dampf ablassen, 5–7 Min.' }
            ] }
          }
        ],
        now: { title: 'Test 2 – Poolish + Autolyse', status: 'geplant', date: '', change: 'Poolish am Vortag + Autolyse am Backtag. Mehl-Mischung mit 35 % Caputo Cuoco für mehr Elastizität. Salz 12 → 9–10 g, Stückgare 10–15 Min. länger, mehr Dampf. Die Stärke ist im Plan weggefallen.' }
      },
      recipes: ['banhmi']
    },
    {
      id: 'sauerteig', name: 'Weizen-Sauerteigbrot', emoji: '🫙', unit: 'Laib', c1: '#a16207', c2: '#f59e0b',
      desc: 'Brot nur mit Anstellgut, ohne Hefe – lange, kalte Gare über Nacht. Ein Laib aus 500 g Mehl, 72 % Hydratation.',
      calc: Object.assign({}, CALC0, { method: 'direkt', pf: 0, ph: 0, flour: 500, n: 1, w: 970, hyd: 72, salt: 2, yeast: 0, extras: [{ n: 'Anstellgut (aktiv)', p: 20 }] }),
      calcNote: 'Das Anstellgut (Starter mit 100 % Hydratation) steht unter „Weitere Zutaten“. Für mehr Säure mehr Anstellgut oder einen Teil Roggenmehl nehmen.',
      plan: [
        { h: 26, t: 'Anstellgut füttern', d: '1 Teil Starter mit je 5 Teilen Mehl und Wasser verrühren, z. B. 20 g + 100 g + 100 g. Warm stehen lassen, bis er sich verdoppelt hat (6–10 Std.).' },
        { h: 18, t: 'Autolyse', d: 'Mehl und Wasser (ohne Salz, ein Schluck Wasser zurückhalten) grob verrühren und 45–60 Min. zugedeckt ruhen lassen.' },
        { h: 17, t: 'Anstellgut einarbeiten', d: 'Aktives Anstellgut in den Teig drücken und gut einkneten. Nach 30 Min. Salz mit dem restlichen Wasser einarbeiten.' },
        { h: 16.5, t: 'Dehnen & Falten', d: 'Vier Runden im Abstand von 30 Min.: Teig von allen Seiten hochziehen und über die Mitte legen.' },
        { h: 14.5, t: 'Stockgare', d: 'Warm (24–26 °C) weitergehen lassen, bis der Teig um etwa die Hälfte gewachsen ist, gewölbt ist und Blasen zeigt.' },
        { h: 12, t: 'Formen', d: 'Rund vorformen, 20 Min. entspannen lassen, dann straff zu Laib oder Wecken formen und mit der Naht nach oben ins bemehlte Gärkörbchen legen.' },
        { h: 11.5, t: 'Kalte Gare', d: 'Zugedeckt 10–14 Std. in den Kühlschrank. Das bringt Geschmack und macht das Einschneiden leichter.' },
        { h: 1, t: 'Ofen vorheizen', d: '250 °C Ober-/Unterhitze mit gusseisernem Topf oder Backstein, gut 45 Min.' },
        { h: 0, t: 'Backen', d: 'Direkt aus dem Kühlschrank stürzen, einschneiden, 20 Min. mit Deckel (oder mit Dampf) backen, dann bei 230 °C noch 20–25 Min. ohne Deckel, bis die Kruste dunkel ist. Mindestens 1 Std. auskühlen lassen.' }
      ],
      know: [
        { h: 'Starter ansetzen', p: 'Je 50 g Vollkornmehl (Roggen geht am leichtesten) und lauwarmes Wasser verrühren, locker zudecken und täglich füttern. Nach 7–10 Tagen ist er backbereit. Die genaue Anleitung Tag für Tag steht im Ordner „Sauerteig-Starter“.' },
        { h: 'Pflege', p: 'Im Kühlschrank reicht einmal pro Woche füttern. Vor dem Backen ein- bis zweimal bei Raumtemperatur auffrischen, damit er richtig aktiv ist. Flüssigkeit oben („Hooch“) zeigt Hunger – abgießen und füttern.' },
        { h: 'Reif oder nicht?', p: 'Ein reifer Starter hat sich mindestens verdoppelt, ist gewölbt, voller Blasen und riecht angenehm säuerlich-joghurtig. Ein Teelöffel davon schwimmt im Wasser.' },
        { h: 'Säure steuern', p: 'Wärmer (26–28 °C) und weicher geführt wird das Brot milder, kühler und fester geführt kräftiger und säuerlicher. Mehr Roggen bringt ebenfalls mehr Säure.' },
        { h: 'Stockgare richtig lesen', p: 'Nicht nach Uhr, sondern nach Teig gehen: etwa +50 % Volumen, gewölbte Oberfläche, Blasen am Rand, der Teig wackelt beim Rütteln. Zu kurz ergibt eine dichte Krume mit großen Löchern oben, zu lang ein flaches Brot.' },
        { h: 'Hohe Hydratation', p: 'Anfangen mit 68–72 %. Erst wenn das Formen sicher klappt, schrittweise mehr Wasser – mit nassen Händen arbeiten statt mit Mehl.' },
        { h: 'Einschneiden', p: 'Mit einer Rasierklinge oder einem sehr scharfen Messer in einem flachen Winkel (etwa 30°) zügig einen tiefen Schnitt setzen – so bildet sich das „Ohr“.' },
        { h: 'Teigtemperatur bestimmt die Gare', p: 'Wie weit der Teig in der Stockgare wachsen soll, hängt von seiner Temperatur ab: Bei rund 27 °C reichen etwa +30 %, bei 24 °C etwa +50 %, bei kühlen 21 °C eher +75–100 %. Ein Einstichthermometer im Teig hilft mehr als jede Zeitangabe.' },
        { h: 'Messglas-Trick', p: 'Nach dem Mischen ein kleines Stück Teig in ein gerades Glas drücken und den Stand markieren. So siehst du genau, um wie viel Prozent der Teig gewachsen ist. Das Glas darf etwas weiter steigen als vorgegeben, weil es nicht gefaltet wird.' },
        { h: 'Wassertemperatur ausrechnen', p: 'Für eine Teigtemperatur von etwa 25 °C das Wasser so wählen, dass Mehl-, Raum- und Wassertemperatur zusammen rund 75 ergeben. Bei 20 °C Mehl und 21 °C Raum also Wasser mit etwa 34 °C.' }
      ],
      proc: { stages: [], now: { title: 'Erster Laib', status: 'geplant', date: '', change: 'Starter ansetzen (Ordner „Sauerteig-Starter“) und nach 7–10 Tagen das erste Brot backen.' } },
      recipes: []
    },
    {
      id: 'starter', name: 'Sauerteig-Starter', emoji: '🧫', unit: 'Glas', c1: '#84cc16', c2: '#ca8a04',
      desc: 'Das Anstellgut: ansetzen, füttern, pflegen. Der Rechner zeigt, wie viel Mehl und Wasser du zum Auffrischen brauchst.',
      calc: Object.assign({}, CALC0, { method: 'direkt', pf: 0, ph: 0, flour: 100, n: 1, w: 220, hyd: 100, salt: 0, yeast: 0, extras: [{ n: 'Anstellgut (vom letzten Mal)', p: 20 }] }),
      calcNote: 'Fütterungsverhältnis Starter : Mehl : Wasser. 20 % = 1:5:5 (reif nach etwa 8–12 Std. – gut über Nacht), 50 % = 1:2:2 (4–6 Std.), 100 % = 1:1:1 (3–4 Std., für den täglichen Rhythmus zu schnell). Je kühler, desto länger.',
      plan: [
        { h: 36, t: 'Aus dem Kühlschrank holen', d: 'Etwas Starter nehmen und 1:2:2 füttern, bei Raumtemperatur stehen lassen. Nach langer Kühlschrankpause lieber zweimal auffrischen.' },
        { h: 26, t: 'Für das Brot füttern', d: 'Jetzt 1:5:5 füttern. Er ist reif, wenn er sich mindestens verdoppelt hat, gewölbt ist und gerade noch nicht einfällt.' },
        { h: 17, t: 'Höhepunkt – verbacken', d: 'Die benötigte Menge abnehmen. Den Rest mit frischem Mehl und Wasser füttern, 1–2 Std. anspringen lassen und wieder in den Kühlschrank stellen.' }
      ],
      know: [
        { h: 'Ansetzen: Tag 1', p: '50 g Vollkornmehl (Roggen springt am leichtesten an) mit 50 g lauwarmem Wasser verrühren, in ein Schraubglas füllen, Deckel nur auflegen. Am besten bei 24–28 °C, z. B. auf dem Kühlschrank oder im Ofen mit eingeschaltetem Licht.' },
        { h: 'Tag 2 bis 7', p: 'Täglich zur gleichen Zeit: alles bis auf etwa 50 g wegnehmen und mit je 50 g Mehl und Wasser füttern. Nach 2–3 Tagen schäumt es oft stark und riecht streng – das ist normal und legt sich wieder. Ab etwa Tag 5–7 verdoppelt sich der Starter nach dem Füttern zuverlässig.' },
        { h: 'Woran du siehst, dass er fertig ist', p: 'Er verdoppelt sich innerhalb von 4–8 Std. nach dem Füttern, ist voller Blasen, gewölbt und riecht säuerlich-fruchtig wie Joghurt. Das erste Brot gelingt meist erst nach 1–2 Wochen richtig gut – der Starter wird mit der Zeit stärker.' },
        { h: 'Schwimmtest – nur ein Hinweis', p: 'Ein Löffel reifer Starter schwimmt meist im Wasser. Verlässlicher ist aber, auf den Höhepunkt zu achten: verdoppelt, gewölbt, kurz bevor er einfällt. Fällt er schon zusammen, wird er sauer und treibt schwächer.' },
        { h: 'Pflege im Kühlschrank', p: 'Wer nicht täglich bäckt, lagert ihn im Kühlschrank und füttert etwa einmal pro Woche. Eine bis zwei Wochen ohne Futter verträgt er. Ein bis zwei Tage vor dem Backen herausnehmen und bei Raumtemperatur ein- bis zweimal auffrischen.' },
        { h: 'Flüssigkeit obendrauf', p: 'Eine graue Flüssigkeit („Hooch“) zeigt, dass er hungrig ist. Abgießen (milder) oder unterrühren (saurer) und füttern – er erholt sich meist schnell.' },
        { h: 'Wann wegwerfen', p: 'Bei pelzigem Schimmel oder rosa bis orangen Verfärbungen bitte nicht retten, sondern neu ansetzen. Graue Flüssigkeit und eine dunklere Oberfläche sind dagegen harmlos.' },
        { h: 'Ersatz für den Notfall', p: 'Etwas Starter dünn auf Backpapier streichen, ganz trocknen lassen, zerbröseln und luftdicht aufheben. Mit Mehl und Wasser gefüttert wird daraus in wenigen Tagen wieder ein aktiver Starter.' },
        { h: 'Roggen oder Weizen?', p: 'Ein Roggenstarter ist besonders robust und aromatisch und eignet sich für Roggen- und Mischbrote. Für helle Weizenbrote einen Teil davon ein paar Mal mit Weizenmehl füttern – so hast du ohne Neustart einen Weizenstarter.' }
      ],
      proc: { stages: [], now: { title: 'Starter ansetzen', status: 'geplant', date: '', change: 'Tag 1: 50 g Roggenvollkornmehl + 50 g Wasser.' } },
      recipes: []
    },
    {
      id: 'roggenbrot', name: 'Roggen-Mischbrot', emoji: '🍞', unit: 'Laib', c1: '#78350f', c2: '#b45309',
      desc: 'Klassisches Bauernbrot mit 70 % Roggen und 30 % Weizen. Der Roggensauer reift über Nacht, am Backtag nur kurz kneten und gehen lassen.',
      calc: Object.assign({}, CALC0, { method: 'sauer', pf: 45, ph: 100, ag: 10, flour: 750, n: 1, w: 1390, hyd: 78, salt: 2, yeast: 0, extras: [{ n: 'Brotgewürz (Kümmel, Koriander, Fenchel)', p: 1 }] }),
      calcNote: 'Der Sauerteig ist aus Roggenmehl (z. B. Roggenmehl Type 960), der Hauptteig aus dem restlichen Roggen- und dem Weizenmehl (z. B. W700). Wer es lockerer mag, gibt 0,3 % Trockenhefe in den Hauptteig.',
      plan: [
        { h: 20, t: 'Sauerteig ansetzen', d: 'Roggenmehl, warmes Wasser (etwa 35 °C) und das Anstellgut gut verrühren. Zugedeckt 14–18 Std. bei Raumtemperatur reifen lassen. Vorher etwas Anstellgut für das nächste Mal abnehmen.' },
        { h: 3.5, t: 'Hauptteig mischen', d: 'Reifen Sauerteig mit dem restlichen Mehl, Wasser, Salz und Brotgewürz 5–8 Min. langsam mischen. Roggenteig wird nicht elastisch wie Weizenteig – er bleibt klebrig, das ist richtig so.' },
        { h: 3, t: 'Teigruhe', d: '30–45 Min. zugedeckt ruhen lassen.' },
        { h: 2.3, t: 'Formen', d: 'Mit nassen oder bemehlten Händen rund oder länglich formen und ins gut bemehlte Gärkörbchen legen.' },
        { h: 2.2, t: 'Stückgare', d: '60–90 Min. warm gehen lassen, bis sich an der Oberfläche feine Risse zeigen. Ofen mit Stein oder Topf auf 250 °C vorheizen.' },
        { h: 0.9, t: 'Backen', d: 'Stürzen, kräftig bedampfen, 10 Min. bei 250 °C, dann bei 200 °C noch 45–50 Min. Klopft es hohl, ist es fertig.' },
        { h: 0, t: 'Auskühlen', d: 'Roggenbrot erst am nächsten Tag anschneiden – die Krume braucht Zeit zum Festwerden.' }
      ],
      know: [
        { h: 'Warum Roggen Sauerteig braucht', p: 'Roggen bildet kaum Klebergerüst. Erst die Säure macht den Teig backfähig, bindet das Wasser und verhindert eine klitschige Krume. Ab etwa 30 % Roggen im Mehl ist Sauerteig deshalb fast Pflicht.' },
        { h: 'Einstufige Führung', p: 'Der Sauerteig wird in einem Schritt angesetzt und reift lange bei gleichbleibender Raumtemperatur. In Bäckereien heißt das bekannteste Verfahren „Detmolder Einstufenführung“ – sie ist einfach und verzeiht ein paar Stunden mehr oder weniger.' },
        { h: 'Temperatur steuert den Geschmack', p: 'Wärmer (um 28 °C) reift der Sauer schneller und milder, kühler (um 22 °C) langsamer und kräftig-säuerlich. Für den Start sind 24–26 °C ein guter Mittelweg.' },
        { h: 'Reifer Roggensauer', p: 'Er hat sich gewölbt, ist von Blasen durchzogen, riecht angenehm säuerlich und die Oberfläche zeigt erste Risse. Ist er schon eingefallen und riecht stechend, war es zu lang oder zu warm.' },
        { h: 'Kneten und Formen', p: 'Roggenteig nur mischen, nicht lange kneten. Statt Mehl nasse Hände und eine nasse Teigkarte verwenden. Die feinen Risse beim Gehen zeigen, dass das Brot bereit für den Ofen ist.' },
        { h: 'Haltbarkeit', p: 'Ein Roggen-Sauerteigbrot hält sich in Leinen oder einem Brottopf gut eine Woche. Die Säure schützt vor Schimmel und die Krume bleibt lange saftig.' }
      ],
      proc: { stages: [], now: { title: 'Erstes Roggenbrot', status: 'geplant', date: '', change: '70 % Roggen, 30 % Weizen, 45 % des Mehls im Sauerteig, 78 % Hydratation.' } },
      recipes: []
    }
  ];

  /* ---------- Daten ---------- */
  function data() {
    const t = store.get('teig', null) || {};
    return { v: t.v || 2, notes: Array.isArray(t.notes) ? t.notes : [], del: t.del || {}, doughs: Array.isArray(t.doughs) ? t.doughs : [], ddel: t.ddel || {} };
  }
  const save = t => store.set('teig', t);
  // Gespeicherte Ordner + Start-Ordner, die noch nicht geändert oder gelöscht wurden
  function doughs() {
    const t = data(), out = t.doughs.map(d => { const sd = !d.proc && SEED.find(x => x.id === d.id); return sd && sd.proc ? Object.assign({}, d, { proc: JSON.parse(JSON.stringify(sd.proc)) }) : d; });
    SEED.forEach((s, i) => { if (!out.some(d => d.id === s.id) && !t.ddel[s.id]) out.push(Object.assign(JSON.parse(JSON.stringify(s)), { created: i + 1 })); });
    return out.sort((a, b) => (a.created || 0) - (b.created || 0));
  }
  const dough = id => doughs().find(d => d.id === id);
  function saveDough(d) {
    const t = data(); d.updated = Date.now(); if (!d.created) d.created = Date.now();
    const i = t.doughs.findIndex(x => x.id === d.id);
    if (i >= 0) t.doughs[i] = d; else t.doughs.push(d);
    save(t);
  }
  // Teig-Ordner aus einer Datei übernehmen (Rezepte importieren → Datei mit „doughs“)
  async function importDoughs(list) {
    const have = doughs().map(d => d.id);
    const fresh = list.filter(d => !have.includes(d.id)), dup = list.filter(d => have.includes(d.id));
    let take = [];
    if (fresh.length) {
      if (!(await CK.ask(fresh.length + ' Teig-Ordner hinzufügen?\n' + fresh.map(d => d.name).join(', '), { ok: 'Hinzufügen', danger: false }))) return 0;
      take = fresh.slice();
    }
    if (dup.length && await CK.ask(dup.length + ' Teig-Ordner aus dieser Datei hast du schon. Mit der neuen Version überschreiben?', { ok: 'Überschreiben', cancel: 'Behalten', danger: false })) take = take.concat(dup);
    if (!take.length) { if (!fresh.length && !dup.length) return 0; toast('Teig-Ordner bleiben, wie sie sind', 'info'); return 0; }
    const t = data(), base = Date.now(), arr = v => Array.isArray(v) ? v : [];
    take.forEach((d, i) => {
      const x = {
        id: String(d.id).slice(0, 60), name: String(d.name).slice(0, 40), emoji: String(d.emoji || '🥣').slice(0, 4), unit: String(d.unit || 'Stück').slice(0, 16),
        c1: d.c1 || '#10b981', c2: d.c2 || '#3b82f6', desc: String(d.desc || '').slice(0, 300), calc: Object.assign({}, CALC0, d.calc || {}), calcNote: String(d.calcNote || '').slice(0, 300),
        plan: arr(d.plan).map(s => ({ h: num(s.h, 0), t: String(s.t || ''), d: String(s.d || '') })).filter(s => s.t),
        know: arr(d.know).map(k => ({ h: String(k.h || 'Notiz'), p: String(k.p || '') })).filter(k => k.p),
        proc: { stages: arr(d.proc && d.proc.stages), now: Object.assign({ title: 'Aktueller Stand', status: '', date: '', change: '' }, (d.proc && d.proc.now) || {}) },
        recipes: arr(d.recipes).map(String), created: base + i, updated: base + i
      };
      delete t.ddel[x.id];
      const k = t.doughs.findIndex(y => y.id === x.id);
      if (k >= 0) { x.created = t.doughs[k].created || x.created; t.doughs[k] = x; } else t.doughs.push(x);
    });
    save(t);
    if (window.CKSYNC) CKSYNC.touch();
    toast(take.length + ' Teig-Ordner übernommen', 'check');
    return take.length;
  }
  // Start-Versuche (z. B. Prototyp 1) – wie die Start-Ordner nur gespeichert, wenn du sie änderst
  const SEED_NOTES = [
    { id: 'v-banhmi-p1', dough: 'banhmi', created: 1, date: '2026-10-17', title: 'Prototyp 1', method: 'Direkt', flour: 'Backfein W480 + 80 g Stärke', hyd: 65, ball: 140, hours: 2.5, temp: 230, rating: 0, photos: [],
      text: 'Schon ganz gut, aber:\n– etwas zu salzig\n– bisschen mehr Fluff\n– Kruste war nicht so glasig splitternd, eher matt\n– Struktur nicht so elastisch, ich brauche proteinreicheres Mehl\nErinnert mehr an ein Baguette als an Bánh mì – als Baguette wäre es eine 8–9/10.' }
  ];
  function allNotes() {
    const t = data(), out = t.notes.slice();
    SEED_NOTES.forEach(n => { if (!out.some(x => x.id === n.id) && !t.del[n.id]) out.push(Object.assign({}, n)); });
    return out;
  }
  const notesOf = id => allNotes().filter(n => (n.dough || 'biga') === id);
  // Rechner-Werte: Ordner-Standard, auf diesem Gerät angepasst
  function calcCfg(d) {
    let local = store.get('teigcalc_' + d.id, null);
    if (!local && d.id === 'biga') local = store.get('teigcalc', null); // alter Stand
    const c = Object.assign({}, CALC0, d.calc || {}, local || {});
    c.extras = (Array.isArray(c.extras) ? c.extras : []).map(x => Object.assign({}, x));
    return c;
  }
  // Weitere Zutaten (Ei, Butter, Zucker …) in % vom Mehl
  const exSum = c => (c.extras || []).reduce((s, x) => s + (num(x.p, 0) > 0 ? num(x.p, 0) : 0), 0) / 100;

  /* ---------- Rechnen ---------- */
  function calc(c) {
    const hyd = c.hyd / 100, salt = c.salt / 100, yeast = c.yeast / 100;
    const isS = c.method === 'sauer', agp = isS ? Math.max(0, num(c.ag, 10)) / 100 : 0, pfr = isS ? Math.min(100, Math.max(0, c.pf)) / 100 : 0;
    const f = 1 + hyd + salt + yeast + exSum(c) + pfr * agp;
    const flour = c.mode === 'ballen' ? (c.n * c.w) / f : c.flour;
    const total = flour * f;
    const m = METHODS[c.method] || METHODS.biga;
    const pf = c.method === 'direkt' ? 0 : Math.min(100, Math.max(0, c.pf)) / 100, ph = c.ph / 100;
    const preFlour = flour * pf, preWater = preFlour * ph, water = flour * hyd;
    const balls = c.mode === 'ballen' ? c.n : Math.floor(total / c.w + 0.03);
    const yAll = flour * yeast, preYeast = c.method === 'direkt' ? 0 : yAll * Math.min(100, Math.max(0, c.yp == null ? 100 : c.yp)) / 100;
    const ex = (c.extras || []).filter(x => x.n && num(x.p, 0) > 0).map(x => Object.assign({}, x, { g: flour * num(x.p, 0) / 100 }));
    const ag = flour * pfr * agp;
    return { m, ex, ag, flour, total, water, salt: flour * salt, yeast: yAll, preYeast, mainYeast: yAll - preYeast, preFlour, preWater, mainFlour: flour - preFlour, mainWater: water - preWater, balls, rest: c.mode === 'ballen' ? 0 : total - balls * c.w };
  }
  const g = v => nf(Math.round(v)) + ' g';
  const gy = v => (v < 10 ? nf(Math.round(v * 10) / 10, 1) : nf(Math.round(v))) + ' g';
  const yName = c => c.ytype === 'frisch' ? 'Frischhefe' : 'Trockenhefe';
  const unitOf = d => d.unit || 'Ballen';

  function resultHtml(d, c) {
    const r = calc(c);
    const row = (n, v, note) => '<div class="trow"><span>' + n + (note ? '<small>' + note + '</small>' : '') + '</span><b>' + v + '</b></div>';
    let s = '<div class="tsum"><div><b class="grad-text">' + r.balls + '</b><small>' + esc(unitOf(d)) + ' à ' + nf(c.w) + ' g</small></div><div><b>' + g(r.total) + '</b><small>Teig gesamt' + (r.rest >= 1 ? ' · ' + g(r.rest) + ' Rest' : '') + '</small></div><div><b>' + g(r.flour) + '</b><small>Mehl</small></div></div>';
    if (c.method !== 'direkt') {
      s += '<div class="tgroup"><h4>' + esc(r.m.pre) + '</h4>' + row('Mehl', g(r.preFlour), nf(c.pf) + ' % der Mehlmenge') +
        row('Wasser', g(r.preWater), (c.method === 'biga' ? 'kalt · ' : '') + nf(c.ph) + ' % Hydratation') + (c.method === 'sauer' ? row('Anstellgut', g(r.ag), nf(num(c.ag, 10)) + ' % vom Sauerteig-Mehl · reif und aktiv') : '') + (r.preYeast >= 0.05 ? row(yName(c), gy(r.preYeast), r.mainYeast < 0.05 ? 'die ganze Hefe' : nf(c.yp) + ' % der Hefe') : '') + '</div>';
    }
    const liq = c.liq || 'Wasser';
    s += '<div class="tgroup"><h4>' + esc(r.m.main) + '</h4>' + (r.mainFlour >= 0.5 ? row(c.method === 'direkt' ? 'Mehl' : 'Restmehl', g(r.mainFlour)) : '') +
      (r.mainWater >= 0.5 || r.mainWater < 0 ? row(c.method === 'direkt' ? esc(liq) : 'Rest' + esc(liq.toLowerCase()), g(r.mainWater), c.method === 'biga' ? 'eiskalt' : nf(c.hyd, 1) + ' %') : '') +
      (c.method === 'direkt' ? (r.yeast > 0 ? row(yName(c), gy(r.yeast)) : '') : r.mainYeast >= 0.05 ? row(yName(c), gy(r.mainYeast), 'restliche Hefe') : '') + (r.salt > 0 ? row('Salz', g(r.salt), nf(c.salt, 1) + ' %') : '') + '</div>';
    if (r.ex.length) s += '<div class="tgroup"><h4>Weitere Zutaten</h4>' + r.ex.map(x => row(esc(x.n), g(x.g) + (x.pc ? ' <small class="tpc">≈ ' + nf(Math.max(1, Math.round(x.g / x.pc))) + ' Stk</small>' : ''), nf(num(x.p, 0), 1) + ' %')).join('') + '</div>';
    if (d.calcNote) s += '<p class="sidenote">' + esc(d.calcNote) + '</p>';
    if (r.mainWater < 0) s += '<p class="syncerr">' + ic('info') + 'Im Vorteig ist schon mehr Wasser als im ganzen Teig. Vorteig-Anteil oder -Hydratation verringern.</p>';
    return s;
  }
  function field(k, label, val, step, unit) {
    return '<label class="f">' + label + '<span class="tin"><input type="number" inputmode="decimal" data-tc="' + k + '" value="' + esc(val) + '" step="' + step + '" min="0">' + (unit ? '<em>' + unit + '</em>' : '') + '</span></label>';
  }
  function seg(k, opts, v) {
    return '<div class="seg small">' + opts.map(([val, l]) => '<button type="button" data-tg="set" data-k="' + k + '" data-v="' + val + '" class="' + (v === val ? 'on' : '') + '">' + l + '</button>').join('') + '</div>';
  }
  const KEYS = ['mode', 'flour', 'n', 'w', 'hyd', 'salt', 'yeast', 'ytype', 'method', 'pf', 'ph', 'yp', 'ag'];
  const exStr = c => JSON.stringify((c.extras || []).map(x => [x.n || '', String(x.p == null ? '' : x.p)]));
  const sameCalc = (a, b) => KEYS.every(k => String(a[k]) === String(b[k])) && (a.liq || 'Wasser') === (b.liq || 'Wasser') && exStr(a) === exStr(b);
  function tabRechner(d) {
    const c = calcCfg(d), std = Object.assign({}, CALC0, d.calc || {});
    return '<div class="tcalc"><div class="lpanel">' +
      '<span class="tp-l">Rechnen nach</span>' + seg('mode', [['mehl', 'Mehlmenge'], ['ballen', esc(unitOf(d))]], c.mode) +
      '<div class="fgrid tf">' + (c.mode === 'mehl' ? field('flour', 'Mehl', c.flour, 50, 'g') : field('n', 'Anzahl ' + esc(unitOf(d)), c.n, 1, 'Stk')) + field('w', 'Gewicht pro Stück', c.w, 5, 'g') +
      field('hyd', 'Hydratation', c.hyd, 0.5, '%') + field('salt', 'Salz', c.salt, 0.1, '%') + '</div>' +
      '<span class="tp-l">Hefe</span>' + seg('ytype', [['trocken', 'Trockenhefe'], ['frisch', 'Frischhefe']], c.ytype) +
      '<div class="fgrid tf">' + field('yeast', 'Hefe (vom Mehl)', c.yeast, 0.01, '%') + '</div>' +
      '<span class="tp-l">Flüssigkeit</span>' + seg('liq', [['Wasser', 'Wasser'], ['Milch', 'Milch']], c.liq || 'Wasser') +
      '<span class="tp-l">Weitere Zutaten <small>in % vom Mehl</small></span><div class="txlist">' + (c.extras || []).map((x, i) =>
        '<div class="txrow"><input data-tx="n" data-i="' + i + '" value="' + esc(x.n || '') + '" placeholder="z. B. Butter" aria-label="Zutat"><span class="tin"><input type="number" inputmode="decimal" step="0.5" min="0" data-tx="p" data-i="' + i + '" value="' + esc(x.p == null ? '' : x.p) + '" aria-label="Prozent vom Mehl"><em>%</em></span><button type="button" class="x" data-tg="xrm" data-i="' + i + '" aria-label="Entfernen">×</button></div>').join('') +
      '<button type="button" class="btn small" data-tg="xadd">' + ic('plus') + 'Zutat</button></div>' +
      '<span class="tp-l">Methode</span>' + seg('method', [['biga', 'Biga'], ['poolish', 'Poolish'], ['sauer', 'Sauerteig'], ['direkt', 'Direkt']], c.method) +
      (c.method !== 'direkt' ? '<div class="fgrid tf">' + field('pf', 'Mehl im Vorteig', c.pf, 5, '%') + field('ph', 'Vorteig-Hydratation', c.ph, 1, '%') + (c.method === 'sauer' ? field('ag', 'Anstellgut', c.ag == null ? 10 : c.ag, 1, '%') : field('yp', 'Hefe im Vorteig', c.yp == null ? 100 : c.yp, 5, '%')) + '</div>' : '') +
      '<div class="btns tbtns" id="tstd">' + stdButtons(c, std) + '</div></div>' +
      '<div class="lpanel tres"><h3>' + ic('scale') + 'Deine Mengen</h3><div id="tresult">' + resultHtml(d, c) + '</div>' +
      '<div class="btns"><button class="btn main" data-tg="shop">' + ic('cart') + 'Auf die Einkaufsliste</button><button class="btn" data-tg="save-calc">' + ic('camera') + 'Als Versuch notieren</button></div></div></div>';
  }
  function stdButtons(c, std) {
    return sameCalc(c, std) ? '<span class="sidenote">' + ic('check') + ' Standardwerte dieses Ordners</span>'
      : '<button class="btn small" data-tg="reset">Auf Standard zurücksetzen</button><button class="btn small" data-tg="setstd">Als Standard speichern</button>';
  }

  /* ---------- Zeitplan ---------- */
  const WDS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  const hm = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  const toLocalInput = d => iso(d) + 'T' + hm(d);
  const lead = d => Math.max(0, ...(d.plan || []).map(s => +s.h || 0));
  function defaultBake(d) {
    const x = new Date(); x.setHours(14, 0, 0, 0);
    const need = lead(d) * 3600e3;
    if (d.id === 'biga') { do { x.setDate(x.getDate() + 1); } while (x.getDay() !== 5 || x - Date.now() < need); return x; }
    while (x - Date.now() < need) x.setDate(x.getDate() + 1);
    return x;
  }
  function bakeDate(d) {
    const v = store.get('teigbake_' + d.id, '') || (d.id === 'biga' ? store.get('teigbake', '') : '');
    const x = v ? new Date(v) : null;
    return x && !isNaN(x) ? x : defaultBake(d);
  }
  function schedule(d) { const b = bakeDate(d); return (d.plan || []).slice().sort((a, c) => c.h - a.h).map(s => Object.assign({}, s, { at: new Date(b.getTime() - s.h * 3600e3) })); }
  // Zeitplan als Kalenderdatei (.ics) – mit Erinnerung zu jedem Schritt
  function icsExport(d) {
    const list = schedule(d).filter(s => s.at > Date.now());
    if (!list.length) return toast('Der Termin liegt in der Vergangenheit', 'info');
    const u = x => x.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const t = x => String(x || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
    const now = u(new Date()), b = bakeDate(d);
    const ev = list.map((s, i) => ['BEGIN:VEVENT', 'UID:' + d.id + '-' + b.getTime() + '-' + i + '@cookinary', 'DTSTAMP:' + now, 'DTSTART:' + u(s.at), 'DURATION:PT15M',
      'SUMMARY:' + t(d.emoji + ' ' + s.t), 'DESCRIPTION:' + t((s.d || '') + '\n\n' + d.name + ' – Backen am ' + b.toLocaleString('de-AT', { weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })),
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + t(s.t), 'TRIGGER:-PT0M', 'END:VALARM', 'END:VEVENT'].join('\r\n'));
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Cookinary//Teig//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'].concat(ev, ['END:VCALENDAR']).join('\r\n') + '\r\n';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    a.download = 'teig-' + d.id + '-' + iso(b) + '.ics';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    toast(list.length + ' Termine als Kalenderdatei – öffnen, um sie zu übernehmen', 'calendar');
  }
  // Erinnerungen direkt von Cookinary (nur auf diesem Gerät, solange die App offen ist)
  const rems = () => store.get('teigrem', []).filter(x => x.at > Date.now() - 6e5);
  const remOn = d => rems().some(x => x.dough === d.id);
  function remBtn(d) {
    if (!('Notification' in window)) return '';
    return remOn(d) ? '<button class="btn on" data-tg="remoff">' + ic('check') + 'Erinnerungen an – ausschalten</button>'
      : '<button class="btn" data-tg="remon">' + ic('timer') + 'Hier erinnern</button>';
  }
  async function remStart(d) {
    let p = Notification.permission;
    if (p === 'default') p = await Notification.requestPermission();
    if (p !== 'granted') return toast('Benachrichtigungen sind für Cookinary blockiert – in den Browser-Einstellungen erlauben, oder den Kalender nehmen', 'info');
    const list = schedule(d).filter(s => s.at > Date.now());
    if (!list.length) return toast('Der Termin liegt in der Vergangenheit', 'info');
    store.set('teigrem', rems().filter(x => x.dough !== d.id).concat(list.map((s, i) => ({ id: d.id + '-' + s.at.getTime() + '-' + i, dough: d.id, at: s.at.getTime(), t: d.emoji + ' ' + s.t, b: (s.d || '') + ' · ' + d.name }))));
    toast(list.length + ' Erinnerungen gestellt. Sie kommen, solange Cookinary offen ist – am Handy ist der Kalender zuverlässiger.', 'timer');
    render();
  }
  async function remFire(x) {
    const opt = { body: x.b, tag: x.id, data: { url: '#/teig/' + encodeURIComponent(x.dough) + '?t=zeitplan' }, icon: 'img/icon-192.png', badge: 'img/icon-192.png', requireInteraction: true };
    try { const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (reg) await reg.showNotification(x.t, opt); else new Notification(x.t, opt); } catch (e) { }
    toast(x.t, 'timer');
  }
  function remTick() {
    const all = store.get('teigrem', []); if (!all.length) return;
    const now = Date.now(), due = all.filter(x => x.at <= now);
    if (!due.length) return;
    due.filter(x => x.at > now - 15 * 60e3 && 'Notification' in window && Notification.permission === 'granted').forEach(remFire);
    store.set('teigrem', all.filter(x => x.at > now));
    if (onTeig() && cur) render();
  }
  setInterval(remTick, 20e3); setTimeout(remTick, 3000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') remTick(); });
  function tabZeitplan(d) {
    if (!(d.plan || []).length) return '<div class="empty">Für ' + esc(d.name) + ' gibt es noch keinen Zeitplan.<div class="btns" style="justify-content:center;margin-top:14px"><button class="btn main" data-tg="editd">' + ic('edit') + 'Schritte hinzufügen</button></div></div>';
    const b = bakeDate(d), list = schedule(d), now = Date.now();
    const next = list.find(s => s.at > now);
    const late = list[0].at < now && b > now;
    return '<div class="tplan"><div class="lpanel"><label class="f">Wann willst du backen?<input type="datetime-local" id="tbake" value="' + toLocalInput(b) + '"></label>' +
      '<p class="sidenote">Gerechnet nach deinem Zeitplan für ' + esc(d.name) + ' – rund ' + nf(lead(d), 1) + ' Stunden vorher geht es los.</p>' +
      (late ? '<p class="syncerr">' + ic('info') + 'Für diesen Termin hättest du schon anfangen müssen. Wähle einen späteren Backtermin.</p>' : '') +
      '<div class="btns"><button class="btn main" data-tg="plan">' + ic('calendar') + 'In den Wochenplaner eintragen</button><button class="btn" data-tg="ics">' + ic('download') + 'In den Kalender (mit Erinnerung)</button>' + remBtn(d) + '<button class="btn small" data-tg="editd">' + ic('edit') + 'Schritte ändern</button></div></div>' +
      '<ol class="ttl">' + list.map(s => '<li class="' + (s.at < now ? 'past' : s === next ? 'next' : '') + '"><span class="ttime"><b>' + WDS[s.at.getDay()] + ' ' + hm(s.at) + '</b><small>' + s.at.getDate() + '.' + (s.at.getMonth() + 1) + '.</small></span>' +
        '<span class="tdot"></span><span class="ttext"><b>' + esc(s.t) + (s === next ? ' <em>als Nächstes</em>' : '') + '</b><small>' + esc(s.d) + '</small></span></li>').join('') + '</ol></div>';
  }

  /* ---------- Wissen ---------- */
  function tabWissen(d) {
    const k = d.know || [];
    if (!k.length) return '<div class="empty">Noch kein Wissen zu ' + esc(d.name) + ' eingetragen.<div class="btns" style="justify-content:center;margin-top:14px"><button class="btn main" data-tg="editd">' + ic('edit') + 'Wissen hinzufügen</button></div></div>';
    return '<div class="tknow">' + k.map((x, i) => '<article class="lpanel reveal in" style="--i:' + i + '"><small class="tp-l">' + esc(x.h) + '</small><p>' + esc(x.p) + '</p></article>').join('') + '</div>' +
      '<div class="btns" style="margin-top:16px"><button class="btn small" data-tg="editd">' + ic('edit') + 'Wissen bearbeiten</button></div>';
  }

  /* ---------- Rezept ---------- */
  function tabRezept(d) {
    const rs = (d.recipes || []).map(getR).filter(Boolean);
    const others = allRecipes().filter(r => !(d.recipes || []).includes(r.id)).sort((a, b) => a.title.localeCompare(b.title, 'de'));
    let s = rs.length ? rs.map(r => '<article class="lpanel trecipe">' +
      '<a class="trhead" href="#/r/' + encodeURIComponent(r.id) + '">' + (window.CK.pic(r) ? '<span class="trimg"><img ' + window.CK.pic(r) + ' alt=""></span>' : '<span class="trimg emo" style="--c1:' + esc(r.c1) + ';--c2:' + esc(r.c2) + '">' + esc(r.emoji) + '</span>') +
      '<span><small>' + esc(r.kind) + ' · ' + fmtTime(r.time) + ' · ' + r.serves + ' Port.</small><b>' + esc(r.title) + '</b></span></a>' +
      '<div class="trings">' + r.groups.map(gr => '<div><h4>' + esc(gr.name) + '</h4><ul>' + gr.items.map(it => '<li>' + esc(ingLine(it)) + '</li>').join('') + '</ul></div>').join('') + '</div>' +
      '<div class="btns"><a class="btn main small" href="#/r/' + encodeURIComponent(r.id) + '">' + ic('book') + 'Öffnen</a><a class="btn small" href="#/neu/' + encodeURIComponent(r.id) + '">' + ic('edit') + 'Bearbeiten</a>' +
      '<a class="btn small" href="#/koch/' + encodeURIComponent(r.id) + '">' + ic('play') + 'Kochmodus</a><button class="btn small" data-tg="unlink" data-id="' + esc(r.id) + '">Verknüpfung lösen</button></div></article>').join('')
      : '<div class="empty">Noch kein Rezept in diesem Ordner. Leg eins an – die Mengen aus dem Rechner werden gleich eingetragen.</div>';
    s += '<div class="lpanel tlinkbox"><button class="btn main" data-tg="newrec">' + ic('plus') + 'Neues Rezept anlegen</button>' +
      (others.length ? '<div class="tlinksel"><select id="tlinkr"><option value="">Vorhandenes Rezept verknüpfen …</option>' + others.map(r => '<option value="' + esc(r.id) + '">' + esc(r.title) + '</option>').join('') + '</select><button class="btn" data-tg="link">Verknüpfen</button></div>' : '') +
      '<p class="sidenote">Rezepte bearbeitest du wie alle anderen über „Bearbeiten“ – sie stehen auch unter Rezepte.</p></div>';
    return s;
  }

  /* ---------- Prozess ---------- */
  const STATUS = { geplant: 'Geplant', getestet: 'Getestet', verworfen: 'Verworfen', final: 'Favorit' };
  const procOf = d => d.proc || { stages: [], now: { title: 'Aktueller Stand', status: '', date: '', change: '' } };
  const mainRecipe = d => (d.recipes || []).map(getR).filter(Boolean)[0] || null;
  const snap = r => r ? { title: r.title, groups: JSON.parse(JSON.stringify(r.groups)), steps: JSON.parse(JSON.stringify(r.steps)) } : null;
  function flat(groups) {
    const m = {};
    (groups || []).forEach(gr => (gr.items || []).forEach(it => {
      if (it.q == null || it.q === '') return;
      let u = String(it.u || '').toLowerCase(); if (u === 'ml') u = 'g';
      const k = String(it.n).trim().toLowerCase() + '|' + u;
      if (!m[k]) m[k] = { n: it.n, u: u === 'g' ? 'g' : it.u, q: 0 };
      m[k].q += +it.q;
    }));
    return m;
  }
  const qf = (q, u) => nf(Math.round(q * 10) / 10, 1) + (u ? ' ' + u : '');
  function diffHtml(a, b) {
    if (!a || !b) return '';
    const A = flat(a.groups), B = flat(b.groups), out = [];
    Object.keys(A).forEach(k => { if (!B[k]) out.push('<span class="dm">– ' + esc(A[k].n) + ' ' + qf(A[k].q, A[k].u) + '</span>'); else if (Math.abs(A[k].q - B[k].q) > 0.05) out.push('<span class="' + (B[k].q > A[k].q ? 'du' : 'dd') + '">' + esc(B[k].n) + ' ' + qf(A[k].q, A[k].u) + ' → ' + qf(B[k].q, B[k].u) + '</span>'); });
    Object.keys(B).forEach(k => { if (!A[k]) out.push('<span class="dp">+ ' + esc(B[k].n) + ' ' + qf(B[k].q, B[k].u) + '</span>'); });
    return out.length ? '<div class="pdiff"><small class="tp-l">Zutaten im Vergleich zur Stufe davor</small><div>' + out.join('') + '</div></div>' : '';
  }
  function recipeBox(r) {
    if (!r) return '';
    return '<details class="precipe"><summary>Rezept dieser Stufe</summary><div class="trings">' + r.groups.map(gr => '<div><h4>' + esc(gr.name) + '</h4><ul>' + gr.items.map(it => '<li>' + esc(ingLine(it)) + '</li>').join('') + '</ul></div>').join('') + '</div>' +
      (r.steps && r.steps.length ? '<ol class="psteps">' + r.steps.map(st => '<li><b>' + esc(st.t) + '</b> ' + esc(st.d) + '</li>').join('') + '</ol>' : '') + '</details>';
  }
  function tabProzess(d) {
    const p = procOf(d), live = snap(mainRecipe(d));
    let prev = null;
    const card = (x, i, isNow, rec) => {
      const html = '<li class="pstage' + (isNow ? ' now' : '') + '"><span class="pnum">' + (isNow ? ic('flame') : i + 1) + '</span><div class="lpanel">' +
        '<div class="phead"><div><small>' + (isNow ? 'Aktueller Stand' + (x.date ? ' · ' + fmtDate(x.date) : '') : (x.date ? fmtDate(x.date) : 'Stufe ' + (i + 1))) + '</small><h3>' + esc(x.title || 'Ohne Titel') + '</h3></div>' +
        (x.status ? '<span class="pstat ' + esc(x.status) + '">' + esc(STATUS[x.status] || x.status) + '</span>' : '') + '</div>' +
        (x.change ? '<div class="tp-box"><small>Was geändert</small><p>' + esc(x.change) + '</p></div>' : '') +
        (x.result ? '<div class="tp-box"><small>Ergebnis / Fazit</small><p>' + esc(x.result) + '</p></div>' : '') +
        diffHtml(prev, rec) + (isNow ? (live ? '<p class="sidenote">Das Rezept dazu steht im Reiter <a href="#" data-tg="tab" data-v="rezept">Rezept</a>.</p>' : '') : recipeBox(rec)) +
        (x.link && dough(x.link) ? '<a class="term tlink" href="#/teig/' + encodeURIComponent(x.link) + '">' + esc(dough(x.link).emoji + ' Zum Ordner ' + dough(x.link).name) + ' →</a>' : '') +
        '<div class="btns">' + (isNow ? '<button class="btn main small" data-tg="fixstage">' + ic('check') + 'Stand festhalten & weiterentwickeln</button><button class="btn small" data-tg="editnow">' + ic('edit') + 'Bearbeiten</button>'
          : '<button class="btn small" data-tg="editstage" data-id="' + esc(x.id) + '">' + ic('edit') + 'Bearbeiten</button>') + '</div></div></li>';
      if (rec) prev = rec;
      return html;
    };
    return '<p class="seclead">So hat sich dein ' + esc(d.name) + ' entwickelt. Der Reiter „Rezept“ zeigt immer nur den aktuellen Stand – mit <b>Stand festhalten</b> legst du ihn hier ab und entwickelst das Rezept weiter.</p>' +
      '<ol class="ptl">' + p.stages.map((x, i) => card(x, i, false, x.recipe || null)).join('') + card(p.now || {}, p.stages.length, true, live) + '</ol>';
  }
  const statusSel = v => '<select name="status"><option value="">—</option>' + Object.entries(STATUS).map(([k, l]) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>';
  let sform = null; // { mode: 'stage'|'now'|'fix', id }
  function openStageForm(mode, id) {
    const d = dough(cur), p = procOf(d);
    const x = mode === 'stage' ? p.stages.find(s => s.id === id) : p.now || {};
    if (!x) return;
    sform = { mode, id };
    const fix = mode === 'fix';
    openOverlay('<div class="modal tmodal"><div class="mhead"><div><span class="eyebrow">' + esc(d.emoji + ' ' + d.name) + ' · Prozess</span><h2>' + (fix ? 'Stand festhalten' : mode === 'now' ? 'Aktuellen Stand bearbeiten' : 'Stufe bearbeiten') + '</h2></div><button class="iconbtn flat" data-tg="cancel" aria-label="Schließen">' + ic('x') + '</button></div>' +
      '<form id="stageform" class="tmscroll">' + (fix ? '<p class="sidenote">Der aktuelle Stand wird mit dem jetzigen Rezept als Stufe gespeichert. Danach bearbeitest du das Rezept für die nächste Version.</p>' : '') +
      '<div class="fgrid"><label class="f wide2">Titel<input name="title" required maxlength="60" value="' + esc(x.title || '') + '"></label>' +
      '<label class="f">Datum<input type="date" name="date" value="' + esc(x.date || (fix ? iso(new Date()) : '')) + '"></label>' +
      '<label class="f">Status' + statusSel(fix && x.status === 'geplant' ? 'getestet' : x.status || '') + '</label>' +
      '<label class="f wide4">Was geändert<textarea name="change" rows="3">' + esc(x.change || '') + '</textarea></label>' +
      '<label class="f wide4">Ergebnis / Fazit<textarea name="result" rows="3" placeholder="Wie ist es geworden?">' + esc(x.result || '') + '</textarea></label></div>' +
      (fix ? '<span class="tp-l">Nächste Version</span><div class="fgrid"><label class="f wide2">Name<input name="next" required maxlength="60" value="' + esc('Test ' + (p.stages.length + 2)) + '"></label>' +
        '<label class="f wide4">Was willst du ändern?<textarea name="nextchange" rows="2"></textarea></label></div>' : '') +
      '<div class="btns"><button class="btn main" type="submit">' + ic('check') + (fix ? 'Festhalten' : 'Speichern') + '</button><button class="btn" type="button" data-tg="cancel">Abbrechen</button>' +
      (mode === 'stage' ? '<button class="btn danger" type="button" data-tg="delstage">' + ic('trash') + 'Stufe löschen</button>' : '') + '</div></form></div>');
  }
  function saveStageForm(el) {
    const f = new FormData(el), d = dough(cur), p = JSON.parse(JSON.stringify(procOf(d)));
    const vals = { title: String(f.get('title') || '').trim().slice(0, 60), date: String(f.get('date') || ''), status: String(f.get('status') || ''), change: String(f.get('change') || '').trim().slice(0, 1000), result: String(f.get('result') || '').trim().slice(0, 2000) };
    let goEdit = null;
    if (sform.mode === 'stage') { const i = p.stages.findIndex(s => s.id === sform.id); if (i >= 0) p.stages[i] = Object.assign(p.stages[i], vals); }
    else if (sform.mode === 'now') p.now = Object.assign({}, p.now, vals);
    else {
      const r = mainRecipe(d);
      p.stages.push(Object.assign({ id: 's' + Date.now().toString(36) }, vals, { recipe: snap(r) }));
      p.now = { title: String(f.get('next') || '').trim().slice(0, 60) || 'Nächste Version', status: 'geplant', date: '', change: String(f.get('nextchange') || '').trim().slice(0, 1000) };
      goEdit = r ? r.id : null;
    }
    d.proc = p; saveDough(d); sform = null; closeOverlay();
    if (goEdit) { toast('Stand festgehalten – jetzt das Rezept anpassen'); location.hash = '#/neu/' + encodeURIComponent(goEdit); }
    else { CK.refresh(); toast('Gespeichert'); }
  }

  // Schnittstelle für den KI-Chat im Rezept
  window.CKTEIG = {
    importDoughs,
    // Vor einer KI-Änderung: den aktuellen Stand als Stufe im Prozess ablegen
    snapshot(rid, change) {
      const done = [];
      doughs().forEach(d => {
        const r = mainRecipe(d); if (!r || r.id !== rid) return;
        const before = d.proc ? JSON.parse(JSON.stringify(d.proc)) : null;
        const p = JSON.parse(JSON.stringify(procOf(d))), now = p.now || {};
        p.stages.push({ id: 's' + Date.now().toString(36), title: now.title || 'Vorheriger Stand', date: now.date || iso(new Date()), status: now.status || '', change: now.change || '', result: now.result || '', recipe: snap(r) });
        p.now = { title: 'KI-Überarbeitung', status: 'geplant', date: iso(new Date()), change: String(change || '').slice(0, 1000) };
        d.proc = p; saveDough(d); done.push({ id: d.id, proc: before });
      });
      return done;
    },
    restore(list) {
      (list || []).forEach(x => { const d = dough(x.id); if (!d) return; if (x.proc) d.proc = x.proc; else delete d.proc; saveDough(d); });
    },
    // Hintergrund für die KI: Entwicklung und Versuchs-Notizen der Ordner, zu denen das Rezept gehört
    context(rid) {
      return doughs().filter(d => (d.recipes || []).includes(rid)).map(d => {
        const p = procOf(d), cut = (t, n) => String(t || '').replace(/\s+/g, ' ').slice(0, n);
        const st = p.stages.map(x => '- ' + x.title + (x.status ? ' (' + (STATUS[x.status] || x.status) + ')' : '') + (x.change ? ': ' + cut(x.change, 300) : '') + (x.result ? ' → Ergebnis: ' + cut(x.result, 400) : '')).join('\n');
        const nw = p.now || {};
        const notes = notesOf(d.id).sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 5)
          .map(n => '- ' + (n.date || '') + ' ' + (n.title || '') + (n.rating ? ' (' + n.rating + '/5 Sterne)' : '') + ': ' + cut(n.text, 500)).join('\n');
        return 'Teig-Ordner „' + d.name + '“' + ((d.recipes || [])[0] === rid ? ' (Hauptrezept)' : '') + '.\n' +
          (st ? 'Bisherige Stufen:\n' + st + '\n' : '') + (nw.title ? 'Aktueller Stand: ' + nw.title + (nw.status ? ' (' + (STATUS[nw.status] || nw.status) + ')' : '') + (nw.change ? ' – ' + cut(nw.change, 300) : '') + '\n' : '') +
          (notes ? 'Versuchs-Notizen (neueste zuerst):\n' + notes : '');
      }).join('\n\n');
    }
  };

  /* ---------- Versuche ---------- */
  const fmtDate = d => { const x = new Date(d + 'T12:00'); return isNaN(x) ? '' : x.toLocaleDateString('de-AT', { day: 'numeric', month: 'short', year: 'numeric' }); };
  const stars = n => '<span class="tstars" aria-label="' + (n || 0) + ' von 5">' + [1, 2, 3, 4, 5].map(i => '<i class="' + (i <= (n || 0) ? 'on' : '') + '">' + ic('star') + '</i>').join('') + '</span>';
  function chips(n) {
    const c = [];
    if (n.method) c.push(esc(n.method));
    if (n.hyd) c.push(nf(n.hyd, 1) + ' % Hydr.');
    if (n.ball) c.push(nf(n.ball) + ' g');
    if (n.hours) c.push(nf(n.hours, 1) + ' Std.');
    if (n.temp) c.push(nf(n.temp) + ' °C');
    if (n.flour) c.push(esc(n.flour));
    return c.length ? '<div class="tchips">' + c.map(x => '<span>' + x + '</span>').join('') + '</div>' : '';
  }
  const SUBS = [['kruste', 'Kruste'], ['krume', 'Krume'], ['geschmack', 'Geschmack'], ['optik', 'Optik']];
  const subHtml = n => n.sub && SUBS.some(([k]) => n.sub[k]) ? '<div class="tsubs">' + SUBS.filter(([k]) => n.sub[k]).map(([k, l]) => '<span><small>' + l + '</small>' + stars(n.sub[k]) + '</span>').join('') + '</div>' : '';
  // Gesamtnote für den Vergleich: Schnitt der Detail-Noten, sonst die Sterne
  const score = n => { const v = n.sub ? SUBS.map(([k]) => n.sub[k]).filter(Boolean) : []; return v.length ? v.reduce((a, b) => a + b, 0) / v.length : (n.rating || 0); };
  let cmp = null; // { dough, a, b }
  function compareHtml() {
    const d = dough(cmp.dough), list = notesOf(cmp.dough).sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.created || 0) - (a.created || 0));
    const A = list.find(n => n.id === cmp.a) || list[1] || list[0], B = list.find(n => n.id === cmp.b) || list[0];
    const opt = sel => list.map(n => '<option value="' + esc(n.id) + '"' + (n.id === sel.id ? ' selected' : '') + '>' + esc((n.title || 'Versuch') + ' · ' + fmtDate(n.date)) + '</option>').join('');
    const val = (n, k) => k === 'hyd' ? (n.hyd ? nf(n.hyd, 1) + ' %' : '') : k === 'ball' ? (n.ball ? nf(n.ball) + ' g' : '') : k === 'hours' ? (n.hours ? nf(n.hours, 1) + ' Std.' : '') : k === 'temp' ? (n.temp ? nf(n.temp) + ' °C' : '') : esc(n[k] || '');
    const rows = [['date', 'Datum'], ['method', 'Methode'], ['flour', 'Mehl'], ['hyd', 'Hydratation'], ['ball', 'Gewicht'], ['hours', 'Gehzeit'], ['temp', 'Ofen']];
    const row = (l, a, b, diff, cls) => '<div class="tcrow' + (diff ? ' diff' : '') + (cls ? ' ' + cls : '') + '"><span class="tcl">' + l + '</span><span>' + (a || '–') + '</span><span>' + (b || '–') + '</span></div>';
    let body = '<div class="tcrow tcph"><span class="tcl"></span>' + [A, B].map(n => '<span>' + (n.photos && n.photos.length ? ph(n.photos[0]) : '<i class="tcnoph">' + esc(d.emoji) + '</i>') + '</span>').join('') + '</div>';
    body += rows.map(([k, l]) => { const a = k === 'date' ? fmtDate(A.date) : val(A, k), b = k === 'date' ? fmtDate(B.date) : val(B, k); return row(l, a, b, k !== 'date' && a !== b); }).join('');
    body += row('Bewertung', stars(A.rating), stars(B.rating), (A.rating || 0) !== (B.rating || 0));
    SUBS.forEach(([k, l]) => { const a = (A.sub || {})[k] || 0, b = (B.sub || {})[k] || 0; if (a || b) body += row(l, a ? stars(a) : '', b ? stars(b) : '', a !== b, a > b ? 'wa' : b > a ? 'wb' : ''); });
    body += row('Notizen', '<p class="tcnote">' + esc(A.text || '') + '</p>', '<p class="tcnote">' + esc(B.text || '') + '</p>', false);
    const sa = score(A), sb = score(B);
    const verdict = A.id === B.id ? 'Wähle zwei verschiedene Versuche.' : !sa && !sb ? 'Noch keine Bewertung – vergib Sterne, dann siehst du hier den Gewinner.' : sa === sb ? 'Gleichstand – schau auf die Unterschiede oben.' : !sa || !sb ? esc(((sa ? B : A).title) || 'Ein Versuch') + ' ist noch nicht bewertet – vergib Sterne für einen fairen Vergleich.' : 'Besser: <b>' + esc((sa > sb ? A : B).title || 'Versuch') + '</b> (' + nf(Math.max(sa, sb), 1) + ' zu ' + nf(Math.min(sa, sb), 1) + ' Sternen)';
    return '<div class="tcsel"><label class="f">Versuch A<select id="tca">' + opt(A) + '</select></label><label class="f">Versuch B<select id="tcb">' + opt(B) + '</select></label></div>' +
      '<div class="tcverdict">' + ic('star') + '<span>' + verdict + '</span></div><div class="tcgrid">' + body + '</div><p class="sidenote">Unterschiede sind farbig markiert.</p>';
  }
  function openCompare(doughId) {
    const list = notesOf(doughId).sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.created || 0) - (a.created || 0));
    if (list.length < 2) return toast('Für einen Vergleich brauchst du mindestens zwei Versuche', 'info');
    cmp = { dough: doughId, a: list[1].id, b: list[0].id };
    openOverlay('<div class="modal tmodal tcmp"><div class="mhead"><div><span class="eyebrow">' + esc(dough(doughId).emoji + ' ' + dough(doughId).name) + '</span><h2>Versuche vergleichen</h2></div><button class="iconbtn flat" data-act="close" aria-label="Schließen">' + ic('x') + '</button></div><div class="tmscroll" id="tcbody">' + compareHtml() + '</div></div>');
    CKPHOTO.hydrate($('#overlay'));
  }
  document.addEventListener('change', e => {
    if (!cmp || !(e.target.id === 'tca' || e.target.id === 'tcb')) return;
    cmp[e.target.id === 'tca' ? 'a' : 'b'] = e.target.value;
    $('#tcbody').innerHTML = compareHtml(); CKPHOTO.hydrate($('#tcbody'));
  });
  const ph = id => '<span class="phslot"><img data-photo="' + esc(id) + '" alt=""></span>';
  function tabVersuche(d) {
    const notes = notesOf(d.id).sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.created || 0) - (a.created || 0));
    const pend = window.CKPHOTO && window.CKSYNC && CKSYNC.configured() ? CKPHOTO.pending() : 0;
    return '<div class="tvhead"><p class="seclead">Halte fest, was du mit ' + esc(d.name) + ' ausprobiert hast – mit Werten, Bewertung und Fotos.</p><span class="btns">' + (notes.length >= 2 ? '<button class="btn" data-tg="compare">' + ic('swap') + 'Vergleichen</button>' : '') + '<button class="btn main" data-tg="new">' + ic('plus') + 'Neuer Versuch</button></span></div>' +
      (pend ? '<p class="sidenote">' + ic('cloud') + ' ' + pend + (pend === 1 ? ' Foto wartet' : ' Fotos warten') + ' aufs Hochladen.</p>' : '') +
      (notes.length ? '<div class="tvgrid">' + notes.map(n => '<button class="tvcard" data-tg="open" data-id="' + esc(n.id) + '">' +
        (n.photos && n.photos.length ? '<span class="tvph">' + ph(n.photos[0]) + (n.photos.length > 1 ? '<em>+' + (n.photos.length - 1) + '</em>' : '') + '</span>' : '<span class="tvph none" style="--c1:' + esc(d.c1 || '#10b981') + ';--c2:' + esc(d.c2 || '#3b82f6') + '"><span>' + esc(d.emoji) + '</span></span>') +
        '<span class="tvbody"><small>' + fmtDate(n.date) + '</small><b>' + esc(n.title || 'Versuch') + '</b>' + stars(n.rating) + subHtml(n) + chips(n) + (n.text ? '<p>' + esc(n.text.slice(0, 140)) + (n.text.length > 140 ? ' …' : '') + '</p>' : '') + '</span></button>').join('') + '</div>'
        : '<div class="empty">Noch keine Versuche notiert. Leg los mit <b>Neuer Versuch</b> – oder im Rechner auf <b>Als Versuch notieren</b> tippen.</div>');
  }
  function openNote(id) {
    const n = allNotes().find(x => x.id === id); if (!n) return;
    openOverlay('<div class="modal tmodal"><div class="mhead"><div><span class="eyebrow">' + fmtDate(n.date) + '</span><h2>' + esc(n.title || 'Versuch') + '</h2></div><button class="iconbtn flat" data-act="close" aria-label="Schließen">' + ic('x') + '</button></div>' +
      '<div class="tmscroll">' + stars(n.rating) + subHtml(n) + chips(n) +
      (n.photos && n.photos.length ? '<div class="tphotos">' + n.photos.map(p => '<button class="tpbtn" data-tg="zoom" data-id="' + esc(p) + '">' + ph(p) + '</button>').join('') + '</div>' : '') +
      (n.text ? '<div class="tp-box"><small>Notizen</small><p class="tnote">' + esc(n.text) + '</p></div>' : '') +
      '<div class="btns"><button class="btn main" data-tg="edit" data-id="' + esc(n.id) + '">' + ic('edit') + 'Bearbeiten</button><button class="btn" data-tg="del" data-id="' + esc(n.id) + '">' + ic('trash') + 'Löschen</button></div></div></div>');
    CKPHOTO.hydrate($('#overlay'));
  }

  // Formular für Versuche: neue Fotos erst beim Speichern hochladen, bei Abbruch wieder wegwerfen
  let form = null;
  function openForm(id, preset) {
    const old = id ? allNotes().find(x => x.id === id) : null;
    const d = dough((old && old.dough) || cur) || dough('biga');
    const c = calcCfg(d);
    const n = Object.assign({ date: iso(new Date()), title: '', method: METHODS[c.method].name, flour: d.id === 'banhmi' ? '' : 'Caputo Cuoco', hyd: c.hyd, ball: c.w, hours: lead(d) || '', temp: '', rating: 0, text: '', photos: [] }, old || {}, preset || {});
    form = { id: old ? old.id : null, dough: (old && old.dough) || d.id, photos: (n.photos || []).slice(), added: [], removed: [], rating: n.rating || 0, sub: Object.assign({}, n.sub || {}) };
    const sel = ['Biga', 'Poolish', 'Direkt', 'Autolyse', 'Sonstiges'];
    if (n.method && !sel.includes(n.method)) sel.push(n.method);
    openOverlay('<div class="modal tmodal"><div class="mhead"><div><span class="eyebrow">' + esc(d.emoji + ' ' + d.name) + ' · Versuch</span><h2>' + (old ? 'Versuch bearbeiten' : 'Neuer Versuch') + '</h2></div><button class="iconbtn flat" data-tg="cancel" aria-label="Schließen">' + ic('x') + '</button></div>' +
      '<form id="teigform" class="tmscroll"><div class="fgrid">' +
      '<label class="f wide2">Titel<input name="title" value="' + esc(n.title) + '" placeholder="z. B. 65 % Hydratation" autocomplete="off"></label>' +
      '<label class="f">Datum<input type="date" name="date" value="' + esc(n.date) + '"></label>' +
      '<label class="f">Methode<select name="method">' + sel.map(m => '<option' + (m === n.method ? ' selected' : '') + '>' + m + '</option>').join('') + '</select></label>' +
      '<label class="f wide2">Mehl<input name="flour" value="' + esc(n.flour) + '" autocomplete="off"></label>' +
      '<label class="f">Hydratation %<input type="number" inputmode="decimal" step="0.5" name="hyd" value="' + esc(n.hyd) + '"></label>' +
      '<label class="f">Gewicht g<input type="number" inputmode="numeric" step="5" name="ball" value="' + esc(n.ball) + '"></label>' +
      '<label class="f">Gehzeit Std.<input type="number" inputmode="decimal" step="0.5" name="hours" value="' + esc(n.hours) + '"></label>' +
      '<label class="f">Ofen °C<input type="number" inputmode="numeric" step="5" name="temp" value="' + esc(n.temp) + '"></label>' +
      '<div class="f wide2">Bewertung<div class="tstars pick" id="trate">' + [1, 2, 3, 4, 5].map(i => '<button type="button" data-tg="rate" data-v="' + i + '" class="' + (i <= form.rating ? 'on' : '') + '" aria-label="' + i + ' Sterne">' + ic('star') + '</button>').join('') + '</div></div>' +
      '<div class="f wide4">Im Detail <small class="tsubhint">optional – hilft beim Vergleichen</small><div class="tsubpick">' + SUBS.map(([k, l]) => '<div><span>' + l + '</span><div class="tstars pick" data-sub="' + k + '">' + [1, 2, 3, 4, 5].map(i => '<button type="button" data-tg="srate" data-s="' + k + '" data-v="' + i + '" class="' + (i <= (form.sub[k] || 0) ? 'on' : '') + '" aria-label="' + l + ' ' + i + ' Sterne">' + ic('star') + '</button>').join('') + '</div></div>').join('') + '</div></div>' +
      '<label class="f wide4">Notizen<textarea name="text" rows="5" placeholder="Wie war der Teig? Was würdest du nächstes Mal ändern?">' + esc(n.text) + '</textarea></label></div>' +
      '<div class="f">Fotos<div class="tphotos edit" id="tphotos"></div></div>' +
      '<div class="btns"><button class="btn main" type="submit">' + ic('check') + 'Speichern</button><button class="btn" type="button" data-tg="cancel">Abbrechen</button></div></form></div>');
    paintFormPhotos();
  }
  function paintFormPhotos() {
    const box = $('#tphotos'); if (!box) return;
    box.innerHTML = form.photos.map(p => '<span class="tpedit">' + ph(p) + '<button type="button" class="x" data-tg="rmphoto" data-id="' + esc(p) + '" aria-label="Foto entfernen">×</button></span>').join('') +
      '<label class="tpadd">' + ic('camera') + '<span>Foto hinzufügen</span><input type="file" accept="image/*" multiple id="tfile" hidden></label>';
    CKPHOTO.hydrate(box);
  }
  function closeForm() {
    if (form && form.added && form.added.length) CKPHOTO.remove(form.added, { localOnly: true });
    form = null; dform = null; sform = null; closeOverlay();
  }
  function saveNote(el) {
    const f = new FormData(el), t = data(), now = Date.now();
    const n = {
      id: form.id || 'v' + now.toString(36) + Math.random().toString(36).slice(2, 5), dough: form.dough,
      title: String(f.get('title') || '').trim().slice(0, 80), date: String(f.get('date') || iso(new Date())),
      method: String(f.get('method') || ''), flour: String(f.get('flour') || '').trim().slice(0, 60),
      hyd: num(f.get('hyd'), ''), ball: num(f.get('ball'), ''), hours: num(f.get('hours'), ''), temp: num(f.get('temp'), ''),
      rating: form.rating, text: String(f.get('text') || '').trim().slice(0, 4000), photos: form.photos.slice(), updated: now
    };
    const sub = {}; SUBS.forEach(([k]) => { if (form.sub[k]) sub[k] = form.sub[k]; }); if (Object.keys(sub).length) n.sub = sub;
    const i = t.notes.findIndex(x => x.id === n.id);
    const prev = allNotes().find(x => x.id === n.id);
    if (i >= 0) t.notes[i] = n; else t.notes.push(n);
    n.created = prev ? prev.created : now;
    save(t);
    CKPHOTO.commit(form.added.filter(p => form.photos.includes(p)));
    const drop = form.added.filter(p => !form.photos.includes(p));
    if (drop.length) CKPHOTO.remove(drop, { localOnly: true });
    if (form.removed.length) CKPHOTO.remove(form.removed);
    form = null; closeOverlay(); setTab('versuche'); CK.refresh(); toast('Versuch gespeichert');
  }

  /* ---------- Ordner bearbeiten / anlegen ---------- */
  let dform = null; // { id }
  const prow = s => '<div class="erow2 prow"><label class="f">Std. vorher<input type="number" step="0.5" min="0" data-p="h" value="' + esc(s.h) + '"></label><label class="f">Schritt<input data-p="t" value="' + esc(s.t) + '" placeholder="z. B. Vorteig ansetzen"></label><label class="f fw">Beschreibung<input data-p="d" value="' + esc(s.d) + '"></label><button type="button" class="x" data-tg="rmrow" aria-label="Entfernen">×</button></div>';
  const krow = k => '<div class="erow2 krow"><label class="f">Überschrift<input data-k="h" value="' + esc(k.h) + '" placeholder="z. B. Erkenntnis"></label><label class="f fw">Text<textarea data-k="p" rows="2">' + esc(k.p) + '</textarea></label><button type="button" class="x" data-tg="rmrow" aria-label="Entfernen">×</button></div>';
  function openDoughForm(id) {
    const old = id ? dough(id) : null;
    const d = old || { name: '', emoji: '🥣', unit: 'Stück', desc: '', calc: Object.assign({}, CALC0, { method: 'direkt', pf: 0, ph: 0 }), plan: [], know: [], recipes: [] };
    const c = Object.assign({}, CALC0, d.calc || {});
    dform = { id: old ? old.id : null };
    const nfield = (k, l, v, step) => '<label class="f">' + l + '<input type="number" inputmode="decimal" step="' + step + '" name="c_' + k + '" value="' + esc(v) + '"></label>';
    openOverlay('<div class="modal tmodal"><div class="mhead"><div><span class="eyebrow">Teig-Ordner</span><h2>' + (old ? esc(d.name) + ' bearbeiten' : 'Neuer Teig') + '</h2></div><button class="iconbtn flat" data-tg="cancel" aria-label="Schließen">' + ic('x') + '</button></div>' +
      '<form id="doughform" class="tmscroll"><div class="fgrid">' +
      '<label class="f wide2">Name<input name="name" required maxlength="40" value="' + esc(d.name) + '" placeholder="z. B. Sauerteig"></label>' +
      '<label class="f">Symbol (Emoji)<input name="emoji" maxlength="4" value="' + esc(d.emoji) + '"></label>' +
      '<label class="f">Einheit<input name="unit" maxlength="16" value="' + esc(d.unit || '') + '" placeholder="Ballen, Brote …"></label>' +
      '<label class="f wide4">Kurzbeschreibung<textarea name="desc" rows="2" maxlength="300">' + esc(d.desc) + '</textarea></label></div>' +
      '<span class="tp-l">Rechner – Standardwerte</span><div class="fgrid">' +
      '<label class="f">Methode<select name="c_method">' + Object.entries(METHODS).map(([k, m]) => '<option value="' + k + '"' + (k === c.method ? ' selected' : '') + '>' + m.name + '</option>').join('') + '</select></label>' +
      nfield('flour', 'Mehl g', c.flour, 50) + nfield('w', 'Gewicht/Stück g', c.w, 5) + nfield('hyd', 'Hydratation %', c.hyd, 0.5) +
      nfield('salt', 'Salz %', c.salt, 0.1) + nfield('yeast', 'Hefe %', c.yeast, 0.01) +
      '<label class="f">Hefeart<select name="c_ytype"><option value="trocken"' + (c.ytype === 'trocken' ? ' selected' : '') + '>Trockenhefe</option><option value="frisch"' + (c.ytype === 'frisch' ? ' selected' : '') + '>Frischhefe</option></select></label>' +
      nfield('pf', 'Vorteig-Mehl %', c.pf, 5) + nfield('ph', 'Vorteig-Hydr. %', c.ph, 1) + nfield('yp', 'Hefe im Vorteig %', c.yp == null ? 100 : c.yp, 5) + nfield('ag', 'Anstellgut % (Sauerteig)', c.ag == null ? 10 : c.ag, 1) +
      '<label class="f wide4">Hinweis zum Rechner<input name="cnote" maxlength="200" value="' + esc(d.calcNote || '') + '" placeholder="z. B. Dazu kommen noch Zucker und Butter"></label></div>' +
      '<span class="tp-l">Zeitplan – Schritte (Stunden vor dem Backen)</span><div id="prows">' + (d.plan || []).slice().sort((a, b) => b.h - a.h).map(prow).join('') + '</div>' +
      '<button type="button" class="btn small" data-tg="addp">' + ic('plus') + 'Schritt</button>' +
      '<span class="tp-l">Wissen</span><div id="krows">' + (d.know || []).map(krow).join('') + '</div>' +
      '<button type="button" class="btn small" data-tg="addk">' + ic('plus') + 'Eintrag</button>' +
      '<div class="btns"><button class="btn main" type="submit">' + ic('check') + 'Speichern</button><button class="btn" type="button" data-tg="cancel">Abbrechen</button>' +
      (old ? '<button class="btn danger" type="button" data-tg="deld">' + ic('trash') + 'Ordner löschen</button>' : '') + '</div></form></div>');
  }
  function saveDoughForm(el) {
    const f = new FormData(el);
    const old = dform.id ? dough(dform.id) : null;
    const name = String(f.get('name') || '').trim().slice(0, 40); if (!name) return toast('Bitte einen Namen eingeben', 'info');
    const c = {};
    KEYS.forEach(k => { if (f.has('c_' + k)) c[k] = ['method', 'ytype'].includes(k) ? String(f.get('c_' + k)) : num(f.get('c_' + k), CALC0[k]); });
    if (c.method !== 'direkt' && !(c.pf > 0)) { c.pf = METHODS[c.method].pf; c.ph = METHODS[c.method].ph; }
    c.mode = (old && old.calc && old.calc.mode) || 'mehl'; c.n = (old && old.calc && old.calc.n) || CALC0.n;
    c.liq = (old && old.calc && old.calc.liq) || 'Wasser'; c.extras = (old && old.calc && Array.isArray(old.calc.extras)) ? old.calc.extras : [];
    const plan = $$('#prows .prow').map(r => ({ h: num($('[data-p="h"]', r).value, 0), t: $('[data-p="t"]', r).value.trim(), d: $('[data-p="d"]', r).value.trim() })).filter(s => s.t);
    const know = $$('#krows .krow').map(r => ({ h: $('[data-k="h"]', r).value.trim() || 'Notiz', p: $('[data-k="p"]', r).value.trim() })).filter(k => k.p);
    const pal = [['#22c55e', '#0ea5e9'], ['#2dd4bf', '#3b82f6'], ['#06b6d4', '#6366f1'], ['#f59e0b', '#ef4444'], ['#10b981', '#1d4ed8']][Math.floor(Math.random() * 5)];
    const d = Object.assign({}, old || { id: slugId(name), recipes: [], c1: pal[0], c2: pal[1] }, {
      name, emoji: String(f.get('emoji') || '🥣').trim().slice(0, 4) || '🥣', unit: String(f.get('unit') || '').trim().slice(0, 16) || 'Stück',
      desc: String(f.get('desc') || '').trim().slice(0, 300), calcNote: String(f.get('cnote') || '').trim().slice(0, 200), calc: c, plan, know
    });
    saveDough(d);
    if (old) store.set('teigcalc_' + d.id, null); // neue Standardwerte gelten sofort
    dform = null; closeOverlay();
    if (old) { CK.refresh(); toast('Ordner gespeichert'); } else { location.hash = '#/teig/' + encodeURIComponent(d.id); toast('Teig-Ordner angelegt'); }
  }
  function slugId(s) {
    return (String(s).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'teig') + '-' + Math.random().toString(36).slice(2, 5);
  }

  /* ---------- Seiten ---------- */
  let appEl = null, cur = null;
  const tabKey = () => 'teigtab_' + cur;
  function getTab() { const t = store.get(tabKey(), 'rechner'); return TABS.some(x => x[0] === t) ? t : 'rechner'; }
  function setTab(t) { store.set(tabKey(), t); }
  function overview() {
    const ds = doughs();
    return '<span class="eyebrow">Pizza, Brot & Co.</span><h1>Teig</h1><p class="lead">Jeder Teig hat seinen eigenen Ordner – mit Rechner, Zeitplan, Wissen, Rezept und deinen Versuchen.</p>' +
      '<div class="tdgrid">' + ds.map((d, i) => {
        const nn = notesOf(d.id).length, rr = (d.recipes || []).filter(id => getR(id)).length;
        return '<a class="tdcard reveal" style="--i:' + i + '" href="#/teig/' + encodeURIComponent(d.id) + '"><span class="tdemo" style="--c1:' + esc(d.c1 || '#10b981') + ';--c2:' + esc(d.c2 || '#3b82f6') + '">' + esc(d.emoji) + '</span>' +
          '<span class="tdbody"><b>' + esc(d.name) + '</b><small>' + esc(d.desc || '') + '</small><span class="tchips"><span>' + METHODS[(d.calc || {}).method || 'biga'].name + '</span><span>' + nn + (nn === 1 ? ' Versuch' : ' Versuche') + '</span><span>' + (rr ? rr + (rr === 1 ? ' Rezept' : ' Rezepte') : 'kein Rezept') + '</span></span></span></a>';
      }).join('') + '<button class="tdcard tdnew reveal" style="--i:' + ds.length + '" data-tg="newd"><span class="tdemo plus">' + ic('plus') + '</span><span class="tdbody"><b>Neuer Teig</b><small>Eigenen Ordner anlegen, z. B. Sauerteig oder Focaccia.</small></span></button></div>';
  }
  function folder(d) {
    const tab = getTab();
    const body = { rechner: tabRechner, zeitplan: tabZeitplan, wissen: tabWissen, rezept: tabRezept, prozess: tabProzess, versuche: tabVersuche }[tab];
    return '<a class="back tback" href="#/teig">' + ic('left') + 'Alle Teige</a>' +
      '<div class="tdhead"><span class="tdemo big" style="--c1:' + esc(d.c1 || '#10b981') + ';--c2:' + esc(d.c2 || '#3b82f6') + '">' + esc(d.emoji) + '</span><div><span class="eyebrow">Teig-Ordner</span><h1>' + esc(d.name) + '</h1>' + (d.desc ? '<p class="lead">' + esc(d.desc) + '</p>' : '') + '</div>' +
      '<button class="btn small" data-tg="editd">' + ic('edit') + 'Ordner bearbeiten</button></div>' +
      '<div class="ttabs" role="tablist">' + TABS.map(([k, i, l]) => '<button role="tab" data-tg="tab" data-v="' + k + '" class="' + (tab === k ? 'on' : '') + '">' + ic(i) + '<span>' + l + '</span></button>').join('') + '</div>' +
      '<div class="tbody">' + body(d) + '</div>';
  }
  function render() {
    if (!appEl) return;
    const d = cur ? dough(cur) : null;
    if (cur && !d) { appEl.innerHTML = '<span class="eyebrow">Teig</span><h1>Ordner nicht gefunden</h1><p class="lead">Diesen Teig-Ordner gibt es nicht (mehr).</p><div class="btns" style="margin-top:18px"><a class="btn main" href="#/teig">Alle Teige</a></div>'; return; }
    appEl.innerHTML = d ? folder(d) : overview();
    if (window.CKPHOTO) CKPHOTO.hydrate(appEl);
  }
  window.pageTeig = function (app, q, id) {
    appEl = app; cur = id || null;
    if (cur && q && q.t && TABS.some(t => t[0] === q.t)) setTab(q.t);
    render();
  };
  const onTeig = () => /^#\/teig/.test(location.hash);

  /* ---------- Ereignisse ---------- */
  document.addEventListener('click', async e => {
    const el = e.target.closest('[data-tg]'); if (!el) return;
    const a = el.dataset.tg, id = el.dataset.id, d = cur ? dough(cur) : null;
    if (a === 'tab') { e.preventDefault(); setTab(el.dataset.v); render(); window.scrollTo(0, 0); }
    else if (a === 'set' && d) {
      const c = calcCfg(d), k = el.dataset.k, v = el.dataset.v;
      if (k === 'ytype' && c.ytype !== v) c.yeast = Math.round((v === 'frisch' ? c.yeast * 3 : c.yeast / 3) * 1000) / 1000;
      if (k === 'method' && c.method !== v) { c.pf = METHODS[v].pf; c.ph = METHODS[v].ph; }
      if (k === 'mode' && c.mode !== v) { const r = calc(c); if (v === 'ballen') c.n = Math.max(1, r.balls); else c.flour = Math.round(r.flour / 10) * 10; }
      c[k] = v; store.set('teigcalc_' + d.id, c); render();
    }
    else if ((a === 'xadd' || a === 'xrm') && d) {
      const c = calcCfg(d);
      if (a === 'xadd') c.extras.push({ n: '', p: 10 }); else c.extras.splice(+el.dataset.i, 1);
      store.set('teigcalc_' + d.id, c); render();
      if (a === 'xadd') { const ins = $$('[data-tx="n"]'); if (ins.length) ins[ins.length - 1].focus(); }
    }
    else if (a === 'reset' && d) { store.set('teigcalc_' + d.id, null); if (d.id === 'biga') store.set('teigcalc', null); render(); toast('Zurückgesetzt'); }
    else if (a === 'setstd' && d) { const c = calcCfg(d); c.extras = c.extras.filter(x => x.n); d.calc = Object.assign({}, c); saveDough(d); store.set('teigcalc_' + d.id, null); render(); toast('Als Standard gespeichert'); }
    else if (a === 'shop' && d) {
      const c = calcCfg(d), r = calc(c);
      const items = [{ n: 'Mehl', q: Math.round(r.flour), u: 'g', cat: 'brot' }];
      if (c.liq === 'Milch' && r.water > 0) items.push({ n: 'Milch', q: Math.round(r.water), u: 'ml', cat: 'milch' });
      if (r.yeast > 0) items.push({ n: yName(c), q: Math.round(r.yeast * 10) / 10, u: 'g', cat: 'brot' });
      r.ex.forEach(x => items.push(x.pc ? { n: x.n, q: Math.max(1, Math.round(x.g / x.pc)), u: '' } : { n: x.n, q: Math.round(x.g), u: 'g' }));
      addToShop(items, d.name);
      toast(items.length + ' Zutaten auf der Einkaufsliste', 'cart');
    }
    else if (a === 'save-calc' && d) {
      const c = calcCfg(d);
      openForm(null, { method: METHODS[c.method].name, hyd: c.hyd, ball: c.w, text: 'Rechner: ' + Math.round(calc(c).flour) + ' g Mehl, ' + nf(c.salt, 1) + ' % Salz, ' + nf(c.yeast, 2) + ' % ' + yName(c) + (c.method !== 'direkt' ? ', ' + nf(c.pf) + ' % Mehl im Vorteig mit ' + nf(c.ph) + ' % Wasser' : '') + '.\n' });
    }
    else if (a === 'plan' && d) {
      const list = schedule(d).filter(s => s.at > Date.now());
      if (!list.length) return toast('Der Termin liegt in der Vergangenheit', 'info');
      list.forEach(s => planAdd(iso(s.at), { k: 'n', t: d.emoji + ' ' + hm(s.at) + ' ' + s.t, done: false }));
      toast(list.length + ' Schritte im Wochenplaner', 'calendar');
    }
    else if (a === 'unlink' && d) { d.recipes = (d.recipes || []).filter(x => x !== id); saveDough(d); render(); toast('Verknüpfung gelöst – das Rezept bleibt unter Rezepte'); }
    else if (a === 'link' && d) { const v = $('#tlinkr') && $('#tlinkr').value; if (!v) return toast('Bitte ein Rezept auswählen', 'info'); d.recipes = (d.recipes || []).concat(v); saveDough(d); render(); toast('Rezept verknüpft'); }
    else if (a === 'newrec' && d) {
      const c = calcCfg(d), r = calc(c), it = (q, u, n, note, cat) => ({ q: Math.round(q * 10) / 10, u, n, note, cat });
      const groups = c.method !== 'direkt'
        ? [{ name: r.m.pre, items: [it(r.preFlour, 'g', 'Mehl', '', 'brot'), it(r.preWater, 'g', c.liq || 'Wasser', '', c.liq === 'Milch' ? 'milch' : 'vorrat'), (c.method === 'sauer' ? it(r.ag, 'g', 'Anstellgut', 'reif und aktiv', '') : it(r.yeast, 'g', yName(c), '', 'brot'))] },
          { name: r.m.main, items: (r.mainFlour >= 0.5 ? [it(r.mainFlour, 'g', 'Mehl', '', 'brot')] : []).concat([it(r.mainWater, 'g', c.liq || 'Wasser', '', c.liq === 'Milch' ? 'milch' : 'vorrat'), it(r.salt, 'g', 'Salz', '', 'gewuerz')]) }]
        : [{ name: 'Teig', items: [it(r.flour, 'g', 'Mehl', '', 'brot'), it(r.water, 'g', c.liq || 'Wasser', '', c.liq === 'Milch' ? 'milch' : 'vorrat'), it(r.yeast, 'g', yName(c), '', 'brot'), it(r.salt, 'g', 'Salz', '', 'gewuerz')] }];
      if (r.ex.length) groups.push({ name: 'Weitere Zutaten', items: r.ex.map(x => x.pc ? it(Math.max(1, Math.round(x.g / x.pc)), '', x.n, '', '') : it(x.g, 'g', x.n, '', '')) });
      groups.forEach(gr => { gr.items = gr.items.filter(x => x.q > 0); });
      const rec = normalizeRecipe({ title: d.name + ' – Rezept', emoji: d.emoji, kind: 'Hauptgericht', desc: d.desc, serves: Math.max(1, r.balls), time: Math.round(lead(d) * 60) || 60, tags: ['Teig'], groups, steps: (d.plan || []).slice().sort((x, y) => y.h - x.h).map(s => ({ t: s.t, d: s.d || s.t })) });
      saveUserRecipe(rec); d.recipes = (d.recipes || []).concat(rec.id); saveDough(d);
      toast('Rezept angelegt – jetzt ergänzen'); location.hash = '#/neu/' + encodeURIComponent(rec.id);
    }
    else if (a === 'fixstage' && d) openStageForm('fix');
    else if (a === 'editnow' && d) openStageForm('now');
    else if (a === 'editstage' && d) openStageForm('stage', id);
    else if (a === 'delstage' && d && sform) {
      if (!(await CK.ask('Diese Stufe aus dem Prozess löschen?', { ok: 'Löschen' }))) return;
      const p = JSON.parse(JSON.stringify(procOf(d))); p.stages = p.stages.filter(s => s.id !== sform.id);
      d.proc = p; saveDough(d); sform = null; closeOverlay(); CK.refresh(); toast('Stufe gelöscht');
    }
    else if (a === 'newd') openDoughForm(null);
    else if (a === 'editd' && d) openDoughForm(d.id);
    else if (a === 'deld' && dform && dform.id) {
      const dd = dough(dform.id), ns = notesOf(dform.id);
      if (!(await CK.ask('Ordner „' + dd.name + '“ löschen?' + (ns.length ? ' Auch ' + ns.length + (ns.length === 1 ? ' Versuch' : ' Versuche') + ' mit Fotos werden gelöscht.' : '') + ' Verknüpfte Rezepte bleiben unter Rezepte erhalten.', { ok: 'Löschen' }))) return;
      const t = data(), now = Date.now();
      t.doughs = t.doughs.filter(x => x.id !== dd.id); t.ddel[dd.id] = now;
      ns.forEach(n => { t.del[n.id] = now; if (n.photos && n.photos.length) CKPHOTO.remove(n.photos); });
      t.notes = t.notes.filter(n => !ns.includes(n) && !ns.some(x => x.id === n.id));
      save(t); dform = null; closeOverlay(); location.hash = '#/teig'; toast('Ordner gelöscht');
    }
    else if (a === 'addp') { $('#prows').insertAdjacentHTML('beforeend', prow({ h: '', t: '', d: '' })); $('#prows .prow:last-child [data-p="h"]').focus(); }
    else if (a === 'addk') { $('#krows').insertAdjacentHTML('beforeend', krow({ h: '', p: '' })); $('#krows .krow:last-child [data-k="h"]').focus(); }
    else if (a === 'rmrow') el.closest('.erow2').remove();
    else if (a === 'new') openForm(null);
    else if (a === 'open') openNote(id);
    else if (a === 'edit') openForm(id);
    else if (a === 'del') {
      if (!(await CK.ask('Diesen Versuch mit allen Fotos löschen?', { ok: 'Löschen' }))) return;
      const t = data(), n = allNotes().find(x => x.id === id);
      t.notes = t.notes.filter(x => x.id !== id); t.del[id] = Date.now(); save(t);
      if (n && n.photos && n.photos.length) CKPHOTO.remove(n.photos);
      closeOverlay(); CK.refresh(); toast('Gelöscht');
    }
    else if (a === 'zoom') {
      e.preventDefault();
      CKPHOTO.url(id).then(u => { if (!u) return; const o = document.createElement('div'); o.className = 'tzoom'; o.innerHTML = '<img src="' + u + '" alt="">'; o.addEventListener('click', () => o.remove()); document.body.appendChild(o); });
    }
    else if (a === 'cancel') { e.preventDefault(); closeForm(); }
    else if (a === 'srate' && form) { const k = el.dataset.s, v = +el.dataset.v; form.sub[k] = form.sub[k] === v ? 0 : v; $$('[data-sub="' + k + '"] button').forEach((b, i) => b.classList.toggle('on', i < form.sub[k])); }
    else if (a === 'compare' && d) openCompare(d.id);
    else if (a === 'ics' && d) icsExport(d);
    else if (a === 'remon' && d) remStart(d);
    else if (a === 'remoff' && d) { store.set('teigrem', rems().filter(x => x.dough !== d.id)); render(); toast('Erinnerungen aus'); }
    else if (a === 'rate' && form) { form.rating = form.rating === +el.dataset.v ? 0 : +el.dataset.v; $$('#trate button').forEach((b, i) => b.classList.toggle('on', i < form.rating)); }
    else if (a === 'rmphoto' && form) {
      form.photos = form.photos.filter(p => p !== id);
      if (!form.added.includes(id)) form.removed.push(id);
      paintFormPhotos();
    }
  });
  // Klick auf den Hintergrund schließt Formulare sauber (ohne verwaiste Fotos)
  document.addEventListener('click', e => { if ((form || dform || sform) && e.target.classList && e.target.classList.contains('backdrop')) { e.stopPropagation(); closeForm(); } }, true);
  document.addEventListener('input', e => {
    const tx = e.target.dataset && e.target.dataset.tx;
    if (tx && onTeig() && cur) {
      const d = dough(cur); if (!d) return;
      const c = calcCfg(d), x = c.extras[+e.target.dataset.i]; if (!x) return;
      if (tx === 'n') x.n = e.target.value.slice(0, 40); else { const v = num(e.target.value, null); if (v == null || v < 0) return; x.p = v; }
      store.set('teigcalc_' + d.id, c);
      const box = $('#tresult'); if (box) box.innerHTML = resultHtml(d, c);
      const sb = $('#tstd'); if (sb) sb.innerHTML = stdButtons(c, Object.assign({}, CALC0, d.calc || {}));
      return;
    }
    const k = e.target.dataset && e.target.dataset.tc; if (!k || !onTeig() || !cur) return;
    const d = dough(cur); if (!d) return;
    const c = calcCfg(d), v = num(e.target.value, null); if (v == null || v < 0) return;
    c[k] = v; store.set('teigcalc_' + d.id, c);
    const box = $('#tresult'); if (box) box.innerHTML = resultHtml(d, c);
    const sb = $('#tstd'); if (sb) sb.innerHTML = stdButtons(c, Object.assign({}, CALC0, d.calc || {}));
  });
  document.addEventListener('change', async e => {
    if (e.target.name === 'c_method' && e.target.form && e.target.form.id === 'doughform') {
      const m = METHODS[e.target.value], f = e.target.form; if (m) { f.c_pf.value = m.pf; f.c_ph.value = m.ph; } return;
    }
    if (e.target.id === 'tbake' && cur) {
      store.set('teigbake_' + cur, e.target.value);
      const d = dough(cur); if (d && remOn(d) && 'Notification' in window && Notification.permission === 'granted') { store.set('teigrem', rems().filter(x => x.dough !== d.id)); await remStart(d); }
      render(); return;
    }
    if (e.target.id !== 'tfile' || !form) return;
    const files = Array.from(e.target.files || []).slice(0, 12);
    if (!files.length) return;
    toast(files.length === 1 ? 'Foto wird verkleinert …' : files.length + ' Fotos werden verkleinert …', 'camera');
    for (const file of files) {
      try { const pid = await CKPHOTO.add(file); if (!form) { CKPHOTO.remove(pid, { localOnly: true }); return; } form.added.push(pid); form.photos.push(pid); }
      catch (err) { toast(err.message || 'Foto konnte nicht gelesen werden', 'info'); }
    }
    paintFormPhotos();
  });
  document.addEventListener('submit', e => {
    if (e.target.id === 'teigform') { e.preventDefault(); e.stopImmediatePropagation(); saveNote(e.target); }
    else if (e.target.id === 'doughform') { e.preventDefault(); e.stopImmediatePropagation(); saveDoughForm(e.target); }
    else if (e.target.id === 'stageform') { e.preventDefault(); e.stopImmediatePropagation(); saveStageForm(e.target); }
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { const z = $('.tzoom'); if (z) z.remove(); } });
})();
