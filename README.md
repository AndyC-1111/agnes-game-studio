# Agnes Game Studio 1.2.0

Česká herní dílna pro tvorbu, hraní a export vlastních her. Z kořene repozitáře spusťte `python -m http.server 8000` a otevřete http://localhost:8000/. Pro instalaci a práci offline otevřete dílnu v `studio/` nejprve online.

## Zvířecí dobrodružství

V průvodci vyber příběh **Najdi svůj domov**, **Nasbírej jídlo a vrať se domů** nebo **Najdi kamaráda**. Zvol pohyb, zvířátko a krajinu. V posledním kroku vyber domov, potravu nebo kamaráda. Kamarád je cíl a stačí k němu dojít. Při sbírání jídla se výhra spustí až doma po sebrání všech předmětů.

Začni ukázkovou cestou nebo prázdnou mapou. V knihovně najdeš skupiny Zvířátka, Potrava, Domovy a Příroda. Volbou „Použít jako“ můžeš třeba z leknínu udělat plošinu. Vlastní hra ponechává k dispozici i původní úkoly.

## Zvuk, poklady a obchůdek

V editoru otevři **Zvuk a odměny**. Vyber jednu ze tří původních hudebních smyček nebo nech hudbu vypnutou. Hlasitost hudby a krátkých zvuků je nezávislá. Skladby Veselý les, Dobrodružná cesta a Tajemný svět vznikly pomocí Sound a každá trvá 20 sekund. Zvuk spustí prohlížeč po interakci hráče. V rozehrané hře můžeš přes 🎚 upravit hlasitost hudby a efektů zvlášť. Nula vypne daný zvuk. Tlačítko 🔊 ztlumí obojí.

V knihovně jsou nové **Vzácné poklady**. Každý typ může mít vlastní počet bodů, mincí a životů navíc. Vlastní body nebo životy nahrazují společné pravidlo sběru, ostatní akce zůstávají. Životy jsou omezené nastaveným maximem 1–99.

Při zapnutém obchůdku dostaneš za poklad bez vlastní odměny jednu minci. Volitelný **Obchůdek** prodává až šest nabídek za výhradně herní mince. Hráč si může koupit jinou postavu, barvu nebo život navíc. Mince a vlastněné kosmetické nabídky zůstávají při přechodu mezi úrovněmi a resetují se při novém spuštění hry. Nejsou potřeba žádné účty ani platby.

Zálohy starších her se načítají beze změny jejich společných pravidel; nové funkce se dají zapnout v editoru. Zvuky jsou součástí offline sady i samostatného HTML exportu.

## Ukládání a PWA

- Hry a nastavení používají jediný klíč `agnes-game-studio-v1` v localStorage. Starší hry lze přenést ručně přes zálohu JSON.
- Instalační ID je `/agnes-game-studio/studio/`. Spouštěcí adresa, rozsah PWA a service workeru odpovídají adresáři dílny.
- Offline soubory mají mezipaměť s předponou `agnes-game-studio:`, adresou rozsahu a otiskem vydání. Aktualizace odstraňuje jen předchozí sady stejné dílny.
- Na stejné doméně prohlížeč sdílí kvótu a oprávnění k datům. Ruční smazání dat celé domény může odstranit hry z obou aplikací.

## Kontroly

Po úpravě offline souborů spusťte `python tests/release.py`. Testy vyžadují Python s balíčkem Playwright a Chromium v PATH.

```sh
python tests/release.py --check
node tests/economy.js
python tests/studio.py
python tests/library.py
python tests/modes.py
python tests/universal.py
python tests/tablet.py
python tests/economy_browser.py
```
