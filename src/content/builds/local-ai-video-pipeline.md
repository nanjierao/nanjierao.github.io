---
title: Self-healing local AI video pipeline and native macOS power tool
when: Dec 2026
# First, as facts.md §7 lists it.
order: 0
summary: A whiteboard-video pipeline that runs fully offline on an Apple Silicon iMac, where a speech checker keeps a clone of my voice honest. Beside it, a macOS blackout tool that runs no daemon.
datasheet:
  - { label: Hardware, value: '16 GB Apple Silicon iMac (Metal MPS), fully offline, with $0 in cloud API cost' }
  - { label: Voice, value: 'An 18-second zero-shot clone of my own voice (VoiceStudio / OmniVoice)' }
  - { label: Check, value: 'Faster-Whisper forced alignment across 26 segments; it caught 7 slurred CLI acronyms, patched by keeping the code spelling on screen and changing only the speech input' }
  - { label: Result, value: '26 of 26 zero-diff transcripts and about 30 ms audio-video sync, reusing the cached audio of the other 19 segments (73%)' }
  - { label: macOS tool, value: 'A blackout tool that runs no daemon (ioreg / IOHIDSystem, caffeinate, pmset, osascript)' }
tags: [local AI, speech, Apple Silicon, macOS]
areas: [ai]
video: { id: 3cQPw02PDNg, title: 'How to Darken an M4 iMac Screen at Night at Zero Cost (macOS Shortcuts)' }
hardestBug: 'Polling the old Intel IODisplayWrangler for the display’s power state failed silently on the M4, so I switched to IOHIDSystem’s HIDIdleTime, in nanoseconds. An 8 GB+ local speech model pushed unified-memory swap past 11 GB; quitting an idle background VM gave back 6 GB. And the voice clone slurred 7 CLI acronyms: the forced-alignment check found them, and I changed only the speech input, not the code shown on screen.'
links:
  - { label: 'The blog post (Dec 8, 2026)', href: '/blog/2026-12-08-imac-blackout/' }
notes: ['2026-12-08-imac-blackout']
# facts.md §7 (Jimmy, Dec 9, 2026; a page since Dec 18, 2026, D118): the row and its
# "Hardest bug & fix", in the words the site uses.
# TODO(jimmy): passport (D111): question for local-ai-video-pipeline, my role and status.
# facts.md has nothing to quote for them, so the passport leaves them out.
facts: ['7']
---
