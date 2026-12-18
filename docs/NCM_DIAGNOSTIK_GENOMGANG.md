# Klassöversikt och lärarens genomgång

Lokalt implementationssnitt 2026-10-06. Sedan 2026-11-11 (utdelning och
läsning) och 2026-11-15 (resultat och bedömning) styr klassåtkomst, inte
administratörsrollen, vem som använder screeningen; serverns pilotbegränsning
gäller fortfarande. Räknehäftets prototyp är kvar för administratörer.
Det påverkar inte vanlig träning, mastery eller adaptiv progression.

## Arbetsflöde

Under **Dela ut → Återanvänd samling** väljer läraren en tidigare utdelning
från klassen som valts i **Klass**. Samlingens frågor och arbetsytor visas
innan läraren väljer nya mottagare överst och delar ut. Även avslutade samlingar
kan återanvändas. Servern kontrollerar åtkomst till både källklass och målklass
och skapar en ny utdelning med nya uppgifts-ID:n, samma frysta frågeversioner,
ordning, svarstyper och arbetsytor. Originalets elevsvar, status och genomgångar
stannar i den gamla utdelningen. Den gamla samlingen öppnas inte igen.

Fliken som tidigare hette **Grupp** heter nu **Resultat**. Välj först klass,
sedan en utdelad samling i **Uppdrag att gå igenom**. Listan visar samlingens
namn. Matrisen visar svaren för den utdelningens mottagare i klassen och
öppnar elevens original och lärarens genomgång. Tomma lägen förklarar vad
som ska väljas. Mottagarvalet överst styr nya utdelningar, inte resultatfiltret.

I frågetexter visas `6/2`, `6 ÷ 2`, `6//2` och `\frac{6}{2}` som bråk med täljare ovanför
nämnaren. När läraren skriver en egen fråga visas en förhandsvisning.
Samma formatering används i elevfrågan, lärarunderlaget och gruppmatrisen.
Multiplikation visas med mittpunkt. Datum med två snedstreck och länkar lämnas i fred. Snabbformen stöder heltal,
minustecken och decimaler; `\frac{a + 1}{b}` stöder också enkla uttryck
utan nästlade klamrar. Det är ett avgränsat stöd för bråknotation, inte en
fullständig LaTeX-motor. Frågetexten sparas oförändrad; bara visningen ändras.
Detta ändrar inte vilka slutsvar eller diagnostiska analyser som stöds.

I bråkträningen väljer eleven täljaren eller nämnaren direkt. Nedåtpilen och
snedstreck på tangentbordet går till nämnaren. För heltal lämnas den tom.
Svaren skickas fortfarande som heltal eller med ett snedstreck. Räknehäftets
fria teckeninmatning och sparade händelser behåller sina ursprungliga värden.

Räknehäftet flyttar markeringen en ruta åt höger efter en skriven stor siffra
eller ett kommatecken, både med knappsatsen och fysiskt tangentbord. Decimaltal
som `12,34` bevarar därmed kommat när nästa siffra skrivs. Vid sista kolumnen stannar
markeringen på samma rad. Välj en tidigare ruta för att korrigera den.
Minnessiffror stannar i samma ruta (upp till två siffror), liksom räknetecken
och radering. Skrivning och automatisk markörflytt bevaras tillsammans som
vanliga skriv-/flytthändelser i originalets återspelning. Samma skrivbeteende
används i vanliga uppdrags kladdhäfte utan diagnostisk serverlagring.

Under **Screening → Resultat** väljer läraren klass och ett befintligt uppdrag i
**Klassöversikt och genomgång**. Inget uppdrag väljs automatiskt.
Översikten visar nuvarande behöriga mottagare av just det uppdraget:

- Inte påbörjat: inget sparat försök för någon uppgift.
- Påbörjat: minst ett försök öppnat, men inte alla uppgifter inlämnade.
- Alla inlämnade: alla uppgifter har ett serverlagrat inlämnat försök.
- Inlämnade och kvar: antal uppgifter, oberoende av svarens korrekthet.
- Genomgångna: antal försöksrevisioner som läraren uttryckligen markerat.

