---
title: 'Sweet Hop: a 3D clay bakery contraption game'
when: Dec 2026
# After Lucky's Purple Adventure, as facts.md §7 lists it (D119).
order: 5
# D122: the page's words were last revised then, for version 3.0.
updated: '2026-12-31'
summary: 'I built this bakery contraption game for my four-year-old daughter ahead of a winter road trip: no ads, no reading, no way to lose. Version 3 is a true 3D toy, and you can play it right here.'
# The passport (D111): the question, role and status as facts.md's "Sweet Hop" block words them.
question: 'Could a dad build an offline, ad-free game for his daughter with AI tools, and ship it to her phone and the web?'
datasheet:
  - { label: Role, value: 'Designed and built it, with AI-assisted coding, 3D-model, image and music tools' }
  - { label: Status, value: 'Version 3.0 since Dec 31, 2026, for Android and the web' }
  - { label: Made for, value: 'My daughter at four, playing on her own in the backseat' }
  - { label: Levels, value: '12, from Mint Patisserie to Grand Royal Finale, built from 11 kinds of contraption and ordered so that each stretches her a little' }
  - { label: Models, value: '17 polymer-clay characters, pastries and props, made with Hunyuan3D-2 on a cloud GPU (NVIDIA L4): 8,000 or 12,000 faces and 379 to 623 KiB each' }
  - { label: Engine, value: 'Three.js r172 on WebGL2: physically based clay, soft shadows, a cutaway 3D bakery. The same files run on Android and on the web' }
  - { label: Offline, value: 'Works with no network on Android. The app asks for no permissions' }
  - { label: Physics, value: 'Fixed steps of 1/60 of a second. The newest contraptions’ settings were searched for in simulation beforehand and ship as a table' }
  - { label: Sound, value: '5 looping tunes, one per kitchen theme, and sounds made by code' }
  - { label: Checks, value: 'A script plays all 12 levels to the end, through the 8 steps of the bakery finale, and fails if one is skipped' }
tags: [Three.js, WebGL2, Kotlin, Android WebView, Hunyuan3D-2, offline simulation, Web Audio API]
# The marks (D61): AI-made models and music, real-time 3D since version 3.0 (D122), and the web.
areas: [ai, spatial, web]
# D119, D122: the game's web version, played here behind a click-to-play poster (version 3.0's
# first screen, captured by the session from the repository's own files on Dec 31, 2026).
embed:
  src: https://jimmyraouf.github.io/sweet-hop/?embed=1
  title: Sweet Hop
  button: Play 3D demo in browser
  poster: ../../assets/images/sweet-hop-v3-first-screen.jpg
  alt: 'The game’s first screen: a clay piglet in a red dress waits at the counter of a cutaway 3D bakery, with a little girl chef behind it, a purple cash register, a frosted donut on a plate and a Bake! button.'
  note: 'The game loads only when you press play: about 9 MB from GitHub Pages, then about 0.9 MB of music for each new kitchen theme. Sound starts at your first tap. Taps and clicks only, no keyboard controls.'
live:
  href: https://jimmyraouf.github.io/sweet-hop/
  label: Open fullscreen
  note: 'Opens the game on its own page on GitHub Pages, at the size of your window.'
  start:
    - 'Pick a level and a pastry, then tap Bake!'
    - 'Tap the contraption that is waiting: a belt, a hoist, a pair of bellows, a magnet. A golden ring shows you which.'
    - 'Stuck? Tap the light bulb for an arrow, and tap it again for a ride on the Magic Cloud.'
code:
  href: https://github.com/JimmyRaoUF/sweet-hop
  label: GitHub source (MIT)
  note: 'The code is open source under the MIT License: the 3D engine, the Android app in Kotlin and the test script. The 17 clay models have terms of their own, from Tencent’s Hunyuan3D-2.'
links:
  - { label: 'The clay models’ terms (NOTICE, on GitHub)', href: 'https://github.com/JimmyRaoUF/sweet-hop/blob/main/NOTICE' }
  - { label: 'Lucky’s Purple Adventure, another small game I built', href: '/builds/lucky-purple-adventure/' }
facts: ['7']
# D122 (Jimmy, Dec 31, 2026; facts.md §7 "Sweet Hop"): version 3.0 and the family playtest that led
# to it, in his words, over the page of Dec 19 (D119). Family content he sent for the site (D96).
# TODO(jimmy): "96dp+" tap targets, "handcrafted", Google Play Families compliance and "user
# study" stay off the page until he confirms them (facts.md lists why).
---

