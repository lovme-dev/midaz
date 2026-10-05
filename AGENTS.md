# Architecture rules

- Customer-facing Easypaisa branding shares one imported asset-backed logo component so checkout and payment listings cannot drift.
- Preserve the country sitemap generator and static sitemap index; do not add lastmod without authoritative page-specific content timestamps.
- Country alternates share one helper across sitemap and prerendered/client metadata, using the actual English content language and valid regional codes.
- Country articles use one reviewed published snapshot for client rendering, prerendering and sitemap generation; drafts stay out of public routes to prevent incomplete content being indexed.
- Blog writes remain admin-only; country publication requires language-aware length validation, editorial review and localized metadata to prevent accidental low-quality publication.