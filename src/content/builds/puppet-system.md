---
title: Unity puppet storytelling system
when: 2018–21
order: 10
summary: Move a 3D-printed puppet, and its double on screen moves with it. A camera finds where it is, a motion sensor how it turns, and Unity animates it live. Built for the NSF project To Enact, To Tell, To Write.
datasheet:
  - { label: Puppets, value: '3D-printed puppets animated in Unity in real time' }
  - { label: Position, value: 'YOLO detector trained on 148 labeled images' }
  - { label: Rotation, value: 'BBC micro:bit and Aimxy IMUs over Bluetooth' }
  - { label: Bridge, value: 'Python into Unity over UDP and shared memory' }
  - { label: Evaluation, value: 'Perception study with 23 MTurk workers' }
  - { label: Deployment, value: 'Supported on site with elementary-school teachers' }
tags: [Unity, computer vision, IMU, 3D printing]
areas: [sensing, spatial, hardware, study]
video: { id: OX2zRUeDojg, title: Unity puppet storytelling system }
# TODO(jimmy): confirm whose hands hold the puppets in this photo (D31, D53).
images:
  - src: ../../assets/images/puppet-system-beach-scene.jpg
    alt: 'Left: two hands hold 3D-printed puppets, a yellow block and a green figure, in front of a monitor showing a cartoon beach. Right: the same beach scene in Unity, titled “Act out your scene: beach”, with a wooden chest and a small cartoon character on the sand.'
themes: [embodied-learning]
# D111: the question asks what the NSF project's title says it is (facts.md §5.4: "To Enact, To
# Tell, To Write: A Bridge to Expressive Writing through Digital Enactment"); the paper is §6 [6],
# HCII 2021, whose video is this page's (§6 "Videos (D85)").
question: How can digital enactment be a bridge to expressive writing?
papers: [hcii-2021-puppet-system]
# TODO(jimmy): passport (D111): my role and status.
# facts.md has nothing to quote for them, so the passport leaves them out.
facts: ['7', '5.4']
# The "Development clips" after the video are listed from src/data/clips.ts (facts.md §7, D85).
# TODO(jimmy): "Hardest bug & fix" (D29), if you want one.
---
