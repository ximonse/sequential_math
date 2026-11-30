# Öppna punkter 2026-11-29

Samlad lista över det som är upptäckt men inte åtgärdat. Inget här är beslutat
om inte annat står. Ordningen inom varje del är inte prioriterad.

Simon 2026-11-29: viktigast är elevens vy, därefter begreppsquizen.

## A. Elevens startsida

Simons ord: uppdrag hamnar lite överallt.

| # | Punkt | Status |
|---|---|---|
| A1 | Träning startas från fyra ställen: Fri träning, Tabellträning, Välj annan träning och Se mina framsteg | Läst i koden |
| A2 | Framsteg är både resultatvy och startplats. VT-klossarna har egna starta-knappar, så samma träning når man två vägar | Agenten byggde in det |
| A3 | Spökuppdrag: ett divisionsuppdrag visas utan att vara utdelat. Misstanke: `readActiveAssignments` faller tillbaka på det äldre fältet `activeAssignmentPayload` när `activeAssignments` saknas helt | Outrett, kräver Simons data |
| A4 | Fokuspunkten går inte att dela ut som uppdrag och finns inte i fri träning | Önskemål, inte byggt |

Ingen uppritning är gjord för elevsidan. Den föll ur omgången när uppritningen
avgränsades till lärarens uppdragsvy.

## B. Begreppskort och Öva begreppen

Simons punkter 1–9, ordagrant sammanfattade.

| # | Punkt | Slag |
|---|---|---|
| B1 | För mycket småtext överallt. Gör det mer minimalistiskt | Utseende |
| B2 | Byt "begreppsligt" mot flashcard | Text |
| B3 | "Kort x av y" i mindre, grå text längst ned på den synliga sidan | Utseende |
| B4 | Instruktionstext: "Här övar du in begreppen. Klicka på kortet för att vända på det." | Text |
| ~~B5~~ | Uppläsningen verkar inte fungera | **Åtgärdat 2026-11-30**: sv-röst väljs uttryckligen, och en högtalarknapp startar uppläsningen |
| B6 | Förklaringarna går bara att förstå om man redan kan svaret | Innehåll |
| B7 | Läsbarhet mot bakgrund. Ljust tema är ok; mörkt och real psychadelic har dålig kontrast, särskilt i rutor som sällan syns. Simon vill se skärmdumpar och välja själv | Utseende |
| B8 | Bilder i Öva begreppen, till exempel sträckor, kan ha transparent bakgrund | Utseende |
| ~~B9~~ | I linje, stråle, sträcka ligger rätt svar alltid först i ordningen. Slumpa platsen | **Åtgärdat 2026-11-30**: ordningen slumpas per visad fråga. Äldre resultat därifrån är otillförlitliga |

## C. Lärarvyn

| # | Punkt | Status |
|---|---|---|
| C1 | Pausspel — Highscore ligger under Statistik & stöd, delvy 4, bland inaktivitet och datakvalitet. Ingen infoknapp | Läst i koden |
| C2 | En elev går inte att spara i en annan klass. Simonelev ligger i "lärare" och stannar där | Outrett |

## D. Variationsteori

| # | Punkt | Status |
|---|---|---|
| D1 | Begreppskorten från Gamma är aldrig granskade mot mallen i `VT_FRAGEFOLJD.md`. B6 hör troligen hit | Inte gjort |
| D2 | Parallellogram och parallelltrapets saknar mål. De kräver att parallellitet urskiljs först, och den aspekten finns inte som eget innehåll | Se `vt-concept-coverage` |
| D3 | Inga riktiga elevutfall finns på något begreppsmål | Väntar på skarp drift |

## Vad som är klart och ligger i PR #54

Mallen, begreppsmål för cirkel, kvadrat, rektangel och romb, klassflaggorna och
modulen Räkneuppdrag. CI grön.
