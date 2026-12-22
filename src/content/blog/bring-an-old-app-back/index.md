---
title: "When Nothing Can Run Your Old App: Bringing a 2014 Project Back"
subtitle: "Keep the original, port it as it was, and only then make it better."
description: "How three apps from 2013 to 2016 came back in the browser with AI doing the porting, and the order of work that keeps an old program honest."
date: 2026-12-22
topics: [ai, vibe-coding]
---

Somewhere in your company there is a program that everybody relied on ten years ago. The source code is in a zip file. The tools that built it are gone, the phone or the computer it ran on is in a drawer, and the person who understood it has moved on. Now somebody needs it again.

This article shows how to bring an old program back with an AI doing most of the typing, in an order that lets you prove the new one behaves like the old one. The examples are three of my own projects from 2013 to 2016.

## What came back

- **[Superb Hawk](https://deovandski.github.io/Superb-Hawk/)** was a class project from 2014, a Windows Phone game written in C# with XNA. I led the student team that made it. It now runs in a browser.
- **[Gassy Donkey](https://deovandski.github.io/gassy-donkey/)** was an unfinished Unity game from 2016. Its old menu was moved to a new engine, and the game was finished from my notes.
- **[Vocaloid Radio](https://deovandski.github.io/Vocaloid-Radio-Legacy/)** was a set of apps from 2013 and 2014 for Windows Phone, Android and the Windows 7 desktop. The stores and the phones are gone. Web versions of three of them play the station's live stream again.

## The usual choices

**Option A: Keep the old machine alive.** An old computer or a virtual machine can work for years. It gets no security updates, and every year fewer people know how to use it.

**Option B: Rewrite it from memory.** You get modern code and an argument about every detail, because nobody remembers exactly what the old one did.

**Option C: Port first, improve later.** You move the program to current tools without changing how it behaves. The improvements come afterwards, in a separate version. An AI is well suited to the first part, because the old source code is an exact description of what to build.

## The order of work

### Step 1: Put the original away safely

Copy the old source into its own folder and make a rule that nobody edits it:

```markdown
- `legacy/` is the 2014 version as it was handed in. Never change it.
- `v1/` is a port. Same numbers, same order of steps, bugs included.
- `v2/` is where improvements go.
```

Before you publish anything old, look for what shouldn't be public. In my projects that meant signing keys, store account numbers, other people's names, artwork by others, and the location stored inside a photo. The music in Superb Hawk was licensed for the game but not for sharing, so the new version has different songs.

### Step 2: Port it as it was, mistakes included

This is the hard rule, because the AI will want to fix things, and so will you. The 2014 hawk game has a red bird that was added twice by mistake, so it flies twice as fast. In the port, it still does. The [page for the port](https://deovandski.github.io/Superb-Hawk/v1/) lists the oddities that were kept on purpose and the few things that had to change.

If you correct things along the way, you can no longer tell a fix from a porting mistake.

Work through it one file or class at a time, and tell the AI what the rule is:

```text
Port legacy/Managers/HUDManager.cs to v1/hud_manager.gd.
Keep every number and the order of every step. If something looks
like a bug, keep it and add a comment that says so. If the new
engine can't do something the same way, stop and tell me.
```

### Step 3: Watch the clock

Old programs often depend on the speed of the machine. Superb Hawk moved everything once every 60 milliseconds, about 16 times a second. A modern screen refreshes 60 or 144 times a second, and a careless port would run at the wrong speed.

The answer is to save up the elapsed time and move the game only when 60 milliseconds have passed. This small test for the Godot engine shows the idea:

```gdscript
extends SceneTree

const TICK := 0.06  # the 2014 game moved once every 60 milliseconds

var accumulator := 0.0
var speed := 0
var height := 0


func update(delta: float) -> void:
	accumulator += minf(delta, 0.25)
	while accumulator >= TICK:
		accumulator -= TICK
		tick()


func tick() -> void:
	speed += 1
	height += speed


func fall(frames_per_second: int) -> int:
	accumulator = 0.0
	speed = 0
	height = 0
	for frame in frames_per_second * 5:
		update(1.0 / frames_per_second)
	return height


func _init() -> void:
	for rate in [30, 60, 144]:
		print("%d frames per second: fell %d" % [rate, fall(rate)])
	quit()
```

The result is the same on a slow and on a fast screen:

```text
30 frames per second: fell 3486
60 frames per second: fell 3486
144 frames per second: fell 3486
```

The same problem hides in business software, in reports that assume a time zone, or in totals that depend on how the old system rounded.

### Step 4: Test the rules, not the looks

Write down what must always be true and let the computer play. The test for Superb Hawk runs 20,000 steps with random input, about 20 minutes of play. It checks that the hawk stays on the screen, that all three landscapes appear, and that the difficulty climbs all the way to level 9.

For a business program, collect real inputs with their old results. Printed reports and exported files from the old days are ideal. Run them through the port and compare.

### Step 5: Now improve it

With a faithful port in place, you know what "before" means. The second version of Superb Hawk follows the design document from 2014, including the parts that never shipped. Both versions can be played side by side, so any difference is a choice that somebody made.

## Who did what

Claude ported the code, class by class, and wrote the tests and the web pages. The original games, the designs and the decision about what must stay the same came from people. Each project has a disclosure page that spells this out.

## Further enhancements

- **Look for documents before you start.** A design document, a poster or a few screenshots answer questions that the code can't.
- **Write down what you left out.** The next person will wonder where the music went.
- **Keep the old data formats.** If people still have files from the old program, reading them may be worth more than any new feature.

## Final Thoughts

These were hobby and school projects, and paying someone to bring them back by hand would have been hard to justify. AI has changed that sum. The part it doesn't do for you is deciding what the old program was for, and which of its habits people depended on.

If your business still runs on something that nothing can run, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you work out whether to port it, replace it or let it go.
