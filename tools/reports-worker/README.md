# Reports worker

Turns "wrong group" reports from the apps and the website into issues labelled `wrong-group`.
A Cloudflare Worker (free plan): the GitHub token is its secret `GITHUB_TOKEN` (fine-grained,
Issues: read and write on this repository only) and never ships in the apps.

Deploy: Cloudflare → Workers & Pages → `koly-reports` → Edit code → paste `worker.js` → Deploy.
At most 10 reports an hour from one address; text is trimmed and cleaned before it reaches GitHub.

## Accepting a report

Open the issue and either add the label `approved` or answer `ok` — with the group when the
reporter was not sure, e.g. `ok 4.1`. The `reports` workflow writes the group into
`data/houses/overrides.json` (it wins over the operator's directory for that building), rebuilds
the map and closes the issue. A report that is wrong: just close it.

A whole street at once: when the reporter ticked "the whole street is in this group" the report
says `[whole street]`, and `ok` gives the group to every building of that street in that town whose group is not known (groups from the operator's directory stay). You can
also answer `ok улица` (or `ok 4.1 улица`) on any report.