Ovanför tabellen visas **Felförståelser i screeningen** (2026-11-13, steg 4 i
`docs/STYRNING_FELFORSTAELSER.md`). Servern klassar varje elevs senaste svar
per uppgift med samma funktion som täckningsräkningen
(`GET /api/teacher-diagnostic-attempts?view=misconceptions`):

- Ett kort per godkänd felförståelse, sorterat efter antal elever, med elevens
  svar och rätt svar. Ett klick på kortet ramar in svaren i tabellen och
  scrollar en bred tabell i sidled; elevkolumnen står kvar.
- Fel räknesätt visas på kortet redan första gången, märkt *En gång i
  screeningen*. Elevrapporten kräver fortfarande tre olika uppgifter.
- Lärarens val ur listan visas på kortet, märkt *Lärarens val*.
- Övrigt: ger upp, obesvarade med uträkning, inmatning, samma uppgift flera
  gånger, enstaka fel, känt fel utan felförståelse och oförklarade.
- Siffrorna överst summerar till antalet fel. En grupp eller klass visar
  summan av sina elever. Fel som läraren bedömt som rätt räknas inte.
- Text för lärare visar bara tolkningen; vem som tolkat och när ligger i ett
  eget källfält (spärrat med test).

**Dela ut** och **Resultat** är separata vyer. Valt uppdrag ligger kvar när man
växlar mellan dem. Gruppmatrisen visar en elev per
rad och en uppgift per kolumn, med det faktiska inskrivna slutsvaret.
Rätt svar är gröna; obesvarat eller ofullständigt är grått; fel utan
identifierat mönster är rött. Ofullständig inmatning visas som den är.

Befintliga evidensregler ger separata markeringar:

- P (lila): entalen i en entydig två-radsuppställning står i olika kolumner.
- Ö (blå): entydigt resultat i räknehäftet skiljer sig från svarsfältet.
- M (orange): den smala regeln för 402−178 med synligt resultat och slutsvar
  376 matchar större minus mindre per kolumn.

Rätt slutsvar förblir grönt även om uträkningen har en markering. Det är inte
ett besked att metoden är korrekt. Ingen automatisk slarvdiagnos, decimalanalys
eller generell växlingsanalys har lagts till. Dessa var designexempel, inte
befintliga mätningar. Färger kompletteras med bokstäver och förklaringar.

Hover och tangentbordsfokus visar elevsvar, facit, inlämningsstatus och samtliga
befintliga signaler. Escape stänger informationsrutan. Klick/touch öppnar
originalunderlaget och befintlig läraranteckning i en modal overlay. Native
dialog ger fokusfångst; stängning återför fokus till öppningsknappen.
Föregående/nästa elev bläddrar inom den valda uppgiften, och uppgiftsknappar
byter uppgift för samma elev. Elever utan försök kan inte öppnas.

**Uppdatera klassöversikt** hämtar en ny serverbild. Vyn gör ingen dold
polling. Varje besvarad cell beräknas från en validerad lagrad försöksrevision
med samma versionerade analysregler som detaljvyn. Klasssvaret innehåller
bara kompakta svar/signaler, inte händelser eller lärarens fria text. Original
händelsehistorik läses för att validera och analysera senaste försök för varje
cell; större klasser innebär därmed fler databasläsningar. Ett saknat eller
inkonsistent sparat försök ger läsfel, inte ett påhittat obesvarat resultat.

Genomgången visar möjliga frågor till eleven när befintlig analys observerar
förskjutna entalskolumner, olika svar i häfte och svarsfält eller det smala
subtraktionsmönstret. Varje fråga visar sitt underlag och en tydlig gräns:
observationen bevisar ingen felorsak. Okänt underlag eller ett felsvar ensamt
ger inga signalbaserade frågor. Uppgiftens allmänna lärarstöd visas fortfarande.
Frågorna visas bara i lärarens befintliga behörighetsskyddade detaljvy och
skickas inte till eleven. Ingen ny analys, lagring eller mastery-påverkan införs.

