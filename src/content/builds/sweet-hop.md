---
title: 'Sweet Hop: a 3D clay bakery contraption game'
when: Dec 2026
# After Lucky's Purple Adventure, as facts.md §7 lists it (D119).
order: 5
summary: 'I built this bakery contraption game for my four-year-old daughter before a long family road trip: no ads, no reading, no way to lose, and a Help button for when I’m driving and can’t reach back.'
# The passport (D111): the question, role and status as facts.md's "Sweet Hop" block words them.
question: 'Could a dad build an offline, ad-free game for his daughter with AI tools, and ship it to her phone and the web?'
datasheet:
  - { label: Role, value: 'Designed and built it, with AI-assisted coding, image and music tools' }
  - { label: Status, value: 'On a Pixel phone and on the web; next, watching her play' }
  - { label: Made for, value: 'My daughter at four, playing on her own: nothing to read, no ads, no timers, no way to fail, and no network needed' }
  - { label: Kitchens, value: '5 themed kitchens of contraptions, from Mint Patisserie to Royal Bakery, each with its own 60-second looping tune' }
  - { label: Help, value: 'Two stages: the first tap (or 10 seconds idle) points a bouncing hand at the next contraption; the second calls a Magic Cloud to lift the pastry past it' }
  - { label: Look, value: '15 pre-rendered 3D polymer-clay sprites and parallax backdrops, generated with shared style anchors, on a Canvas at 60 fps' }
  - { label: Asset pipeline, value: 'Batch-compressed from 75 MB+ to 3.25 MB (512 px PNGs, 720p JPEGs), every sprite checked for its transparency; music at 128 kbps' }
  - { label: Built with, value: 'Kotlin and Jetpack Compose Canvas, tested on a Pixel phone; a 1:1 port to HTML5 Canvas and the Web Audio API for the web' }
tags: [Kotlin, Jetpack Compose Canvas, HTML5 Canvas, Web Audio API, AI-assisted asset pipeline]
# The marks (D61): an AI-assisted asset pipeline, and a web version.
areas: [ai, web]
# D119: the game's web version, played here behind a click-to-play poster (the game's first
# screen, captured by the session from the repository's own files on Dec 19, 2026).
embed:
  src: https://jimmyraouf.github.io/sweet-hop/?embed=1
  title: Sweet Hop
  poster: ../../assets/images/sweet-hop-first-screen.jpg
  alt: 'The game’s first screen: a clay piglet in a red dress orders a purple-frosted donut beside a purple cash register, above a row of four pastries and a Bake! button.'
  note: 'Pressing play loads 4.45 MB from GitHub Pages, then about 0.9 MB of music for each other kitchen. Sound starts at your first tap in the game. It takes taps and clicks only, with no keyboard controls.'
live:
  href: https://jimmyraouf.github.io/sweet-hop/
  label: Play fullscreen
  note: 'Opens the game on its own page on GitHub Pages, at the size of your window.'
  # The web version's own how-to line (facts.md §7, "Sweet Hop").
  start:
    - 'Pick a pastry and tap Bake!'
    - 'Tap the contraptions (ovens, buttons, belts, springs, elevators, cranes, seesaws) to guide it along.'
    - 'Stuck? Tap the light bulb for a hint, and tap it again for a cloud rescue.'
code:
  href: https://github.com/JimmyRaoUF/sweet-hop
  label: View on GitHub
  note: 'Open source under the MIT License: the Android app in Kotlin, and the web version in its docs folder.'
links:
  - { label: 'Lucky’s Purple Adventure, another small game I built', href: '/builds/lucky-purple-adventure/' }
facts: ['7']
# D119 (Jimmy, Dec 19, 2026, with his case study; facts.md §7 "Sweet Hop"). Family content he
# sent for the site (D96). TODO(jimmy): "96dp+" tap targets, "handcrafted" sprites, Google Play
# Families compliance and "user study" stay off the page until he confirms them (facts.md lists
# why). "Open source" went up the same day, once his MIT License was in the repository.
---

## Why I built it

I built Sweet Hop for my four-year-old daughter right before a long family road trip. If you have ever handed a phone to a preschooler in the backseat, you know the two things that end the peace within five minutes.

Free kids' games are packed with pop-up ads, store banners and paywalls that yank a four-year-old right out of the game. And even a good contraption game, like Pango Bakery, which inspired this one, has a tricky step where she gets stuck, while I'm on the highway and can't reach back to help.

So I asked a builder's question: with AI tools for code, pictures and music, could a dad make a bakery contraption game that runs fully offline, with no ads and no pop-ups, stocked with her favorite things (lavender-frosted donuts, pink piglets, friendly animal customers), and ship it to her phone and the web?

## How it came together

