# Architecture rules

- Wallet eligibility is checked by catalogue package identity in checkout and again server-side before creating an intent, so larger packages cannot bypass wallet restrictions.

- Customer-facing Easypaisa and JazzCash branding share imported asset-backed logo components and URLs so checkout and payment listings cannot drift.
- Preserve the country sitemap generator and static sitemap index; do not add lastmod without authoritative page-specific content timestamps.
- Country alternates share one helper across sitemap and prerendered/client metadata, using the actual English content language and valid regional codes.
- Country articles share a reviewed published snapshot for prerendering, sitemap generation and offline fallback; successful live reads honor admin unpublishing/deletion to avoid serving removed content.
- Blog writes remain admin-only; country publication requires language-aware length validation, editorial review and localized metadata to prevent accidental low-quality publication.