# SocialFLy

This branch is the source SocialFLy runs: a release of the open-source scheduler it is built on (AGPL-3.0, see LICENSE)
plus the output of `brand.py`, which

- replaces the name, logos, colours, page titles, texts in every language, emails and addresses,
- removes all visitor tracking (pixels, analytics, ad-click cookies, attribution, newsletter sign-up),
- adds our own features from `features.patch` (Page picker, deleting published posts from Facebook),
- removes links to and dependencies on the upstream company's own services (docs, CLI, connectors, browser extension,
  affiliate programme, reviews, tutorial video, testimonials and user counts).

It stops with an error if any of it is still visible.

To update: start from the new upstream tag, copy in `socialfly/`, remove upstream's workflows, run
`python3 socialfly/brand.py`, raise `version.txt`, push, then change `FORK_COMMIT` in `insym-io/socialfly`.
Images are built on our own server. Nothing is published.
