# Client sites split out of this repository

Jack O'Beers and the Marpet Fabrications preview now have their own private repositories:

- Jack O'Beers: https://github.com/rhyshume1997-alt/jack-obeers-site
- Marpet Fabrications preview: https://github.com/rhyshume1997-alt/marpet-fabrications-preview

Those sites are not on `main`. The live copies still sit on the Rhyshume branches that Vercel currently builds:

- `jack-obeers-next` on `claude/jack-obeers-extras`, Vercel project `jack-obeers`, root directory `jack-obeers-next`
- `marpet-prototype/site` on `claude/beautiful-hawking-dh0pog`, Vercel project `marpet-fabrications-preview`, root directory `marpet-prototype/site`

Do not merge this pull request, and do not delete those branches, until each Vercel project has been reconnected to its new repository and the root directory has been set to `.`.

rhyshume.co.uk stays on the `rhyshume` Vercel project, built from the root of this repository.
