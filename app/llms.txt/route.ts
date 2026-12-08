// /llms.txt: the index an AI agent reads first.
//
// English prose over Danish page links, deliberately. The pages themselves stay
// Danish (CLAUDE.md), but this file is never rendered to a visitor, and the
// query that prompted this work ("Danish software for VS (formerly VSME) reports
// with an MCP server") is the kind that gets asked in English. The entity names a model
// matches against belong here in the language of the question.
//
// Kept in step with the site by construction: the page list comes from
// markdownPaths(), so a new marketing node appears here without an edit.

import { markdownPaths } from "@/lib/markdown";
import { ALL_MARKETING_NODES, MARKETING_HUBS } from "@/content/marketing";
import { fetchPublishedArticles } from "@/lib/cms";
import { articles as bundledArticles } from "@/content/articles";
import { BASE_URL } from "@/lib/schema";
import { DEMO_HREF, CONTACT_HREF, PHONE_DISPLAY } from "@/content/cta";
import { fetchPublicPackages } from "@/lib/packages";
import { freeStartHref, isSelfServe, type PublicPackage, type PublicPackages } from "@/lib/packageView";

export const revalidate = 300;

const MCP_ENDPOINT = "https://app.qlim8.com/api/mcp";

const dkk = (minor: number) => `DKK ${(minor / 100).toLocaleString("en-GB")}`;

/** One package's price in English, from the API; null when it is not shown. */
function priceText(pkg: PublicPackage): string | null {
  if (pkg.free) return "free, no end date";
  if (!pkg.price) return null;
  const monthly = `${dkk(pkg.price.monthlyMinor)}/month`;
  return pkg.price.visibility === "from"
    ? `from ${monthly}, billed yearly, ex. VAT`
    : `${monthly}, billed yearly (${dkk(pkg.price.yearlyMinor)}), ex. VAT`;
}

/**
 * How qlim8 is bought, from the app's packages API: sales-led while the
 * catalog sells nothing by itself (or the API cannot be reached), self-serve
 * once it does. Prices are never written here, only read.
 */
function buyingSection(packages: PublicPackages | null): string {
  const contact = [
    `- [Book a demo](${BASE_URL}${DEMO_HREF})`,
    `- [Contact form](${BASE_URL}${CONTACT_HREF})`,
    `- Phone: ${PHONE_DISPLAY}`,
  ];
  if (!isSelfServe(packages)) {
    return `## Buying qlim8

qlim8 is sold after a demo. There is no self-service signup, free account or
free trial, and package prices are not published: the price depends on the
package and the company's needs, and is quoted after a demo or a call. After the demo,
qlim8 creates the customer's account and helps connect the accounting system.

${contact.join("\n")}
- [Packages](${BASE_URL}/priser.md)`;
  }
  const lines = [...packages!.packages]
    .sort((a, b) => a.displayRank - b.displayRank)
    .map((p) => {
      const how = p.cta.kind === "signup" ? "sign up yourself" : p.cta.kind === "buy" ? "buy it yourself" : "after a conversation";
      const price = priceText(p) ?? "price on request";
      return `- ${p.name}${p.accountType === "advisor" ? " (advisor package)" : ""}: ${price}; ${how}`;
    });
  const freeStart = freeStartHref(packages);
  return `## Buying qlim8

A company can start on its own: sign up with a work email, confirm it with a
code, and look the company up by CVR number (other EU countries: VAT number).
The account starts live on the free package, which has no end date. Paid
self-serve packages are bought by card in the app, billed yearly; the larger
packages are sold after a conversation and invoiced yearly. Auditors and
consultants have free packages of their own, and a client can still invite
them. Prices are per month, billed yearly, excluding VAT.

${lines.join("\n")}

${freeStart ? `- [Get started for free](${freeStart})\n` : ""}${contact.join("\n")}
- [Packages and prices](${BASE_URL}/priser.md)`;
}

