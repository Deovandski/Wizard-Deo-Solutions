---
title: "When You Know Your App Too Well: Watching One Person Use It"
subtitle: "What they do, what they say, and what you make of it."
description: "One person trying your app for ten minutes finds what your tests can't. What to ask, what to write down, and how to turn it into work for an AI agent."
date: 2026-12-23
topics: [testing]
---

Your app has been tested. You have pressed every button a hundred times, and your AI agent has written 200 checks that all pass. Then a friend tries it. They look at the first screen for ten seconds, press the logo, and ask whether it's broken.

You can't see your own app for the first time anymore. The agent that built it can't either.

One person and ten minutes are enough to find things that no test will report. This article shows how to run those ten minutes, and how to turn them into changes without overreacting to one opinion.

## The options

**Option A: Send a survey.** You learn what people think that they did. "Was it easy to use?" gets a yes from polite people.

**Option B: Read the statistics.** They show that people leave on step two. They don't say why.

**Option C: Sit next to one person and stay quiet.** You see the ten seconds of silence, and those don't appear in any statistic.

## Where this comes from

Three small moments from my open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman).

**A bug that looked like a detail.** A player wrote that in one minigame the colors of the two finger markers were sometimes swapped, that it was confusing at first, and that it turned out not to matter. The last part made it easy to ignore. [It was a real mistake](https://github.com/Deovandski/Sinoi-the-fisherman/issues/242): the first finger to touch became gold and the second green, while the targets were gold on the left and green on the right. Whoever started with the right hand saw it backwards.

**"Not sure if that's a me thing."** One tester enjoyed the music and the minigames, and then wrote about one of them: "I'm failing every time. Not sure if that's a me thing or the game though." It was the game. [A look at the code](https://github.com/Deovandski/Sinoi-the-fisherman/issues/255) showed that it was the first minigame that most new players met, and that it followed a different touch rule from the ones around it.

**An idea from watching.** Watching somebody play the prototype gave me two ideas that weren't about bugs: an old boot or some weeds should sometimes be on the hook, and there should be a net. [Both became a proposal](https://github.com/Deovandski/Sinoi-the-fisherman/issues/349), and both are in the game now.

## Building it

### Step 1: Pick one person who hasn't seen it

They don't have to be a typical customer for the first round. Almost anybody will find the first five problems. Avoid people who helped you build it, and people who want to make you happy.

### Step 2: Give them a goal, not a tour

```text
"Imagine that you want to book a haircut for Saturday. Please do that.
Say out loud what you're thinking. I didn't make this to test you, and I
won't be able to help, even if you ask."
```

Don't explain the app first. If you have to explain it, you have found something, and you should write it down.

### Step 3: Stay quiet, and write down two columns

| What they did | What they said |
|---|---|
| Waited 10 seconds on the first page | "Okay…" |
| Pressed the logo | "Is this the button?" |
| Typed the date by hand, went back, found the calendar | "Oh, there it is" |
| Booked it | "That was easy" |

The left column is what happened. The right column is politeness and courage. When the two disagree, believe the left one. This person will tell others that it was easy, and they needed three minutes for a haircut.

If they get stuck, count to thirty before you help. It is hard, and the thirty seconds are the most valuable part.

### Step 4: Ask three questions at the end

- "What did you expect to happen when you pressed that?"
- "Was there anything that you didn't understand and decided to ignore?"
- "What would you tell a friend that this is for?"

The second question finds the swapped colors. People work around small things, and then they forget them.

### Step 5: Hand it to the AI as observations

Give the agent the table and not your solution. Then ask for the cause first:

```text
This is what one person did with our app, and what they said.
For each row:
1. What in our app caused it? Point at the screen or the code.
2. Would other people hit it too, or is it likely only this person? Why?
3. How do other products handle this? Look at two, with links.
4. Suggest the smallest change that would have prevented it.
Quote the person's words. Don't change anything yet.
```

Question 2 protects you from redesigning everything for one person. In the case of the minigame, other players had reported the same trouble, and the cause was in the code for everybody.

Question 3 has a nice side effect. Another tester didn't know what the numbers in the circles meant. The agent [looked at how similar games do it](https://github.com/Deovandski/Sinoi-the-fisherman/issues/364) and found that the numbers were fine. What was missing were the colors and dots that show which circles belong together. If I had only heard "the numbers are confusing", I might have removed the numbers.

### Step 6: Fix it, and watch another person

Not the same one. They know the app now, like you do.

## How many people?

Start with one. If three people in a row stumble over the same thing, stop testing and fix it, because the fourth one won't tell you anything new. Then continue with somebody else.

## What this can't do

- **It doesn't tell you what most people think.** For "how many", you need numbers.
- **Being watched changes people.** They try harder than they would alone. If it's difficult with you in the room, it's worse without you.
- **Ask before you record.** Notes are enough. If you keep a video or a name, tell them what it is for.

## Final Thoughts

Your AI can test whether the button works. It can't be somebody who has never seen the button. Find one person this week, give them a goal, and hold your tongue for ten minutes. You will come home with a list. [Writing feedback an AI can act on](../write-feedback-an-ai-can-act-on/) shows how to turn it into changes.

If you would like somebody outside your company to look at your app for the first time, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can be that person, notes included.
