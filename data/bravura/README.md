# Bravura

The sheet music Anthem draws uses eight glyphs from [Bravura](https://github.com/steinbergmedia/bravura), the music font Steinberg made for the SMuFL standard: the treble clef, the time-signature digits 3 and 4, the filled and open note heads, the sharp, the flat and the quarter rest.

- Copyright © 2015, Steinberg Media Technologies GmbH (http://www.steinberg.net/), with Reserved Font Name "Bravura".
- Licence: the SIL Open Font License, Version 1.1, in full in [`OFL.txt`](OFL.txt). It allows the outlines to be bundled with software as long as the copyright notice and the licence travel with every copy; the site serves the licence at `/licences/bravura-ofl.txt` and credits the font on its Glossary page.
- Source: `redist/otf/Bravura.otf` at commit `37b194378b710cc40e406ab6c4b07608bb9548ae`.

The outlines are in `src/anthem/glyphs.ts`, copied from the font unchanged apart from rounding to whole font units. They are a part of the font, not a font: nothing here is called Bravura or installs as one. The font file itself is not in this repository. To take the glyphs again from a newer Bravura, read each one's outline with a font library (opentype.js will do) and write its path commands in font units, y upwards, into that file.
