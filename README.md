# Nutrition

**Explore a nutrient, find foods you enjoy, then see what changes in your week.**

Product and implementation plan · December 2026 · M7 review edition

The first release is a mobile-first, offline-capable web app for learning and planning. It ships its own searchable reference and calculation data. No account, API key, remote nutrition lookup or backend is required. Personal entries stay on the device. The long-term goal is comprehensive coverage with traceable evidence. Show actual coverage and gaps from day one.

[Experience](#experience) · [Reference](#reference) · [Evidence](#evidence) · [Calculations](#calculations) · [Architecture](#architecture) · [Milestones](#milestones) · [Acceptance tests](#acceptance-tests)


### Run Nourish locally

Nourish is the working name. Use Node 24 and run `npm ci`, then `npm run dev`. For offline testing run `npm run build` and `npx vite preview`. Load once on localhost or HTTPS and allow the service worker to activate. Use the same origin to revisit saved entries. To make a portable copy after building, run `node tools/portable.mjs` and open `Nourish.html` in a browser. File storage varies by browser, so export a backup before moving or replacing the file.

- Run `npm test` for catalog, calculation, backup and storage tests. Run `npx playwright install chromium` once, then `npm run e2e` after building. Set CHROME to use an existing Chromium executable.
- Run the source audit with `python tools/audit.py PATH_TO_USDA_ZIP` using the [USDA SR Legacy April 2018 CSV archive](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip). Regenerate both catalogs with `python tools/import.py PATH_TO_USDA_ZIP`. Omitting the path downloads the pinned archive for import. Source files stay outside the app.
- Checks cover calculation, editorial, storage and browser flows across desktop and emulated phone layouts. The standalone build is also checked with networking disabled. Real-device checks and independent clinical review remain open.

### M7 release review

See [release notes, source audit and recovery drill](RELEASE.md). Open **My data → Release notes and offline access** for the coverage report. The review build includes a typed deletion confirmation and a recovery path for invalid records. Keep a private export before replacing data. CI compares the pinned archive with the food catalog and tests the standalone file offline.

### M6 supplement tracking

- Open **Explore → Supplements** for five NIH-linked introductions and personal labels. Select **New product** for a single nutrient or multivitamin. Use quantities per label serving, record the form and leave ambiguous amounts blank. Label editing creates a revision. Previous logs retain the original product.
- Add a planned dose for one or more consecutive days. Use **Eaten** to log what you took on each date. These are independent reports. Select a dose in **My week** to edit or remove it. The food chart and the food completion checkbox concern meals. The supplement panel shows daily and weekly known sums. It never spreads a large dose across a week for upper-limit checks.
- Calculations use 25 supported label components and Decimal arithmetic. Only entered ingredients count. Unrecorded products, medications, omitted ingredients and unsupported forms can leave estimates incomplete. Food contributions include recorded fortified foods where the catalog has nutrient values. The app cannot identify fortification separately.
- The US adult daily upper-limit checks cover [magnesium](https://ods.od.nih.gov/factsheets/Magnesium-Consumer/) from supplements (medication sources are missing), [vitamin D](https://ods.od.nih.gov/factsheets/VitaminD-Consumer/) and [iron](https://ods.od.nih.gov/factsheets/Iron-Consumer/) from combined sources. See also [multivitamins](https://ods.od.nih.gov/factsheets/MVMS-Consumer/) and [B12](https://ods.od.nih.gov/factsheets/VitaminB12-Consumer/). Checked 21 December 2026. These indicators are educational. Interaction examples are selective. Independent review remains open.
- Products and doses use optional version 3 backup fields. Restore with the updated build. Tests cover partial amounts, serving arithmetic, daily thresholds, product overlap, revisions, invalid imports, mobile and desktop flows.

### M5 reference pages and recipes

- **Open a reference.** Each topic, food and dish has a full page. Try `#/nutrient/vitc`, `#/food/171688` or `#/dish/810001`. Hash routes work on static hosts and in the portable build. Back returns to the prior page. Private IDs are local to a saved collection.
- **Explore → Dishes.** Browse 20 example recipes. Select a dish, inspect its ingredients and follow links to their portion records. Use **Make my own version** or **New recipe**. Measure the finished batch and set its serving count. Doubling the batch scales ingredients, servings and yield together.
- **Check estimates.** The recipes in [dishes.json](src/dishes.json) are original examples with estimated yields. Ingredient weights come from catalog measures or personal labels. Weigh your own result for better gram estimates. Missing nutrient values in any ingredient leave that measure unknown. Only raw spinach with a selected method uses supported USDA greens factors. Other losses, oil left in the pan and moisture changes are unmodeled. Independent nutrition review is pending.
- **Save and restore.** Recipe revisions use the existing label storage adapter. The planner keeps old IDs for earlier meals. Version 3 backups can include recipes. Import validates their links and totals. Use the updated app to restore backups containing recipes.
- **Verify.** Implementation starts at b3220fc. Run the commands above. The recipe unit tests cover batch totals, retention, revisions and imports. Browser tests cover page history, reloads, recipe changes and weekly logging. Successful GitHub Actions runs provide a portable Nourish artifact.


### M4 weekly planner

- **Plan and log.** Select My week, choose a date and add a portion to Planned or Eaten. Other allows a named occasion. Log eaten confirms the actual amount of a planned item, even when it differs from the plan. Edit eaten updates that record. Skipping preserves the original plan. Deleting a plan detaches its consumed entry without deleting the food log.
- **Repeat and copy.** Repeat on a planned portion creates one entry per selected future date for up to 12 calendar weeks including the current week. A series has at most one entry per date. Edit or delete one or the remaining occurrences. Moving one entry detaches it from future repeats. Copy a meal, day or Monday-through-Sunday week to a date. Exact matches by date, occasion, food revision, quantity and unit are reused. Copies have no repeat or consumption links.
- **Compare.** The chart pairs planned and eaten quantities for each of the 39 measures. Select a day to see its contributors, ranked by known amount. The peak is the largest recorded subtotal in the selected report. Incomplete logging can change the peak. A dash means no known amount and an asterisk indicates a partial total. A confirmed empty day counts as zero. Each report tracks completion separately. Editing a portion reopens the affected day in that report. No medical thresholds or supplement alerts are active.
- **Change a meal.** Swap previews the difference for one portion before applying changes. History lists saved weeks. Undo and redo retain up to 20 changes in memory for this session. Reloading retains saved entries and clears the undo stack.
- **Backup.** Version 3 reads version 1 and 2 entries as planned meals and keeps the existing catalog IDs. Prior logs are never inferred from plans. Backups include both reports, skipped IDs, personal labels, repeated occurrences and completion flags. Export via My data before changing devices or file locations.

### M3 food explorer

- **Find and compare.** Open Foods, filter by group or search English, Roman Urdu and selected Urdu names. Use the scale button on two cards. Compare your own quantities or equal weights and open either portion in the planner. The catalog contains 194 USDA foods and ingredients across ten categories. Commercial roti, bread and dairy records are estimates for local foods. Actual recipes, fortification and sizes vary.
- **Personal labels.** Choose New food, give one serving a name and edible gram weight, then enter printed amounts per serving or per 100 g. Record brand, label date and source. Leave unreported nutrients blank. Select My foods to edit or archive saved items. Each edit creates a separate revision for new entries. My data backups contain personal labels, including historical revisions. These stay in browser storage and are never transmitted.
- **Incomplete data.** Of 7,566 possible cells across 39 measures, 7,313 have a source value. The other 253 are omitted across 41 foods. A dash represents an unavailable amount. An asterisk marks the known subtotal when some contributors lack data. The report lists the missing foods and withholds a nutrient average when any complete day lacks that nutrient. Measured or reported zero stays distinct.
- **Source and calculation.** [The initial records](src/foods.json) preserve the original 12 definitions. [The new catalog](src/catalog.json) adds 182. Each row in [the selection file](tools/catalog.txt) gives the FDC ID, group, name, aliases and source portion IDs with readable unit labels and optional kernel counts. The importer verifies the archive checksum, maps nutrient IDs and keeps source denominators. Divide the source weight by its count before scaling by quantity. For pumpkin and sunflower kernels a tablespoon is estimated as 1/16 cup. For chia, the separate spoon conversion uses [Harvard Nutrition Source](https://nutritionsource.hsph.harvard.edu/food-features/chia-seeds/). Source records without a defensible single-piece conversion keep a supported weight or household unit instead.
- **Persistence.** Version 2 accepts and migrates version 1 backups and stored plans in memory before the next successful save. Original IDs and portions stay unchanged. The adapter key remains stable. Export a backup before changing browser, site origin or file path. A new download may open in a separate storage area.

### M2 atlas handoff

The atlas has 50 guides, 39 tracked measures and 11 reference-only topics. Search by alternate name, health topic or food. Open Coverage to inspect the data behind each guide. The source list ranks positive contributions by typical portions. A food log cannot establish exposure outside the recorded items.

1. **Review content.** In [articles.ts](src/articles.ts) maintain the summary, foods, low intake, excess and handling sections. Source labels describe the topic of the link. They are not quotations. Follow each link to check whether the named source supports the wording. Add a section override when a more specific reference is needed. All content is currently a draft. The global review record is intentionally empty. No qualified reviewer has approved the text. Automated validation checks structure, allowed source hosts and selected numerical fixtures. It cannot assess clinical validity.
2. **Check intake references.** [Health Canada](https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables.html) publishes the US/Canada DRI tables. Save the three pages named by the reference links as vitamins, elements and macronutrients in a temporary directory. With Python 3 and beautifulsoup4 run `python tools/reference.py DIRECTORY`. Inspect the source hashes, column labels, units, age bands and footnotes in any diff before accepting changes. The 35 extracts use male then female bands 19–30, 31–50, 51–70 and 71+. They exclude pregnancy and lactation. Fat has a separate AMDR. Food and reference units can differ. The app never divides one by the other.
3. **Check cooking estimates.** Compare [retention.ts](src/retention.ts) against [USDA Release 6, page 10](https://www.ars.usda.gov/ARSUserFiles/80400525/Data/retn/retn06.pdf#page=10), codes 3001, 3004, 3005, 3006 and 3015. These are generic greens factors. The interactive comparison uses separate raw and boiled USDA records. The guide does not change planner values. Recipe calculations can use these factors for raw spinach.
4. **Release gate.** Before clinical release obtain claim-level review, record the actual reviewer and date, add independently verified form-specific safety rules and their tests, and maintain a corrections log. Keep the current backup fixture passing or introduce an explicit version migration.

## Experience

Imagine opening **Iron** from search. A short explanation shows what iron does. Tap **Find sources**, filter for affordable plant foods and compare cooked lentils with another food by a portion you actually eat. Add lentils to Tuesday lunch. The week shows exactly how much that changed the estimate. Tap the change to see the portion weight, food record, calculation and reference target. Undo with one tap.

| Destination | First screen | Deeper interaction |
| --- | --- | --- |
| Explore | Search nutrients, foods, dishes, supplements and topics together | Browse by body function, food group or cooking question. Follow links in both directions |
| My week | Seven dates, meal slots and quick add | Repeat on selected days, copy a meal or week, edit a portion, move, skip and undo |
| Insights | What changed, what needs review and what data is missing | Inspect daily bars, sources, target details and a proposed swap before applying it |
| My library | Saved foods, recipes, supplements and favorites | Create, duplicate, correct personal versions, export or restore data |

### Design for short visits and deep reading

- Start with a one-screen summary, three key facts and a practical action. Expand mechanisms, disease evidence, exceptions and citations on demand. Offer a glossary, reading progress and bookmarks.
- Use a calm palette, readable type, generous spacing, dark mode and reduced motion. Use text and icons alongside color. Aim for WCAG 2.2 AA, keyboard access, screen-reader summaries, chart tables and touch targets of at least 44 CSS pixels.
- Make discovery interactive. Compare raw and cooked portions, explore “Where did my calcium come from?” and try a reversible food swap. Reward exploration with short sourced quizzes. Avoid streak pressure, moral labels and a single health score.
- Support local names and spelling variants such as chickpea, chana and چنا. Store translated labels separately. Start with English copy and metric units, with household measures where verified. Prepare for right-to-left layouts.
- Let people browse immediately. Ask for profile information only when needed for comparisons. Include a clearly marked sample week isolated from personal data.

### Planning and logging

1. Pick a week and a day. Offer breakfast, lunch, dinner, snacks, drinks and custom occasions. On phones use a day list and sticky week strip.
2. Choose a food, preparation, amount and unit. Show the edible weight before saving. Include cooking oil, salt, sauces and drinks as optional prompts. Favorite frequently used portions.
3. Save as planned or consumed. Confirming a planned item links its actual amount to the original. Keep planned and consumed reports separate. A recurring entry materializes once per selected date. Editing asks whether to change one or future occurrences.
4. Mark each day complete, partial or unrecorded independently for each report. Never infer a fast from a blank day. Allow explicit confirmation of a zero-intake day.
5. Review a week, drill down to a day or ingredient, and preview edits. Later add multiweek trends, a combined shopping list and filters for budget, dietary preferences, allergens and local availability. Unknown allergen information must remain visible.

## Reference

### Nutrient coverage

Maintain a public coverage matrix generated from the catalog. Track article, food data, target rules, upper-limit review, citations, review date and known gaps independently.

| Group | Planned scope |
| --- | --- |
| Energy and water | Energy, total water, beverages and water from foods |
| Macronutrients | Protein and indispensable amino acids, carbohydrates, starch, sugars including added and free sugars, fiber types, total fat, saturated, trans, mono- and polyunsaturated fats, essential fatty acids, EPA and DHA |
| Vitamins and related nutrients | A, C, D, E, K, B1, B2, B3, B5, B6, B7, B9, B12 and choline |
| Minerals and electrolytes | Calcium, phosphorus, magnesium, sodium, potassium, chloride, iron, zinc, copper, iodine, selenium, manganese, molybdenum, fluoride and chromium |
| Other dietary components | Cholesterol, caffeine, alcohol, carotenoids and other bioactive compounds, clearly distinguishing essentiality and availability of official guidance |

### Required article sections

| Reader question | Editorial requirements |
| --- | --- |
| What is it? | Names, forms, units, classification, functions, body systems and a plain-language explanation |
| How much? | Life-stage table, authority, target type, upper guidance, scope, exceptions and unknowns |
| Where can I find it? | Everyday, regional, fortified and less common sources. Show realistic servings and per 100 g, preparation, accessibility, source ID and caveats for unusually concentrated foods |
| What happens after eating? | Digestion, absorption, interactions, conversion, body stores, turnover and elimination through urine, bile or other routes as applicable. Explain limits of excretion |
| What does cooking change? | Heat, light, oxygen, storage, soaking, peeling, boiling, draining, steaming, frying, reheating and use of broth where evidence exists. Separate amount retained, concentration and bioavailability |
| What if intake is low? | Causes, risk groups, early and severe effects, established deficiency diseases, overlapping symptoms and how clinicians assess status |
| What if intake is high? | Acute versus sustained exposure, food versus concentrated products, accumulation, adverse effects, toxicity, vulnerable groups and when professional help is needed |
| Which conditions are related? | Distinguish deficiency causes, adverse effects, disease associations and evidence for interventions. Explain study population and uncertainty |
| Should I consider a supplement? | Reasons people use it, evidence by indication, forms, label interpretation, duplication, interactions, contraindications and unresolved questions |

Every section needs supporting evidence or a specific gap statement. Do not infer safety from water solubility or assume a fixed percentage is excreted. Keep estimated intake separate from absorbed dose and body stores.

### Everyday portions first

Show nutrition for **one familiar unit with its estimated edible weight** by default in search, nutrient source lists, food details, comparisons, recipes and meal entry. Keep per 100 g as a secondary comparison and calculation basis. Let people enter exact grams directly.

| Food | Default display | Other choices |
| --- | --- | --- |
| Raw apple with skin | 1 medium apple (≈182 g) | Small (≈149 g), large (≈223 g), half or multiple apples |
| English walnut, shelled | 1 walnut half (≈2.03 g) | Whole kernel (2 halves), any count of halves |
| Ground cinnamon | 1 level tsp (≈2.6 g) | ¼, ½ or multiple teaspoons, tablespoon |
| Other foods | 1 egg, clove, slice, piece, cup or ladle as appropriate | Show grams for every supported measure and mL for defined volumes |

Example anchors from USDA Standard Reference are apples 09003 (release 26), English walnuts 12155 (release 18, 28.35 g per 14 halves) and ground cinnamon 02010 (release 28). Verify against the pinned catalog release before publication. These weights are estimates, not recommended serving sizes.

- Store a default portion ID per food variant. Each portion records singular and plural names, size, preparation, measure definition, source count, edible grams for that count, source reference and whether derived. Compute grams as quantity × source grams / source count. Round only for display.
- Use level measuring teaspoons and tablespoons for spices, seeds, powders and condiments. Specify the volume standard and use weights specific to the ingredient and form, such as whole versus ground. Never assume a teaspoon weighs 5 g. Offer pinches, heaped spoons or household bowls only with a documented or user-calibrated weight.
- Update grams and nutrient values together when quantity or size changes. Switching units preserves the amount. Changing fruit size preserves the count. A weighed override applies to that entry unless saved as a personal portion. Keep shells, cores and other refuse out of edible weights. If no reliable conversion exists, request grams or let the user weigh and save a measure.

### Foods, dishes and supplements

- **Single foods** have distinct records for variety, region, fortification and state, such as dry lentils versus boiled drained lentils. Include edible fraction, gram weights for sizes and household portions, per-100-g composition, provenance and data quality. Rank sources by normal serving as well as concentration. Offer common and uncommon examples for each nutrient where supported.
- **Regional coverage** starts with fruit, vegetables, grains, pulses, nuts, seeds, dairy, eggs, meat, fish, oils, seasonings and drinks. Prioritize familiar South Asian staples alongside international examples. Label geographical proxies and never silently assume local flour or milk matches foreign fortification.
- **Dishes** include named, versioned variants of chapati, dal chawal, chicken biryani, omelette and other popular meals. Show ingredients, cooking steps, final weight, number of servings and estimated nutrition. Let users fork a recipe, change oil or salt, resize the batch and save leftovers. Reject circular recipes.
- **Personal foods and dishes** accept a nutrition panel per serving or per 100 g, or a calculated recipe. Require a serving mass for mass conversion. Preserve label units, brand, date and optional source. Choose one composition method per entry. Never add panel totals to ingredient totals.
- **Supplements** have separate ingredient monographs and product labels. Record active amounts, chemical forms, elemental amounts where stated, serving size, units per serving, frequency, actual dates, reason and optional notes. Expand multivitamins into components. Show overlapping ingredients across products and fortified foods. Flag ambiguous proprietary blends. Never infer an elemental dose from compound weight alone. Do not suggest therapeutic doses or claim complete drug interaction screening.

## Evidence

### Starting sources

| Source | Use |
| --- | --- |
| [NIH ODS nutrient recommendations](https://ods.od.nih.gov/HealthInformation/nutrientrecommendations.aspx) | Locate US/Canadian Dietary Reference Intakes (DRIs) and underlying National Academies reports. Pin the table and edition per nutrient |
| [Dietary Reference Intakes, applications in dietary assessment](https://www.ncbi.nlm.nih.gov/books/NBK222891/) | Interpret individual intake and uncertainty |
| [NIH ODS fact sheets](https://ods.od.nih.gov/factsheets/list-all/) | Nutrient forms, safety, interactions and evidence by outcome. Examples include [magnesium](https://ods.od.nih.gov/factsheets/Magnesium-HealthProfessional/), [vitamin A](https://ods.od.nih.gov/factsheets/VitaminA-HealthProfessional/) and [vitamin C](https://ods.od.nih.gov/factsheets/VitaminC-HealthProfessional/) |
| [USDA FoodData Central](https://fdc.nal.usda.gov/data-documentation/) | Composition and portions. Keep dataset type, release, FDC ID and individual nutrient identifiers |
| [USDA retention factors, release 6](https://www.ars.usda.gov/ARSUserFiles/80400525/Data/retn/retn06.pdf) | Method-specific estimates where applicable. Document the age and limits of these factors |
| [FAO/INFOODS](https://www.fao.org/infoods/en/) | Locate and evaluate regional tables and food matching methods. Check redistribution rights for each dataset |

These are starting points. A link to a general site alone cannot substantiate an individual value.

### Publication workflow

1. Capture source ID, title, author or issuing body, URL or DOI, edition, publication and access dates, exact table, page or food ID, region, license and reuse conditions. Keep a checksum for imported releases. Only bundle permitted material.
2. Normalize data reproducibly. Preserve original values, units, sample descriptions, conversion rules and missing-value codes. Generate a diff against the last release. Investigate changed limits, unit shifts and outliers before publishing.
3. Attach citations to claims, numerical cells and calculation rules. Write original explanations. Prefer official standards for targets, analytical data for foods and systematic reviews or guidelines for health claims. Explain disagreements and distinguish observational associations from causal findings.
4. Track draft, verified against source, independently reviewed and retired states. Require qualified nutrition review for clinical claims and safety rules before public activation. Display actual reviewer credentials and dates only after review. Keep unreviewed content out of public recommendations.
5. Publish a versioned offline bundle, source index, known limitations, corrections log and next review date. Check for updates quarterly and reassess promptly on safety changes. Preserve historical calculations and offer an explicit recalculation preview after updates.

## Calculations

### Reference rules

Proposed first population is generally healthy adults aged 19+ using explicitly labeled US/Canadian DRIs. This gives the first implementation one consistent reference system. Regional food data and reference standards are independent. Add other authorities as separate selectable packs after review. Never mix limits silently.

- Collect the minimum age band, applicable sex category and life stage required by the chosen tables. Allow totals without a profile. Children, pregnancy, lactation, clinical diets and other unsupported cases get totals and educational information only until their rules are validated. Never fall back to a generic adult target.
- Store nutrient, form, population, authority, edition, unit, value or range, time basis, source inclusion rules, evidence ID and review status for each rule. Reject ambiguous matches.
- Use the Recommended Dietary Allowance (RDA) as a planning goal. A lower estimate does not diagnose deficiency. An Adequate Intake (AI) has different evidence. Falling below it cannot establish inadequacy. Keep Estimated Average Requirements (EARs) out of individual pass/fail scoring.
- Use Acceptable Macronutrient Distribution Ranges (AMDRs) as percentages of energy where supported. Keep chronic disease risk reduction guidance distinct from a Tolerable Upper Intake Level (UL). Label Daily Values on packaging separately. Add individualized energy estimates only with validated equations and required inputs.
- A UL concerns usual daily intake. It is neither a goal nor an acute poisoning threshold. Show above-limit days and sustained patterns separately. “No established UL” means uncertainty. Never display an unlimited safe range.
- Evaluate adequacy and upper limits independently. For example, count dietary magnesium toward intake while applying the US supplemental magnesium UL to eligible supplement and medication sources. Identify untracked medication intake as a limitation. For vitamin A, separate preformed vitamin A from carotenoids for UL evaluation. If a required form is unknown, mark that comparison incomplete.

### From portion to week

1. Resolve the dated entry to its immutable food, recipe or product revision. Convert quantities to edible grams or labeled servings. Use food-specific weights for cups, spoons and pieces. Require density for volume-to-mass conversion. Never apply refuse twice.
2. Compute **amount = edible grams × amount per 100 g / 100** or scale by labeled servings. Normalize mg, µg and g using decimal arithmetic. Require nutrient- and form-specific rules for IU, retinol activity equivalents and dietary folate equivalents. Prevent double counting totals and their components.
3. Prefer a matching analyzed cooked food. For an ingredient-based estimate, multiply each raw nutrient amount by a documented retention fraction for the food and method. Sum retained amounts and additions, accounting for discarded liquids and absorbed oil once. Divide by measured final edible batch weight and multiply by serving weight. Never apply retention again to cooked data. Flag unmatched factors and unknown yield. Do not invent precision.
4. Store each contribution with nutrient, form, origin, source and confidence. Distinguish measured zero, trace, unknown and estimated values. Show known subtotals with missing contributors. A missing nutrient must never silently become zero.
5. For each date and report type, sum contributions and run applicable upper rules even on partial days. If the known amount already exceeds a limit, preserve the warning. Otherwise missing relevant data prevents reassurance. Offer an expandable list of contributors.
6. Show seven-day known total, daily values, highest day, days above applicable guidance and completion count. For a complete week use total / 7. Otherwise show the average over explicitly complete days with its denominator, or no average when none qualify. Exclude partial days from that average. Mark nutrient gaps independently and suppress definitive adequacy judgments.
7. Show estimates with appropriate rounding only at display time. Explain that a short record cannot establish habitual intake, deficiency or toxicity. For suspected overdose direct users to immediate local professional help without waiting for a weekly report.

### Worked example

Illustrative numbers for arithmetic tests only. A raw 200 g batch contains 20 mg of a nutrient. At 80% retention, 16 mg remains. If the cooked batch weighs 120 g, it contains 13.33 mg per 100 g, up from 10 mg per 100 g raw. A 60 g serving provides 8 mg. The concentration increased while the batch lost 4 mg. Show both perspectives in the cooking comparison.

## Architecture

Proposed stack is TypeScript, React, Vite and a progressive web app (PWA). Use static hosting with an offline cache after first load. Keep business logic portable to native clients. No server, accounts, cloud synchronization or database in this release.

| Proposed location | Responsibility |
| --- | --- |
| apps/web | Accessible responsive screens, routing, service worker, platform integration |
| packages/domain | Types, unit conversions, recipe math, schedules, aggregation, reference selection and explanations. No browser dependencies |
| packages/catalog | Read-only versioned food data, articles, references, search index, validation schemas and locale files |
| packages/application | Use cases, storage interfaces, commands, undo, imports, migrations and reporting |
| packages/adapters | In-memory test implementation and browser localStorage adapter. Future SQLite or authenticated HTTP adapter |
| tools/import | Offline source transforms, licensing checks, quality reports, bundle creation and change review |
| tests | Hand-calculated fixtures, adapter contracts, integration, browser, offline and accessibility tests |

### Data boundaries

- Catalog entities include Nutrient, NutrientForm, Article, Claim, Source, ReferenceRule, FoodRevision, Portion, NutrientValue, RetentionFactor, RecipeRevision and SupplementRevision. All have stable IDs. References resolve to specific immutable revisions.
- Personal data includes profile, custom records, favorites, meal entries, schedules, day completion and settings. Entries store local calendar date, occasion, quantity, unit, state, revision, optional plan link and a compact snapshot of resolved contributions for history. Keep timestamps for edits separately from meal dates.
- Bundle catalog assets outside localStorage. Cache by release and load detail pages on demand. Validate the full replacement bundle before switching versions. Retain the previous working version on failed updates.
- Inject asynchronous repositories at startup. A minimal contract for a small personal dataset follows. The domain supplies validated types.

```ts
interface PersonalStore {
  load(): Promise<VersionedState | null>
  commit(expectedRevision: number | null, next: PersonalState): Promise<VersionedState>
  clear(expectedRevision: number): Promise<void>
}
```

- Start with one namespaced, schema-versioned JSON document. Validate before and after migration, preserve a recoverable backup before upgrades and handle unavailable storage, quota errors and corrupt imports explicitly. Never report an unsuccessful write as saved. Detect stale revisions, coordinate tab writes where supported and warn on conflicts. localStorage alone cannot guarantee cross-tab transactions.
- Offer versioned JSON export, validated restore with preview, readable CSV summaries and confirmed deletion including backups. Treat imported text as untrusted. Explain browser clearing, device sharing and lack of built-in encryption. Avoid personal analytics and third-party scripts. Keep personal data out of logs and public source control.
- Run the same contract suite against every adapter. A native app can reuse the domain and application packages with device storage. A future HTTP adapter will require a separate backend with authentication, authorization, transactions, retention policies and conflict handling.

## Milestones

M1 is implemented. M2 is available for editorial review. M3 through M6 are implemented. M7 technical checks are implemented. Independent review remains open. Implement in order. At each handoff update this table with status, commit, tests run, unresolved evidence gaps and the next task.

| ID | Deliverable | Exit check |
| --- | --- | --- |
| M1 ✓ · d029fed | Working offline path from article to weekly report | Complete the first sprint below on desktop and phone |
| M2 · preview · 5e58790 | Nutrient atlas and editorial tools | Cover the nutrient groups above, validate every citation and rule, show coverage and block unreviewed safety claims |
| M3 ✓ · 2b94736 | Food explorer and personal foods | 194 source records, 332 measures, comparison, personal labels and versioned restore. See M3 handoff above |
| M4 ✓ | Weekly planner and insights | Recurring meals, plan versus actual, daily peaks, contribution breakdown, swaps, history, undo and incomplete-day handling. See M4 handoff above |
| M5 ✓ | Recipe builder and dish collection | Target 20 documented recipes including South Asian variants. Fork, scale, change preparation and verify batch and serving calculations |
| M6 ✓ | Supplement reference and logging | Enter a multivitamin and a single product. Detect overlap, handle unknown forms and show separate food and supplemental totals |
| M7 · review | Public release review | Complete independent nutrition review, accessibility and offline checks, recovery drills, privacy review and catalog audit. Publish limitations and changelog |
| Later | Expansion | Additional country standards, life stages, languages, shopping lists, native storage, optional backend sync and barcode lookup with provenance |

The numeric catalog goals are provisional. Only count records that pass validation. Do not pad coverage with guesses.

### First sprint

1. Scaffold the workspace, strict TypeScript, formatting, unit tests and CI. Record stack decisions. Add schema validation and source fixtures before building charts.
2. Build six representative articles for protein, carbohydrate, fat, vitamin C, iron and magnesium. Source 12 foods with everyday portions and visible gram weights, including an apple, walnut halves, ground cinnamon, a raw/cooked pair, a pulse, fruit, grain, dairy and an egg. Use synthetic rules only inside tests. Keep pending clinical comparisons disabled.
3. Implement food search, article links, portion selection, add/edit/remove, a seven-day planned view, daily totals and source drill-down. Implement the memory and localStorage adapters, export and restore.
4. Demo adding a food from an article, changing a portion, verifying the new daily and weekly numbers, reloading offline, restoring an export and tracing the result back to source data.

## Acceptance tests

| Scenario | Expected outcome |
| --- | --- |
| Half a medium apple, 14 walnut halves and ¼ tsp ground cinnamon entered separately | Resolve to 91 g, 28.35 g and 0.65 g respectively. Nutrients match direct gram entry, even after switching units and reloading |
| 150 g at 8 mg per 100 g, repeated on three days | 12 mg each time and 36 mg total. With three complete days and four blank days, show 12 mg per complete day and 3/7 coverage |
| Seven complete days, one large supplement dose | Show the actual dose on its day and preserve the applicable daily flag even when the mean is low |
| 300 mg food magnesium and 100 mg supplemental magnesium | 400 mg known total and 100 mg evaluated against the supplemental limit, assuming no other eligible sources |
| Vitamin A from mixed forms without a breakdown | Keep valid total information and mark preformed exposure unresolved |
| Missing iodine in a custom meal | List the missing food and known subtotal. No false zero or definitive low-intake label |
| Worked cooking example above | 8 mg per serving. A cooked food entered directly gets no second retention adjustment |
| Two tablets per serving, one tablet taken | Count half the listed serving. Unknown active amounts remain unknown |
| Planned breakfast confirmed at a different weight | Actual report counts only the consumed weight. Plan stays available for comparison |
| Out-of-range profile, no UL or incomplete rule | Show the specific reason the comparison is unavailable |
| Recipe edited after logging, catalog updated or time zone changed | Historical amount and meal date stay stable |
| Quota failure, conflicting tabs, malformed backup or failed migration | No silent overwrite or false success. Offer recovery and export |
| Narrow phone, keyboard only, reduced motion and offline reload | Complete the core journey with readable explanations and no network dependency |

Before merging each feature, run type checks, unit and integration tests, catalog validation and relevant browser tests. Verify calculations against independent hand examples. Record any skipped checks and the reason. The release gate applies to both content and code.
