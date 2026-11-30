// Videos on Jimmy's YouTube channel that the site lists as plain links (D85): the development
// clips on /builds/puppet-system/, the two videos under the home page's Kinect scene of PRIS,
// and, under the Hands as Narrators scene, that paper's own video (D89). Each id, caption and
// length is in content/facts.md (§7 "Development clips (D85)", §5.5 and §6 "Videos (D85)"), and
// tests/unit/videos.test.ts holds this file to it. The captions say only what each video shows.
// Links only: no thumbnail, no player and no script (D31). The papers' own videos are in
// src/content/publications.yaml.
import type { SceneId } from './sketch-scenes.ts';

export interface VideoLink {
  /** The YouTube video id. */
  id: string;
  /** What the video shows, in plain words. */
  caption: string;
  /** Its length as YouTube shows it (m:ss). */
  length: string;
}

export interface ClipList {
  heading: string;
  /** One line in the first person under the heading. */
  lede: string;
  /** Oldest first, in the order they were uploaded. */
  clips: VideoLink[];
}

/** By build slug (src/content/builds/<slug>.md). */
export const BUILD_CLIPS: Readonly<Record<string, ClipList>> = {
  'puppet-system': {
    heading: 'Development clips',
    lede: 'Short clips from my YouTube channel, oldest first.',
    clips: [
      {
        id: 'FoXoNwqj9wM',
        caption: 'Tracking an ELX Lab logo marker with a YOLOv3 detector',
        length: '1:09',
      },
      {
        id: '_oHP-38q3WE',
        caption: 'A BBC micro:bit sending its rotation over Bluetooth into opentrack',
        length: '0:33',
      },
      {
        id: 'EvBlIlv02aI',
        caption: 'Tracking a puppet hung on a hanger in a Kinect’s infrared image',
        length: '0:40',
      },
      {
        id: 'IsHO9hOn53g',
        caption:
          'The puppet system tracked in six degrees of freedom with six rigid bodies in OptiTrack’s Motive',
        length: '0:47',
      },
      {
        id: 'aefMSev-VF4',
        caption: 'A teddy-bear puppet with markers, tracked in OptiTrack as it is twisted',
        length: '0:30',
      },
    ],
  },
};

/** The clips a build page lists, if any. */
export function clipsFor(slug: string): ClipList | undefined {
  return Object.hasOwn(BUILD_CLIPS, slug) ? BUILD_CLIPS[slug] : undefined;
}

export interface SceneVideos {
  /** Before the links. */
  caption: string;
  videos: VideoLink[];
}

/** Videos listed under a sketch scene, after its source line. */
export const SCENE_VIDEOS: Partial<Record<SceneId, SceneVideos>> = {
  // The paper's own video, which the publication lists link too (facts.md §6 "Videos (D85)"),
  // under the scene drawn from the same paper (D89).
  reuptake: {
    caption: 'On video, a whiteboard summary of the paper:',
    videos: [{ id: 'RTCDxiQVwL8', caption: 'Hands as Narrators', length: '4:19' }],
  },
  pris: {
    caption: 'On video, an early in-person classroom prototype:',
    videos: [
      { id: 'VnpJglItobY', caption: 'Dictation and keyword extraction', length: '0:25' },
      { id: 'onOOgWkIIiA', caption: 'Kinect voice direction', length: '1:56' },
    ],
  },
};