Utskrift, återlämning, elevsynliga kommentarer och nya uppföljningsuppgifter
ingår inte i denna etapp.

## Gemensam anteckning och revisionsskydd

Varje försök har en gemensam läraranteckning på högst 1000 tecken och en
uttrycklig genomgångsmarkering. Det är lärarens egen anteckning, inte en
automatiskt härledd felorsak eller elevfeedback. Eleven får den inte via sitt
API. Sparandet sker enbart genom **Spara genomgång**, med synlig serverkvittens.

Separat nyckel `diagnostic_review:<attemptId>` innehåller elev-ID för
livscykelstädning, text, markering, lärar-ID/tid och både genomgångens egen
revision och den elevrevision/händelsesekvens som visades. Elevens försöksdata
och händelser ändras inte. Redis-CAS kontrollerar att båda revisionerna är
aktuella samt elevtombstone, klass, aktuellt medlemskap och fryst tilldelning
före skrivning. API:t kräver levande adminsession och aktuell klassåtkomst.

Om eleven ändrat sitt underlag räknas tidigare markering inte som genomgång
av den nya revisionen. Den äldre texten visas med en tydlig varning när den
nya bilden öppnas. **Öppna senaste underlag** hämtar den aktuella bilden.
En samtidig lärarändring eller elevändring ger konflikt utan att skriva över
den andra ändringen; den egna texten ligger kvar i formuläret. Vid nätfel
ligger den också kvar och kan skickas igen. Den sparas inte i en lokal kö.

### Lärarens bedömning (2026-11-11)

Genomgången har tre valfria fält för lärarens egen bedömning, sparade i samma
`diagnostic_review`-post och med samma revisionsskydd:

- **Räkna svaret som rätt** (`markedCorrect`), t.ex. när eleven tänkt rätt men
  inte följt instruktionen exakt. Visas när elevens svar inte redan är rätt.
- **Svar som eleven glömt skriva i svarsrutan** (`teacherAnswer`, högst 200
  tecken, samma teckenregler som elevens svar). Rättas med uppgiftens egna
  regler; för flervals- och skrivsvar finns fältet inte.
- **Felförståelse ur listan** (`misconceptionIds`, högst fem av de godkända
  felförståelserna, 2026-11-13). Servern tar bara emot godkända. Ett fel svar
  med ett val räknas som felförståelse i screeningvyn (ännu inte i elevrapporten).
- **Annan felförståelse (fritext)** (`misconception`, högst 500 tecken).

Elevens händelser och observerade svarsstatus ändras aldrig. Resultattabellen
räknar och färgar efter lärarens bedömning, märkt **L** (lärarbedömt) och **F**
(felförståelse, röd ram); verktygstipset visar elevens eget svar. Bedömningen
gäller bara den elevrevision den sparades för.

Analyser, uppföljningar, kontrastval och MCP använder lärarbedömningen
(Simon 2026-11-12). `pupilScreeningEvidence` räknar fram den i
`teacherReview.assessment` med uppgiftens fullständiga regler, och
`evidencePage` lägger den på `answer` efter att underlagets revision räknats:
`status` och `studentAnswer` blir lärarens, `observed` behåller elevens egna och
`teacherAssessed`/`teacherMisconceptionSv` markerar det. Revision och
källreferenser ändras därför inte när bedömningen ändras. Ett felsvar som
räknas som rätt ger inga felmodellträffar och därmed inget uppföljningsförslag;
ett lärarinskrivet svar analyseras som elevens svar. En markerad felförståelse
ändrar inte svarsstatusen men följer med som text. Analysrapport och
uppföljningsresultat märker sådana svar med L. Eleven ser inget av detta; bara
uttryckligt skickad återkoppling når eleven.

Vid inlämning av en samling visar elevvyn en tydlig varning i sidan när frågor
saknar svar i svarsrutan, med **Gå till fråga N** för varje sådan fråga samt
**Tillbaka** och **Lämna in ändå**.

