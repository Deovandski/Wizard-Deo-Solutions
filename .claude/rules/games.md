---
paths:
  - "src/assets/games/**"
  - "src/components/reusable/Bug*.astro"
  - "src/components/reusable/bug*/**"
  - "src/pages/bug*.astro"
  - "tools/godot*"
---
# Minigames and Godot games

| You want to… | Do this |
|---|---|
| Change a minigame | Bugs vs. Wizard: `src/pages/bugs-vs-wizard.astro` (the links on its last screen) and `src/components/reusable/BugsVsWizard.astro` (every word), with `game.ts` (waves, strengths, controls) and `sprites.ts` (the drawings) in `bugs-vs-wizard/` next to it. Bug storm: `src/pages/bug-storm.astro` and `src/components/reusable/BugStorm.astro`. The two cards visitors pick from are `games` in `src/pages/index.astro`, with pictures in `src/assets/games/`. `/fix-the-slop/`, the old minigame's address, sends people there. |
| Add a Godot game | Put the project in its own folder (`game/project.godot`). CI's **Godot** job then installs Godot with `node tools/godot.ts`, which installs a download only when its SHA-512 matches the line for it in `tools/godot.sha512`, and checks that the project imports; without a Godot project the job downloads nothing. That file is the one place the Godot version is written: to change it run `node tools/godot.ts --pin <version>`, compare the new lines with the release page on GitHub, and commit them. **Never download Godot in a workflow any other way** (the job fails on a direct download link). To ship a web export with the site, add `node tools/godot.ts --templates web` and the export to the Website workflow before `npm run build`. Sinoi-the-fisherman (`tools/get_godot.py`) and Deo-Scripts (`Python/Get-GodotVerified`) have the same tool in Python: a fix in one goes to the others. |