1. **A physics prototype on Android.** I built the core loop in Kotlin and Jetpack Compose Canvas with Google AI Studio's Android builder, in three acts. At the storefront an animal customer orders, and she picks a kitchen and a dough and taps Bake! In the factory the pastry rides through rooms of contraptions: ovens, frosting presses, topping carousels, reversible conveyors, arcade buttons with airlock gates, waffle trampolines, spring plungers, cookie seesaws, elevators, Ferris wheels, claw cranes and glass vacuum tubes. At the end it drops from a ceiling pipe onto a plate, and a tap on the gold coins or the cash register rings it up.
2. **The clay look.** Flat vector art gave way to pre-rendered 3D polymer-clay sprites drawn on the Compose Canvas. I generated the pastries, the animal customers, the oven, the cash register and the backdrops with shared material and studio-lighting anchors, so they look like one set. A small batch script (macOS `sips`) keeps the full-size originals and shrinks what the game loads from over 75 MB to 3.25 MB, checking that every sprite kept its transparency. Before each change, AI Studio's Plan Mode showed me the plan: a camera 1.38 times closer, pastries 1.45 times larger, walnut planks on brass brackets instead of flat cabinet blocks, and bolted brass rings on the glass vacuum pipes.
3. **Music and crunch.** The first playtest on a real Pixel phone showed what was missing: warmth, and sounds that answer every action. Each kitchen got its own generated 60-second looping tune, from a French patisserie to a royal carnival, which pauses and resumes with the app and follows the mute button. Every contraption got a synthesized sound, and each delivery now ends in three crunchy bites, flying crumbs, a giggle and floating hearts.
4. **Backseat hardening.** I installed it on the Pixel over WebUSB and turned on Android's App Pinning, so excited tapping in landscape never swipes out to the home screen. A top bar gives her what she needs on her own: Home, Refresh and Help.
5. **A web version for you.** A Compose app can't run inside a static website without a paid cloud emulator, so I ported the game 1:1 to HTML5 Canvas, with no dependencies: every kitchen with its exact coordinates and camera math, the sprites, the music, Web Audio sounds and the Help button. GitHub Pages serves it, with an embed mode that hides its own header and footer so it fits the box at the top of this page.

## Designing for a four-year-old

- **Nothing to read.** Orders, pickers and contraptions talk in chunky clay shapes, color and motion.
- **Forgiving fingers.** Tap targets are big, every tap bounces and makes a sound, and even a tap on empty space earns a few sparkles.
- **No timers, no failing, no backseat tears.** A pastry that falls off a ledge floats back to a safe spot on a cloud, with a giggle.
- **Help in two steps.** The first tap on the light bulb, or ten seconds of waiting, puts a golden ring and a bouncing hand on the next contraption. The second tap sends a smiling Magic Cloud to lift the pastry past it.
- **Faces stay clean.** The clay pastries already have eyes and rosy cheeks, so frosting is a see-through glaze on the rim and sprinkles sit in an arc on top, never over a face.
- **Motion that fits the sprite.** Instead of drawing needles or drawers over a still picture, the oven's window glows, its chimney puffs steam and it wiggles; the cash register bounces, rings its bell and curls out a receipt.
- **Nothing to leak.** No ads, no analytics, no login, and the Android app asks for no network access at all.

## Guardrails for building with AI agents

The pictures and music load once into a sprite atlas and a music manager, so no frame decodes anything. The storefront and the factory draw from them through a camera, and every tap travels back through that camera to the game engine, where the physics and the synthesized sounds live. I built it with AI coding agents, and four rules kept them from breaking what already worked:

1. **Keep looks out of the physics.** The closer camera and the bigger sprites live only in the rendering layer, with an exact inverse mapping from a tap on the screen to the game world, so no kitchen's jump arcs or hitboxes needed retuning.
2. **Let missing assets fail softly.** Sprites load from a folder with fallbacks (`runCatching`) instead of compile-time references, so the build stays green when an asset is missing or unfinished.
3. **Plan risky changes in their own pass.** Reading the agent's plan before any code changed kept the renderer overhaul from touching the level physics.
4. **One asset pack, two platforms.** Plain PNG and JPEG pictures and MP3 music let the same files power the Android app and the web version.

## Next up: watching her play

Building it was half the job. Next I'm watching her play on her own, with no coaching: which contraptions she gets at a glance and where she hesitates or taps the wrong spot; whether any target is too small or too quick for her fingers, like the claw crane or the Ferris wheel; whether she spots the glowing Help and rescues herself with the Magic Cloud; and which moments make her laugh and play again. Each snag becomes a small fix in the public repository.

If she loves the machines, a warm air blower, a candy magnet crane and a brass zipline are next, maybe with a little clay baker as host.
