# Core

Templates, `sanitize` and types come from [cvset](https://github.com/PavithV/cvset)
at commit `05790ca`, which is a fork of
[resumake.io](https://github.com/saadq/resumake.io) by Saad Quadri (MIT, see
`LICENSE-MIT` in this folder). Changes for the app are made only here, never in cvset.

## Changes

- Every PDF is A4, and labels and hyphenation follow the language of the resume
  (`templates/language.ts`).
- Templates 3, 5 and 9 are new and share only their numbers with those of cvset, whose
  licenses do not fit, see `PLAN.md`. They are written for the app, on `singleColumn.ts`.
- Template 1 has its own macro for headings. The block of definitions it came with had no
  license that could be found, and most of it was not used.
- `unused.ts` names what an imported file contains, but no template prints.
- `sanitize` cleans the text before it escapes it and reports characters that the
  template cannot print. `fields.ts` describes every field, so that `parse.ts`,
  `clean.ts` and `sanitize.ts` treat the same ones. A template gets links ready to print.
- `parse.ts` checks files before the app uses them. `normalizeResume` runs only there and
  not again in `sanitize`, where it filled in fields the user had cleared.
- `check.ts` tells the editor what is blank, too long or cannot be printed.
- `section-order.ts` can also add a section that a file left out. Unknown sections never
  get there, `parse.ts` drops them.
- `templates/characters.json` lists the characters in the fonts. After a font was
  changed: `npm run characters`.
- LaTeX classes in `public/templates/` say in their header what was changed.
- Template 6 uses newer versions of its fonts: in the old Montserrat letters such as Ć
  and Ş were missing, in the old Crimson Text SemiBold the opening quote „ was invisible.

## JSON Resume themes

The designs of templates 10, 11 and 12 and most of `singleColumn.ts` are LaTeX adaptations of
the themes [Pro](https://www.npmjs.com/package/jsonresume-theme-pro),
[Harvard Classic](https://www.npmjs.com/package/jsonresume-theme-harvard-classic) and
[Jake Technical](https://www.npmjs.com/package/jsonresume-theme-jake-technical) from
[jsonresume.org](https://github.com/jsonresume/jsonresume.org) (MIT, see
`LICENSE-JSON-RESUME` in this folder).
