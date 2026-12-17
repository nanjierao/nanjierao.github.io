// Drawings for the sketch scenes (D68, D73): SVG path data on an 800 × 450 canvas. Each scene
// is a list of regions, drawn in story order (setting, person, device); inside a region the
// lines are drawn first and the pale fills fade in after them. Nothing in a drawing is text.
// The words that go with each region are in sketch-scenes.ts.
//
// The dorm, dining-hall, puppet and street drawings come from Jimmy's sketch prototype
// (Nov 24, 2026); the desk scene, the teacher scenes, the Hands as Narrators scene (D89), the
// LociVision garage shelf (D94) and the parts that the hands-on steps change were drawn for the
// site in the same style.
import type { SceneId } from './sketch-scenes.ts';

export interface Shape {
  d: string;
  /** Line weight; left out for a color fill. */
  stroke?: 'ink' | 'thin';
  /** A pale fill under the lines. */
  fill?: 'screen' | 'warm' | 'rose';
  /** Names a piece that a hands-on step changes (the puppet, a data channel, the map cell). */
  part?: string;
}

export interface Region {
  /** Time to draw the region at normal speed, in milliseconds. */
  ms: number;
  shapes: Shape[];
}

export interface Drawing {
  regions: Region[];
  /** Named points on the canvas: where data leaves for the panel, and the pivots of parts. */
  anchors: Record<string, [x: number, y: number]>;
}

export const CANVAS = { width: 800, height: 450 } as const;

