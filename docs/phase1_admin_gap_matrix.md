# Phase 1 Admin Gap Matrix

This matrix captures the metadata schema rollout status for the current admin-facing item fields.

| Field | DB/model status | Public API status | Admin create/edit status | Admin table visibility status | Admin upload status | Seed importer status | Validation rule | Logging points | Phase 2 implementation note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `youtube_channel_name` | Added to `tp_travel_items` model and migration | Added to public item response/types | Added to create/edit draft and payload flow | Visible in admin manage table metadata row | Supported in bulk upload via `youtube_channel_name` or `YouTube_Channel_Name` normalization | Not supported by strict seed importer yet | Trim, blank to `null` | create/update success, bulk-upload row failures | Add richer public display when channel attribution becomes a card-level requirement |
| `youtube_publish_date` | Added as nullable `Date` | Added to public item response/types | Added to create/edit as date input | Visible in admin manage table metadata row | Supported in bulk upload via ISO `YYYY-MM-DD` | Not supported by strict seed importer yet | ISO date only, blank to `null`, invalid format rejected | validation warnings, create/update timing, bulk-upload invalid date warnings | Candidate source field for later `season` derivation, still intentionally excluded now |
| `catchtable_url` | Added as nullable `String(512)` | Added to public item response/types | Added to create/edit | Visible in admin manage table metadata row | Supported in bulk upload | Not supported by strict seed importer yet | Must be absolute `http://` or `https://` URL, blank to `null` | field-level validation warning, row failure logging | Later public UI can render as restaurant booking CTA |
| `google_map_pin_url` | Added as nullable `String(512)` | Added to public item response/types | Added to create/edit | Visible in admin manage table metadata row | Supported in bulk upload | Not supported by strict seed importer yet | Must be absolute `http://` or `https://` URL, blank to `null` | field-level validation warning, row failure logging | Later public UI can render as direct map action |
| `naver_map_pin_url` | Added as nullable `String(512)` | Added to public item response/types | Added to create/edit | Visible in admin manage table metadata row | Supported in bulk upload | Not supported by strict seed importer yet | Must be absolute `http://` or `https://` URL, blank to `null` | field-level validation warning, row failure logging | Later public UI can be locale-aware for Korea-specific mapping |
| `local_shop_name` | Added as nullable `String(255)` | Added to public item response/types | Added to create/edit | Visible in admin manage table metadata row | Supported in bulk upload via `local_shop_name` or `LocalShopName` normalization | Not supported by strict seed importer yet | Trim, blank to `null`, allow Unicode | create/update success, bulk-upload row failures | Later public UI can choose display precedence by locale |
| `youtube_title` | Added as nullable `String(255)` | Added to public item response/types | Added to create/edit draft and payload flow | Visible in admin manage table metadata row | Supported in bulk upload via `youtube_title` or `YouTube_Title` normalization | Not supported by strict seed importer yet | Trim, blank to `null` | create/update success, bulk-upload row failures | Editor-managed short text metadata, separate from the item name |
| `script` | Added as nullable `Text` | Added to public item response/types | Added to create/edit as multiline textarea | Visible as truncated preview in admin manage metadata row | Supported in bulk upload via `script` or `Script` normalization | Not supported by strict seed importer yet | Trim outer whitespace, blank to `null`, preserve multiline content | create/update success, bulk-upload row failures | Long transcript-style field intended for admin entry and later downstream use |

## Seed importer decision

- Phase 1 intentionally does not extend the strict seed importer format.
- The current importer still validates the legacy exact-column schema.
- Recommended Phase 2 approach:
  - keep legacy required columns intact
  - introduce importer-compatible optional metadata columns
  - version the importer expectations explicitly instead of silently broadening the current contract

## Logging requirements attached to this rollout

- Structured logs are enabled through backend logging configuration.
- Request correlation IDs are attached at middleware level.
- Migration, admin create/update, bulk upload, row-level failures, and importer schema mismatches all emit contextual logs.
- Sensitive values such as tokens and passwords remain excluded from logs.
