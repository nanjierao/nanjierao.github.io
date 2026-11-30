// Memory pieces' painter off the page's thread (D84): art.ts starts this worker where the browser
// can paint in one (OffscreenCanvas), and sends it jobs; the cascades come back as images.
import { serve } from './kit.ts';
import { paint } from './pieces.ts';

serve(paint);
