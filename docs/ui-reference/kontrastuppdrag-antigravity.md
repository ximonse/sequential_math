# Uppdrag: kontrastgenomgång av elevvyerna

Att klistra in i antigravity. Skrivet 2026-11-29.

## Vad som ska göras

Gå igenom **alla elevvyer** i matematikappen i temana **mörkt** och **real
psychadelic** och hitta text eller element som är svårlästa mot sin bakgrund.
Ljust tema är redan godkänt av Simon och behöver inte granskas.

Leverera **skärmdumpar** på varje ställe du vill ändra, tillsammans med en kort
rad om vad som är svårläst. Simon väljer själv vad som ändras. **Ändra ingen
kod** — det här är en inventering.

## Så startar du appen med testkonton

I `C:\Users\ximon\.codex\worktrees\vt-begreppsprogression`:

```
ROBOT_PORT=5450 npm run ncm:manual
```

Den startar appen med riktig serverkod men en databas i minnet, och seedar
klasser och elever. Inget når riktiga elever. Utskriften ger adressen och
inloggningarna; eleverna har PIN 2468.

Temat byts högst upp till höger på elevens sida.

## Vyer att gå igenom

- Startsidan: Mina uppdrag, Fri träning, Tabellträning, Välj annan träning,
  Se mina framsteg
- Träningsvyn: frågekort, sifferknappar, återkoppling vid rätt och fel
- Begreppskort och Öva begreppen, inklusive kortens baksidor
- Geometri och begreppsmålen i Plana figurer
- Pausvyn och pausspelen
- Fokuspunkten
- Talbild, Talpar, Dubblor
- Resultat- och avslutsskärmar

## Lägg särskild vikt vid

Simon: **rutor som inte syns så ofta** är värst. Alltså tillstånd man sällan
hamnar i — felmeddelanden, tomma listor, avslutsskärmar, pausförslag,
bekräftelser och varningar. De är lätta att missa i vanlig provning.

Nyare delar som inte granskats i mörka teman:

- Den nedtonade markeringen vid ett otillräckligt svar i geometrins
  flervalsfrågor. Figurer som inte hör till begreppet ritas med `opacity: .4`
  (`src/components/student/answerFeedback.css`, `data-answer-feedback="dimmed"`).
  Kontrollera att de fortfarande syns i mörkt tema utan att se avstängda ut.
- Begreppsmålens klossar i Se mina framsteg.

## Vad som inte ingår

Lärarvyn. Den används bara av Simon på laptop.

## Bakgrund

Repots egen robot `theme-contrast.robot.js` kontrollerar att texter är läsbara i
alla teman och är grön. Den fångar alltså inte det Simon ser, så leta efter det
roboten missar: färgade ytor, ikoner, ramar, nedtonade element och text på
bilder snarare än ren brödtext.
