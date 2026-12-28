# Agnes Game Studio 1.2.0

Česká herní dílna pro tvorbu, hraní a export vlastních her. Z kořene repozitáře spusťte `python -m http.server 8000` a otevřete http://localhost:8000/. Pro instalaci a práci offline otevřete dílnu v `studio/` nejprve online.

## Hudba, poklady a obchůdek

- V **Pokročilých** vyber hudbu Veselý les, Dobrodružná cesta nebo Tajemný svět. Každá skladba je originální 20sekundová smyčka vytvořená pomocí Sound. Hra přehrává efekty přes Web Audio. Na telefonu se zvuk může spustit až po prvním klepnutí. Hráč si může přes 🔊 změnit hlasitosti i vypnout jednotlivé zvuky pro rozehranou hru.
- V **Pohybu** nastav počáteční a nejvyšší počet životů (1–99). Když posuneš jednu mez přes druhou, druhá se s ní srovná.
- V **Pravidlech → Odměny za poklady** zvol druh pokladu. Vlastní body, mince a životy platí ve všech úrovních. Nahrazují společné přičtení bodů či života za sběr. Další akce, třeba otevření cíle, zůstávají. Životy se přidávají jen při zapnutém počítání životů.
- V **Pravidlech → Obchůdek** zapni obchod a nastav ceny. Nula skryje výrobek. Bez vlastní odměny získáš v obchodě za každý poklad jednu minci. Vzhledy a barvy můžeš po nákupu znovu obléknout zdarma. Tlačítko 🛒 pozastaví hru. Znovu spustí novou hru bez nákupů a mincí.
- Samostatný HTML export obsahuje pouze vybranou skladbu. Hudbu má aplikace uloženou v `studio/music.js` jako MP3. Do záloh projektů se ukládá jen číslo skladby a nastavení. Aktualizaci dokončíš zavřením všech karet dílny a jejím novým otevřením.

## Zvířecí dobrodružství

V průvodci vyber příběh **Najdi svůj domov**, **Nasbírej jídlo a vrať se domů** nebo **Najdi kamaráda**. Zvol pohyb, zvířátko a krajinu. V posledním kroku vyber domov, potravu nebo kamaráda. Kamarád je cíl a stačí k němu dojít. Při sbírání jídla se výhra spustí až doma po sebrání všech předmětů.

Začni ukázkovou cestou nebo prázdnou mapou. V knihovně najdeš skupiny Zvířátka, Potrava, Domovy a Příroda. Volbou „Použít jako“ můžeš třeba z leknínu udělat plošinu. Vlastní hra ponechává k dispozici i původní úkoly.

## Ukládání a PWA

- Hry a nastavení používají jediný klíč `agnes-game-studio-v1` v localStorage. Starší hry lze přenést ručně přes zálohu JSON.
- Instalační ID je `/agnes-game-studio/studio/`. Spouštěcí adresa, rozsah PWA a service workeru odpovídají adresáři dílny.
- Offline soubory mají mezipaměť s předponou `agnes-game-studio:`, adresou rozsahu a otiskem vydání. Aktualizace odstraňuje jen předchozí sady stejné dílny.
- Na stejné doméně prohlížeč sdílí kvótu a oprávnění k datům. Ruční smazání dat celé domény může odstranit hry z obou aplikací.

## Kontroly

Po úpravě offline souborů spusťte `python tests/release.py`. Testy vyžadují Python s balíčkem Playwright a Chromium v PATH.

```sh
python tests/release.py --check
python tests/studio.py
python tests/library.py
python tests/modes.py
python tests/universal.py
python tests/tablet.py
```
