AURVED academic reference catalogue
Snapshot checked on 2026-12-02

India
- india-intake-reconciliation.csv preserves all 1,199 supplied lines and their
  entry numbers. 1,146 rows have a source match (982 UGC, 149 Ministry INI and
  15 additional primary sources). 26 rows still need identity review. The
  other 27 have explicit alias, predecessor, duplicate, campus, exclusion or
  review dispositions. A possible registry ID is a research lead.
- india-ugc-universities.csv contains 1,305 UGC directory records: 57 central,
  523 state, 164 deemed and 561 private. The stock UGC spelling is retained in
  canonical_name. Two identical Rajasthan display names are distinguished by
  their cities. The status field is the wording used in the UGC directory.
- india-institutions-of-national-importance.csv contains the Ministry's 165
  numbered entries, with page references. Some entries are other types of
  institutions. intake_bucket identifies entries to exclude from HEI import.
  Some entries overlap UGC universities. Do not add the two totals together.
- india-additional-official-matches.csv contains matches supported by legislation,
  government directories or institutional primary sources beyond those files.
  Confirm the current regulator listing where the note calls for further review.

School boards and curricula
- school-boards-and-curricula.csv contains 94 reference rows, including 22
  international entries. See evidence for the distinction between a board or
  government source, a COBSE membership lead and a case awaiting review.
- school-board-import-drafts.csv contains 79 rows ready for draft import.
  COBSE membership is evidence of membership. Statutory authority, the
  qualification offered, and the applicable year require separate evidence.

Worldwide
- worldwide-higher-education-candidates.csv.gz contains 31,392 active
  education-type records from Research Organization Registry v2.16. The file
  includes higher-education leads such as universities and colleges as well as
  education-related organisations. ROR provides identity and alias data. The
  recognition column marks every row for national verification.
- worldwide-coverage.csv counts ROR candidates across 223 country/territory
  codes. Count by distinct ROR ID when deduplicating institutions across codes.
- worldwide-verification-sources.csv links national authorities and recognition
  resources. The ROR release is CC0. Its country/location data is from GeoNames
  under CC BY 4.0. See the Zenodo release for source and licensing details.

Using the catalogue
In the test workspace, open Academics → Academic rules and tracks → Academic
authority references → Import. Choose CSV and upload india-ugc-universities.csv
or school-board-import-drafts.csv. Check entries before saving. Each import is
limited to 1,500 rows and creates drafts for the selected institution. Keep the
reconciliation file as evidence and review material.

Regulator listing, degree-awarding powers, campus approval, programme approval
and an activated grading ruleset are different facts. The current catalogue
stores reference data. Programme and delivery-mode checks must use current
regulator notices. Board grading packs require their own year-specific sources
and calculation fixtures.
