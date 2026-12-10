# Reports worker

Turns "wrong group" reports from the apps and the website into issues labelled `wrong-group`.
A Cloudflare Worker (free plan): the GitHub token is its secret `GITHUB_TOKEN` (fine-grained,
Issues: read and write on this repository only) and never ships in the apps.

Deploy: Cloudflare → Workers & Pages → `koly-reports` → Edit code → paste `worker.js` → Deploy.
At most 10 reports an hour from one address; text is trimmed and cleaned before it reaches GitHub.