export async function GET() {
  const [published, packages] = await Promise.all([fetchPublishedArticles("da"), fetchPublicPackages()]);
  const bySlug = new Map<string, { slug: string; title: string; publishedAt: string }>();
  for (const a of bundledArticles) bySlug.set(a.slug, a);
  for (const a of published) bySlug.set(a.slug, a);
  const posts = Array.from(bySlug.values()).sort(
    (x, y) => new Date(y.publishedAt).getTime() - new Date(x.publishedAt).getTime(),
  );

  const nodeLine = (collection: string) =>
    ALL_MARKETING_NODES.filter((n) => n.collection === collection && n.status !== "coming-soon")
      .map((n) => `- [${n.title}](${BASE_URL}/${n.collection}/${n.slug}.md): ${n.blurb}`)
      .join("\n");

  const body = `# qlim8

> qlim8 is a Danish ESG platform for carbon accounting and sustainability
> reporting under VS (the voluntary standard, formerly VSME), built for small and
> medium-sized enterprises. It calculates Scope 1,
> 2 and 3 greenhouse gas emissions directly from Danish accounting systems
> (Dinero, e-conomic, Billy) and metered electricity from Eloverblik/Energinet,
> and produces VS Basic, or VS Basic and Comprehensive, reports in EFRAG's
> own Excel template. It exposes that data to AI agents through a built-in Model Context
> Protocol (MCP) server. The website is in Danish; this file and the API surface
> are in English.

Every page on this site has a markdown twin: append \`.md\` to any URL, or send
\`Accept: text/markdown\`, to get the source instead of HTML.

${buyingSection(packages)}

## MCP server (AI agents)

qlim8 runs a remote MCP server, so Claude, ChatGPT, Claude Code, Cursor and any
other MCP-compatible client can query a company's carbon ledger directly.

- Endpoint: ${MCP_ENDPOINT} (streamable HTTP, stateless)
- Surface: 31 tools, 3 resources, 3 prompts
- Auth: OAuth 2.1 with Dynamic Client Registration and PKCE (no API key to copy),
  or a Bearer API key (\`qk_live_*\` / \`qk_sandbox_*\`) shared with the REST API
- Access: read-only by default; every write is recorded in a tamper-evident
  audit chain
- [Tool catalog (JSON, unauthenticated)](${MCP_ENDPOINT}/schema)
- [Discovery document](${BASE_URL}/.well-known/mcp.json)
- [Quickstart, Danish](${BASE_URL}/docs/mcp-quickstart)
- [Tool reference, Danish](${BASE_URL}/docs/mcp-tools)
- [Quickstart, English](https://developers.qlim8.com/mcp-quickstart.md)
- [Tool reference, English](https://developers.qlim8.com/mcp-tools-reference.md)

Representative tools: \`get_emissions_summary\`, \`get_emissions_by_scope3_category\`,
\`get_emission_lineage\`, \`generate_report\`, \`get_report_status\`,
\`get_report_attestations\`, \`list_suppliers\`, \`get_value_chain_coverage\`,
\`list_targets\`, \`create_target\`, \`get_target_progress\`, \`list_actions\`, \`create_webhook\`.

## VS reporting (formerly VSME)

VS is the EU's voluntary standard for sustainability reporting (Annex I to
Commission Delegated Regulation (EU) 2026/1560, in force 24 September 2026). It
replaces the VSME recommendation. qlim8 produces VS Basic, or VS Basic and
Comprehensive, and an AI agent can start the report with \`generate_report\`.
New VSME reports can no longer be made; existing ones can still be listed and
downloaded.

- [VS reporting (formerly VSME)](${BASE_URL}/produkt/vsme-rapport.md): VS Basic and Comprehensive in one place, and the data each module asks for
- [VS reporting via an AI agent](${BASE_URL}/integrationer/vsme-rapport-med-ai-agent.md)

## Developer surfaces

- [REST API and MCP overview](${BASE_URL}/api.md)
- [REST API reference](${BASE_URL}/docs/api-reference)
- [Developer portal](https://developers.qlim8.com)
- [OpenAPI 3.1 spec](https://api.qlim8.com/api/v1/openapi.json)
- [Developer llms.txt](https://developers.qlim8.com/llms.txt)
- [Developer llms-full.txt](https://developers.qlim8.com/llms-full.txt)

## Core pages

- [Home](${BASE_URL}/index.md)
- [Packages](${BASE_URL}/priser.md)
- [Methodology](${BASE_URL}/metodologi)
- [About](${BASE_URL}/om-os)
${MARKETING_HUBS.map((h) => `- [${h.title}](${BASE_URL}${h.route}.md): ${h.seoDescription}`).join("\n")}

## Product

${nodeLine("produkt")}

## Integrations

${nodeLine("integrationer")}

## By industry

${nodeLine("kundetyper")}

## Blog

Append \`.md\` to any post URL for the markdown source.

- [Blog index](${BASE_URL}/blog.md)
${posts.map((a) => `- [${a.title}](${BASE_URL}/blog/${a.slug}.md) (${a.publishedAt})`).join("\n")}

## Full index

${markdownPaths().length} pages have markdown twins. Sitemap: ${BASE_URL}/sitemap.xml
`;

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=300, stale-while-revalidate=86400",
    },
  });
}