## Why I built it

If you have ever handed a phone to a preschooler in the backseat, you know the two things that end the peace within five minutes.

The first is the ads. Free kids' games are packed with pop-ups, store banners and paywalls that yank a four-year-old right out of the game. The second is the dead end. Even a good contraption game, like Pango Bakery, which inspired this one, has a tricky step where she gets stuck, while I'm on the highway and can't reach back to help.

So I asked: with AI tools for code, pictures and music, could a dad build her one? It had to run offline, with no ads and no pop-ups. And it had to hold her favorite things: lavender-frosted donuts, pink piglets and friendly animal customers.

## The review that sent me back to the kitchen

Version 1 had five levels, drawn with flat pictures of clay. Then my wife and my daughter tried it side by side with Pango Bakery. Their feedback was candid and immediate: next to toys with real depth and real shadows, mine felt like the simplified version.

So I rebuilt the whole game as a true 3D toy. That is version 3.

## What version 3 is made of

- **One 3D engine, no network.** Everything now runs on Three.js and WebGL2: soft shadows, clay that catches the light, and a cutaway bakery for the finale. On Android, a small server inside the app hands the game its own files and refuses everything else.
- **Seventeen clay models.** A pipeline on a cloud GPU turned pictures into textured 3D models with Hunyuan3D-2, then slimmed each one down for a phone. One of them is a little girl chef who waves from behind the counter.
- **Physics rehearsed for small fingers.** How hard should a pair of bellows blow when a four-year-old might tap once, or mash the button five times a second? I didn't want to guess, and I didn't want the phone to work it out while she plays. So I simulated three ways a four-year-old might tap, let a search find settings that survive all of them, and shipped the answers as a small table.
- **A test that can't skip a step.** A script plays every level from the first conveyor to the last crumb, and fails if any step of the finale is missing. Then a second AI model, allowed to read the code but not to touch it, went looking for trouble. It found drawing calls that older Android versions don't have and graphics memory that was never given back. Both are fixed.

<div class="table-wrap">
<table>
<caption>What the rehearsal found</caption>
<thead><tr><th scope="col">Contraption</th><th scope="col">What could go wrong</th><th scope="col">In simulation</th></tr></thead>
<tbody>
<tr><th scope="row">Bellows and windmill</th><td>Too much air, and the pastry hits the ceiling</td><td>100% reach the balcony, for each of 3 ways of tapping. A valve lets the extra air out</td></tr>
<tr><th scope="row">Magnet and jelly trampoline</th><td>She lets go too early, or too late</td><td>100% caught, whenever the tap falls within 800 milliseconds</td></tr>
<tr><th scope="row">Musical pegboards</th><td>A pastry jams between two pegs</td><td>99.5% to 100% come out the other side</td></tr>
</tbody>
</table>
</div>

These are simulated taps, not a study with children.

## Designed for a four-year-old

- **No reading needed.** Orders and menus are little pictures, and the contraptions talk in chunky shapes, arrows and color.
- **It shows her where to tap.** After 1.2 seconds of waiting, a golden ring pulses around the next thing to tap.
- **Easy on small fingers.** Where shapes overlap, the tap goes to the contraption that is waiting for her.
- **No way to fail.** No pits, no timers, no game over. A hoist or a ramp in the wrong position just holds the pastry in a cup until she taps.
- **Help in two steps.** The first tap on the light bulb, or eight seconds of waiting, brings a golden arrow. The second tap sends a smiling Magic Cloud to carry the pastry across.
- **Nothing to leak.** No ads, no analytics, no login and no links out, and the Android app asks for no permissions at all.

## What building with AI agents taught me

I build this game with AI coding agents. Four habits keep them from breaking what already works:

1. **Keep looks out of the physics.** The simulation runs without a screen, which is why a script can play the whole game in seconds.
2. **Let missing pieces fail softly.** Until a model has loaded, a simple clay shape stands in for it, so the game never waits for a model.
3. **Plan risky changes in their own pass.** In version 1, reading the agent's plan before any code changed kept a new renderer from touching the level physics.
4. **One set of files, two homes.** The phone and the browser run the same game, so a fix for one is a fix for both.
