# Lärarens uppdragsvy — förslag 2026-11-29

Planering, inte byggd kod. Klickbar skiss: [uppdragsvy-skiss.html](uppdragsvy-skiss.html).
Beställd av Simon 2026-11-29 efter hans observation att Domäner och eget uppdrag
delar ut samma räknesätt.

## Fynd, läst i koden

- **Tre vägar skapar räkneuppdrag.** Domäner (13 knappar), Eget uppdrag
  (`AssignmentBuilder`) och Skapa egna (`MathPracticeCreatorDialog`).
- **Alla tre hamnar i samma lager.** `handleCreatePreset` och
  `handleCreateMathPractice` går båda via `createAssignment` och syns i samma
  `getAssignments()`. Skillnaden är vilken payload som byggs, inte var den
  hamnar. Statistik och analys läser elevernas svar, inte hur uppdraget skapades.
- **Eget uppdrag tar ett enda räknesätt.** Domäner har knappen "Kombination",
  men läraren kan inte välja vilka räknesätt som ingår.
- **Skapa egna kan redan kombinera** de fyra grundräknesätten och har talområde,
  filter, slumpad ordning och dold nedräkning. Allt ligger bakom en knapp.

Det bekräftar Simons observation: Domäner och Eget uppdrag överlappar, och det
som saknas i båda finns redan byggt i en dialog som är gömd.

## Vad som behålls

Talbild, Bråk, Procent, Prioriteringsregler och Algebra behåller egna knappar —
de har egna dialoger eller saknar nivåval. Tabell, Fokusövning, Begrepp,
Geometri och Arbetsytor rörs inte. Inget i statistiken eller analysen ändras.

## Förslag

Domäner och Eget uppdrag slås ihop till en modul, **Räkneuppdrag**:

| Del | Innehåll |
|---|---|
| Räknesätt | Flerval. Addition, subtraktion, multiplikation, division, talpar, dubblor |
| Antal | Som i dag |
| Nivå | Anpassad efter eleven, från lätt till svår, bestämd nivå. Som i dag |
| Fler inställningar | Utfällbar. Talområde, filter, slumpad ordning, dold nedräkning — de som i dag bara finns i Skapa egna |
| Förhandsvisning | En rad som säger vad uppdraget blir, innan det skapas |

Flervalet är hela poängen: det ersätter både de fyra "Bara …"-knapparna och den
ospecificerade "Kombination", och ger det Simon efterfrågade — kombinera
räknesätt i samma uppdrag, med nivåval.

## Vägvalet du behöver ta

Anger läraren ett talområde kan uppdraget inte längre följa elevens nivå. De två
utesluter varandra. Alternativen:

1. **Modulen byter läge av sig själv.** Talområde stänger av "Anpassad". Färre
   klick, men läget ändras utan att läraren bad om det.
2. **Talområdet är urgråat så länge "Anpassad" är vald.** Läraren måste välja
   nivåläge först. Tydligare, ett klick mer.

Skissen visar alternativ 2 med en varning som förklarar varför.

## Genomförande, när det beställs

Första hela flödet: läraren öppnar Uppdrag & tickets, kryssar addition och
division, sätter antal 12, lämnar "Anpassad", trycker Skapa uppdrag, ser
uppdraget i listan och aktiverar det för en klass. Eleven får uppgifter ur båda
räknesätten på sin egen nivå.

Klart när:

- Ett uppdrag med flera räknesätt kan skapas, aktiveras och genomföras, och
  eleven får uppgifter ur varje valt räknesätt.
- Gamla uppdrag skapade med Domäner eller Eget uppdrag fungerar oförändrat.
- Statistik, analys och resultatvyer visar samma siffror som före ändringen för
  samma elevsvar.
- Robotarna för uppdrag via länk är gröna.

## Vad som är vad

Fynden ovan är lästa i koden. Modulens utformning och vägvalet är agentens
förslag. Inget är beslutat och ingen appkod är ändrad.
