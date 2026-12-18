# Sikkerhetsstandard for Konseptuell

Vedtatt 7. desember 2026. Gjelder leie, kjøp, administrasjon, styling, API, e-post og driftsendringer. Les standarden før endringer. Endringer av tilgang, oppbevaring, samtykke og sikkerhetsnivå skal bestilles av eier og dokumenteres sammen med kode og tester.

## Tilgang og lager

- Kontroller rolle og tilgang på serveren ved hver lesing og endring. Nettleseren er ikke en tillitsgrense. Avvis ukjent opprinnelse for endringer fra nettleseren. Bruk beskyttede informasjonskapsler, utløp og begrensning av innloggingsforsøk.
- Administrator bruker passord og engangskode. Styling beholder passordinnlogging etter eiers beslutning. Deaktiver ansatte som slutter og sperr øktene deres.
- Stylistene deler aktive oppdrag. Arkiv, historiske oppdragsrapporter og endelig uttak av møbler fra drift er for administrator. Stylist kan melde skade eller savnet vare og holde varen tilbake.
- Skjul oppdrag ved avslutning. Erstatt adressen etter 30 dager ved neste opprydding, tidligst 6. januar 2027 for eksisterende oppdrag. Bevar sporbarhet for QR-enheter. Unngå persondata i fritekst og avvik.
- Offentlige produkter, katalog og innstillinger følger eksplisitte feltlister. Test nye underfelter for lekkasje. Hold QR-status på serveren. Kontroller reservasjoner med allerede plukkede varer.

## Kjøp, leie og oppbevaring

- Fullfør bare ordrebekreftede kjøp når levering og separat arkivering av nødvendig dokumentasjon er kontrollert. Fullføring skal aldri registrere leieretur, sende takke-e-post eller endre utleielageret.
- Oppbevar aktive saker for oppfølging. Gå jevnlig gjennom ubesvarte og leverte saker. Fjern fullførte og avsluttede saker etter 30 dager. Midlertidige meldinger har egen frist fra opprettelsen. Kontroller også lagring i e-post, sikkerhetskopier og regnskap separat.
- Test feil rolle, utløpt tilgang, dobbeltklikk, utdatert revisjon, parallelle svar og utløpsgrense. Digital aksept krever gjeldende dokument og eksplisitt samtykke til vilkår og betalingsplikt ved kjøp.

## Nøkler og transport

- Hemmeligheter hører hjemme i serverens miljø. Bruk minst mulig tilgang. Ingen nøkler, kundedata eller komplette lenker i Git, klientkode, logger, testdata eller rapporter. Ved mistanke om eksponering skal tilgangen sperres og nøkkelen erstattes, hendelsen undersøkes og eier varsles.
- Ekstern MySQL krever TLS med sertifikat- og vertsnavnkontroll. Ingen usikret reserveforbindelse. Lokal tilkobling begrenses til localhost, 127.0.0.1 eller ::1.
- Bruk tilfeldige tilbudsnøkler, hash i tilgangstabellen og AES-256-GCM i sendekøen. Bind kryptering til melding og frist. Fjern køhemmeligheten ved vellykket sending eller utløp. Svarfrist er 14 dager. Lesetilgang kan vare i 30 dager. Bruk URL-fragment og Authorization ved lesing. API-et avviser token i spørringsstrengen. Eldre kundelenker konverteres i nettleseren frem til 7. januar 2027.
- Bruk helst en egen tilfeldig SECURITY_MASTER_KEY i Hostinger. Uten denne avledes separate nøkler med HKDF fra DB_PASSWORD. Før nøkkelbytte må ventende tilbud være sendt eller migrert og bekreftelseslenker være utløpt. Bevar nøkkelversjonen for kontroll av samtykkebevis. Ved kompromittering skal ugyldiggjøring prioriteres. Send nye lenker ved behov.
- Ved tilbakeføring må versjonen kunne lese kryptert kø og håndheve samtykkekravet. Stans utsending ved tvil. Ikke gjenopprett klartekst.

## Nyhetsbrev

