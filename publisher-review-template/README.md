# Private Publishing Review Repository

This repository is the private approval queue for articles generated from Apple Notes. Keep it private: its pull requests contain pre-publication drafts.

## Setup

1. Create a private repository with a `main` branch and README, for example:

   ```sh
   gh repo create THESangha/aws-cert-publishing-studio --private --add-readme
   ```

2. The VS Code task in `aws-cert-showcase` opens a one-time setup PR that installs the workflows and sync script from this template. Review and merge that setup PR.
3. In the private repository, add Actions secret `PUBLIC_REPO_TOKEN`. Use a fine-grained token restricted to `THESangha/aws-cert-showcase` with **Contents: Read and write** permission. Never put the token in this repository's files.
4. Run **Create Apple Notes review PR** again. Before processing notes, the local tool verifies this repository is private and checks that the secret name is present without reading its value.

## Approval and publishing

- Draft PRs contain the generated article, LinkedIn copy, and its future schedule. Only merge after reviewing the content.
- Only merging an article PR triggers sync of approved files into `content/articles/` in the public website repository; direct pushes and unmerged PRs do not. It does not publish early: articles remain `draft = true` until their scheduled date.
- The public site's daily workflow then deploys the article and posts to LinkedIn. Substack remains manual.
- Existing public articles are not overwritten. If a target slug already exists with a different publishing ID, the sync fails for human resolution.
- Corrections after an article has synced should be made in the public website repository; the private review workflow will not overwrite a synced article.