export const DRAWINGS: Record<SceneId, Drawing> = {
  tracker: {
    regions: [
      // A desk with a computer and a webcam.
      {
        ms: 2600,
        shapes: [
          { d: 'M30 382 C 200 378, 600 386, 770 380', stroke: 'ink' },
          { d: 'M298 286 L618 282 M320 286 L320 382 M598 283 L600 380', stroke: 'ink' },
          { d: 'M392 153 L536 150 L537 259 L393 261 Z', fill: 'screen' },
          { d: 'M390 151 L538 148 L539 261 L391 263 Z', stroke: 'ink' },
          {
            d: 'M455 263 L452 277 M477 262 L480 277 M430 283 C 436 276, 498 275, 504 282',
            stroke: 'ink',
          },
          { d: 'M417 126 L442 125 L443 141 L418 142 Z M430 142 L430 150', stroke: 'ink' },
          { d: 'M417 130 L407 126 L408 142 L418 138', stroke: 'thin' },
          { d: 'M312 285 L324 271 L382 269 L374 284 Z M319 278 L378 276', stroke: 'thin' },
          {
            d: 'M118 60 C 139 59, 157 77, 156 99 C 156 119, 138 137, 117 136 C 97 136, 80 118, 80 98 C 80 77, 97 60, 118 60 Z',
            stroke: 'ink',
          },
          { d: 'M118 98 L102 89 M118 98 L141 85', stroke: 'ink' },
          { d: 'M118 66 L118 75 M150 98 L141 98 M118 130 L118 121 M86 98 L95 98', stroke: 'thin' },
        ],
      },
      // A learner reads on the web.
      {
        ms: 2600,
        shapes: [
          {
            d: 'M266 317 L192 319 M192 319 L187 233 M258 318 L260 381 M197 319 L193 382',
            stroke: 'ink',
          },
          {
            d: 'M228 166 C 242 166, 252 177, 252 190 C 252 204, 241 214, 227 214 C 214 214, 204 203, 204 190 C 204 176, 214 166, 228 166 Z',
            stroke: 'ink',
          },
          {
            d: 'M230 191 C 231 194, 235 194, 236 191 M241 190 C 242 193, 246 193, 247 190',
            stroke: 'thin',
          },
          { d: 'M226 214 C 223 250, 221 290, 224 316', stroke: 'ink' },
          { d: 'M224 316 C 250 318, 270 317, 282 320 L280 380 L298 382', stroke: 'ink' },
          { d: 'M225 232 C 238 245, 250 256, 257 262 L320 272', stroke: 'ink' },
        ],
      },
      // A browser extension logs clicks, scrolls and searches, and reads gaze from the webcam.
      // In the lens: the page, then the pointer (a click), the up-and-down arrow (scrolling),
      // and last the webcam's sight line with the ring around the line being read (gaze).
      {
        ms: 3000,
        shapes: [
          { d: 'M603 103 L712 101 L713 171 L604 173 Z', fill: 'screen' },
          { d: 'M543 165 C 555 161, 567 155, 577 147', stroke: 'thin' },
          {
            d: 'M664 40 C 712 40, 750 78, 750 126 C 750 174, 711 212, 664 212 C 616 212, 578 173, 578 126 C 578 78, 617 40, 664 40 Z',
            stroke: 'ink',
          },
          { d: 'M600 80 L712 78 L714 172 L602 174 Z M601 102 L713 100', stroke: 'thin' },
          {
            d: 'M614 84 C 617 84, 619 86, 619 88 C 619 91, 617 93, 614 93 C 611 93, 609 91, 609 88 C 609 86, 611 84, 614 84 Z M617 92 L623 97 M631 91 L692 89',
            stroke: 'thin',
          },
          {
            d: 'M616 115 L666 114 M618 131 L650 130 M616 147 L668 146 M616 161 L648 160',
            stroke: 'thin',
          },
          { d: 'M676 109 L704 108 L705 133 L677 134 Z', stroke: 'thin' },
          { d: 'M687 138 L688 160 L701 153 Z M694 157 L698 166', stroke: 'ink' },
          {
            d: 'M731 102 L732 150 M725 110 L731 101 L737 110 M726 142 L732 151 L738 142',
            stroke: 'ink',
          },
          { d: 'M402 135 C 356 147, 304 168, 258 187', stroke: 'thin' },
          {
            d: 'M634 123 C 649 122, 661 126, 660 131 C 660 136, 648 140, 633 139 C 619 139, 608 135, 608 131 C 608 126, 620 123, 634 123 Z',
            stroke: 'ink',
          },
        ],
      },
      // Once a minute, a pop-up asks the learner about that minute.
      {
        ms: 1800,
        shapes: [
          { d: 'M431 181 L501 179 L502 229 L432 231 Z', fill: 'warm' },
          { d: 'M430 180 L502 178 L503 230 L431 232 Z', stroke: 'ink' },
          { d: 'M439 192 L488 191', stroke: 'thin' },
          {
            d: 'M439 204 L462 204 L462 220 L439 220 Z M471 204 L494 203 L494 219 L471 220 Z',
            stroke: 'thin',
          },
        ],
      },
    ],
    anchors: { lens: [664, 126] },
  },
  dorm: {
    regions: [
      // A dorm room in the evening.
      {
        ms: 2600,
        shapes: [
          { d: 'M30 382 C 200 378, 600 386, 770 380', stroke: 'ink' },
          { d: 'M80 70 L250 66 L252 200 L82 204 Z', stroke: 'ink' },
          { d: 'M166 68 L167 202 M81 136 L251 133', stroke: 'thin' },
          {
            d: 'M70 60 C 90 120, 60 170, 78 214 M262 58 C 245 120, 270 170, 258 212',
            stroke: 'ink',
          },
          { d: 'M40 300 L300 296 L302 352 L42 356 Z', stroke: 'ink' },
          { d: 'M52 282 C 60 268, 110 266, 118 280 C 120 296, 60 298, 52 282 Z', stroke: 'ink' },
          { d: 'M140 297 C 180 320, 240 318, 300 300', stroke: 'thin' },
          { d: 'M48 356 L48 382 M296 352 L296 380', stroke: 'ink' },
          { d: 'M420 280 L760 276 M440 280 L440 382 M740 277 L742 380', stroke: 'ink' },
          { d: 'M511 118 L513 86 L524 86 L523 118 Z', fill: 'rose' },
          { d: 'M470 120 L700 118', stroke: 'ink' },
          {
            d: 'M490 118 L492 80 L506 80 L505 118 M511 118 L513 86 L524 86 L523 118 M530 118 L540 84 L552 88 L542 119',
            stroke: 'thin',
          },
          {
            d: 'M650 118 L655 96 L685 96 L690 118 M670 96 C 660 72, 644 66, 638 60 M670 96 C 680 72, 698 68, 706 62 M670 96 C 670 78, 672 66, 674 56',
            stroke: 'thin',
          },
        ],
      },
      // A student sits down at the desk.
      {
        ms: 2600,
        shapes: [
          {
            d: 'M600 318 L680 318 M680 318 L684 232 M606 318 L604 382 M676 318 L680 382',
            stroke: 'ink',
          },
          {
            d: 'M640 166 C 655 166, 664 178, 664 190 C 664 204, 652 214, 640 214 C 626 214, 616 203, 616 190 C 616 176, 626 166, 640 166 Z',
            stroke: 'ink',
          },
          { d: 'M618 184 C 624 162, 652 158, 664 182', stroke: 'thin' },
          { d: 'M642 214 C 646 250, 648 290, 646 316', stroke: 'ink' },
          { d: 'M646 316 C 620 318, 600 318, 588 320 L590 380 L572 382', stroke: 'ink' },
          { d: 'M643 232 C 630 245, 618 256, 612 262 L566 272', stroke: 'ink' },
        ],
      },
      // Their browsing history holds traces of what they care about.
      {
        ms: 3000,
        shapes: [
          { d: 'M431 276 L433 251 L451 251 L449 276 Z', fill: 'warm' },
          { d: 'M320 110 L442 108 L443 175 L321 177 Z', fill: 'screen' },
          { d: 'M470 276 L572 276 M474 270 L452 200 L462 198 L486 270', stroke: 'ink' },
          {
            d: 'M430 276 L432 250 L452 250 L450 276 Z M432 256 C 420 256, 420 270, 432 268',
            stroke: 'ink',
          },
          { d: 'M452 196 L430 190', stroke: 'thin' },
          {
            d: 'M380 50 C 425 50, 462 86, 462 132 C 462 178, 425 214, 380 214 C 335 214, 298 178, 298 132 C 298 86, 335 50, 380 50 Z',
            stroke: 'ink',
          },
          { d: 'M318 92 L442 90 L444 176 L320 178 Z M320 108 L443 106', stroke: 'thin' },
          {
            d: 'M326 106 L330 96 L356 96 L360 106 M362 106 L366 96 L392 96 L396 106 M398 106 L402 96 L428 96 L432 106',
            stroke: 'thin',
          },
          {
            d: 'M332 124 L396 123 M332 138 L386 137 M332 152 L392 151 M332 164 L372 163 M404 126 L432 126 L432 160 L404 160 Z',
            stroke: 'thin',
          },
        ],
      },
    ],
    anchors: { lens: [380, 132] },
  },
  dining: {
    regions: [
      // Lunch in the dining hall.
      {
        ms: 2600,
        shapes: [
          { d: 'M30 382 C 200 378, 600 386, 770 380', stroke: 'ink' },
          {
            d: 'M60 210 L60 112 C 60 72, 140 72, 140 112 L140 210 Z M200 210 L200 112 C 200 72, 280 72, 280 112 L280 210 Z',
            stroke: 'thin',
          },
          {
            d: 'M100 76 L100 210 M60 150 L140 150 M240 76 L240 210 M200 150 L280 150',
            stroke: 'thin',
          },
          {
            d: 'M370 0 L370 52 M350 68 L370 52 L390 68 Z M660 0 L660 40 M640 56 L660 40 L680 56 Z',
            stroke: 'thin',
          },
          {
            d: 'M680 230 L770 230 M680 230 L680 300 M690 222 L740 222 M692 214 L738 214',
            stroke: 'ink',
          },
          {
            d: 'M720 176 C 727 176, 732 181, 732 188 C 732 195, 727 200, 720 200 C 713 200, 708 195, 708 188 C 708 181, 713 176, 720 176 Z M720 200 L720 246 M720 212 L708 228 M720 212 L734 226 M720 246 L712 276 M720 246 L728 276',
            stroke: 'thin',
          },
          {
            d: 'M120 300 L640 296 M118 312 L642 308 M150 312 L150 382 M610 308 L612 382',
            stroke: 'ink',
          },
        ],
      },
      // The same student, eating between classes.
      {
        ms: 2600,
        shapes: [
          {
            d: 'M380 170 C 395 170, 406 182, 406 196 C 406 211, 395 222, 380 222 C 365 222, 354 211, 354 196 C 354 182, 365 170, 380 170 Z',
            stroke: 'ink',
          },
          { d: 'M355 190 C 358 168, 400 160, 406 190', stroke: 'thin' },
          {
            d: 'M368 200 C 370 204, 374 204, 376 200 M386 200 C 388 204, 392 204, 394 200',
            stroke: 'thin',
          },
          {
            d: 'M380 222 L380 234 M340 254 C 350 234, 410 234, 420 254 M340 254 L336 298 M420 254 L424 296',
            stroke: 'ink',
          },
          { d: 'M342 260 C 322 272, 318 288, 328 294', stroke: 'ink' },
          { d: 'M418 258 C 440 264, 452 252, 455 238', stroke: 'ink' },
        ],
      },
      // Between bites, they scroll and post on social media.
      {
        ms: 3000,
        shapes: [
          { d: 'M449 208 L474 205 L477 248 L452 251 Z', fill: 'screen' },
          { d: 'M553 73 L589 73 L589 103 L553 103 Z', fill: 'screen' },
          { d: 'M296 300 L466 298 M310 290 C 312 268, 360 268, 362 290 Z', stroke: 'ink' },
          {
            d: 'M326 262 C 320 252, 334 246, 328 236 M344 262 C 338 252, 352 246, 346 236',
            stroke: 'thin',
          },
          { d: 'M374 292 L330 262 M380 290 L338 258', stroke: 'thin' },
          { d: 'M446 204 L476 200 L480 250 L450 254 Z', stroke: 'ink' },
          { d: 'M480 214 L514 186', stroke: 'thin' },
          {
            d: 'M590 38 C 634 38, 670 74, 670 118 C 670 162, 634 198, 590 198 C 546 198, 510 162, 510 118 C 510 74, 546 38, 590 38 Z',
            stroke: 'ink',
          },
          {
            d: 'M545 66 L635 64 L636 112 L546 114 Z M552 72 L590 72 L590 104 L552 104 Z M598 80 L628 80 M598 92 L620 92',
            stroke: 'thin',
          },
          {
            d: 'M546 124 L636 122 L637 170 L547 172 Z M562 150 C 554 140, 566 134, 570 145 C 574 134, 586 140, 578 150 L570 158 Z M594 140 L628 139 M594 152 L620 151',
            stroke: 'thin',
          },
        ],
      },
    ],
    anchors: { lens: [590, 118] },
  },
  puppet: {
    regions: [
      // A classroom table with a camera and a laptop.
      {
        ms: 2600,
        shapes: [
          { d: 'M30 382 C 200 378, 600 386, 770 380', stroke: 'ink' },
          { d: 'M40 60 L260 56 L262 170 L42 174 Z', stroke: 'thin' },
          {
            d: 'M70 140 C 90 100, 120 100, 130 130 M150 90 L230 88 M150 110 L210 109 M150 130 L222 128',
            stroke: 'thin',
          },
          { d: 'M472 222 L568 220 L569 288 L473 290 Z', fill: 'screen' },
          { d: 'M180 300 L620 296 M200 300 L200 382 M600 297 L602 380', stroke: 'ink' },
          {
            d: 'M228 248 L272 246 L273 272 L229 274 Z M250 274 L250 298 M236 298 L264 297',
            stroke: 'ink',
          },
          { d: 'M272 252 C 278 256, 278 264, 272 268', stroke: 'thin' },
          { d: 'M470 220 L570 218 L571 290 L471 292 Z M458 299 L584 297', stroke: 'ink' },
        ],
      },
      // A storyteller moves a puppet in front of the camera. The puppet is part 'puppet'; its beak
      // points right, so mirroring the part about anchors.puppet turns it to face left.
      {
        ms: 2600,
        shapes: [
          {
            d: 'M360 178 C 371 178, 379 187, 379 198 C 379 209, 371 218, 360 218 C 349 218, 341 209, 341 198 C 341 187, 349 178, 360 178 Z',
            stroke: 'ink',
          },
          {
            d: 'M352 200 C 353 203, 356 203, 357 200 M364 200 C 365 203, 368 203, 369 200',
            stroke: 'thin',
          },
          { d: 'M360 218 L360 296 M360 236 C 340 252, 334 270, 340 292', stroke: 'ink' },
          { d: 'M360 236 C 380 230, 394 218, 400 200', stroke: 'ink' },
          { d: 'M396 176 L408 176 L408 186 L396 186 Z', fill: 'warm', part: 'puppet' },
          {
            d: 'M402 148 C 409 148, 414 153, 414 160 C 414 166, 409 171, 402 171 C 395 171, 390 166, 390 160 C 390 153, 395 148, 402 148 Z',
            stroke: 'ink',
            part: 'puppet',
          },
          {
            d: 'M394 171 C 388 182, 390 192, 400 200 C 412 194, 416 182, 410 171',
            stroke: 'ink',
            part: 'puppet',
          },
          { d: 'M390 158 L382 150 M414 158 L422 150', stroke: 'thin', part: 'puppet' },
          { d: 'M414 160 L430 165 L410 168', stroke: 'ink', part: 'puppet' },
        ],
      },
      // The camera tracks where the puppet is. A motion sensor on it tracks how it turns.
      // The character in the lens is part 'avatar' (pivot: anchors.avatar) and has the same beak.
      // The chip outline belongs to 'puppet'; the radio waves have no part and never flip.
      {
        ms: 3000,
        shapes: [
          { d: 'M604 112 L626 112 L626 130 L604 130 Z', fill: 'warm', part: 'avatar' },
          { d: 'M276 252 C 300 190, 340 160, 386 158', stroke: 'thin' },
          { d: 'M396 176 L408 176 L408 186 L396 186 Z', stroke: 'thin', part: 'puppet' },
          {
            d: 'M422 196 C 428 192, 428 186, 424 182 M428 202 C 438 194, 438 182, 430 174',
            stroke: 'thin',
          },
          {
            d: 'M640 40 C 684 40, 720 76, 720 120 C 720 164, 684 200, 640 200 C 596 200, 560 164, 560 120 C 560 76, 596 40, 640 40 Z',
            stroke: 'ink',
          },
          { d: 'M572 226 C 590 214, 600 206, 606 196', stroke: 'thin' },
          {
            d: 'M615 66 C 629 66, 640 77, 640 90 C 640 103, 629 112, 615 112 C 601 112, 590 103, 590 90 C 590 77, 601 66, 615 66 Z',
            stroke: 'ink',
            part: 'avatar',
          },
          {
            d: 'M598 112 C 586 132, 590 150, 612 162 C 636 150, 640 132, 630 112',
            stroke: 'ink',
            part: 'avatar',
          },
          {
            d: 'M590 88 L576 74 M640 88 L654 74 M600 92 C 602 96, 606 96, 608 92 M622 92 C 624 96, 628 96, 630 92',
            stroke: 'thin',
            part: 'avatar',
          },
          { d: 'M640 94 L659 101 L634 105', stroke: 'ink', part: 'avatar' },
          { d: 'M664 150 C 676 140, 690 140, 700 152 M672 160 L700 160', stroke: 'thin' },
        ],
      },
    ],
    anchors: { camera: [272, 260], chip: [402, 181], puppet: [402, 174], avatar: [615, 114] },
  },
  // Hands as Narrators (D89), drawn for the site: nothing in it is traced from the paper's figures
  // or from the video of the paper. Adult hands and objects only, and no person: the story the
  // hands tell is two trees and a rabbit, made up for the drawing. A part named 'pick-<reason>'
  // shows only while that reason is picked.
  reuptake: {
    regions: [
      // Part one: a long table, and a webcam on a stand at its left end, facing right.
      {
        ms: 2600,
        shapes: [
          { d: 'M30 382 C 200 378, 600 386, 770 380', stroke: 'ink' },
          {
            d: 'M40 302 C 260 298, 540 303, 770 297 M60 302 L58 381 M750 298 L752 380',
            stroke: 'ink',
          },
          {
            d: 'M76 233 C 78 233, 79 234, 79 236 C 79 238, 78 239, 76 239 C 74 239, 73 238, 73 236 C 73 234, 74 233, 76 233 Z',
            fill: 'rose',
          },
          {
            d: 'M66 230 L112 228 L113 256 L67 258 Z M88 258 L88 301 M74 301 L102 300',
            stroke: 'ink',
          },
          { d: 'M113 234 L124 232 L124 252 L113 252', stroke: 'ink' },
          {
            d: 'M76 233 C 78 233, 79 234, 79 236 C 79 238, 78 239, 76 239 C 74 239, 73 238, 73 236 C 73 234, 74 233, 76 233 Z M130 236 L150 225 M130 248 L150 260',
            stroke: 'thin',
          },
        ],
      },
      // Two hands act out the story over the table: one spread like a tree, one shaped like a
      // rabbit that hops; the cloud above them holds the story they tell.
      {
        ms: 3000,
        shapes: [
          {
            d: 'M170 140 C 148 140, 144 112, 160 104 C 146 90, 158 62, 180 66 C 184 44, 214 36, 230 50 C 244 32, 278 34, 286 54 C 308 48, 330 66, 322 88 C 340 100, 334 132, 312 136 C 304 152, 276 152, 266 142 C 254 154, 222 154, 210 142 C 198 152, 174 152, 170 140 Z',
            fill: 'warm',
          },
          {
            d: 'M174 264 L171 244 C 166 240, 158 232, 153 224 C 150 219, 155 214, 160 218 C 165 223, 170 229, 174 232 C 172 220, 168 206, 168 198 C 168 192, 176 191, 177 197 C 178 205, 180 216, 182 226 C 182 214, 181 200, 182 191 C 183 185, 191 185, 191 191 C 191 200, 191 213, 191 225 C 193 214, 196 202, 198 196 C 200 190, 207 192, 206 198 C 205 206, 201 217, 199 228 C 202 220, 207 212, 210 207 C 213 202, 219 206, 216 211 C 213 218, 207 228, 204 238 C 204 248, 203 256, 203 264',
            stroke: 'ink',
          },
          {
            d: 'M170 264 C 182 268, 196 268, 207 263 M170 264 L166 300 M207 263 L211 299',
            stroke: 'ink',
          },
          {
            d: 'M262 247 C 259 236, 255 224, 254 216 C 253 210, 260 208, 262 213 C 264 222, 266 234, 268 244 M269 244 C 270 232, 272 220, 274 212 C 276 206, 283 208, 282 214 C 281 224, 279 236, 278 246',
            stroke: 'ink',
          },
          {
            d: 'M262 247 C 252 248, 246 258, 248 268 C 250 278, 262 284, 276 283 C 288 282, 296 276, 298 268 M278 246 C 281 242, 286 243, 287 247 C 291 245, 296 249, 298 254',
            stroke: 'ink',
          },
          // The fist: the knuckles of the two folded fingers, and the thumb across them.
          { d: 'M286 247.5 L285 255 M295.5 251 L293 258', stroke: 'thin' },
          {
            d: 'M296 262 C 286 260, 272 259, 262 260 C 256 260.5, 255 268, 261 268.5 C 272 269, 284 270, 294 272',
            stroke: 'ink',
          },
          {
            d: 'M298 254 C 310 256, 322 259, 334 262 M298 268 C 308 274, 320 278, 332 282 M334 262 C 328 268, 328 276, 332 282 M334 262 C 344 266, 352 272, 358 280 M332 282 C 340 288, 346 294, 350 299',
            stroke: 'ink',
          },
          { d: 'M216 290 C 222 272, 234 266, 244 272', stroke: 'thin' },
          {
            d: 'M170 140 C 148 140, 144 112, 160 104 C 146 90, 158 62, 180 66 C 184 44, 214 36, 230 50 C 244 32, 278 34, 286 54 C 308 48, 330 66, 322 88 C 340 100, 334 132, 312 136 C 304 152, 276 152, 266 142 C 254 154, 222 154, 210 142 C 198 152, 174 152, 170 140 Z',
            stroke: 'ink',
          },
          {
            d: 'M244 160 C 248 160, 251 163, 251 167 C 251 171, 248 174, 244 174 C 240 174, 237 171, 237 167 C 237 163, 240 160, 244 160 Z M252 181 C 255 181, 257 183, 257 186 C 257 189, 255 191, 252 191 C 249 191, 247 189, 247 186 C 247 183, 249 181, 252 181 Z',
            stroke: 'thin',
          },
          { d: 'M168 128 C 210 125, 260 131, 306 127', stroke: 'thin' },
          {
            d: 'M184 68 C 195 68, 202 77, 201 88 C 200 99, 192 104, 184 103 C 175 104, 167 97, 167 87 C 167 76, 174 68, 184 68 Z M184 103 L184 127 M222 72 L238 112 L206 112 Z M222 112 L222 127',
            stroke: 'ink',
          },
          {
            d: 'M258 98 C 262.5 98, 266 101.5, 266 106 C 266 110.5, 262.5 114, 258 114 C 253.5 114, 250 110.5, 250 106 C 250 101.5, 253.5 98, 258 98 Z M254 99 C 249 89, 248 81, 251 77 C 255 79, 258 89, 257 98 M260 98 C 260 88, 263 80, 267 78 C 269 82, 266 92, 263 99 M264 110 C 274 106, 288 110, 290 119 C 292 126, 284 129, 272 128 C 262 128, 256 124, 258 117',
            stroke: 'ink',
          },
          {
            d: 'M290 116 C 293 115, 295 117, 294 120 C 293 122, 290 122, 290 120 M255 105 L255.6 105.4',
            stroke: 'thin',
          },
        ],
      },
      // A calendar: a day marked, and the same day a week later circled; an arrow to part two.
      {
        ms: 2000,
        shapes: [
          {
            d: 'M400.6 75 C 402.5 75, 404 76.5, 404 78.5 C 404 80.5, 402.5 82, 400.6 82 C 398.7 82, 397.2 80.5, 397.2 78.5 C 397.2 76.5, 398.7 75, 400.6 75 Z',
            fill: 'warm',
          },
          {
            d: 'M372 52 L452 50 L454 138 L374 140 Z M392 44 L392 58 M432 43 L432 57',
            stroke: 'ink',
          },
          {
            d: 'M373 70 L453 68 M383 70 L384 139 M395 70 L395 139 M406 69 L407 139 M418 69 L418 139 M429 69 L430 139 M441 69 L441 138 M373 93 L453 91 M373 115 L453 114',
            stroke: 'thin',
          },
          {
            d: 'M400.6 75 C 402.5 75, 404 76.5, 404 78.5 C 404 80.5, 402.5 82, 400.6 82 C 398.7 82, 397.2 80.5, 397.2 78.5 C 397.2 76.5, 398.7 75, 400.6 75 Z',
            stroke: 'thin',
          },
          {
            d: 'M400.6 94 C 406 94, 410 98.5, 410 104 C 410 109.5, 406 114, 400.6 114 C 395.2 114, 391 109.5, 391 104 C 391 98.5, 395.2 94, 400.6 94 Z',
            stroke: 'ink',
          },
          {
            d: 'M346 200 C 382 170, 434 170, 466 196 M466 196 L462.8 187.6 M466 196 L457.1 194.6',
            stroke: 'ink',
          },
        ],
      },
      // Part two: a screen with the writing pane on the left and the student's own video on the
      // right (the same two hands, small), a ring where the writer looks, the video's timeline
      // with its cursor, a webcam on top and a keyboard in front. The reasons for going back are
      // parts 'pick-forgot' (the cursor dragged back, the video paused), 'pick-organize' (an
      // arrow joining two places in the text), 'pick-confirm' (a tick after a paragraph),
      // 'pick-quality' (a line struck out with a zigzag, and new words after it) and
      // 'pick-distraction' (a look that leaves the text, wanders off the top of the screen and
      // comes back to the video).
      {
        ms: 3200,
        shapes: [
          { d: 'M488 66 L764 63 L765 250 L489 253 Z', fill: 'screen' },
          { d: 'M697 217 L750 216 L750 226 L697 227 Z', fill: 'warm', part: 'pick-forgot' },
          {
            d: 'M498 106 L574 105 L574 118 L498 119 Z M498 196 L560 195 L560 208 L498 209 Z',
            fill: 'warm',
            part: 'pick-organize',
          },
          { d: 'M496 77 L606 76 L606 118 L496 119 Z', fill: 'warm', part: 'pick-confirm' },
          { d: 'M496 138 L606 137 L606 171 L496 172 Z', fill: 'warm', part: 'pick-quality' },
          {
            d: 'M478 58 L772 54 L774 258 L480 262 Z M620 262 L620 276 M634 262 L634 276 M600 277 L654 276',
            stroke: 'ink',
          },
          {
            d: 'M488 66 L764 63 L765 250 L489 253 Z M617 64 L618 251 M626 72 L756 70 L757 202 L627 204 Z',
            stroke: 'thin',
          },
          {
            d: 'M616 45 L636 44 L637 55 L617 56 Z M520 284 L700 282 L708 295 L512 297 Z',
            stroke: 'ink',
          },
          {
            d: 'M626.5 47.5 C 628 47.5, 629 48.5, 629 50 C 629 51.5, 628 52.5, 626.5 52.5 C 625 52.5, 624 51.5, 624 50 C 624 48.5, 625 47.5, 626.5 47.5 Z M522 289.5 L703 288',
            stroke: 'thin',
          },
          {
            d: 'M500 84 L600 83 M500 98 L604 97 M500 112 L570 111 M500 136 L602 135 M500 150 L596 149 M500 164 L548 163 M500 188 L598 187 M500 202 L556 201',
            stroke: 'thin',
          },
          { d: 'M560 195 L560 207', stroke: 'ink' },
          {
            d: 'M653.5 177 L652 167 C 649.5 165, 645.5 161, 643 157 C 641.5 154.5, 644 152, 646.5 154 C 649 156.5, 651.5 159.5, 653.5 161 C 652.5 155, 650.5 148, 650.5 144 C 650.5 141, 654.5 140.5, 655 143.5 C 655.5 147.5, 656.5 153, 657.5 158 C 657.5 152, 657 145, 657.5 140.5 C 658 137.5, 662 137.5, 662 140.5 C 662 145, 662 151.5, 662 157.5 C 663 152, 664.5 146, 665.5 143 C 666.5 140, 670 141, 669.5 144 C 669 148, 667 153.5, 666 159 C 667.5 155, 670 151, 671.5 148.5 C 673 146, 676 148, 674.5 150.5 C 673 154, 670 159, 668.5 164 C 668.5 169, 668 173, 668 177 M651.5 177 C 657.5 179, 664.5 179, 670 176.5 M651.5 177 L649.5 195 M670 176.5 L672 194.5',
            stroke: 'thin',
          },
          {
            d: 'M697.5 168.5 C 696 163, 694 157, 693.5 153 C 693 150, 696.5 149, 697.5 151.5 C 698.5 156, 699.5 162, 700.5 167 M701 167 C 701.5 161, 702.5 155, 703.5 151 C 704.5 148, 708 149, 707.5 152 C 707 157, 706 163, 705.5 168 M697.5 168.5 C 692.5 169, 689.5 174, 690.5 179 C 691.5 184, 697.5 187, 704.5 186.5 C 710.5 186, 714.5 183, 715.5 179 M705.5 168 C 709.5 167.5, 713.5 169, 715.5 172 M715.5 172 C 721.5 173, 727.5 174.5, 733.5 176 M715.5 179 C 720.5 182, 726.5 184, 732.5 186 M733.5 176 C 730.5 179, 730.5 183, 732.5 186 M630 195 L754 193',
            stroke: 'thin',
          },
          {
            d: 'M711 145 C 726 145, 738 155, 738 168 C 738 181, 726 191, 711 191 C 696 191, 684 181, 684 168 C 684 155, 696 145, 711 145 Z',
            stroke: 'ink',
          },
          {
            d: 'M632 222 L691 221 M696 216 C 699 216, 701 218.5, 701 221.5 C 701 224.5, 699 227, 696 227 C 693 227, 691 224.5, 691 221.5 C 691 218.5, 693 216, 696 216 Z',
            stroke: 'ink',
          },
          { d: 'M701 221 L752 220 M632 232 L641 237.5 L632 243 Z', stroke: 'thin' },
          {
            d: 'M748 217 C 745 209.5, 736 209.5, 733 217 M733 217 C 730 209.5, 721 209.5, 718 217 M718 217 C 715 210, 707 210, 703 216 M703 216 L707.9 213.6 M703 216 L703.4 210.5 M648 232 L648 243 M654 232 L654 243',
            stroke: 'ink',
            part: 'pick-forgot',
          },
          {
            d: 'M562 204 C 606 206, 610 122, 578 113 M578 113 L582.9 118 M578 113 L584.8 111.3',
            stroke: 'ink',
            part: 'pick-organize',
          },
          { d: 'M578 111 L583 117 L594 104', stroke: 'ink', part: 'pick-confirm' },
          {
            d: 'M502 146 L513.5 153 L525 146 L536.5 153 L548 146 L559.5 153 L571 146 L582.5 153 L594 146 M556 164 C 560 159.5, 566 159.5, 570 164 C 574 168.5, 580 168.5, 584 164 C 588 159.5, 594 159.5, 598 164',
            stroke: 'ink',
            part: 'pick-quality',
          },
          {
            d: 'M596 76 C 598 60, 600 44, 604 34 C 610 22, 630 22, 640 30 C 650 38, 664 24, 676 26 C 690 28, 696 40, 710 34 C 724 28, 732 22, 744 30 C 754 37, 750 52, 742 66 C 734 82, 722 110, 714 140 M714 140 L718.9 135 M714 140 L712.2 133.2',
            stroke: 'ink',
            part: 'pick-distraction',
          },
        ],
      },
    ],
    anchors: { screen: [692, 140] },
  },
  city: {
    regions: [
      // A street during a hurricane flood.
      {
        ms: 2600,
        shapes: [
          {
            d: 'M84 216 L108 216 L108 240 L84 240 Z M132 216 L156 216 L156 240 L132 240 Z M246 230 L270 230 L270 252 L246 252 Z',
            fill: 'screen',
          },
          { d: 'M60 190 L180 188 L182 300 L62 302 Z M50 192 L120 140 L192 190', stroke: 'ink' },
          {
            d: 'M84 216 L108 216 L108 240 L84 240 Z M132 216 L156 216 L156 240 L132 240 Z M110 300 L110 264 L130 264 L130 300',
            stroke: 'thin',
          },
          { d: 'M220 210 L320 208 L322 300 L222 302 Z M210 212 L270 166 L332 210', stroke: 'ink' },
          { d: 'M246 230 L270 230 L270 252 L246 252 Z', stroke: 'thin' },
          { d: 'M30 304 C 250 300, 560 306, 770 300', stroke: 'ink' },
          {
            d: 'M30 326 C 60 318, 90 334, 120 326 C 150 318, 180 334, 210 326 C 240 318, 270 334, 300 326 C 330 318, 360 334, 390 326 C 420 318, 450 334, 480 326 C 510 318, 540 334, 570 326 C 600 318, 630 334, 660 326 C 690 318, 720 334, 770 326',
            stroke: 'ink',
          },
          {
            d: 'M60 356 C 90 348, 120 364, 150 356 C 180 348, 210 364, 240 356 M330 360 C 360 352, 390 368, 420 360 C 450 352, 480 368, 510 360 M600 356 C 630 348, 660 364, 700 356',
            stroke: 'thin',
          },
          {
            d: 'M60 40 L50 62 M110 30 L100 52 M170 46 L160 68 M230 30 L220 52 M300 44 L290 66 M360 28 L350 50 M420 46 L410 68 M480 30 L470 52',
            stroke: 'thin',
          },
        ],
      },
      // A resident steps outside with a phone.
      {
        ms: 2600,
        shapes: [
          {
            d: 'M470 176 C 481 176, 490 185, 490 196 C 490 207, 481 216, 470 216 C 459 216, 450 207, 450 196 C 450 185, 459 176, 470 176 Z',
            stroke: 'ink',
          },
          {
            d: 'M462 198 C 463 201, 466 201, 467 198 M474 198 C 475 201, 478 201, 479 198',
            stroke: 'thin',
          },
          { d: 'M470 216 L472 280 M472 280 L462 320 M472 280 L484 320', stroke: 'ink' },
          { d: 'M471 232 C 490 236, 498 220, 500 200 L500 150', stroke: 'ink' },
          {
            d: 'M440 156 C 450 120, 550 120, 560 156 C 545 150, 530 150, 520 156 C 510 150, 490 150, 480 156 C 470 150, 455 150, 440 156 Z',
            stroke: 'ink',
          },
          { d: 'M471 232 C 456 240, 448 248, 446 256', stroke: 'ink' },
          { d: 'M436 250 L452 248 L454 270 L438 272 Z', stroke: 'ink' },
        ],
      },
      // Sensors, citizen reports and social posts all point at cells of one map.
      // Channels: 'sensor' (radio waves and link), 'citizen' (the phone's link), 'social' (the
      // post card and its link). The cell: 'cell' is the solid fill and 'cell-tick' the tick
      // drawn on it when all three channels line up; 'cell-hatch' is the hatching shown in their
      // place when only two line up.
      {
        ms: 3000,
        shapes: [
          { d: 'M630 86 L660 86 L660 116 L630 116 Z', fill: 'warm', part: 'cell' },
          { d: 'M378 336 L380 214 M368 194 L392 194 L392 214 L368 214 Z', stroke: 'ink' },
          {
            d: 'M372 240 L386 240 M372 262 L386 262 M372 284 L386 284 M372 306 L386 306',
            stroke: 'thin',
          },
          {
            d: 'M396 192 C 402 188, 402 180, 398 176 M402 198 C 412 190, 412 176, 404 168',
            stroke: 'thin',
            part: 'sensor',
          },
          {
            d: 'M630 34 C 674 34, 710 70, 710 114 C 710 158, 674 194, 630 194 C 586 194, 550 158, 550 114 C 550 70, 586 34, 630 34 Z',
            stroke: 'ink',
          },
          {
            d: 'M570 56 L690 54 L692 146 L572 148 Z M570 86 L691 85 M571 116 L692 115 M600 55 L602 147 M630 55 L631 147 M660 54 L661 146',
            stroke: 'thin',
          },
          {
            d: 'M635 99 L645 90 M636 111 L655 91 M646 112 L656 102',
            stroke: 'thin',
            part: 'cell-hatch',
          },
          { d: 'M636 101 L643 109 L655 92', stroke: 'ink', part: 'cell-tick' },
          { d: 'M410 160 C 420 112, 480 84, 546 94', stroke: 'thin', part: 'sensor' },
          { d: 'M456 248 C 500 230, 530 210, 556 180', stroke: 'thin', part: 'citizen' },
          { d: 'M708 219 L726 218 L727 243 L709 244 Z', fill: 'screen', part: 'social' },
          { d: 'M700 211 L760 209 L761 251 L701 253 Z', stroke: 'ink', part: 'social' },
          {
            d: 'M707 218 L727 217 L728 244 L708 245 Z M735 231 L753 230',
            stroke: 'thin',
            part: 'social',
          },
          { d: 'M714 207 C 710 198, 703 186, 692 175', stroke: 'thin', part: 'social' },
        ],
      },
    ],
    anchors: { sensor: [380, 204], phone: [446, 260], post: [730, 231] },
  },
  // Teacher scenes (D73), drawn in the same style; on the home page since D76. A part named
  // 'pick-<option>' shows only while that option is picked.
  home: {
    regions: [
      // A garage shelf: two posts, a top and three tiers over the floor. On top, a blue bin and a label
      // maker; on the middle tier, an orange cardboard box and a drill case; on the bottom tier, three
      // paint cans, a coiled cord and a crumpled rag.
      {
        ms: 3000,
        shapes: [
          { d: 'M226 404 C 330 401, 470 406, 584 402', stroke: 'ink' },
          {
            d: 'M262 70 L263 404 M548 68 L549 402 M256 70 L554 68 M262 152 L548 150 M262 256 L548 254 M262 360 L549 358',
            stroke: 'ink',
          },
          { d: 'M282 105 L372 104 L372.6 151 L282.4 151.5 Z', fill: 'screen' },
          { d: 'M282 105 L372 104 L372.6 151 L282.4 151.5 Z M290 116 L364 115', stroke: 'thin' },
          { d: 'M410 129 L452 128 L452.6 151 L410.4 151.5 Z M416 137 L446 136', stroke: 'thin' },
          { d: 'M294 183 L396 182 L396.6 255 L294.4 255.5 Z', fill: 'warm' },
          {
            d: 'M294 183 L396 182 L396.6 255 L294.4 255.5 Z M294 196 L396 195 M345 182 L345 196',
            stroke: 'ink',
          },
          {
            d: 'M424 213 L528 212 L528.6 255 L424.4 255.5 Z M462 212 C 464 202, 486 202, 488 212',
            stroke: 'thin',
          },
          {
            d: 'M282 320 L302 319 L302.6 359 L282.4 359.5 Z M282 326 L302 326 M306 320 L326 319 L326.6 359 L306.4 359.5 Z M306 326 L326 326 M330 320 L350 319 L350.6 359 L330.4 359.5 Z M330 326 L350 326',
            stroke: 'thin',
          },
          {
            d: 'M408 330 C 421.3 330, 432 336.3, 432 344 C 432 351.7, 421.3 358, 408 358 C 394.7 358, 384 351.7, 384 344 C 384 336.3, 394.7 330, 408 330 Z M408 338 C 414.6 338, 420 340.7, 420 344 C 420 347.3, 414.6 350, 408 350 C 401.4 350, 396 347.3, 396 344 C 396 340.7, 401.4 338, 408 338 Z',
            stroke: 'thin',
          },
          {
            d: 'M458 358 C 456 346, 466 340, 474 344 C 478 334, 494 334, 498 342 C 506 336, 520 342, 518 352 C 526 354, 526 359, 520 359 Z M470 352 C 478 348, 488 350, 494 346',
            stroke: 'thin',
          },
        ],
      },
      // The home's floor plan, small, with a pin on the garage shelf, a dashed path from the pin to the
      // shelf, and the pin's photos in a stack, newest on top.
      {
        ms: 2600,
        shapes: [
          { d: 'M30 36 L218 33 L220 166 L32 169 Z', stroke: 'ink' },
          {
            d: 'M118 34 L119 66 M119 86 L120 108 M31 108 L60 108 M82 108 L218 106 M164 107 L165 136 M165 152 L166 167',
            stroke: 'ink',
          },
          { d: 'M40 44.6 L108 44 L108.4 52 L40.2 52.3 Z', stroke: 'thin' },
          {
            d: 'M74 92 C 70 85, 65 81, 65 75 C 65 69.5, 69 66, 74 66 C 79 66, 83 69.5, 83 75 C 83 81, 78 85, 74 92 Z',
            fill: 'warm',
          },
          {
            d: 'M74 92 C 70 85, 65 81, 65 75 C 65 69.5, 69 66, 74 66 C 79 66, 83 69.5, 83 75 C 83 81, 78 85, 74 92 Z',
            stroke: 'ink',
          },
          {
            d: 'M74 72 C 75.7 72, 77 73.3, 77 75 C 77 76.7, 75.7 78, 74 78 C 72.3 78, 71 76.7, 71 75 C 71 73.3, 72.3 72, 74 72 Z',
            stroke: 'thin',
          },
          {
            d: 'M92 74 L105.9 67.7 M117.1 63.7 L130.5 60 M141.2 58 L154.1 56.7 M164.3 56.5 L176.4 57.3 M186 58.8 L197.3 61.4 M206.2 64.3 L216.6 68.5 M224.8 72.6 L234.2 78.2 M241.4 83.3 L249.7 90.1',
            stroke: 'thin',
          },
          { d: 'M38 262 L156 261 L182 240 L64 241 Z', fill: 'screen' },
          { d: 'M38 262 L156 261 L182 240 L64 241 Z', stroke: 'ink' },
          { d: 'M48 246 L166 245 L192 224 L74 225 Z', fill: 'screen' },
          { d: 'M48 246 L166 245 L192 224 L74 225 Z', stroke: 'ink' },
          { d: 'M58 230 L176 229 L202 208 L84 209 Z', fill: 'screen' },
          { d: 'M58 230 L176 229 L202 208 L84 209 Z', stroke: 'ink' },
          { d: 'M84 218 L152 217 M92 211 L140 210', stroke: 'thin' },
          {
            d: 'M74 100 L73.5 111 M73.9 119.9 L75.2 130.7 M76.9 139.4 L79.6 149.8 M82.2 158 L85.9 167.7 M89.1 175.3 L93.2 184 M96.6 190.7 L100.8 198.3',
            stroke: 'thin',
          },
        ],
      },
      // A new photo of the bottom tier, on a phone, under a 4 × 4 grid, and a dashed path from the tier
      // to it. In dashed boxes, the three things Claude proposes, in the panel's order: the paint
      // cans ('draft-0'), the rag, which it takes for work gloves ('draft-1'), and the cord
      // ('draft-2'). A proposal the visitor confirms turns solid, with a tick ('saved-0' ...); a
      // discarded one goes.
      {
        ms: 3200,
        shapes: [
          { d: 'M606 206 L778 205 L779 346 L607 347 Z', fill: 'screen' },
          { d: 'M594 196 L790 193 L792 356 L596 359 Z', stroke: 'ink' },
          {
            d: 'M606 206 L778 205 L779 346 L607 347 Z M600 273.4 C 601.4 273.4, 602.6 274.6, 602.6 276 C 602.6 277.4, 601.4 278.6, 600 278.6 C 598.6 278.6, 597.4 277.4, 597.4 276 C 597.4 274.6, 598.6 273.4, 600 273.4 Z',
            stroke: 'thin',
          },
          { d: 'M607 330 L778 328', stroke: 'thin' },
          {
            d: 'M616 249 L631 248 L631.6 329 L616.4 329.5 Z M616 260 L631 260 M633 249 L648 248 L648.6 329 L633.4 329.5 Z M633 260 L648 260 M650 249 L665 248 L665.6 329 L650.4 329.5 Z M650 260 L665 260',
            stroke: 'thin',
          },
          {
            d: 'M697 295 C 708 295, 717 301.7, 717 310 C 717 318.3, 708 325, 697 325 C 686 325, 677 318.3, 677 310 C 677 301.7, 686 295, 697 295 Z M697 304 C 702 304, 706 306.7, 706 310 C 706 313.3, 702 316, 697 316 C 692 316, 688 313.3, 688 310 C 688 306.7, 692 304, 697 304 Z M712 300 C 716 292, 716 284, 712 278',
            stroke: 'thin',
          },
          {
            d: 'M728 329 C 725 316, 735 306, 744 312 C 748 298, 764 298, 767 308 C 774 306, 778 316, 772 322 C 776 325, 776 329, 770 329 Z M736 320 C 744 314, 752 318, 760 312',
            stroke: 'thin',
          },
          {
            d: 'M649 208 L649.5 344 M692 208 L692.5 344 M735 208 L735.5 344 M608 241 L776 240.5 M608 276 L776 275.5 M608 311 L776 310.5',
            stroke: 'thin',
          },
          {
            d: 'M552 336 L557.8 333.2 M562.5 330.4 L568.2 326.3 M572.8 322.5 L578.3 317.2 M582.7 312.4 L587.9 305.8',
            stroke: 'ink',
          },
          {
            d: 'M611 238 L617 238 M621.5 238 L627.5 238 M632 238 L638 238 M642.5 238 L648.5 238 M653 238 L659 238 M663.5 238 L669 238 M669 238 L669 244 M669 248.5 L669 254.5 M669 259 L669 265 M669 269.5 L669 275.5 M669 280 L669 286 M669 290.5 L669 296.5 M669 301 L669 307 M669 311.5 L669 317.5 M669 322 L669 328 M669 332.5 L669 334 M669 334 L663 334 M658.5 334 L652.5 334 M648 334 L642 334 M637.5 334 L631.5 334 M627 334 L621 334 M616.5 334 L611 334 M611 334 L611 328 M611 323.5 L611 317.5 M611 313 L611 307 M611 302.5 L611 296.5 M611 292 L611 286 M611 281.5 L611 275.5 M611 271 L611 265 M611 260.5 L611 254.5 M611 250 L611 244 M611 239.5 L611 238',
            stroke: 'ink',
            part: 'draft-0',
          },
          {
            d: 'M723 276 L729 276 M733.5 276 L739.5 276 M744 276 L750 276 M754.5 276 L760.5 276 M765 276 L771 276 M775 276 L775 282 M775 286.5 L775 292.5 M775 297 L775 303 M775 307.5 L775 313.5 M775 318 L775 324 M775 328.5 L775 334 M775 334 L769 334 M764.5 334 L758.5 334 M754 334 L748 334 M743.5 334 L737.5 334 M733 334 L727 334 M723 334 L723 328 M723 323.5 L723 317.5 M723 313 L723 307 M723 302.5 L723 296.5 M723 292 L723 286 M723 281.5 L723 276',
            stroke: 'ink',
            part: 'draft-1',
          },
          {
            d: 'M673 270 L679 270 M683.5 270 L689.5 270 M694 270 L700 270 M704.5 270 L710.5 270 M715 270 L721 270 M721 270 L721 276 M721 280.5 L721 286.5 M721 291 L721 297 M721 301.5 L721 307.5 M721 312 L721 318 M721 322.5 L721 328.5 M721 333 L721 334 M721 334 L715 334 M710.5 334 L704.5 334 M700 334 L694 334 M689.5 334 L683.5 334 M679 334 L673 334 M673 334 L673 328 M673 323.5 L673 317.5 M673 313 L673 307 M673 302.5 L673 296.5 M673 292 L673 286 M673 281.5 L673 275.5 M673 271 L673 270',
            stroke: 'ink',
            part: 'draft-2',
          },
          {
            d: 'M611 238.5 L669 238 L669.3 334 L611.2 334.2 Z M657 245 L661 249 L667 241',
            stroke: 'ink',
            part: 'saved-0',
          },
          {
            d: 'M723 276.5 L775 276 L775.3 334 L723.2 334.2 Z M763 283 L767 287 L773 279',
            stroke: 'ink',
            part: 'saved-1',
          },
          {
            d: 'M673 270.5 L721 270 L721.3 334 L673.2 334.2 Z M709 277 L713 281 L719 273',
            stroke: 'ink',
            part: 'saved-2',
          },
        ],
      },
      // Weeks later, the owner's question: a cloud with the drill battery and a question mark in it,
      // and two bubbles toward the shelf. Then the picks: a ring around the shelf's pin, and where
      // the thing is: the drill battery seen through the orange box ('pick-battery'), the blue bin
      // ringed ('pick-bulbs'), or, for the bike pump, its outline on the floor under the bottom
      // tier with a cross beside it ('pick-pump').
      {
        ms: 2400,
        shapes: [
          {
            d: 'M626 128 C 604 128, 600 100, 616 92 C 604 76, 618 54, 640 58 C 646 38, 676 32, 692 46 C 708 30, 742 34, 750 54 C 772 52, 788 72, 778 92 C 792 106, 782 132, 760 132 C 750 146, 722 146, 714 136 C 700 148, 668 148, 660 136 C 648 146, 628 144, 626 128 Z',
            stroke: 'ink',
          },
          {
            d: 'M640 77 L690 76 L690.6 108 L640.4 108.5 Z M690 86 L696 86 L696 98 L690 98 M652 84 L652 100 M660 92 L668 92 M664 88 L664 96 M674 92 L682 92',
            stroke: 'ink',
          },
          {
            d: 'M720 84 C 720 70, 746 68, 746 84 C 746 96, 733 96, 733 108 M733 118 L733 120',
            stroke: 'ink',
          },
          {
            d: 'M598 143 C 601.9 143, 605 146.1, 605 150 C 605 153.9, 601.9 157, 598 157 C 594.1 157, 591 153.9, 591 150 C 591 146.1, 594.1 143, 598 143 Z M576 161.5 C 578.5 161.5, 580.5 163.5, 580.5 166 C 580.5 168.5, 578.5 170.5, 576 170.5 C 573.5 170.5, 571.5 168.5, 571.5 166 C 571.5 163.5, 573.5 161.5, 576 161.5 Z',
            stroke: 'thin',
          },
          { d: 'M356 225 L392 224 L392.6 252 L356.4 252.5 Z', fill: 'rose', part: 'pick-battery' },
          {
            d: 'M74 60 C 82.3 60, 89 66.7, 89 75 C 89 83.3, 82.3 90, 74 90 C 65.7 90, 59 83.3, 59 75 C 59 66.7, 65.7 60, 74 60 Z M356 224 L361 224 M364.5 224 L369.5 224 M373 224 L378 224 M381.5 224 L386.5 224 M390 224 L392 224 M392 224 L392 229 M392 232.5 L392 237.5 M392 241 L392 246 M392 249.5 L392 252 M392 252 L387 252 M383.5 252 L378.5 252 M375 252 L370 252 M366.5 252 L361.5 252 M358 252 L356 252 M356 252 L356 247 M356 243.5 L356 238.5 M356 235 L356 230 M356 226.5 L356 224 M392 233 L397 233 L397 243 L392 243',
            stroke: 'ink',
            part: 'pick-battery',
          },
          {
            d: 'M74 60 C 82.3 60, 89 66.7, 89 75 C 89 83.3, 82.3 90, 74 90 C 65.7 90, 59 83.3, 59 75 C 59 66.7, 65.7 60, 74 60 Z M327 93 C 359 93, 385 108.2, 385 127 C 385 145.8, 359 161, 327 161 C 295 161, 269 145.8, 269 127 C 269 108.2, 295 93, 327 93 Z',
            stroke: 'ink',
            part: 'pick-bulbs',
          },
          {
            d: 'M74 60 C 82.3 60, 89 66.7, 89 75 C 89 83.3, 82.3 90, 74 90 C 65.7 90, 59 83.3, 59 75 C 59 66.7, 65.7 60, 74 60 Z M300 372 L305 372 M308.5 372 L313.5 372 M316 372 L316 377 M316 380.5 L316 385.5 M316 389 L316 394 M316 397.5 L316 400 M316 400 L311 400 M307.5 400 L302.5 400 M300 400 L300 395 M300 391.5 L300 386.5 M300 383 L300 378 M300 374.5 L300 372 M308 372 L308 364 M298 364 L318 364 M330 372 L350 396 M350 372 L330 396',
            stroke: 'ink',
            part: 'pick-pump',
          },
        ],
      },
    ],
    anchors: { photo: [692, 262] },
  },
  views: {
    regions: [
      // A classroom in the middle of a lesson.
      {
        ms: 2600,
        shapes: [
          { d: 'M30 382 C 200 378, 600 386, 770 380', stroke: 'ink' },
          { d: 'M44 66 L226 62 L228 180 L46 183 Z', stroke: 'ink' },
          { d: 'M54 192 L218 189 M54 192 L53 186 M218 189 L218 183', stroke: 'thin' },
          { d: 'M150 186 L172 185', stroke: 'ink' },
          {
            d: 'M66 94 C 72 88, 77 99, 84 93 C 90 88, 95 98, 102 94 C 108 90, 113 97, 120 93 C 127 89, 131 98, 139 94 C 146 90, 151 96, 158 93 C 165 90, 170 97, 178 94 C 186 91, 192 95, 200 93',
            stroke: 'thin',
          },
          {
            d: 'M66 121 C 72 115, 78 126, 85 120 C 91 115, 97 125, 104 121 C 111 117, 115 124, 122 120 C 129 116, 134 124, 141 120 C 147 117, 152 122, 158 120',
            stroke: 'thin',
          },
          {
            d: 'M66 148 C 72 143, 77 152, 84 147 C 91 142, 96 151, 103 147 C 110 143, 116 150, 123 146 C 130 142, 136 150, 144 146 C 151 143, 157 149, 164 146 C 170 144, 176 148, 182 146',
            stroke: 'thin',
          },
          { d: 'M418 300 L514 297 M434 300 L433 381 M492 298 L494 380', stroke: 'ink' },
          {
            d: 'M530 328 L582 326 M582 326 L585 262 M534 328 L532 381 M578 327 L580 380',
            stroke: 'ink',
          },
          { d: 'M607 299 L703 297 M623 299 L621 381 M681 297 L682 380', stroke: 'ink' },
          {
            d: 'M715 327 L765 326 M765 326 L767 264 M719 327 L717 381 M761 326 L762 380',
            stroke: 'ink',
          },
        ],
      },
      // A student raises a hand, and the teacher turns to them.
      {
        ms: 2600,
        shapes: [
          {
            d: 'M300 132 C 310.1 132, 318 139.9, 318 150 C 318 160.1, 309.1 168, 299 168 C 288.9 168, 283 160.1, 283 150 C 283 139.9, 289.9 132, 300 132 Z',
            stroke: 'ink',
          },
          {
            d: 'M301 154 C 302 157, 305 157, 306 154 M309 153 C 310 156, 313 156, 314 153',
            stroke: 'thin',
          },
          { d: 'M299 168 C 297 200, 295 240, 297 270', stroke: 'ink' },
          {
            d: 'M297 270 C 293 302, 288 340, 285 378 L299 380 M297 270 C 302 302, 308 340, 312 378 L326 379',
            stroke: 'ink',
          },
          { d: 'M298 190 C 302 206, 306 222, 311 234 L330 221', stroke: 'ink' },
          { d: 'M298 190 C 306 210, 316 228, 326 241 L366 228', stroke: 'ink' },
          {
            d: 'M554 195 C 564.1 195, 572 201.9, 572 212 C 572 222.1, 563.1 230, 553 230 C 542.9 230, 536 222.1, 536 212 C 536 201.9, 543.9 195, 554 195 Z',
            stroke: 'ink',
          },
          {
            d: 'M539 211 C 540 214, 543 214, 544 211 M547 210 C 548 213, 551 213, 552 210',
            stroke: 'thin',
          },
          { d: 'M555 230 C 553 262, 553 298, 557 325', stroke: 'ink' },
          { d: 'M557 325 C 540 327, 526 326, 514 327 L516 379 L504 381', stroke: 'ink' },
          { d: 'M555 247 C 546 240, 536 232, 529 226 C 527 208, 525 190, 524 170', stroke: 'ink' },
          { d: 'M555 249 C 549 262, 542 276, 536 284 L512 295', stroke: 'ink' },
        ],
      },
      // The tablet and its magnified view: plain text, a mind map or a story illustration (parts 'pick-text', 'pick-map', 'pick-story').
      {
        ms: 2800,
        shapes: [
          { d: 'M333 196 L366 199 L364 222 L331 219 Z', fill: 'screen' },
          { d: 'M329 191 L370 195 L368 227 L327 223 Z', stroke: 'ink' },
          { d: 'M373 191 C 420 152, 500 116, 578 118', stroke: 'thin' },
          {
            d: 'M664 40 C 712 40, 750 78, 750 126 C 750 174, 711 212, 664 212 C 616 212, 578 173, 578 126 C 578 78, 617 40, 664 40 Z',
            stroke: 'ink',
          },
          {
            d: 'M610 76 C 654 75, 674 77, 718 76 C 722.4 76, 726 79.6, 726 84 L726 168 C 726 172.4, 722.4 176, 718 176 C 674 177, 654 175, 610 176 C 605.6 176, 602 172.4, 602 168 L602 84 C 602 79.6, 605.6 76, 610 76 Z',
            fill: 'screen',
          },
          {
            d: 'M610 76 C 654 75, 674 77, 718 76 C 722.4 76, 726 79.6, 726 84 L726 168 C 726 172.4, 722.4 176, 718 176 C 674 177, 654 175, 610 176 C 605.6 176, 602 172.4, 602 168 L602 84 C 602 79.6, 605.6 76, 610 76 Z',
            stroke: 'thin',
          },
          {
            d: 'M616 92 L710 91 M616 101 L680 100 M616 117 L706 116 M616 126 L712 125 M616 135 L658 134 M616 151 L708 150 M616 160 L690 159',
            stroke: 'thin',
            part: 'pick-text',
          },
          {
            d: 'M664 108 C 669.6 108, 674 112.4, 674 118 C 674 123.6, 668.6 128, 663 128 C 657.4 128, 654 123.6, 654 118 C 654 112.4, 658.4 108, 664 108 Z',
            stroke: 'ink',
            part: 'pick-map',
          },
          {
            d: 'M659 119 C 659.5 121.5, 661.5 121.5, 662 119 M666 119 C 666.5 121.5, 668.5 121.5, 669 119 M655 113 C 650 110, 645 107, 640 105 M673 113 C 678 110, 683 107, 688 105 M664 128 C 665 134, 664 140, 664 146',
            stroke: 'thin',
            part: 'pick-map',
          },
          {
            d: 'M614 84 C 614 84, 634 84, 634 84 C 637.3 84, 640 86.7, 640 90 L640 102 C 640 105.3, 637.3 108, 634 108 C 634 108, 614 108, 614 108 C 610.7 108, 608 105.3, 608 102 L608 90 C 608 86.7, 610.7 84, 614 84 Z M694 84 C 694 84, 714 84, 714 84 C 717.3 84, 720 86.7, 720 90 L720 102 C 720 105.3, 717.3 108, 714 108 C 714 108, 694 108, 694 108 C 690.7 108, 688 105.3, 688 102 L688 90 C 688 86.7, 690.7 84, 694 84 Z M654 146 C 654 146, 674 146, 674 146 C 677.3 146, 680 148.7, 680 152 L680 164 C 680 167.3, 677.3 170, 674 170 C 674 170, 654 170, 654 170 C 650.7 170, 648 167.3, 648 164 L648 152 C 648 148.7, 650.7 146, 654 146 Z M697 104 L711 104 M651 165 L677 165',
            stroke: 'thin',
            part: 'pick-map',
          },
          {
            d: 'M612 96 C 616 90, 625 90, 629 96 C 625 102, 616 102, 612 96 Z M629 96 L635 91 L635 101 Z',
            stroke: 'ink',
            part: 'pick-map',
          },
          {
            d: 'M704 104 L704 94 M704 99 C 700 99, 697 96, 697 92 C 701 92, 704 95, 704 99 Z M704 96 C 704 92, 707 89, 711 89 C 711 93, 708 96, 704 96 Z',
            stroke: 'ink',
            part: 'pick-map',
          },
          {
            d: 'M653 164 C 656 156, 663 151, 670 152 C 676 153, 678 159, 673 160 C 669 161, 667 157, 670 156',
            stroke: 'ink',
            part: 'pick-map',
          },
          {
            d: 'M705 90 C 710 90, 714 94, 714 99 C 714 104, 709 108, 704 108 C 699 108, 696 104, 696 99 C 696 94, 700 90, 705 90 Z',
            fill: 'warm',
            part: 'pick-story',
          },
          {
            d: 'M603 119 C 613 117, 624 116, 633 119 C 641 122, 646 130, 648 140 C 650 152, 652 164, 655 175 M630 118 C 646 106, 661 95, 674 90',
            stroke: 'ink',
            part: 'pick-story',
          },
          {
            d: 'M647 136 C 653 133, 658 139, 664 136 C 670 133, 675 139, 681 136 C 687 133, 691 138, 699 136 M674 90 L674 150 C 674 155, 669 155, 669 151',
            stroke: 'thin',
            part: 'pick-story',
          },
          {
            d: 'M679 158 C 684 150, 694 150, 699 158 C 694 166, 684 166, 679 158 Z M699 158 L707 151 L707 165 Z',
            stroke: 'ink',
            part: 'pick-story',
          },
          {
            d: 'M616 117 L616 105 M616 111 C 612 111, 609 108, 609 104 C 613 104, 616 107, 616 111 Z M616 108 C 616 104, 619 101, 623 101 C 623 105, 620 108, 616 108 Z',
            stroke: 'ink',
            part: 'pick-story',
          },
          {
            d: 'M698 137 C 701 129, 707 124, 714 124 C 720 124, 721 132, 716 133 C 712 134, 710 130, 713 129',
            stroke: 'ink',
            part: 'pick-story',
          },
          {
            d: 'M705 90 C 710 90, 714 94, 714 99 C 714 104, 709 108, 704 108 C 699 108, 696 104, 696 99 C 696 94, 700 90, 705 90 Z M705 87 L705 83 M717 99 L721 99 M705 111 L705 115 M693 99 L689 99 M713.5 90.5 L716.3 87.7 M713.5 107.5 L716.3 110.3 M696.5 107.5 L693.7 110.3 M696.5 90.5 L693.7 87.7',
            stroke: 'thin',
            part: 'pick-story',
          },
        ],
      },
    ],
    anchors: { tablet: [348, 209], lens: [664, 126] },
  },
  pris: {
    regions: [
      // A classroom with tables of students.
      {
        ms: 2800,
        shapes: [
          { d: 'M30 382 C 200 378, 600 386, 770 380', stroke: 'ink' },
          { d: 'M44 38 L236 34 L238 124 L46 128 Z', stroke: 'ink' },
          {
            d: 'M92 60 C 103 60, 111 69, 111 80 C 111 91, 102 99, 91 99 C 80 99, 72 91, 72 80 C 72 69, 81 60, 92 60 Z M73 77 C 84 84, 100 84, 110 77 M92 60 C 84 70, 84 90, 91 99 M132 60 L212 58 M132 80 L200 79 M132 100 L206 98',
            stroke: 'thin',
          },
          {
            d: 'M622 54 L738 52 L740 144 L624 146 Z M681 53 L682 145 M623 99 L739 98 M614 152 L748 150',
            stroke: 'thin',
          },
          {
            d: 'M62 300 L203 298 L219 311 L46 314 Z M52 314 L53 380 M213 311 L212 380',
            stroke: 'ink',
          },
          {
            d: 'M100 220 C 111 220, 118 227, 118 238 C 118 248, 109 256, 99 256 C 90 256, 82 249, 82 237 C 82 228, 90 220, 100 220 Z M166 218 C 175 218, 184 227, 184 236 C 184 246, 177 254, 165 254 C 156 254, 148 245, 148 235 C 148 226, 156 218, 166 218 Z M100 256 C 99 270, 100 286, 101 299 M100 268 C 108 280, 114 292, 120 305 M166 254 C 165 268, 166 284, 166 298 M166 266 C 174 278, 180 290, 186 304',
            stroke: 'ink',
          },
          {
            d: 'M66 300 L66 367 M199 298 L200 367 M101 239 C 102 242, 105 242, 106 239 M110 239 C 111 242, 114 242, 115 239 M167 237 C 168 240, 171 240, 172 237 M176 237 C 177 240, 180 240, 181 237',
            stroke: 'thin',
          },
          {
            d: 'M441 268 L528 266 L540 277 L430 280 Z M435 280 L436 341 M535 277 L535 340',
            stroke: 'ink',
          },
          {
            d: 'M462 205 C 471 205, 477 212, 477 220 C 477 228, 469 235, 461 235 C 454 235, 447 228, 447 219 C 447 212, 454 205, 462 205 Z M508 203 C 516 203, 523 211, 523 218 C 523 226, 516 233, 507 233 C 500 233, 493 225, 493 217 C 493 210, 500 203, 508 203 Z M462 235 C 461 246, 462 256, 462 267 M462 245 C 456 254, 451 263, 447 273 M508 233 C 507 244, 508 255, 508 266 M508 243 C 502 252, 497 262, 493 272',
            stroke: 'ink',
          },
          {
            d: 'M445 268 L445 332 M526 266 L527 331 M428 342 C 456 340, 516 343, 544 341 M457 221 C 458 224, 460 224, 461 221 M450 221 C 451 224, 453 224, 454 221 M503 219 C 504 222, 506 222, 507 219 M496 219 C 497 222, 499 222, 500 219',
            stroke: 'thin',
          },
          {
            d: 'M600 299 L737 297 L753 312 L584 314 Z M590 314 L591 380 M747 312 L746 380',
            stroke: 'ink',
          },
          {
            d: 'M632 220 C 641 220, 650 229, 650 238 C 650 248, 643 256, 631 256 C 622 256, 614 247, 614 237 C 614 228, 622 220, 632 220 Z M700 218 C 711 218, 718 226, 718 236 C 718 246, 709 254, 699 254 C 690 254, 682 246, 682 235 C 682 226, 690 218, 700 218 Z M632 256 C 631 270, 632 286, 632 299 M632 268 C 625 280, 619 292, 613 305 M700 254 C 699 268, 700 284, 700 297 M700 266 C 693 278, 687 290, 681 304',
            stroke: 'ink',
          },
          {
            d: 'M604 299 L604 367 M733 297 L734 366 M626 239 C 627 242, 630 242, 631 239 M617 239 C 618 242, 621 242, 622 239 M694 237 C 695 240, 698 240, 699 237 M685 237 C 686 240, 689 240, 690 237',
            stroke: 'thin',
          },
        ],
      },
      // A teacher walks between the tables and talks.
      {
        ms: 2400,
        shapes: [
          {
            d: 'M340 150 C 351 150, 358 159, 358 168 C 358 178, 349 186, 339 186 C 330 186, 322 177, 322 167 C 322 158, 330 150, 340 150 Z',
            stroke: 'ink',
          },
          {
            d: 'M341 169 C 342 172, 345 172, 346 169 M350 169 C 351 172, 354 172, 355 169 M344 178 L352 177',
            stroke: 'thin',
          },
          {
            d: 'M340 186 C 339 216, 341 250, 342 282 C 334 310, 326 340, 318 377 L330 378 M342 282 C 350 312, 360 344, 368 376 L380 376',
            stroke: 'ink',
          },
          {
            d: 'M340 206 C 350 214, 360 222, 368 226 C 374 214, 380 204, 386 194 M340 206 C 332 226, 326 244, 322 262',
            stroke: 'ink',
          },
        ],
      },
      // The Kinect, its view of the teacher and the ring where the teacher stands (it tracks the teacher's position: facts.md §5.5), and the speech bubble with the table of students it matches (parts 'pick-volcano', 'pick-pizza', 'pick-bees').
      {
        ms: 2800,
        shapes: [
          {
            d: 'M27 375 C 26 325, 25 280, 26 240 C 26 217, 45 198, 68 199 C 108 197, 157 199, 197 198 C 220 198, 239 217, 239 240 C 240 280, 239 325, 238 375 L227 375 L227 240 C 227 223, 214 210, 197 210 L68 210 C 51 210, 38 223, 38 240 L38 375 Z M26 388 L26 386 C 26 397, 35 406, 46 406 C 86 407, 179 405, 219 406 C 230 406, 239 397, 239 386 L239 388 L227 388 L227 386 C 227 390, 223 394, 219 394 L46 394 C 42 394, 38 390, 38 386 L38 388 Z',
            fill: 'warm',
            part: 'pick-volcano',
          },
          {
            d: 'M436 184 L536 185 C 553 185, 566 197, 566 214 L565 334 C 565 351, 553 364, 536 364 L436 363 C 419 363, 406 351, 406 334 L407 214 C 407 197, 419 184, 436 184 Z M436 196 C 426 196, 418 204, 418 214 L418 334 C 418 344, 426 352, 436 352 L536 352 C 546 352, 554 344, 554 334 L554 214 C 554 204, 546 196, 536 196 Z',
            fill: 'warm',
            part: 'pick-pizza',
          },
          {
            d: 'M565 375 C 564 325, 563 280, 564 240 C 564 217, 583 198, 606 199 C 646 197, 691 199, 731 198 C 754 198, 773 217, 773 240 C 774 280, 773 325, 772 375 L761 375 L761 240 C 761 223, 748 210, 731 210 L606 210 C 589 210, 576 223, 576 240 L576 375 Z M564 388 L564 386 C 564 397, 573 406, 584 406 C 624 407, 713 405, 753 406 C 764 406, 773 397, 773 386 L773 388 L761 388 L761 386 C 761 390, 757 394, 753 394 L584 394 C 580 394, 576 390, 576 386 L576 388 Z',
            fill: 'warm',
            part: 'pick-bees',
          },
          {
            d: 'M160 143 L224 142 C 229 142, 233 146, 233 151 C 233 157, 229 160, 224 160 L160 161 C 155 161, 151 157, 151 152 C 151 147, 155 143, 160 143 Z',
            stroke: 'ink',
          },
          {
            d: 'M176 147 C 179 147, 181 149, 181 152 C 181 155, 179 157, 176 157 C 173 157, 171 155, 171 152 C 171 149, 173 147, 176 147 Z M208 147 C 211 147, 213 149, 213 152 C 213 155, 211 157, 208 157 C 205 157, 203 155, 203 152 C 203 149, 205 147, 208 147 Z',
            stroke: 'thin',
          },
          { d: 'M188 161 L188 165 M196 161 L196 165 M148 167 L234 165', stroke: 'ink' },
          { d: 'M160 167 L160 179 L172 167 M222 165 L222 177 L210 165', stroke: 'thin' },
          {
            d: 'M238 151 C 264 150, 292 155, 316 162 M237 157 C 266 198, 291 290, 304 375',
            stroke: 'thin',
          },
          {
            d: 'M400 381 C 400 386.5, 377 391, 349 391 C 321 391, 298 386.5, 298 381 C 298 375.5, 321 371, 349 371 C 377 371, 400 375.5, 400 381 Z',
            stroke: 'thin',
          },
          {
            d: 'M368 156 C 374 142, 381 127, 387 115 C 369 90, 379 58, 411 41 C 443 24, 486 27, 513 48 C 540 70, 541 102, 516 125 C 491 147, 448 153, 415 137 C 405 145, 382 154, 368 156 Z',
            stroke: 'ink',
          },
          {
            d: 'M421 127 C 431 113, 439 99, 445 89 C 451 92, 461 92, 467 89 C 474 99, 483 113, 491 127 Z',
            fill: 'warm',
            part: 'pick-volcano',
          },
          {
            d: 'M419 128 C 429 113, 438 99, 444 87 C 450 91, 461 91, 468 87 C 475 99, 484 113, 493 128 Z',
            stroke: 'ink',
            part: 'pick-volcano',
          },
          {
            d: 'M444 87 C 450 83, 462 83, 468 87 M449 93 C 447 100, 450 105, 447 112 M462 92 C 464 98, 462 102, 465 107 M446 76 C 442 71, 447 65, 452 67 C 454 62, 461 63, 461 68 C 466 70, 464 77, 458 77 C 454 79, 449 79, 446 76 Z M459 57 C 455 51, 461 45, 467 47 C 470 41, 479 42, 479 49 C 485 51, 484 59, 477 59 C 472 62, 464 62, 459 57 Z',
            stroke: 'thin',
            part: 'pick-volcano',
          },
          { d: 'M427 72 C 446 63, 466 63, 485 72 L456 124 Z', fill: 'warm', part: 'pick-pizza' },
          {
            d: 'M446 80 C 449 80, 451 82, 451 85 C 451 88, 449 90, 445 90 C 443 90, 441 88, 441 84 C 441 82, 443 80, 446 80 Z M467 81 C 470 81, 472 83, 472 86 C 472 89, 470 91, 466 91 C 464 91, 462 89, 462 85 C 462 83, 464 81, 467 81 Z M457 101 C 459 101, 461 103, 461 105 C 461 107, 459 109, 456 109 C 455 109, 453 107, 453 104 C 453 103, 455 101, 457 101 Z',
            fill: 'rose',
            part: 'pick-pizza',
          },
          { d: 'M421 62 C 443 50, 469 50, 491 62 L456 128 Z', stroke: 'ink', part: 'pick-pizza' },
          {
            d: 'M426 70 C 445 61, 467 61, 486 70 M446 80 C 449 80, 451 82, 451 85 C 451 88, 449 90, 445 90 C 443 90, 441 88, 441 84 C 441 82, 443 80, 446 80 Z M467 81 C 470 81, 472 83, 472 86 C 472 89, 470 91, 466 91 C 464 91, 462 89, 462 85 C 462 83, 464 81, 467 81 Z M457 101 C 459 101, 461 103, 461 105 C 461 107, 459 109, 456 109 C 455 109, 453 107, 453 104 C 453 103, 455 101, 457 101 Z',
            stroke: 'thin',
            part: 'pick-pizza',
          },
          {
            d: 'M447 80 C 444 83, 439 81, 434 77 C 430 72, 428 67, 431 64 C 434 61, 439 63, 444 67 C 448 72, 450 77, 447 80 Z M460 81 C 456 82, 452 78, 450 72 C 449 66, 450 60, 454 59 C 458 58, 462 62, 464 68 C 465 74, 464 80, 460 81 Z',
            fill: 'screen',
            part: 'pick-bees',
          },
          {
            d: 'M473 99 C 473 106, 463 112, 451 112 C 439 112, 429 106, 429 99 C 429 92, 439 86, 451 86 C 463 86, 473 92, 473 99 Z',
            fill: 'warm',
            part: 'pick-bees',
          },
          {
            d: 'M475 99 C 475 107, 464 114, 451 114 C 438 114, 427 107, 427 99 C 427 91, 438 84, 451 84 C 464 84, 475 91, 475 99 Z M482 89 C 486 89, 489 92, 489 96 C 489 100, 486 103, 481 103 C 478 103, 475 100, 475 95 C 475 92, 478 89, 482 89 Z',
            stroke: 'ink',
            part: 'pick-bees',
          },
          {
            d: 'M445 85 C 440 93, 440 105, 445 113 M457 85 C 452 93, 452 105, 457 113 M447 80 C 444 84, 437 82, 432 77 C 427 72, 425 65, 429 62 C 432 58, 439 60, 444 65 C 449 70, 451 77, 447 80 Z M460 82 C 456 83, 451 78, 449 71 C 447 64, 449 58, 454 56 C 458 55, 463 60, 465 67 C 467 74, 465 80, 460 82 Z',
            stroke: 'ink',
            part: 'pick-bees',
          },
          {
            d: 'M485 90 C 487 82, 490 78, 495 77 M480 90 C 479 83, 481 78, 485 74 M427 97 L418 100 L427 103',
            stroke: 'thin',
            part: 'pick-bees',
          },
          {
            d: 'M68 199 C 108 197, 157 199, 197 198 C 220 198, 239 217, 239 240 C 240 290, 239 336, 238 386 C 238 397, 230 406, 219 406 C 179 405, 86 407, 46 406 C 35 406, 26 397, 26 386 C 25 336, 27 290, 26 240 C 26 217, 45 198, 68 199 Z',
            stroke: 'thin',
            part: 'pick-volcano',
          },
          {
            d: 'M436 184 L536 185 C 553 185, 566 197, 566 214 L565 334 C 565 351, 553 364, 536 364 L436 363 C 419 363, 406 351, 406 334 L407 214 C 407 197, 419 184, 436 184 Z',
            stroke: 'thin',
            part: 'pick-pizza',
          },
          {
            d: 'M606 199 C 646 197, 691 199, 731 198 C 754 198, 773 217, 773 240 C 774 290, 773 336, 772 386 C 772 397, 764 406, 753 406 C 713 405, 624 407, 584 406 C 573 406, 564 397, 564 386 C 563 336, 565 290, 564 240 C 564 217, 583 198, 606 199 Z',
            stroke: 'thin',
            part: 'pick-bees',
          },
        ],
      },
    ],
    anchors: { kinect: [192, 152], teacher: [340, 168] },
  },
  zoom: {
    regions: [
      // A room at home: a desk with a laptop, a class on Zoom on its screen (four students, each in a video tile) and PRIS's card of students' information beside it; a bookshelf and a window.
      {
        ms: 2800,
        shapes: [
          { d: 'M30 382 C 200 378, 600 386, 770 380', stroke: 'ink' },
          { d: 'M346 248 L760 244 L778 262 L330 266 Z', stroke: 'ink' },
          { d: 'M422 265 L423 380 M770 262 L769 380', stroke: 'ink' },
          { d: 'M438 250 L439 356 M752 246 L751 356', stroke: 'thin' },
          {
            d: 'M430 96 L678 92 L684 250 L424 253 Z M424 253 L684 250 L700 262 L408 265 Z',
            stroke: 'ink',
          },
          { d: 'M440 106 L668 103 L672 241 L436 244 Z M432 257 L676 255', stroke: 'thin' },
          {
            d: 'M554 97 C 555 97, 556 98, 556 99 C 556 100, 555 101, 554 101 C 553 101, 552 100, 552 99 C 552 98, 553 97, 554 97 Z',
            stroke: 'thin',
          },
          {
            d: 'M446 112 L514 111 L515 172 L447 173 Z M520 111 L588 110 L589 171 L521 172 Z M447 178 L515 177 L516 238 L448 239 Z M521 177 L589 176 L590 237 L522 238 Z',
            stroke: 'thin',
          },
          {
            d: 'M481 126 C 486 126, 490 131, 490 135 C 490 140, 485 144, 481 144 C 476 144, 472 139, 472 135 C 472 130, 477 126, 481 126 Z M555 125 C 560 125, 564 130, 564 134 C 564 139, 559 143, 555 143 C 550 143, 546 138, 546 134 C 546 129, 551 125, 555 125 Z M482 192 C 487 192, 491 197, 491 201 C 491 206, 486 210, 482 210 C 477 210, 473 205, 473 201 C 473 196, 478 192, 482 192 Z M556 191 C 561 191, 565 196, 565 200 C 565 205, 560 209, 556 209 C 551 209, 547 204, 547 200 C 547 195, 552 191, 556 191 Z',
            stroke: 'ink',
          },
          {
            d: 'M466 166 C 467 154, 472 148, 481 147 C 490 148, 495 154, 496 166 M476 136 C 477 138, 479 138, 480 136 M482 136 C 483 138, 485 138, 486 136 M540 165 C 541 153, 546 147, 555 146 C 564 147, 569 153, 570 165 M550 135 C 551 137, 553 137, 554 135 M556 135 C 557 137, 559 137, 560 135 M467 232 C 468 220, 473 214, 482 213 C 491 214, 496 220, 497 232 M477 202 C 478 204, 480 204, 481 202 M483 202 C 484 204, 486 204, 487 202 M541 231 C 542 219, 547 213, 556 212 C 565 213, 570 219, 571 231 M551 201 C 552 203, 554 203, 555 201 M557 201 C 558 203, 560 203, 561 201',
            stroke: 'thin',
          },
          {
            d: 'M596 112 L664 111 L665 238 L597 239 Z M602 122 L658 121 M609 136 C 612 136, 614 139, 614 141 C 614 144, 611 146, 609 146 C 606 146, 604 143, 604 141 C 604 138, 607 136, 609 136 Z M619 137 L657 136 M619 146 L647 145 M609 162 C 612 162, 614 165, 614 167 C 614 170, 611 172, 609 172 C 606 172, 604 169, 604 167 C 604 164, 607 162, 609 162 Z M619 163 L657 162 M619 172 L652 171 M609 188 C 612 188, 614 191, 614 193 C 614 196, 611 198, 609 198 C 606 198, 604 195, 604 193 C 604 190, 607 188, 609 188 Z M619 189 L657 188 M619 198 L650 197 M602 222 L640 221',
            stroke: 'thin',
          },
          {
            d: 'M58 196 L198 193 L200 380 M58 196 L60 380 M59 258 L199 255 M60 320 L199 317',
            stroke: 'ink',
          },
          {
            d: 'M70 256 L70 214 L82 213 L82 256 M84 256 L84 206 L94 205 L94 256 M96 256 L96 220 L110 219 L110 256 M112 256 L112 210 L121 209 L121 256 M150 256 L150 216 L162 215 L162 256 M164 256 L164 222 L174 221 L174 256 M72 318 L72 278 L83 277 L83 318 M85 318 L85 284 L98 283 L98 318 M100 318 L100 276 L109 275 L109 318 M134 318 L134 282 L146 281 L146 318 M148 318 L148 274 L158 273 L158 318 M160 318 L160 286 L174 285 L174 318 M126 256 L146 222',
            stroke: 'thin',
          },
          {
            d: 'M712 52 L772 50 L774 134 L714 136 Z M743 51 L744 135 M713 93 L773 92 M706 142 L782 140',
            stroke: 'thin',
          },
        ],
      },
      // The teacher, sitting at the laptop and talking.
      {
        ms: 2200,
        shapes: [
          {
            d: 'M272 198 C 270 228, 270 256, 272 284 M266 286 L324 283 M272 286 L268 380 M318 284 L322 380',
            stroke: 'ink',
          },
          {
            d: 'M296 146 C 306 146, 314 156, 314 164 C 314 174, 304 182, 296 182 C 286 182, 278 172, 278 164 C 278 154, 288 146, 296 146 Z',
            stroke: 'ink',
          },
          {
            d: 'M302 161 C 303 164, 306 164, 307 161 M304 172 C 306 175, 309 175, 311 172',
            stroke: 'thin',
          },
          {
            d: 'M294 182 C 292 210, 290 244, 290 280 C 310 281, 332 281, 352 282 C 353 310, 354 344, 356 376 L370 377',
            stroke: 'ink',
          },
          { d: 'M293 202 C 308 216, 324 230, 342 238 C 362 246, 390 252, 414 256', stroke: 'ink' },
        ],
      },
      // The teacher's voice and the laptop's microphone that picks it up, and the speech bubble (the classroom scene's, mirrored) with the students its words match marked in their tiles (parts 'pick-volcano', 'pick-pizza', 'pick-bees').
      {
        ms: 2800,
        shapes: [
          {
            d: 'M322 170 C 326 175, 326 183, 322 188 M330 164 C 337 171, 337 187, 330 194 M338 158 C 348 168, 348 190, 338 200',
            stroke: 'thin',
          },
          {
            d: 'M546 94 C 543 96, 543 102, 546 104 M562 94 C 565 96, 565 102, 562 104',
            stroke: 'thin',
          },
          {
            d: 'M 322 140 C 316 126, 309 111, 303 99 C 321 74, 311 42, 279 25 C 247 8, 204 11, 177 32 C 150 54, 149 86, 174 109 C 199 131, 242 137, 275 121 C 285 129, 308 138, 322 140 Z',
            stroke: 'ink',
          },
          {
            d: 'M 269 111 C 259 97, 251 83, 245 73 C 239 76, 229 76, 223 73 C 216 83, 207 97, 199 111 Z',
            fill: 'warm',
            part: 'pick-volcano',
          },
          {
            d: 'M 271 112 C 261 97, 252 83, 246 71 C 240 75, 229 75, 222 71 C 215 83, 206 97, 197 112 Z',
            stroke: 'ink',
            part: 'pick-volcano',
          },
          {
            d: 'M 246 71 C 240 67, 228 67, 222 71 M 241 77 C 243 84, 240 89, 243 96 M 228 76 C 226 82, 228 86, 225 91 M 244 60 C 248 55, 243 49, 238 51 C 236 46, 229 47, 229 52 C 224 54, 226 61, 232 61 C 236 63, 241 63, 244 60 Z M 231 41 C 235 35, 229 29, 223 31 C 220 25, 211 26, 211 33 C 205 35, 206 43, 213 43 C 218 46, 226 46, 231 41 Z',
            stroke: 'thin',
            part: 'pick-volcano',
          },
          { d: 'M 263 56 C 244 47, 224 47, 205 56 L 234 108 Z', fill: 'warm', part: 'pick-pizza' },
          {
            d: 'M 244 64 C 241 64, 239 66, 239 69 C 239 72, 241 74, 245 74 C 247 74, 249 72, 249 68 C 249 66, 247 64, 244 64 Z M 223 65 C 220 65, 218 67, 218 70 C 218 73, 220 75, 224 75 C 226 75, 228 73, 228 69 C 228 67, 226 65, 223 65 Z M 233 85 C 231 85, 229 87, 229 89 C 229 91, 231 93, 234 93 C 235 93, 237 91, 237 88 C 237 87, 235 85, 233 85 Z',
            fill: 'rose',
            part: 'pick-pizza',
          },
          { d: 'M 269 46 C 247 34, 221 34, 199 46 L 234 112 Z', stroke: 'ink', part: 'pick-pizza' },
          {
            d: 'M 264 54 C 245 45, 223 45, 204 54 M 244 64 C 241 64, 239 66, 239 69 C 239 72, 241 74, 245 74 C 247 74, 249 72, 249 68 C 249 66, 247 64, 244 64 Z M 223 65 C 220 65, 218 67, 218 70 C 218 73, 220 75, 224 75 C 226 75, 228 73, 228 69 C 228 67, 226 65, 223 65 Z M 233 85 C 231 85, 229 87, 229 89 C 229 91, 231 93, 234 93 C 235 93, 237 91, 237 88 C 237 87, 235 85, 233 85 Z',
            stroke: 'thin',
            part: 'pick-pizza',
          },
          {
            d: 'M 243 64 C 246 67, 251 65, 256 61 C 260 56, 262 51, 259 48 C 256 45, 251 47, 246 51 C 242 56, 240 61, 243 64 Z M 230 65 C 234 66, 238 62, 240 56 C 241 50, 240 44, 236 43 C 232 42, 228 46, 226 52 C 225 58, 226 64, 230 65 Z',
            fill: 'screen',
            part: 'pick-bees',
          },
          {
            d: 'M 217 83 C 217 90, 227 96, 239 96 C 251 96, 261 90, 261 83 C 261 76, 251 70, 239 70 C 227 70, 217 76, 217 83 Z',
            fill: 'warm',
            part: 'pick-bees',
          },
          {
            d: 'M 215 83 C 215 91, 226 98, 239 98 C 252 98, 263 91, 263 83 C 263 75, 252 68, 239 68 C 226 68, 215 75, 215 83 Z M 208 73 C 204 73, 201 76, 201 80 C 201 84, 204 87, 209 87 C 212 87, 215 84, 215 79 C 215 76, 212 73, 208 73 Z',
            stroke: 'ink',
            part: 'pick-bees',
          },
          {
            d: 'M 245 69 C 250 77, 250 89, 245 97 M 233 69 C 238 77, 238 89, 233 97 M 243 64 C 246 68, 253 66, 258 61 C 263 56, 265 49, 261 46 C 258 42, 251 44, 246 49 C 241 54, 239 61, 243 64 Z M 230 66 C 234 67, 239 62, 241 55 C 243 48, 241 42, 236 40 C 232 39, 227 44, 225 51 C 223 58, 225 64, 230 66 Z',
            stroke: 'ink',
            part: 'pick-bees',
          },
          {
            d: 'M 205 74 C 203 66, 200 62, 195 61 M 210 74 C 211 67, 209 62, 205 58 M 263 81 L 272 84 L 263 87',
            stroke: 'thin',
            part: 'pick-bees',
          },
          {
            d: 'M446 112 L514 111 L515 172 L447 173 Z M451 116 L451 169 L511 168 L510 115 Z M521 177 L589 176 L590 237 L522 238 Z M526 181 L526 234 L586 233 L585 180 Z',
            fill: 'warm',
            part: 'pick-volcano',
          },
          {
            d: 'M451 116 L510 115 L511 168 L451 169 Z M526 181 L585 180 L586 233 L526 234 Z',
            stroke: 'thin',
            part: 'pick-volcano',
          },
          {
            d: 'M447 178 L515 177 L516 238 L448 239 Z M452 182 L452 235 L512 234 L511 181 Z',
            fill: 'warm',
            part: 'pick-pizza',
          },
          { d: 'M452 182 L511 181 L512 234 L452 235 Z', stroke: 'thin', part: 'pick-pizza' },
          {
            d: 'M520 111 L588 110 L589 171 L521 172 Z M525 115 L525 168 L585 167 L584 114 Z',
            fill: 'warm',
            part: 'pick-bees',
          },
          { d: 'M525 115 L584 114 L585 167 L525 168 Z', stroke: 'thin', part: 'pick-bees' },
        ],
      },
    ],
    anchors: { mic: [554, 99], teacher: [296, 164] },
  },
  context: {
    regions: [
      // A staff room after school.
      {
        ms: 2600,
        shapes: [
          { d: 'M30 382 C 200 378, 600 386, 770 380', stroke: 'ink' },
          { d: 'M49 47 L161 45 L162 150 L50 152 Z', fill: 'screen' },
          { d: 'M46 44 L164 42 L165 153 L47 155 Z', stroke: 'ink' },
          {
            d: 'M105 43 L106 154 M47 99 L164 97 M40 162 C 80 160, 130 162, 172 160',
            stroke: 'thin',
          },
          {
            d: 'M206 238 C 330 236, 470 240, 592 236 L614 314 C 470 318, 330 314, 184 316 Z',
            stroke: 'ink',
          },
          {
            d: 'M184 316 L185 323 C 330 325, 470 321, 614 321 L614 314 M191 323 L190 380 M607 321 L609 380',
            stroke: 'ink',
          },
          { d: 'M212 324 L213 366 M586 322 L587 365', stroke: 'thin' },
          {
            d: 'M630 268 L772 266 L772 274 L631 276 Z M638 276 L638 381 M766 274 L766 380 M660 92 L758 90 L759 166 L661 168 Z',
            stroke: 'ink',
          },
          {
            d: 'M702 284 L702 372 M694 304 L694 316 M710 304 L710 316 M709 91 L710 167 M701 122 L701 134 M718 122 L718 134',
            stroke: 'thin',
          },
          {
            d: 'M666 232 L688 231 C 689 238, 690 241, 694 246 C 700 254, 698 266, 690 266 L664 266 C 656 266, 654 254, 660 246 C 664 241, 665 238, 666 232 Z',
            stroke: 'ink',
          },
          {
            d: 'M664 228 L690 227 L690 232 L664 233 Z M666 233 L662 237 M692 238 C 704 238, 706 258, 694 260',
            stroke: 'ink',
          },
          { d: 'M661 250 C 670 251, 684 251, 693 249', stroke: 'thin' },
          { d: 'M714 247 L732 246 L731 266 L715 266 Z', fill: 'rose' },
          {
            d: 'M713 246 L733 245 L732 266 L714 266 Z M733 250 C 741 250, 741 261, 732 261 M744 248 L762 247 L761 266 L745 266 Z M762 252 C 770 252, 770 262, 761 262',
            stroke: 'ink',
          },
          {
            d: 'M721 238 C 717 232, 726 228, 722 220 M752 240 C 748 234, 757 230, 753 222',
            stroke: 'thin',
          },
        ],
      },
      // Teachers around a table, with a lesson plan.
      {
        ms: 2600,
        shapes: [
          {
            d: 'M72 316 L134 314 M72 316 L68 236 M76 316 L74 380 M130 315 L132 380',
            stroke: 'ink',
          },
          {
            d: 'M106 178 C 116.1 178, 125 185.9, 125 196 C 125 206.1, 115.1 214, 105 214 C 94.9 214, 88 206.1, 88 196 C 88 185.9, 95.9 178, 106 178 Z',
            stroke: 'ink',
          },
          {
            d: 'M107 197 C 108 200, 111 200, 112 197 M118 196.5 C 119 199.5, 122 199.5, 123 196.5',
            stroke: 'thin',
          },
          {
            d: 'M105 214 C 103 246, 102 284, 104 314 C 120 316, 140 315, 158 317 L156 379 L171 381',
            stroke: 'ink',
          },
          { d: 'M104 232 C 116 246, 128 258, 136 264 L206 271', stroke: 'ink' },
          {
            d: 'M274 167 C 284.1 167, 292 173.9, 292 184 C 292 194.1, 283.1 202, 273 202 C 262.9 202, 256 194.1, 256 184 C 256 173.9, 263.9 167, 274 167 Z M400 160 C 410.1 160, 418 167.9, 418 178 C 418 188.1, 409.1 197, 399 197 C 388.9 197, 382 188.1, 382 178 C 382 167.9, 389.9 160, 400 160 Z M526 166 C 536.1 166, 545 173.9, 545 184 C 545 194.1, 535.1 202, 525 202 C 514.9 202, 509 194.1, 509 184 C 509 173.9, 515.9 166, 526 166 Z',
            stroke: 'ink',
          },
          {
            d: 'M271 185 C 272 188, 275 188, 276 185 M282 184.5 C 283 187.5, 286 187.5, 287 184.5 M392 179 C 393 182, 396 182, 397 179 M403 178.5 C 404 181.5, 407 181.5, 408 178.5 M513 185 C 514 188, 517 188, 518 185 M524 184.5 C 525 187.5, 528 187.5, 529 184.5',
            stroke: 'thin',
          },
          {
            d: 'M273 202 C 271 214, 269 226, 268 238 M400 196 C 399 210, 400 224, 400 238 M527 202 C 529 214, 531 226, 532 238',
            stroke: 'ink',
          },
          {
            d: 'M270 216 C 260 226, 251 238, 248 248 L268 260 M270 216 C 280 226, 289 236, 293 246 L307 258 M530 216 C 520 226, 511 236, 507 246 L493 258 M530 216 C 540 226, 549 238, 552 248 L532 260 M400 212 C 392 222, 384 234, 378 244 L350 246',
            stroke: 'ink',
          },
          { d: 'M400 212 C 409 220, 416 223, 424 226 L449 218', stroke: 'ink' },
          {
            d: 'M449 218 L451.9 217.1 M451.9 217.1 L456.6 210.6 M451.9 217.1 L460 212.2 M451.9 217.1 L461.3 215.8 M451.9 217.1 L459.1 219.1 M450 217.7 L448.9 211.3',
            stroke: 'thin',
          },
          { d: 'M360 254 L442 252 L448 308 L354 310 Z', stroke: 'ink' },
          { d: 'M370 266 L430 265 M369 281 L414 280 M368 296 L426 295', stroke: 'thin' },
        ],
      },
      // Three speech bubbles: a clock, a running figure and a map pin; the picked one is highlighted (parts 'pick-time', 'pick-activity', 'pick-location').
      {
        ms: 2800,
        shapes: [
          {
            d: 'M256 33 C 272.1 32.6, 294.3 38.1, 305.5 46.8 C 316.7 55.5, 323.1 72.4, 323 85 C 322.9 97.6, 316 113.3, 304.8 122.5 C 293.6 131.6, 272.1 140.1, 256 140 C 239.9 139.9, 219.4 130.9, 207.9 121.8 C 196.4 112.6, 186.9 97.1, 187 85 C 187.1 72.9, 197.1 57.6, 208.6 48.9 C 220.1 40.3, 239.9 33.4, 256 33 Z',
            fill: 'warm',
            part: 'pick-time',
          },
          {
            d: 'M400 28 C 416 28.2, 435.7 36.1, 447.4 44.9 C 459 53.8, 469.9 68.9, 470 81 C 470.1 93.1, 459.7 108.9, 448.1 117.8 C 436.4 126.6, 416.4 133.6, 400 134 C 383.6 134.4, 361 128.7, 349.8 119.9 C 338.6 111.1, 332.8 93.7, 333 81 C 333.2 68.3, 340 52.4, 351.2 43.5 C 362.4 34.7, 384 27.8, 400 28 Z',
            fill: 'warm',
            part: 'pick-activity',
          },
          {
            d: 'M544 34 C 560.1 33.9, 581 39, 592.8 47.5 C 604.6 56, 615.1 72.6, 615 85 C 614.9 97.4, 603.9 113.1, 592.1 121.8 C 580.2 130.4, 560.3 136.8, 544 137 C 527.7 137.2, 506 131.9, 494.5 123.2 C 483 114.5, 474.8 97.5, 475 85 C 475.2 72.5, 484.4 56.7, 495.9 48.2 C 507.4 39.7, 527.9 34.1, 544 34 Z',
            fill: 'warm',
            part: 'pick-location',
          },
          {
            d: 'M273.9 125.9 C 292.3 121.6, 307.3 111.6, 312.7 97.9 C 318.1 84.1, 311.8 70.1, 299.7 59.6 C 287.5 49.2, 269.3 41.7, 249.8 43.2 C 230.3 44.7, 213.8 54, 204.8 66.3 C 195.7 78.6, 196.8 93.2, 205.7 105.2 C 214.6 117.3, 230.8 126.3, 249.9 127.8 C 255.6 135.9, 262 143.9, 269 152 C 271.3 143.3, 273 134.6, 273.9 125.9 Z',
            stroke: 'ink',
          },
          {
            d: 'M410.2 124.3 C 429.7 121.8, 444.6 111, 452.2 98.5 C 459.9 85.9, 459.3 71.2, 448.8 59.3 C 438.4 47.5, 420.8 39.3, 401 39 C 381.3 38.8, 364 47.4, 353.1 58.7 C 342.3 70, 338.9 84.5, 346.1 97.5 C 353.3 110.6, 368.4 121.1, 387.7 124.1 C 390.5 132, 393.9 140, 398 148 C 402.7 140.1, 406.8 132.2, 410.2 124.3 Z',
            stroke: 'ink',
          },
          {
            d: 'M548 127.9 C 567.3 126.9, 583.9 118.3, 593.4 106.5 C 602.8 94.7, 605.6 80, 597 67.2 C 588.4 54.3, 571.2 46.4, 552.1 44.4 C 533 42.5, 513.3 46.6, 500.2 57.2 C 487 67.9, 484.1 82.7, 488.7 95.9 C 493.3 109.1, 506 120.7, 524.2 125.5 C 525.8 134.3, 528.1 143.1, 531 152 C 537.3 143.9, 543 135.9, 548 127.9 Z',
            stroke: 'ink',
          },
          {
            d: 'M256 63 C 268.9 63, 280 73.1, 280 86 C 280 98.9, 267.9 109, 255 109 C 242.1 109, 232 98.9, 232 86 C 232 73.1, 243.1 63, 256 63 Z',
            stroke: 'ink',
          },
          { d: 'M256 86 L247 80 M256 86 L263 71', stroke: 'ink' },
          {
            d: 'M256 67 L256 71 M276 86 L272 86 M256 106 L256 102 M236 86 L240 86',
            stroke: 'thin',
          },
          {
            d: 'M409 54 C 412.9 54, 416 57.1, 416 61 C 416 64.9, 411.9 68, 408 68 C 404.1 68, 402 64.9, 402 61 C 402 57.1, 405.1 54, 409 54 Z',
            stroke: 'ink',
          },
          {
            d: 'M405 69 C 402 76, 399 83, 395 90 M403 74 L414 82 L422 74 M403 74 L392 81 L384 88 M395 90 L410 95 L405 109 M395 90 L391 102 L377 103',
            stroke: 'ink',
          },
          { d: 'M362 72 L374 72 M358 83 L370 83 M362 94 L372 94', stroke: 'thin' },
          {
            d: 'M544 108 C 537 98, 529 89, 529 77 C 529 68, 536 61, 544 61 C 552 61, 559 68, 559 77 C 559 89, 551 98, 544 108 Z',
            stroke: 'ink',
          },
          {
            d: 'M544 70.5 C 547.1 70.5, 549.5 72.9, 549.5 76 C 549.5 79.1, 546.1 81.5, 543 81.5 C 539.9 81.5, 538.5 79.1, 538.5 76 C 538.5 72.9, 540.9 70.5, 544 70.5 Z M531 109 C 536 106, 552 106, 557 109 C 552 112, 536 112, 531 109 Z',
            stroke: 'thin',
          },
          {
            d: 'M256 33 C 272.1 32.6, 294.3 38.1, 305.5 46.8 C 316.7 55.5, 323.1 72.4, 323 85 C 322.9 97.6, 316 113.3, 304.8 122.5 C 293.6 131.6, 272.1 140.1, 256 140 C 239.9 139.9, 219.4 130.9, 207.9 121.8 C 196.4 112.6, 186.9 97.1, 187 85 C 187.1 72.9, 197.1 57.6, 208.6 48.9 C 220.1 40.3, 239.9 33.4, 256 33 Z',
            stroke: 'thin',
            part: 'pick-time',
          },
          {
            d: 'M400 28 C 416 28.2, 435.7 36.1, 447.4 44.9 C 459 53.8, 469.9 68.9, 470 81 C 470.1 93.1, 459.7 108.9, 448.1 117.8 C 436.4 126.6, 416.4 133.6, 400 134 C 383.6 134.4, 361 128.7, 349.8 119.9 C 338.6 111.1, 332.8 93.7, 333 81 C 333.2 68.3, 340 52.4, 351.2 43.5 C 362.4 34.7, 384 27.8, 400 28 Z',
            stroke: 'thin',
            part: 'pick-activity',
          },
          {
            d: 'M544 34 C 560.1 33.9, 581 39, 592.8 47.5 C 604.6 56, 615.1 72.6, 615 85 C 614.9 97.4, 603.9 113.1, 592.1 121.8 C 580.2 130.4, 560.3 136.8, 544 137 C 527.7 137.2, 506 131.9, 494.5 123.2 C 483 114.5, 474.8 97.5, 475 85 C 475.2 72.5, 484.4 56.7, 495.9 48.2 C 507.4 39.7, 527.9 34.1, 544 34 Z',
            stroke: 'thin',
            part: 'pick-location',
          },
          { d: 'M365 270.5 C 384 271.5, 416 270.5, 436 269.5', stroke: 'thin', part: 'pick-time' },
          {
            d: 'M364 285.5 C 383 286.5, 400 285.5, 420 284.5',
            stroke: 'thin',
            part: 'pick-activity',
          },
          {
            d: 'M363 300.5 C 382 301.5, 412 300.5, 432 299.5',
            stroke: 'thin',
            part: 'pick-location',
          },
        ],
      },
    ],
    anchors: { bubbles: [400, 85], plan: [401, 281] },
  },
};
