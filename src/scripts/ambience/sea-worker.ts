// Sea life's painter off the page's thread (D84): art.ts starts this worker where the browser can
// paint in one (OffscreenCanvas), and sends it jobs; the walls and cut-outs come back as images.
import { serve } from './kit.ts';
import { paint } from './sea.ts';

serve(paint);
