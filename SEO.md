# Google Search launch checklist

The proposed public origin is `https://packflow.lknzmzd.com`. It can be changed through the build environment. The private preview is for review. Only submit the final public hostname to search engines.

## Included in the build

Eight routes in English and eight corresponding German routes under `/de/`. The planner runs in the browser. The guide text, titles, descriptions, internal navigation and metadata are generated in HTML. Each page has a self-canonical URL, English and German alternate links, an English x-default, JSON-LD and social sharing tags. Each planner is a WebApplication. The supporting guides use WebPage. Plans and saved names never appear in the sitemap or metadata.

| Path | Visitor task |
|---|---|
| `/` | Compare boxes in the 3D packing planner |
| `/box-size-calculator/` | Calculate usable inside dimensions |
| `/dimensional-weight-calculator/` | Estimate dimensional and billable weight |
| `/shipping-cost-estimator/` | Estimate box and shipping costs |
| `/carton-utilization/` | Understand occupied and unused volume |
| `/csv-packing-list/` | Import an order and export a packing list |
| `/help/` | Use the planner and interpret limitations |
| `/privacy/` | Understand local storage and backups |

## After deployment

1. Confirm the production origin and the canonical URLs match. Verify HTTPS, working internal links, and a real HTTP 404 on an unknown path. Check an English and German page on a phone. Make sure a login, firewall challenge or accidental noindex does not prevent crawling.
2. Check the public [robots file](https://packflow.lknzmzd.com/robots.txt), [sitemap](https://packflow.lknzmzd.com/sitemap.xml) and [social card](https://packflow.lknzmzd.com/social.png). Substitute the final domain if it changed.
3. In [Google Search Console](https://search.google.com/search-console), use a verified property covering the hostname or verify ownership. Submit `https://packflow.lknzmzd.com/sitemap.xml` once the domain resolves publicly.
4. Inspect the live home page, German home page and box size guide with URL Inspection. Request indexing for key pages. Use [Schema Markup Validator](https://validator.schema.org/) to check markup. Search features, ranking and indexing are decided by search engines.
5. Add a useful link to the public tool from your LKNZMZD catalog and related logistics tools. Review the public privacy and business information for your chosen host and markets before launch. Revisit these pages before introducing advertising, analytics or checkout.
6. Check indexing and performance by page, query and country once data is available. Improve examples using actual packing questions. Update both language versions together, then rerun `npm run check`.

[Google multilingual page guidance](https://developers.google.com/search/docs/specialty/international/localized-versions) · [Google sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
