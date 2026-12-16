# Agnes Game Studio 1.1.0

Česká herní dílna pro tvorbu, hraní a export vlastních her. Z kořene repozitáře spusťte `python -m http.server 8000` a otevřete http://localhost:8000/. Pro instalaci a práci offline otevřete dílnu v `studio/` nejprve online.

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
