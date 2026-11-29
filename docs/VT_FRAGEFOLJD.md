# Variationsteori i appens frågeföljder

Mallen för hur ett nytt begrepp byggs som frågor i matematikappen. Den gäller
begreppsträning i alla domäner, inte bara geometri.

För **lektioner, presentationer och quiz** gäller i stället Simons
`Hermes Vault\Skola och lektioner\Rutiner\variationsteori.md`. Den här filen är
syskonet för appen och upprepar inte teorin; läs den vid behov.

## Grundsats

**Variationen ligger i uppgiftskonstruktionen, inte i appens text till eleven.**
(Simon 2026-11-29.)

Eleven ska *erfara* skillnaden genom vilka figurer eller tal som står bredvid
varandra. Appen förklarar inte kontrasten. Att berätta skillnaden i stället för
att låta eleven se den är en känd fallgrop i variationsteorin.

Återkopplingen till eleven håller samma nivå som i vanlig träning: kort, rätt
eller fel, nästa uppgift. Den utvecklade återkopplingen är lärarens, och ges när
läraren ser elevens svar i sitt underlag. Appen ska kännas som vanlig träning —
skillnaden ligger i hur uppgifterna är satta ihop.

## Känd begränsning

Forskningsstödet för variationsteori i matematik kommer från klassrum där en
lärare frågar, lyssnar och följer upp i stunden. Vid genomgången 2026-11-28 av
tjugo källor fanns **ingen** studie om digital begreppsträning med automatisk
rättning. Det gäller särskilt kravet att eleven ska formulera skillnaden själv,
vilket appen inte kan be om. Vi vet inte vad som går förlorat. Skriv aldrig att
en frågeföljd är forskningsstödd utan att nämna den gränsen.

## Sex steg innan frågor skrivs

1. **Lärandeobjekt med elevens ord.** En mening: "Jag kan ...". Den blir
   klossens text och får inte lova mer än frågorna faktiskt prövar.
2. **Kritiska aspekter som hypoteser.** Två till tre, var och en med status
   (belagd / hypotes / okänd), ett troligt elevsvar om aspekten inte urskilts,
   och vad som skulle kullkasta hypotesen. Simon avgör vilka som gäller.
3. **Riktad forskningskoll för området.** Vad är belagt, vad är hypotes, vad
   saknas. Ange källa. En genomgång per område, inte per fråga.
4. **Frågeföljd enligt Marton:** helhet, kontrast, generalisering, fusion.
   Kontrast återkommer när en ny aspekt ska urskiljas.
5. **Vad ett svar får betyda.** Vad som räknas som belägg, vad som bara är
   observation, och vad en klarsignal påstår.
6. **Uppföljning i ny situation.** Ny sammansättning, inte ny färg.

## Spärrar

Varje frågeföljd stäms av mot listan innan den byggs. Får en spärr nej ska
agenten säga det rakt ut i stället för att bygga vidare.

### Bindande

Dessa rör hantverket och kan kontrolleras utan elevsvar.

| # | Spärr | Nej-tecken |
|---|---|---|
| S1 | Varje kontrastpar varierar exakt en dimension. Allt annat hålls lika: storlek, läge, färg, linjetjocklek, bakgrund och layout | Paret skiljer i form, storlek och färg samtidigt |
| S3 | Ett ovidkommande drag generaliseras inte innan det definierande draget är urskilt | Läget varieras innan eleven vet vad figuren är |
| S5 | Fusion sist, aldrig före aspekterna urskilts var för sig | Flera aspekter samtidigt i en tidig fråga |
| S6 | Distraktorerna täcker de kända felsätten, och varje distraktor har en utskriven elevtolkning: "väljs av en elev som tror X" | Distraktorer valda för att se rimliga ut |
| S7 | Återkopplingstexten är sann som definition, inte bara om de visade figurerna | "Kvadraten har fyra hörn, trianglarna tre" |
| S9 | Alternativ som ska jämföras visas samtidigt på skärmen | Figurerna kommer efter varandra, så eleven måste minnas den förra |
| S10 | Inget rätt alternativ pekas ut av ett ovidkommande drag | De rätta är de enda fyrhörningarna, de största eller de enda färgade |

