# Elevens startsida — förslag 2026-11-29

Planering, inte byggd kod. Klickbar skiss: [elevstartsida-skiss.html](elevstartsida-skiss.html).
Beställd av Simon efter hans observation att uppdrag hamnar lite överallt.

## Fynd, räknat på en verklig skärmdump

En elev utan utdelade uppdrag möter **över trettio sätt att starta träning** på
en skärm:

| Var | Antal |
|---|---|
| Fokuspunkten, Fri träning, Tabellträning | 3 |
| Välj annan träning | 7 |
| Se mina framsteg | 22 |

De tjugotvå i Framsteg är tolv nivårutor med texten "tryck på en ruta för att
öva den nivån", tre Öva för geometri, Fortsätt träna plus fyra begreppsmål, och
två Öva för begrepp.

Tre saker följer av det:

- **Geometri finns på tre ställen**, begrepp på två. Samma träning nås olika
  vägar utan att det syns att det är samma.
- **Framsteg innehåller fler ingångar än träningsmenyn.** Den vy som ska svara
  på "hur har det gått" är i praktiken sidans största startplats.
- **Mina uppdrag syns inte alls** när inget är utdelat. Det läraren delar ut och
  det eleven väljer själv har ingen synlig gräns.

Det sista är Simons observation, och orsaken är inte att uppdrag hamnar fel.
Uppdrag hamnar rätt. Problemet är att allt annat ser likadant ut.

## Förslag

Tre delar som svarar på tre olika frågor, i den ordningen:

| Del | Frågan den svarar på | Visas |
|---|---|---|
| **Att göra** | Vad ska jag göra? | Bara när läraren delat ut något: uppdrag, ticket, screening |
| **Träna** | Vad gör jag nu? | Alltid. Blandad träning med en knapp, och därunder "Välj något särskilt" med allt samlat |
| **Mina framsteg** | Hur har det gått? | Alltid, hopfälld |

"Välj något särskilt" samlar det som i dag ligger på tre ställen: räknesätt och
tabeller, geometrins delområden, begreppsmålen och begreppskorten. Ett ställe,
grupperat med underrubriker.

Fokuspunkten flyttar in i "Att göra" när den delas ut, och i "Välj något
särskilt" när klassen har den påslagen. Det var Simons önskemål och faller ut
naturligt av indelningen.

## Vägvalet du behöver ta

**Ska Framsteg kunna starta träning?**

1. **Nej, ren resultatvy.** All start sker på ett ställe. Risk: fler klick när
   eleven ser en svaghet och vill öva den direkt.
2. **Ja, men som genväg.** Knappen hoppar till "Välj något särskilt" med rätt
   sak förvald i stället för att starta. Framsteg förblir en resultatvy, och
   eleven tappar inte vägen vidare.

Skissen visar båda. Jag lutar åt **2**: att se en svaghet och kunna gå vidare är
en av poängerna med Framsteg, men det ska vara tydligt att man lämnar
resultatvyn.

## Genomförande, när det beställs

Första hela flödet: eleven loggar in utan utdelade uppdrag, ser "Träna" överst,
öppnar "Välj något särskilt", väljer Kvadrat under Begreppsmål och tränar. Efter
passet öppnar hen "Mina framsteg" och ser att grundmålet är klarat — utan att
hitta en enda startknapp hen redan använt på annat håll.

Klart när:

- Varje träningsform går att starta från exakt ett ställe, utom den genväg
  vägvalet eventuellt tillåter.
- En elev med utdelat uppdrag ser "Att göra" överst, och den försvinner när
  inget är utdelat.
- Framsteg visar samma siffror som i dag.
- Robotarna för elevflödet är gröna, inklusive att träning startar från rätt
  plats efter omladdning.

## Vad som är vad

Räkningen av ingångar är gjord på en verklig skärmdump. Indelningen i tre delar
och vägvalet är agentens förslag. Inget är beslutat och ingen appkod är ändrad.
