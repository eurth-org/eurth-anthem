// What this tool is called and where it lives. Read at build time only: astro.config.mjs, the
// frontmatter of .astro pages, tests and tools/. Never import this from a Svelte component or a
// <script>: it pulls in the list of every Eurth tool, and browser code must not carry that
// (HANDBOOK.md, Launch). Hand the component what it needs as props instead.
import { defineSite } from '@eurth/style/build';

export const site = defineSite({
  // The subdomain, and the tool's id in @eurth/style's tools.json.
  id: 'anthem',
  name: 'Anthem',
  url: 'https://anthem.eurth.org',
  title: 'Anthem: free online national anthem maker for worldbuilders',
  description: 'A free online national anthem maker for worldbuilders: original lyrics for your fictional nation in a real hymn metre, with a tune to sing them to. Runs in your browser; no account, no AI.',
  tagline: 'Words for your anthem',
  // What Anthem does, for the About window on every page. It has no keyboard shortcuts of its
  // own, so there is no "keys".
  about: [
    'Name your country, pick what it sings of and in what mood, and choose a metre and a rhyme scheme. Anthem writes verses and a chorus that scan, fits in your own words where the beat allows (the capital, a river, a hero), and adds a tune to sing them to.',
    'No language model is involved: the lines come from phrase banks written for Anthem, each checked for syllables, stress and a true rhyme. Edit lines lets you write a line again, lock it or type over it. Play the tune, sing along as the syllables light up, and print the sheet music.',
  ],
  pages: [
    { href: '/', label: 'Generator' },
    { href: '/examples/', label: 'Examples' },
    { href: '/guide/', label: 'Guide' },
    { href: '/glossary/', label: 'Glossary' },
  ],
  repo: 'https://github.com/eurth-org/eurth-anthem',
  // The tune can be played: the footer offers the sound switch.
  sound: true,
  ogAlt: 'Anthem, by Eurth, at anthem.eurth.org: its mark, a music note carrying the Eurth yurt, beside the first verse and chorus of a national anthem on a lyric sheet.',
  llms: `## How it writes

Anthem writes with a grammar, a seeded random number generator and phrase banks written for it. No language model or writing service is involved, and no real anthem, hymn or song is quoted or adapted. Every line is checked against its hymn metre (syllables and stress) and its rhyme scheme with the CMU Pronouncing Dictionary, which is bundled with the site.

Anthem also writes a tune for the words (one line of melody, a note to a syllable, by rule), plays it in the browser, shows the words karaoke-style, and prints it as sheet music. Nothing listens: there is no microphone.`,
});
