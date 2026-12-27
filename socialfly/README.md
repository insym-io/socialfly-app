# SocialFLy's changes to Postiz

This branch is a Postiz release plus the output of `brand.py`: name, logos, legal links and login page.
Upstream's workflows are removed here; `socialfly-image.yml` builds `ghcr.io/insym-io/postiz-app:<version.txt>`.

To update: start from the new upstream tag, copy in `socialfly/` and `.github/workflows/socialfly-image.yml`,
run `python3 socialfly/brand.py`, raise `version.txt`, push, then change the image tag in `insym-io/socialfly`.
