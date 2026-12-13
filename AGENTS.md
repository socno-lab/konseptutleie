# Godkjent uttrykk – Konseptuell

Brukeren godkjente gjeldende uttrykk 23. oktober 2026 og ba om at det låses mot utilsiktede endringer.

## Designendringer krever en uttrykkelig bestilling fra eier

Følg «Gjeldende standard for leieutvalg, leieprodukt og leieforespørsel» i [DESIGN-STANDARD.md](DESIGN-STANDARD.md). Bevar godkjent plassering, avstander, størrelser og navigasjon. Avgrens endringen til siden og skjermstørrelsen eier har bedt om. Kontroller også at den andre visningen er uendret. Ved en ny godkjent designendring skal standarden oppdateres i samme endring.

## Bevar som standard

- Forsidens synlige overskrift: «Lei møbler og dekor», med «og dekor» fremhevet. «Hva skal du leie til?» vises over bruksområdekortene.
- Grønn/hvit profil, logo, typografi, luft og kortoppsett.
- Bruksområdekort: tre kolonner på desktop og to på mobil. Bildeforhold 1,6 på desktop og 1,15 på mobil; responsiv høyde. Ved 390 px skjermbredde er bildefeltet omtrent 170 × 147 px, ikke 170 × 360 px.
- Produktbilder skal beholde egne responsive regler. Ikke legg samme faste bredde/høyde på alle bilder som et generelt SEO- eller ytelsestiltak.
- SEO må ikke skrive om synlig overskrift, endre bildenes utsnitt eller innføre en ny visuell profil. Metadata kan forbedres uten å endre kundens opplevelse.
- Produktutvalg, bilder og innhold som allerede styres fra admin kan fortsatt oppdateres der. Låsen skal ikke endre lager, priser, katalogdata eller bestillingsfunksjoner.

- Handlekurv: produkter og tjenester med bilde/ikon bruker samme navn-, pris- og informasjonstypografi. Fastpris skal ikke være større eller fetere enn vanlig leiepris. Bilder starter øverst på raden. Tilvalg forblir mindre, kompakte tillegg.

## Kontroll ved endringer

`node build.mjs` og testsuiten kontrollerer `reference/home-design-lock.json`. Låsen dekker delte stilark, hero før og etter serverrendering, forsiderendereren og bildemarkup i leie/kjøp. Fordi stilark er delt, kan også en endring på en annen side utløse kontrollen. Dette er et signal om visuell gjennomgang, ikke en grunn til å omgå kontrollen.

Når kontrollen feiler:
1. Finn den konkrete forskjellen. Ikke oppdater referansen automatisk for å få grønt bygg.
2. Ved utilsiktet endring: rett tilbake til godkjent uttrykk.
3. Ved en endring som brukeren har bedt om, eller som bare gjelder en annen side: kontroller den berørte funksjonen og sammenlign forsiden med referansebildene på mobil (390 px), smal mobil (320 px) og desktop (1280 px). Ingen horisontal scrolling, strekte bilder eller endrede utsnitt.
4. En bevisst referanseoppdatering skal dokumentere hvorfor endringen er tillatt og hva som er kontrollert. Generelle ønsker om SEO, hastighet eller opprydding er ikke en bestilling av nytt design.

Bruk skjermbildene fra den publiserte forsiden 28. november 2026 når du viser eksempler eller sammenligner utformingen på [mobil, 390 × 844](reference/home-mobile-approved-2026-11-28.png) og [desktop, 1280 × 720](reference/home-desktop-approved-2026-11-28.png). Begge viser forsiden uten den separate «Leie / Kjøpe»-bryteren.

Låsen er en regresjonskontroll, ikke tilgangskontroll eller en garanti mot alle mulige visuelle feil. Nye komponenter og uvanlige CSS-overstyringer må også vurderes visuelt.

## Felles designstandard – godkjent 24. oktober 2026

Les [DESIGN-STANDARD.md](DESIGN-STANDARD.md) før endringer i kundevendt utforming, inkludert nye produkter, tjenester, tilvalg, kurv og bekreftelser. Gjenbruk godkjente komponenter og typografiskala. Ny funksjonalitet eller en tjeneste med mer tekst gir ikke i seg selv grunn til større fonter eller ny visningsprofil.

`node build.mjs` kontrollerer også `reference/presentation-design-lock.json` gjennom `server/presentation-lock.mjs`. Låsen dekker kurvstil, tjenestetypografi, produktbilder, sofarader, rekkefølge på kvitteringer, bekreftelsesvisning og e-postmal. Bevisst endring krever visuell gjennomgang og dokumentert referanseoppdatering; aldri automatisk oppdatering for å omgå kontrollen. Vanlige adminendringer i pris, lager, bilder og innhold er fortsatt tillatt. Brukerens uttrykkelige nye designønsker går foran standarden.

## Oppdatert designstandard 23. november 2026

Katalogtoppens bunnjustering på desktop og gjeldende enkeltside for leieforespørsel er uttrykkelig godkjent av eier. Følg seksjonen «Godkjent katalogtopp og leieforespørsel» i DESIGN-STANDARD.md og referansebildene fra 2026-11-23. Presentasjonslåsen omfatter også enquiry-intro.css, enquiry-page.css og enquiry-review.css. Senere funksjonsarbeid skal bevare dette uttrykket med mindre eier bestiller en konkret designendring.

## Nye katalogprodukter

Registrer leverandørens artikkelnummer for den konkrete varianten fra produktlenke, etikett eller ordregrunnlag. Behold bokstaver, skilletegn og innledende nuller. Hvis nummeret ikke kan bekreftes, la feltet stå tomt og opplys eieren om det.

## Styling og lager på desktop

Behold den horisontale administrasjonsmenyen på skjermer over 660 px. La Oppdrag være startvisningen, med direkte tilgang til Lager og, for administratorer, Bruksstatistikk, Stylister og Administrasjon. Administratorer har samme direkte menyvalg på mobil, der toppmenyen kan gå over flere linjer. Stylistvisningen har en egen startmeny med store trykkflater.

## Fast sikkerhetsstandard

Les og følg [SECURITY-STANDARD.md](SECURITY-STANDARD.md) ved alle endringer. Bevar rollegrenser, oppbevaringsfrister, beskyttelse av nøkler og aktivt, frivillig samtykke i skjemaet. Ved endring bestilt av eier skal standarden og berørte sikkerhetstester oppdateres samtidig. Stylinginnloggingen beholdes som i dag.
