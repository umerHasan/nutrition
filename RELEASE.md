# Nourish M7 · Review edition

21 December 2026 · Based on M6 ac43c47 · Source check e65a991

## What changed

- My data can export unreadable storage and restore a validated backup after the user confirms they saved the original. The adapter rejects a changed record and verifies revisions before deletion.
- Backup previews count recipes, foods, supplement labels and doses. Type DELETE to remove the local record. Browser caches, other sites and downloaded files are outside this action.
- Keyboard users can skip navigation, move focus to article sections and use reduced motion. The release page links every food with an incomplete nutrient record.
- The browser suite opens the packaged HTML directly from disk with networking disabled. GitHub also checks the USDA archive digest before comparing the catalog.

## Evidence and limitations

The [source audit](https://github.com/umerHasan/nutrition/actions/runs/50770055905) checked 194 records, 7,313 reported nutrient amounts and 332 measures. The source is the April 2018 [USDA SR Legacy archive](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip). The pinned checksum is in tools/audit.py. The audit also checks explicit exceptions such as the 28 g chia estimate per two tablespoons. It does not establish whether a local variety, recipe yield or household utensil matches a catalog measure.

41 foods have at least one missing measure. The app displays unknowns and partial sums. Reference articles cite sources by section. Ingredient estimates and the three supported supplement checks are educational. Forms, medication sources and interactions can be incomplete. Independent nutrition review is outstanding.

## Recovery drill

1. Export a backup in My data before changing browsers, moving a file or upgrading. Keep a private copy. Exports are unencrypted and can include health notes.
2. Open the new version. Choose the JSON file, inspect counts and replace only the intended records. Restore replaces all personal data. The picker accepts files up to 10 MB.
3. Verify a previously logged meal, recipe and product. Check the correct date and planned or eaten report.
4. For unreadable storage, download the original record before restoring. Keep it separate from normal backups. If another tab changed the plan, reload and check its latest state first.
5. To test offline use, open the standalone file without networking or wait for the hosted copy to report readiness. Follow a nutrient to a food, add it to the week and reload. Some browsers restrict storage for file URLs.

## Release decision

Hold public release until independent nutrition review, real-device storage checks and assistive technology testing are complete. Automated Chromium phone layouts simulate a narrow viewport. They do not establish accessibility conformance or iOS compatibility. External source links still require a connection. Hosted assets are requested from the origin. No analytics or account service is bundled. Other scripts sharing an origin could read localStorage, so use a dedicated origin when hosting.

Next editorial review target is 21 March 2027. Record corrections here with the affected source and calculation before publishing a revision.
