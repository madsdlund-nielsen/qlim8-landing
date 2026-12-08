import type { Article } from './article'

export const artikel: Article = {
  slug: 'vsme-rapport-ai-agent-mcp',
  title: 'Derfor byggede vi en MCP-server til VS-rapportering (tidl. VSME)',
  description:
    'Vi har givet qlim8 en indbygget MCP-server, så Claude og ChatGPT kan hente dit klimaregnskab og starte VS-rapporten (tidl. VSME). Her er hvorfor, hvad den kan, og hvad vi bevidst ikke lod den gøre.',
  category: 'Integration',
  publishedAt: '2026-08-15',
  readingTime: 9,
  sections: [
    {
      type: 'lead',
      text: 'De fleste, der skal lave en VS-rapport (tidl. VSME), har ikke lyst til at lære et dashboard at kende. De vil vide, hvad tallet er, og om banken kan få det på fredag.',
    },
    {
      type: 'paragraph',
      text: 'Derfor har vi bygget en MCP-server ind i qlim8. Den gør, at du kan spørge din egen AI-assistent, altså Claude eller ChatGPT, om dit klimaregnskab, og få svar hentet direkte fra dine egne tal. Ikke et gæt, ikke et gennemsnit for branchen: dine posteringer, dine emissionsfaktorer, dit regnskabsår.',
    },
    {
      type: 'paragraph',
      text: 'Det her er en teknisk artikel om et valg, vi har truffet. Hvis du bare vil i gang, er vejledningen på /docs/mcp-quickstart kortere end den her tekst.',
    },

    { type: 'h2', text: 'Hvad MCP er, uden fagsprog' },
    {
      type: 'paragraph',
      text: 'MCP står for Model Context Protocol. Det er en åben standard for, hvordan en AI-assistent henter data fra et system, den ikke selv ejer. Før den fandtes, havde du to muligheder, hvis du ville have en assistent til at svare på noget om dine egne data: enten kopierede du tallene ind i chatten manuelt, eller også fik du en udvikler til at bygge en integration.',
    },
    {
      type: 'paragraph',
      text: 'Den første mulighed er langsom og fejlbehæftet. Den anden koster penge og tid, og den skal vedligeholdes hver gang enten API\'et eller assistenten ændrer sig. MCP fjerner begge problemer ved at standardisere formatet: qlim8 beskriver, hvilke opslag der findes, og assistenten finder selv ud af, hvilket den skal bruge.',
    },
    {
      type: 'callout',
      text: 'I praksis: du skriver "hvor stor en del af vores Scope 3 kommer fra de fem største leverandører?" i Claude, og den henter svaret fra qlim8, mens du venter.',
    },

    { type: 'h2', text: 'Hvorfor det giver særlig mening for VS' },
    {
      type: 'richtext',
      html: '<p><a href="/blog/hvad-er-vsme-vs">En VS-rapport</a> er ikke ét tal. Den er et opslagsværk. Basis-modulet dækker afsnittene B1 til B11: grundlaget for rapporten, energi og drivhusgasser, forurening, biodiversitet, vand, ressourcer, medarbejdere, arbejdsmiljø og korruption. Comprehensive lægger C1 til C9 oveni med strategi, reduktionsmål, klimarisici, governance og en langt bredere social del.</p>',
    },
    {
      type: 'paragraph',
      text: 'Det betyder, at arbejdet med rapporten består af mange små opslag. Hvad var vores samlede energiforbrug? Hvordan fordeler Scope 3 sig på GHG-protokollens 15 kategorier? Hvilken faktor ligger bag den her post? Hver gang nogen spørger, skal nogen ind i systemet og finde det.',
    },
    {
      type: 'paragraph',
      text: 'Det er præcis den type arbejde, en assistent er god til at fjerne. Ikke fordi den er klogere end dig, men fordi den kan slå tredive ting op, mens du skriver én sætning.',
    },

    { type: 'h2', text: 'Hvad serveren faktisk kan' },
    {
      type: 'richtext',
      html: '<p>Overfladen er <a href="/integrationer/mcp-server">31 tools, 3 resources og 3 prompts</a>. De vigtigste for VS-arbejdet er:</p>',
    },
    {
      type: 'list',
      items: [
        'get_emissions_summary: samlet CO2e fordelt på Scope 1, 2 og 3, eller måned for måned.',
        'get_emissions_by_scope3_category: Scope 3 delt op på GHG-protokollens 15 kategorier, den samme opdeling EFRAG-skabelonen udfyldes med.',
        'get_emission_lineage: hele sporet for en enkelt postering, fra kildeaktivitet over emissionsfaktor til audit-hashes.',
        'get_factor_citations: hvilke posteringer der har brugt en bestemt faktor, så revisoren kan tjekke efter uden at bede om et udtræk.',
        'generate_report: starter en VS-rapport for et rapportår, som Basis eller Basis og Comprehensive efter virksomhedens valg i appen. Rapporten leveres som en ZIP med EFRAG\'s Excel-skabelon, en PDF og revisionssporet. Nye VSME-rapporter kan ikke længere laves.',
        'get_report_status: følger render-jobbet, til filen er klar.',
        'get_report_attestations: tredjeparts-underskrifter, låst til den præcise version revisoren skrev under på.',
      ],
    },
    {
      type: 'paragraph',
      text: 'Rapporten er værd at fremhæve, fordi den ikke bare er en PDF, vi selv har designet. Den udfyldes i EFRAG\'s Excel-skabelon, så modtageren kan læse tallene i et kendt format.',
    },

    { type: 'h2', text: 'Det vi bevidst ikke lod den gøre' },
    {
      type: 'paragraph',
      text: 'Da vi begyndte, var det fristende at lade assistenten skrive hele rapporten. Det gør den ikke, og det er et valg, ikke en mangel.',
    },
    {
      type: 'richtext',
      html: '<p>De narrative afsnit i VS, altså politikker, risikovurderinger og governance, handler om, hvad jeres virksomhed faktisk gør. De kan ikke udledes af et regnskab. En sprogmodel, der bliver bedt om at udfylde dem, vil skrive noget plausibelt, og plausibelt er præcis det forkerte i et dokument, banken læser som en erklæring. Så <a href="/integrationer/vsme-rapport-med-ai-agent">assistenten henter tallene og starter rapporten</a>. Teksten om jeres politikker skriver I selv, i rapport-guiden.</p>',
    },
    {
      type: 'paragraph',
      text: 'Det andet, vi holdt igen på, er skriveadgang. Hvert tool bærer en markering af, om det kun læser eller ændrer data, og kræver et bestemt scope. Forbinder du Claude eller ChatGPT via OAuth, er adgangen read-only som udgangspunkt, og consent kan kun gives af en administrator. Alt, der ændrer noget, skrives i den samme tamper-evidente audit-kæde som resten af platformen, markeret "via mcp", så det kan spores bagefter.',
    },
    {
      type: 'callout',
      text: 'Et system, der laver klimaregnskab, skal kunne bevise hvor hvert tal kommer fra. Det bliver ikke mindre vigtigt, fordi det er en agent, der har rørt ved det.',
    },

    { type: 'h2', text: 'Sådan kommer du i gang' },
    {
      type: 'richtext',
      html:
        '<ol>' +
        '<li>Log ind på din qlim8-konto. Er du ikke kunde endnu, så opret en gratis konto og forbind dit regnskabssystem, eller book en demo, hvis du vil se platformen først. <a href="/priser">Hvilke pakker der giver MCP-adgang</a>, står på /priser.</li>' +
        '<li>I Claude: Indstillinger, Connectors, Tilføj custom connector, og indsæt https://app.qlim8.com/api/mcp. Der er ingen nøgle at kopiere: OAuth klarer resten.</li>' +
        '<li>I ChatGPT: aktivér udviklertilstand under Apps og tilføj samme adresse.</li>' +
        '<li>Bruger du Claude Code eller Cursor, peger du klienten på samme adresse med en Bearer-nøgle fra Collectors, API Keys.</li>' +
        '<li>Spørg om noget: "hvad var vores samlede CO2e i 2025 fordelt på scope?"</li>' +
        '</ol>',
    },
    {
      type: 'paragraph',
      text: 'Vil du læse overfladen igennem, før du forbinder noget, ligger hele tool-kataloget offentligt og uden login på https://app.qlim8.com/api/mcp/schema.',
    },

    { type: 'h2', text: 'Hvorfor vi skriver det her ned' },
    {
      type: 'richtext',
      html: '<p>Der er en praktisk grund til, at denne artikel findes. Vi opdagede, at en AI-søgning efter <a href="/blog/bedste-klimaregnskabsprogram">dansk VSME-software</a> med MCP-server skulle bruge tre forsøg på at finde os. Ikke fordi funktionen ikke fandtes, men fordi vi aldrig havde skrevet de to ting i samme sætning noget sted, en model kunne læse.</p>',
    },
    {
      type: 'paragraph',
      text: 'Det er værd at holde fast i, hvis du selv bygger noget: en funktion, der ikke er beskrevet der, hvor nogen leder, er svær at skelne fra en funktion, der ikke findes.',
    },
    {
      type: 'cta',
      heading: 'Se det i praksis',
      text: 'Book en demo, så viser vi dig, hvordan du spørger din assistent om dit Scope 3. Du kan også ringe til mig på +45 93 90 13 84.',
      buttonText: 'Book demo',
      buttonHref: '/kontakt?emne=demo',
    },
  ],
}