Byte av elev, uppgift, uppdrag eller klass i genomgångsvyn varnar när text
är osparad; omladdning/stängning använder webbläsarens beforeunload-varning.
Att lämna hela lärarsektionen via appens andra flikar skyddas inte av denna
avgränsade navigationskontroll. Spara anteckningen innan du lämnar sektionen.
Ingen automatisk sammanslagning av fria texter eller full anteckningshistorik
ingår; nästa sparade revision ersätter den gemensamma texten efter CAS.

## Radering och anonymisering

Radering och anonymisering tar båda bort läraranteckningen och
genomgångsmarkeringen tillsammans med elevens originalförsök. Städningen
hittar nyckeln genom försöksindex och befintliga försök samt separat
elev-ID-kontroll av anteckningsnycklar. Text, lärar-ID och genomgångsmetadata
kopieras aldrig till det anonyma statistikarkivet. Tombstonekontrollen i
skrivtransaktionen hindrar att en pågående anteckningsskrivning återupplivar
data efter städning.

## Verifiering och kvarvarande begränsningar

Enhetstester täcker behörighet för klassläsning och skrivning, exakta
statusantal, revisionskonflikter, storleksgräns och livscykelstädning.
Klickroboten använder riktiga API-handlers mot isolerad minnesdatabas och
prövar klass med inlämnat, pågående och oöppnat arbete, elevbläddring,
återöppnad sparad text, nätfel, två lärarflikars konkurrerande ändringar,
avbruten navigation samt ny elevrevision efter genomgång.
Lua-transaktionen är emulerad i dessa kontroller, inte verifierad mot verklig
Redis. Klassrumsprovning och produktion av detta snitt återstår.

Verifierat lokalt: 135 testfiler/650 tester, produktionsbuild, riktad lint och
hela robotsviten med 80 godkända fall och 0 regelbrott. Skärmbilden av
klassöversikt och genomgångsformulär har granskats.

## Screeningmatris: verifiering 2026-10-06

Enhetstester kontrollerar att ett felsvar ensamt inte blir en metoddiagnos,
att de befintliga uppställningsreglerna styr markeringarna och att korrekt,
obesvarat och ofullständigt förblir olika observationer. Klickroboten prövar
riktiga API-handlers i isolerad minnesdatabas, serverlagrade svar, väntande
elev, hover med facit, statusfärger, Escape, touch-öppning, elevnavigation och
återställt fokus. Befintlig robot täcker även anteckningskonflikter och
omläsning av en ny läraranteckning trots oförändrad elevrevision.

Verifierat lokalt: 136 testfiler/652 tester, produktionsbuild, riktad lint och
hela robotsviten med 81 godkända fall och 0 regelbrott. Uppdragsvalet ligger
kvar vid byte mellan Dela ut och Grupp. Skärmbilder av den faktiska matrisen,
hoverinformationen och genomgångsöverlägget har granskats. Ej pushat eller
publicerat.

## Samlingar och arbetsytor – lokalt ändringssjok 2026-10-09

Detta avsnitt ersätter äldre beskrivningar av enskild frågeinlämning för den
nya lokala versionen. Det innebär inte att ändringarna är publicerade.

- Läraren namnger en samling, väljer frågor och anger siffer-/skrivsvar,
  räknehäfte och/eller rityta per fråga. En egen skrivfråga kan också läggas
  till. Valen fryses i samlingens uppgiftssnapshots.
- Aktiva, ej inlämnade samlingar syns direkt på elevens översikt. Inlämnade
  samlingar finns i dropdown med status Inlämnad eller Återkoppling finns.
- Svara och Spara arbetet sparar utan att låsa. Förra/Nästa fråga sparar
  aktuell fråga innan navigation. Eleven kan ändra tills samlingen lämnas in.
- Lämna in svaren sparar först kvarvarande arbetskopior, varnar för frågor
  utan slutsvar och fryser hela samlingen i en gemensam revisionskontrollerad
  transaktion. Bekräftad inlämning är skrivskyddad; återlämning/redigerings-
  revisioner är inte införda. Nätfel eller konflikt får inte frysa halva
  samlingen. Tidigare frysta original lämnas oförändrade.