Valget er frivillig og tomt som standard. Avkrysning gir en personlig bekreftelseslenke i kundens kvittering. Først etter bekreftelse innen 48 timer registreres samtykkebeviset og én køjobb for Reach. Send kun e-postadressen til Reach. Bevar nøkkelbeskyttet fingeravtrykk, samtykketekst og begge tidspunkter separat. Kontroller avmelding og behov for videre lagring hos både Konseptuell og Reach. Hold personvernteksten oppdatert.

## Kontroll ved publisering

1. Se gjennom endrede filer, hemmeligheter, offentlig respons, roller, dataminimering og opprydding. Test med syntetiske data.
2. Kjør node --test checks/*.test.mjs og node build.mjs. Kjør MySQL-testen mot isolert testdatabase ved databaseendringer. Oppgi hvilke tester som eventuelt er utelatt. Kontroller høye og kritiske avhengighetsvarsler i byggejobben.
3. Verifiser den publiserte versjonen med ufarlige kontroller av katalog, tilgang og statiske filer. Ikke send ekte e-post, godkjenn tilbud eller endre kundesaker som test.
4. Gjennomgå tilganger, sikkerhetskopier, gjenoppretting og nøkkelrotasjon jevnlig. Dokumenter uavklarte driftsforhold og hold utestående tiltak synlige.

## Katalogkapasitet

Administrator kan lagre opptil 1 000 oppføringer. Bare PUT til /api/admin/catalog har økt grense på 3 000 000 byte for hele katalogen.

## Avslutning av leieoppdrag

Returkontroll, skaderegistrering og skanning mot et avsluttet oppdrag avvises på serveren før lagerstatus, historikk eller avvik endres.

Automatisk returbekreftelse og takke-epost krever administrator, oppdatert versjon av den tilknyttede bekreftede leiesaken, påbegynt leieperiode og fullstendig retur uten avvik. Kontroller lagerhistorikk og reservasjon på serveren. Avslutning, frigivelse og e-postkø lagres i samme transaksjon. Gjentatt avslutning skal ikke sende på nytt. Ingen etterutsending for tidligere avsluttede oppdrag.

### Leiesak og oppdrag
- Koblingen til henvendelsen og manuell returbekreftelse er forbeholdt administrator. Stylistvisningen skal ikke få saksreferanser eller kundedata fra henvendelsen.
- Kontroller rolle, leiestart, revisjon, avvik og lagerstatus på serveren ved manuell retur fra et oppdrag. Lås oppdrag og leiesak ved avslutning. Frigivelse, avslutning og eventuell e-postkø lagres samlet, uten å opprette fiktive lagerbevegelser.

Administratorøkter knyttes til den aktive kontoen og dens innloggingsopplysninger. Ved innføring må administrator logge inn på nytt. Bruk en versjon med samme sperre ved tilbakeføring. Før eventuell tilbakeføring til eldre sesjonskode må alle gamle administratorøkter ugyldiggjøres.

Sikkerhetshendelser for admininnlogging, tilgangsendringer og utvalgte adminhandlinger telles per time, handling og HTTP-status i ku_security_events. Siste tidspunkt lagres. Opprydding fjerner oppføringer etter 30 dager. Driftsansvarlig følger opp gjentatte avslag og feil ved loggskriving.

Blandede kjøps- og leieforespørsler har egen manuell oppfølgingsliste med referanse, mottakstidspunkt og kontaktadresse. Lukk saken etter manuell behandling. Oppføringen slettes ved opprydding 30 dager etter avslutning.

## IP-adresser, nettleser og frakt

Offentlige sider bruker lokale skrifter og bilder. Behold sperrene mot eksterne bilder, skript og tilkoblinger og unngå automatisk DNS-oppslag for eksterne lenker. Ved ny leverandør eller sporing skal mottakere, behandlingsgrunnlag, lagring og eventuelt forhåndssamtykke avklares før aktivering. En lukket informasjonsmelding gir ikke samtykke.

Send bare adressen for transporten som faktisk skal prisberegnes. Egen henting og retur, manuell avklaring, inkludert transport og rene kjøp skal ikke utløse ruteoppslag. Bruk simulert frakt i tester. Slett utløpte tellere for innlogging og rabattkoder ved ordinær opprydding. Aktive grenser beholdes.

## Frivillige utkast og obligatorisk adresse · 16. desember 2026

Krev komplett fakturaadresse i handlekurven ved både kjøp og leie, også når kunden henter selv. Dette er virksomhetens valg for senere fakturering og bokføring. Behold begrensningen på fraktoppslag. Lagre kontaktopplysninger, adresser og kundens fritekst i skjemautkast kun på uttrykkelig forespørsel i den aktuelle fanen. Ved tilbaketrekking skal disse feltene fjernes fra utkastet uten at kunden mister teksten i det åpne skjemaet. Ikke overfør kontaktinformasjon mellom skjemaer. Prisforklaringen huskes bare i fanen. Kontroller både gammel lagring, avkryssing, fjerning av kryss og gjenåpning ved endring.

## Vedlegg til «Få et forslag»

Kun det frittstående skjemaet bruker POST /api/proposal-upload. Krev korrekt Origin, fast innholdslengde, inntil 90 000 byte skjemadata og én bildefil på maks 5 MiB. PDF på opptil fem sider konverteres i nettleseren med lokal PDF.js. Serveren aksepterer bare JPEG og PNG som kan dekodes innenfor grensene på 24 megapiksler og 12 000 piksler per side. Lagre kun nykodet JPEG uten originalnavn og metadata. Ingen binærdata i e-post, kvitteringer, utkast eller logger.

Per prosess tillates to samtidige opplastinger, én per tilkoblingsadresse. Inntil seks forsøk per adresse på 15 minutter og 30 totalt på én time. Avbryt lesingen etter 20 sekunder. Delt proxy kan gi delt kvote. Ikke stol på avsenderstyrte videresendingshoder. Kontroller før produksjon at proxyen begrenser trafikk og forespørselsstørrelse før bufring, tillater gyldige opplastinger og bevarer Content-Length. Applikasjonen alene begrenser ikke innkommende trafikk til leverandøren.

MySQL lagrer vedlegg, henvendelse og e-postkø i samme transaksjon. Grensen er 25 MiB nykodede bilder siste døgn og 250 MiB totalt. Bare innlogget administrator kan laste ned bildekopien de første 30 dagene. Sletting følger ku_enquiries med ON DELETE CASCADE ved ordinær opprydding. Kontroller nedlasting, duplikater, avvisning, kvoter og sletting med checks/proposal.test.mjs og checks/security-store-mysql.test.mjs i isolert miljø.

## Visuell innholdsredigering

Hent den uutfylte sidemalen via en administratorbeskyttet leserute. Bruk en forhåndsvisning uten skript, skjemaer eller aktive lenker. Redigering og angrehistorikk holdes i minnet i fanen. Bevar revisjonskontroll og eksisterende tilgangskrav ved publisering. Tillat bare definerte seksjoner, ren tekst og lokale hovedbilder. Beskytt bilder som er i bruk mot sletting.

## Engelske redigeringstekster

Bruk samme administratortilgang, Origin-kontroll og revisjon som ved ordinær lagring. Oversett bare redaksjonell tekst. Språkmodellen og motoren kjøres på egen server i en separat arbeidstråd som avsluttes etter 90 sekunder uten aktivitet. Ingen ekstern overføring av utkast, ingen tekstlogging og ingen tilgang fra offentlige sider til oversettelsestjenesten. Begrens størrelse, kø og kjøretid. Kontroller modellfilene mot SHA-256 før bruk.

Vis bare felt fra godkjente lister med samsvarende norsk kildetekst. Hold engelske felt ute av norsk HTML, offentlig katalog-JSON, metabeskrivelser, strukturerte data og adresser. Bevar norske produktdatoer, lager og katalogens endringsdato ved rene engelske rettelser. Bruk ren tekst i visningen, og krev kontroll før lagring. Test norsk og engelsk hver for seg.