**Om S3 och ordningen.** Kontrast före generalisering är en stark
utgångspunkt, inte en lag. Källorna är uttryckliga: de fyra mönstren är
analytiska kategorier, inte en obligatorisk fyrastegsmodell, och lärare rör sig
i praktiken fram och tillbaka mellan kontrast och generalisering när elevsvar
visar vad som behövs. Det bindande är smalare: generalisera inte ett
ovidkommande drag innan eleven kan tolka vad som hålls konstant. Rybergs
derivatastudie visar varför — när representationsformen varierades för tidigt
föll eleverna tillbaka på mekaniska regler, och först när den hölls invariant
blev urskiljningen möjlig.

### Vägledande

Dessa rör innehållet. Simon avgör.

| # | Spärr | Nej-tecken |
|---|---|---|
| S2 | Grundmålets kontrast går mot en närliggande figur som delar egenskaper | Alla distraktorer kommer ur en annan kategori |
| S8 | Klarsignalen påstår inte mer än ett flervalssvar kan bära | "Grundmålet klarat" utan att något kan motiveras |

**S2 har en bindande del:** grundmålets kontrast ska alltid skrivas ut, och går
den mot en annan kategori ska det stå varför det räcker. Valet får göras, men
inte i tysthet.

## Vad en klarsignal kan och inte kan bära

Variationsteorin ger **ingen** siffra för hur många uppgifter en aspekt behöver
prövas med. Det måste avgöras per lärandeobjekt. I empiriska lektionsstudier
är praxis ett till tre uppgifter per kritisk aspekt, vilket är den ram Simons
tröskel på två självständiga svar ligger inom.

Falska positiva är ett erkänt problem i hela fältet. Eleven kan svara rätt
genom gissning, uteslutning eller en ovidkommande ledtråd. Fard m.fl. (2026)
hanterar det med diagnostiska klassificeringsmodeller som räknar in gissning
och slarv statistiskt; appen har inget sådant och ska därför inte påstå
behärskning, bara att eleven svarat rätt på de uppgifter som getts.

Ett felval är däremot ofta informativt: eleven har sällan gissat, utan har
urskilt en annan dimension än den avsedda. Mönster i felval är det som visar
vilken. Det är lärarens underlag, och pilotens egentliga syfte.

## Vad forskningen säger, kort

Underlaget är genomgången 2026-11-28 och 2026-11-29 i notebooken "VT och
matematik", vid den andra genomgången 69 källor.

- **Kontrast mot en annan kategori öppnar bara den överordnade dimensionen.**
  Kvadrat mot trianglar låter eleven urskilja "fyrhörning", inget om kvadrat.
  För det krävs kvadrat mot rektangel (sidlängden varierar, räta vinklar
  invarianta) och kvadrat mot romb (vinklarna varierar, sidlängden invariant).
- **Ordningen kontrast, generalisering, fusion är en heuristik.** Teoretiskt
  postuleras kontrast före generalisering som nödvändigt villkor, men
  empiriskt är det en designprincip, inte en bevisad lektionsordning. Marton
  och Lo beskriver också en inledande fusion: eleven möter helheten först.
- **Att variera fel aspekt tidigt kan stjälpa begreppsbildningen** (Ryberg).
- **För mycket variation samtidigt gör att ingenting urskiljs.**
- **Eleven öppnar ofta andra dimensioner än den avsedda.** Det är regel, inte
  undantag. Eleven handlar rationellt utifrån det hon uppfattar som
  meningsfullt, och fastnar lätt vid det visuellt framträdande. I Lius
  förtest valde 48 procent av eleverna ett visst felaktigt alternativ enbart
  för att två delar såg lika ut.
- **Rätt svar på flerval är svagt belägg.** Ryberg (2014): 44 av 45 elever
  valde rätt alternativ men en stor del kunde inte motivera varför.
  Kullberg (2010): att bara nämna eller visa en kritisk aspekt ger inte samma
  effekt som att eleven själv får erfara variationen.