- Räknehäftet har fasta sifferknappar utan systemets numeriska tangentbord,
  svarsfält direkt under nätet, kompakt knapppadding och formaterad hjälp.
  Suddverktyget raderar genom dutt eller drag; nya dragna streck ligger på
  rutgränserna. Äldre originals streck flyttas inte. Resultatanalys v2 känner
  även igen ett entydigt nytt rutgränsstreck.
- Rit- och suddstreck sparas som normaliserade punkter i händelsehistoriken
  och visas i lärarens återspelning. Textsvar rättas inte automatiskt och
  räknas inte som felaktiga numeriska svar eller vanlig mastery.
- Elevsynlig återkoppling har ett separat textfält. Skicka återkoppling
  publicerar uttryckligen texten för det aktuella inlämnade originalet.
  Intern läraranteckning och genomgångsmarkering blir aldrig elevfeedback.
  Äldre/stale återkoppling visas inte på en annan elevrevision.
- Samlingsinlämning använder `_diagnosticCollectionStore.js`. Alla revisioner,
  medlemskap, frysta uppgiftsidentiteter och tombstones kontrolleras innan
  första skrivningen. Lua skriver ursprungliga JSON-strängar för att bevara
  tomma arrayer och händelsernas exakta innehåll. Lokala tester emulerar Redis;
  den nya Lua-transaktionen har ännu inte provats mot verklig Redis.

Issue #13 gäller framtida val av ritytemönster: högställda rektanglar,
kvadratiska rutor eller olinjerat. Mönsterväljaren byggs inte i detta sjok.

Slutkontroll lokalt: 140 testfiler/671 tester, build, riktad lint och hela
robotsviten 83/83 med 0 regelbrott. Renderad iPad-layout granskad. Kontroller
täcker dutt/drag-sudd, faktisk linjegeometri, lärarvalda arbetsytor,
återläst skriv-/ritoriginal, explicit återkoppling utan privat textläckage,
obesvarat-varning, nätavbrott och atomisk inlämning. Ett fullt original med
1024 händelser tillåter exakt en avslutande submit-händelse, inte fortsatt
skrivande. Verklig Redis för nya samlingstransaktionen och fysisk iPad med
den nya versionen återstår. Inget i detta sjok är pushat eller publicerat.

## Verklig lagringskontroll – 2026-10-09

Den nya samlingstransaktionen har nu körts mot den Redis-anslutning som
Vercel-projektet `sekvens` använder. `scripts/verify-diagnostic-collection-redis.mjs`
anropar den faktiska JS-lagringsgränsen och dess Lua-skript, inte robotarnas
emulator. Varje läs- och skrivnyckel får en slumpmässig separat namnrymd;
inga elevkonton, klassindex eller vanliga träningsresultat används. Befintliga
autentiseringsuppgifter användes utan att skrivas ut eller sparas på disk.

12 kontroller godkända: gemensam inlämning/återläsning; tomma JSON-arrayer;
retry efter borttappad kvittens; siffer-/skrivsvar och rithistorik; saknade,
dubbla och gamla revisioner; revisions- och händelseloppskonflikter precis
före Lua; borttaget medlemskap; arkiverad klass; stängd samling; enbart
testnycklars tombstone; samtidiga inlämningar; full 1024-händelsehistorik
med en slutlig submit; samt skrivskyddat inlämnat original. Inget scenario
gav en halvt inlämnad samling. Efter sista kontrollen rensades testets tio
spårade nycklar och deras frånvaro verifierades. Ingen FLUSHDB eller bred
nyckelsökning används. Skriptets namnrymd, TTL och begränsade rensning har
egna säkerhetstester.

Detta verifierar serverlagringsgränsen för lokal kod i b81f007; det är inte
en publicering, ett test av en ny driftsatt HTTP-handler eller ett fysiskt
iPad-prov. Borttappad kvittens prövades genom återförsök utan att använda
första svaret, inte genom ett verkligt nätverksavbrott. Avbrottsprovning
genom hela klient/API-flödet och fysisk iPad med nya versionen återstår
efter separat godkänd publicering. Inga produktionsinställningar ändrades.

