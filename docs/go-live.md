# Going live (written down, not done)

How it works today: a push to `main` runs `.github/workflows/deploy.yml` on the self-hosted runner. It runs
`docker compose up -d --build --force-recreate`, which builds the image (Dockerfile: resume, Astro build, nginx)
and replaces the container `nourgaser-com` behind nginx-proxy (nourgaser.com, Let's Encrypt).

Before going live
1. `agent/cmd-hero-fights-page` already contains `main` and `agent/terminal-game` (16 commits ahead of main, no conflicts).
2. Build there with exit 0 and `astro check` 0 errors (done on the desktop copy).
3. Final teaser: replace `public/data/cmd/teaser-standin.mp4` (or change `teaser.src` in the project and blog frontmatter). Remove the `teaser` block to hide the slot.
4. The game address stays hidden while `GAME_LINK_PUBLIC = false` in `src/data/game-link.ts`.
   To show the link later: set it to `true`, build, push. One step.

Going live (after Nour's yes)
1. Check the private preview once more.
2. Fast-forward `main` to the branch: `git checkout main && git merge --ff-only agent/cmd-hero-fights-page && git push origin main`.
3. The workflow builds and deploys by itself. Check the Actions run and open nourgaser.com.

Going back
- Find the commit before the merge: `git log --oneline main` (the last commit before `9286433`'s ancestors, i.e. the old `main` head, saved here: f938f6f if unchanged).
- `git revert -m 1 <merge>` (or `git revert <range>`), push to `main`; the workflow redeploys the old site.
- Faster, without GitHub: on the server run `docker compose up -d --build --force-recreate` from a checkout of the old commit.
- Nothing else changes: no database, no new secrets, the old content stays in git.