- **Effektstorlekar finns men underlaget är smalt.** Kullbergs
  interventionsstudier: d = 1,55 för en design mot d = 0,59 för en annan på
  samma innehåll. Fältet saknar storskaliga randomiserade studier; det mesta
  är lektionsstudier i enskilda klasser med korttidseftertest.

### Digitala miljöer

Källorna om digital undervisning gäller dynamiska geometrimiljöer och
datorstöd **med en lärare närvarande**. För sådana miljöer rekommenderas
strikt kontroll över variant och invariant, samtidig visning av det som ska
jämföras, och distraktorer byggda på kända missuppfattningar.

Det som inte finns studerat: en app där eleven tränar själv på bildfrågor med
flervalsalternativ och enbart automatisk rättning. Om elever kan utveckla ny
begreppsförståelse enbart genom att klicka på alternativ och få rätt eller fel
tillbaka är **inte undersökt** i materialet. Binär rättning säger bara att ett
val var fel, aldrig vilken aspekt eleven feltolkade.

Det är skälet till arbetsdelningen: appen bär variationen i uppgifterna och
samlar felmönstret, läraren står för den utvecklade återkopplingen.

- **Inte belagt i källorna:** termen prototypberoende och exemplet att en vriden
  kvadrat kallas romb. Repots `GEOMETRI_TRANING_UPPDRAG.md` hänvisar till Fujita
  (2012) för det. Rybergs studie gällde gymnasieelever och grafer.

## Källor

Underlaget är Simons notebook [VT och matematik](https://notebooklm.google.com/notebook/49d6367f-126f-49fe-b102-e5cad471e998),
genomgången 2026-11-28 (20 källor) och 2026-11-29 (69 källor). Notebooken är
källan; listan nedan är de arbeten som slutsatserna ovan faktiskt vilar på.
Gå tillbaka dit vid nästa område i stället för att lita på sammanfattningen.

| Slutsats | Källa |
|---|---|
| Kontrast före generalisering som nödvändigt villkor | Marton, *Necessary Conditions of Learning* (2015) |
| Sekvensen helhet, kontrast, generalisering, fusion | Marton (2009), återgiven hos Lo |
| Kategorikontrast öppnar bara den överordnade dimensionen | Lo, *Variation Theory and the Improvement of Teaching and Learning* |
| Mönstren är analytiska kategorier, inte en lektionsmodell | Mullo Cóndor, *Teaching Mathematics through Variation Theory: A Systematic Review of Empirical Evidence* |
| Teorin ger ingen siffra för antal uppgifter per aspekt | Kullberg, Ingerman & Marton, *Planning and Analyzing Teaching* |
| Att nämna en aspekt räcker inte; d = 1,55 mot d = 0,59 | Kullberg (2010), interventionsstudier |
| 44 av 45 valde rätt utan att kunna motivera; fel variation tidigt stjälper | Ryberg (2014), licentiatstudie om derivata |
| Diagnostiska klassificeringsmodeller mot falska positiva | Shokraiefard, Bach, Ingerman & Ryberg (2026), *IJLLS* 15(5), 17–32 |
| Flerval kan prickas av ren tur; 48 % valde fel alternativ på formlikhet | Liu, *Fitting Shapes*, åk 4 Hongkong |
| Barn väljer rektangeln och motiverar med "fyra sidor" | Mendoza Salvatierra & Engström Fedorina, förskolestudie |
| Kvadrat mot romb kräver att räta vinklar är urskilda | Tebano Ahlquist & Gynther (2020), Montessori |
| Prototypberoende och vridna figurer | Fujita (2012), via `GEOMETRI_TRANING_UPPDRAG.md` |

Några titlar och årtal är hämtade ur notebookens sammanfattningar och inte
kontrollerade mot fulltext. Kontrollera före citering i uppsats eller liknande.

## Vem beslutar vad

En kritisk aspekt är en hypotes tills elevsvar styrker den. Agenten tar fram och
diskuterar hypoteser, säger ifrån när de saknas eller är otydliga, och bygger
inget på en aspekt Simon inte sett. Simon avgör. (Beslut 2026-10-25 i
`variationsteori.md`.)

Håll isär i varje leverans vad Simon har beslutat, vad som är agentens eget val
och vad som är ett antagande.