Slutkontroll för verifieringssjoket: 141 testfiler/674 tester, build och
riktad lint godkända. App/API-kod har inte ändrats i detta sjok; den senaste
fulla robotsviten för samma appkod är fortfarande 83/83. Kartan uppdaterad.

## Samlad publicering – 2026-10-09

Efter Simons uttryckliga begäran pushades samlings-/arbetsytepaketet,
återkopplingen, räknehäftets förbättringar och verifieringen via GitHub
master till `1395e65`. Vercel-projektet `sekvens` är READY för samma fulla
SHA `1395e659febb0d47730cee311cafb659c9a24b8e` och domänen
`matematik.ximon.se` är tilldelad denna deployment.

Den publika domänens huvudpaket, `StudentDiagnosticAttempt` och
`DiagnosticGridPrototype` jämfördes byte för byte med lokalt verifierat
build: alla tre matchar. Avgränsad fel/fatal-loggkontroll för just den nya
deploymenten gav inga poster vid kontrollen; detta är ingen garanti om
framtida drift eller en provning med riktiga elever. Fysisk iPad-provning
och faktisk nätavbrottsprovning genom hela driftsatta klient/API-flödet
återstår. Inga riktiga elevdata ändrades vid publiceringskontrollen.

Kartan har även fått Nytt kort / idé, verifierat med skyddat API och ett
isolerat webbläsartest. Kartan körs fortfarande bara lokalt; att verktygets
källkod ligger på GitHub betyder inte att kartservern är publicerad.

## Svar med matematiktecken – 2026-10-26, lokal ändring

När svarsrutan är vald går även minus, procent, bråkstreck, parenteser och
algebratecken till svaret. Svarsrutan behåller fokus efter teckenknapparna,
även när rutnätet är dolt eller dess senast valda ruta har en minnessiffra.
Den aktiva svarsrutan får vit skrivbakgrund med mörk text; ingen extra
aktiveringstext visas. Rutnätets markering släcks när svaret väljs.
Textsvar använder fortsatt ett vanligt textfält med enhetens tangentbord.

Siffersvar kan nu bevara matematikuttryck och enheter på en rad (högst
200 tecken). Händelsehistorik och servervalidering bevarar svaret, inklusive
symboler, oförändrat. Uppgiftens bedömning är fortfarande separat: symboler
strippas inte och uttryck räknas inte automatiskt ut för att ge rätt svar.
Textsvar behåller sin gräns på 2000 tecken. Inget publiceringsmandat ingår.

Robotprov har följt teckenknappar, tangentbord, oförändrade minnessiffror,
JSON-återläsning samt elev → sparning → omladdning → lärarunderlag, med och
utan rutnät. Full slutkontroll dokumenteras i projektkartan.

## Långtryck och avslutad screening – 2026-10-26, lokal ändring

När ett långtryck i rutnätet blir redo efter 500 ms ger den berörda rutan
en kort orange fadeblinkning. Signalen visas före draget och ändrar inte
uträkningen. Den tas bort vid släpp eller avbruten gest. Korttryck och
scrollning före aktiveringen ger ingen signal. Vid reducerad rörelse visas
en stilla orange markering under det aktiverade långtrycket.

På sista frågan, även i en samling med en enda fråga, byter knappen vid
svaret från Nästa fråga till en mörkare Lämna in med bock. Den använder
samma gemensamma inlämningskontroll som knappen i sidfoten: varning för
obesvarade frågor, sparning, konfliktkontroll och verifierad serverkvittens.

Efter verifierad inlämning går eleven automatiskt till startsidan, där
samlingen finns under Inlämnade samlingar. Det bevarade originalet kan
fortfarande öppnas skrivskyddat och lärarunderlaget finns kvar. Avbruten
bekräftelse, nätfel eller väntande kvittens håller eleven kvar. Den avslutade
screeningvyn ersätts i webbläsarhistoriken. Detta sjok är inte publicerat.
