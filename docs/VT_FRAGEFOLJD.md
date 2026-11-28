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

Dessa rör hantverket. De kräver inget omdöme om vilken aspekt som är kritisk och
kan därför kontrolleras utan elevsvar.

| # | Spärr | Nej-tecken |
|---|---|---|
| S1 | Varje kontrastpar varierar exakt en dimension; allt annat hålls lika | Paret skiljer i form, storlek och färg samtidigt |
| S3 | Kontrast före generalisering. Läge, storlek och färg hålls konstanta tills de definierande aspekterna är separerade | Läget varieras innan eleven vet vad figuren är |
| S5 | Fusion sist, aldrig före aspekterna urskilts var för sig | Flera aspekter samtidigt i en tidig fråga |
| S6 | Varje distraktor har en utskriven elevtolkning: "väljs av en elev som tror X" | Distraktorer valda för att se rimliga ut |
| S7 | Återkopplingstexten är sann som definition, inte bara om de visade figurerna | "Kvadraten har fyra hörn, trianglarna tre" |

### Vägledande

Dessa rör innehållet. Simon avgör.

| # | Spärr | Nej-tecken |
|---|---|---|
| S2 | Grundmålets kontrast går mot en närliggande figur som delar egenskaper | Alla distraktorer kommer ur en annan kategori |
| S8 | Klarsignalen påstår inte mer än ett flervalssvar kan bära | "Grundmålet klarat" utan att något kan motiveras |

**S2 har en bindande del:** grundmålets kontrast ska alltid skrivas ut, och går
den mot en annan kategori ska det stå varför det räcker. Valet får göras, men
inte i tysthet.

## Vad forskningen säger, kort

Underlaget är genomgången 2026-11-28 i notebooken "VT och matematik".

- **Kontrast mot en annan kategori öppnar bara den överordnade dimensionen.**
  Kvadrat mot trianglar låter eleven urskilja "fyrhörning", inget om kvadrat.
  För det krävs kvadrat mot rektangel (sidlängden varierar, räta vinklar
  invarianta) och kvadrat mot romb (vinklarna varierar, sidlängden invariant).
- **Kontrast måste föregå generalisering** (Marton 2015). Under kontrasten hålls
  läge, storlek och färg konstanta. Marton (2009) ger hela sekvensen: helhet,
  kontrast, generalisering, fusion.
- **För mycket variation samtidigt gör att ingenting urskiljs.**
- **Rätt svar på flerval är svagt belägg.** Ryberg (2014): 44 av 45 elever valde
  rätt alternativ men en stor del kunde inte motivera varför. Kullberg (2010):
  att bara nämna eller visa en kritisk aspekt ger inte samma effekt som att
  eleven själv får erfara variationen.
- **Inte belagt i källorna:** termen prototypberoende och exemplet att en vriden
  kvadrat kallas romb. Repots `GEOMETRI_TRANING_UPPDRAG.md` hänvisar till Fujita
  (2012) för det. Rybergs studie gällde gymnasieelever och grafer.

## Vem beslutar vad

En kritisk aspekt är en hypotes tills elevsvar styrker den. Agenten tar fram och
diskuterar hypoteser, säger ifrån när de saknas eller är otydliga, och bygger
inget på en aspekt Simon inte sett. Simon avgör. (Beslut 2026-10-25 i
`variationsteori.md`.)

Håll isär i varje leverans vad Simon har beslutat, vad som är agentens eget val
och vad som är ett antagande.
