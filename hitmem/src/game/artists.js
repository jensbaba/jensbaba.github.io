// THE STREET ARTISTS. Fourteen people who are out here to be seen, or who simply are the way they are. Their looks are built from the same body and the same
// wardrobe as everybody else's (plus costume.js), and they share the bones and clips of the plain man and woman. What they do is in acts.js.
//   temper { warm    how gladly they take to somebody who watches, 0..1
//            nerve   how little it takes to upset them, 0..1
//            like    clips when you please them            sour     clips when you do not
//            greet   clips when you come near              mirror   the mime: does what you do
//            hands   gestures with whatever is in them   still, asleep   stands stock-still; walks in their sleep }
//   gait   { walk, run: clips they go by; v: metres a second }
import { PAL } from '../style.js';
import { mix } from '../kit.js';
import { stiltClips, STILT } from '../stilts.js';

const fair = mix(PAL.skinB, PAL.cream, .22), rosy = mix(mix(PAL.skinB, PAL.cream, .12), PAL.rust, .08), golden = mix(PAL.skinB, PAL.ochre, .12), olive = mix(PAL.skinA, PAL.ochre, .16), tan = mix(PAL.skinA, PAL.umber, .18), brown = mix(PAL.skinA, PAL.umber, .46), deep = mix(PAL.skinA, PAL.umber, .68);
const black = mix(PAL.hairA, PAL.ink, .60), grey = mix(PAL.steel, PAL.bone, .30), silver = mix(PAL.bone, PAL.steel, .28), chestnut = mix(PAL.hairB, PAL.umber, .45), ginger = mix(PAL.rust, PAL.ochre, .35);
const scarlet = mix(PAL.red, PAL.oxblood, .22), wine = mix(PAL.oxblood, PAL.red, .22), teal = mix(PAL.copper, PAL.glassTeal, .55), royal = mix(PAL.denim, PAL.glassBlue, .45), mustard = mix(PAL.cab, PAL.ochre, .45), plum = mix(PAL.oxblood, PAL.navy, .45), rose = mix(PAL.red, PAL.cream, .55), sky = mix(PAL.steel, PAL.white, .45), mint = mix(PAL.copper, PAL.cream, .45);
const bronze = mix(PAL.umber, PAL.ochre, .42), dullBronze = mix(bronze, PAL.umber, .35);

export const ARTISTS = {
  // Proud and gracious, two and a half metres of it. Bows to everybody and never hurries.
  'act:stilts': { base: 'man', size: 1, gait: { walk: 'walk', run: 'run', v: .80, vr: 1.9 }, stilts: true, temper: { warm: .7, nerve: .25, greet: ['stiltTip'], like: ['stiltBow', 'stiltTip'], sour: ['stiltScold'] }, look: {
    cloth: scarlet, lapel: PAL.ink, lining: mustard, neckwear: 'open', shirt: PAL.white, bow: PAL.ink, hem: .700, flare: .030, trousers: PAL.white, stilts: { cloth: PAL.white, band: scarlet, wood: PAL.sand, high: STILT }, hat: 'top', hatCol: PAL.ink, hatTrim: scarlet, gloves: PAL.white,
    skin: tan, hair: black, hairStyle: 'crop', moustache: true, limb: .95, hand: { long: 1.08 }, face: { base: 'aquiline', seed: 501, age: .34 } } },
  // Says nothing, copies everything.
  'act:mime': { base: 'woman', size: .985, gait: { walk: 'walkLight', v: 1.05 }, temper: { warm: .6, nerve: .3, mirror: true, greet: ['h_wave'], like: ['a_blush', 'h_bow'], sour: ['a_tears', 'a_huff'] }, look: {
    cut: 'pull', cloth: PAL.white, stripes: [PAL.ink, .040], lining: PAL.bone, hem: .800, collar: 'crew', band: PAL.ink, braces: scarlet, trousers: PAL.ink, trainers: PAL.ink, sole: PAL.ink, gloves: PAL.white, hat: 'beret', hatCol: PAL.ink,
    skin: mix(PAL.white, PAL.skinB, .10), rouge: rose, tear: PAL.ink, hair: black, hairStyle: 'bob', limb: .95, neck: .96, face: { base: 'heart', seed: 512, lip: PAL.red, browCol: PAL.ink } } },
  // All of one metal. Endless patience, and a memory for coins.
  'act:bronze': { base: 'man', size: 1.02, gait: { walk: 'walkHeavy', v: .95 }, gloss: .42, temper: { warm: .5, nerve: .1, still: true, greet: [], like: ['a_statueNod'], sour: [] }, look: {
    cloth: bronze, lapel: dullBronze, lining: dullBronze, shirt: bronze, tie: dullBronze, hem: .600, trousers: dullBronze, shoes: dullBronze, hat: 'brim', hatCol: bronze, hatTrim: dullBronze, skin: mix(bronze, PAL.ochre, .22), gloves: mix(bronze, PAL.ochre, .22), hair: dullBronze, hairStyle: 'crop', beard: .0075, moustache: true, beardCol: dullBronze,
    face: { base: 'strong', seed: 523, age: .5, browCol: dullBronze, lip: bronze } } },
  // Runs until the spring is empty, and then somebody has to turn the key.
  'act:toy': { base: 'woman', size: .95, gait: { walk: 'a_toy_walk', v: .85 }, temper: { warm: .8, nerve: .15, greet: ['a_toyWave'], like: ['a_toyWave', 'a_toyNod'], sour: ['a_toyDown'] }, look: {
    cloth: royal, facing: scarlet, belt: PAL.white, lining: scarlet, roll: PAL.white, medals: mustard, hem: .560, flare: .055, trousers: PAL.white, boots: PAL.ink, hat: 'top', hatCol: scarlet, hatTrim: mustard, gloves: PAL.white, skin: mix(rosy, PAL.white, .25), rouge: scarlet, hair: ginger, hairStyle: 'bob', face: { base: 'round', seed: 534, lip: PAL.red } } },
  // A whole orchestra, and no rest between the pieces.
  'act:band': { base: 'man', size: .99, gait: { walk: 'a_band_walk', v: 1.0 }, temper: { warm: .95, nerve: .1, greet: ['a_bandNod'], like: ['a_bandNod'], sour: ['a_bandNod'], fear: [], hands: true }, look: {
    cloth: mustard, lapel: PAL.bottle, lining: scarlet, neckwear: 'open', shirt: PAL.cream, bow: scarlet, hem: .770, belly: .030, patches: [scarlet, teal, PAL.cream, plum], drum: [scarlet, PAL.cream, PAL.ochre], trousers: PAL.bottle, shoes: PAL.umber, hat: 'round', hatCol: PAL.umber, hatTrim: PAL.ink,
    skin: rosy, hair: ginger, hairStyle: 'curls', beard: .0125, moustache: true, limb: 1.05, neck: 1.06, hand: { fat: 1.08 }, face: { base: 'round', seed: 545, age: .4, browCol: ginger } } },
  // Loves the moment before, more than the trick itself.
  'act:magic': { base: 'man', size: 1.03, gait: { walk: 'walkProud', v: 1.1 }, temper: { warm: .5, nerve: .45, greet: ['tipHat'], like: ['a_flourish', 'h_bow'], sour: ['a_huff'] }, look: {
    cloth: mix(PAL.ink, plum, .25), lapel: plum, lining: plum, neckwear: 'open', shirt: PAL.white, bow: PAL.white, hem: .800, cape: [PAL.ink, scarlet], trousers: PAL.ink, shoes: PAL.ink, hat: 'top', hatCol: PAL.ink, hatTrim: plum, gloves: PAL.white,
    skin: olive, hair: black, hairStyle: 'part', hairAlt: PAL.slate, moustache: true, limb: .95, neck: .97, hand: { long: 1.10, fat: .93 }, face: { base: 'long', seed: 556, age: .3 } } },
  // Slow, soft, in no hurry at all; the bubbles do the talking.
  'act:bubbles': { base: 'woman', size: 1.02, gait: { walk: 'walkEasy', v: 1.05 }, temper: { warm: .95, nerve: .05, greet: ['a_softWave'], like: ['a_softWave', 'laugh'], sour: ['shrug'] }, look: {
    cut: 'pull', cloth: mint, stripes: [rose, .060], lining: PAL.cream, hem: .700, bulk: .012, collar: 'crew', band: mustard, trousers: mustard, trainers: PAL.cream, sole: rose, hat: 'sun', hatCol: PAL.sand, hatTrim: rose, scarf: mix(royal, PAL.white, .3),
    skin: deep, hair: mix(black, PAL.umber, .3), hairAlt: PAL.rust, hairStyle: 'locs', limb: .98, hand: { long: 1.05, nails: rose }, face: { base: 'oval', seed: 567, age: .2, F: { lip: 1.3, noseW: 1.1 } } } },
  // Shy, except for one thing: standing very still until somebody walks past.
  'act:bush': { base: 'man', size: .97, gait: { walk: 'a_sneak_walk', v: .75 }, temper: { warm: .4, nerve: .7, still: true, greet: [], like: ['a_giggle'], sour: ['a_shrink'] }, look: {
    cut: 'pull', cloth: mix(PAL.bottle, PAL.ochre, .20), lining: PAL.umber, hem: .560, bulk: .006, collar: 'hood', cord: mix(PAL.bottle, PAL.umber, .3), hoodUp: mix(PAL.bottle, PAL.ochre, .20), under: PAL.umber, band: mix(PAL.bottle, PAL.umber, .3), leaves: [mix(PAL.bottle, PAL.ochre, .30), mix(PAL.bottle, PAL.copper, .35), mix(PAL.bottle, PAL.ochre, .52), mix(PAL.bottle, PAL.cream, .12)], hat: 'leaves', hatCol: mix(PAL.bottle, PAL.ochre, .38), hatTrim: mix(PAL.bottle, PAL.copper, .30),
    trousers: mix(PAL.umber, PAL.bottle, .35), shoes: PAL.umber, gloves: mix(PAL.bottle, PAL.umber, .35), skin: fair, hair: chestnut, hairStyle: 'bald', limb: .96, face: { base: 'snub', seed: 578, browCol: chestnut } } },
  // Half asleep since Tuesday.
  'act:dreamer': { base: 'man', size: .985, gait: { walk: 'a_sleep_walk', v: .78 }, temper: { warm: .3, nerve: .2, asleep: true, greet: ['yawn'], like: ['yawn'], sour: ['rub'] }, look: {
    cut: 'pull', cloth: sky, stripes: [royal, .034], lining: PAL.white, hem: .690, bulk: .010, collar: 'shirt', collarCol: sky, under: sky, band: royal, trousers: sky, jeans: true, trainers: wine, sole: PAL.cream, hat: 'nightcap', hatCol: sky, hatTrim: PAL.white,
    skin: golden, hair: black, hairStyle: 'fringe', limb: .97, face: { base: 'soft', seed: 589, age: .35, stubble: .14 } } },
  // The street is the stage, the stage is too small.
  'act:diva': { base: 'woman', size: 1.05, gait: { walk: 'a_grand_walk', v: .98 }, temper: { warm: .8, nerve: .8, greet: ['a_handKiss'], like: ['a_curtsey', 'a_handKiss'], sour: ['a_faint', 'a_huff'] }, look: {
    cloth: wine, facing: mustard, belt: mustard, lining: plum, roll: wine, medals: mustard, hem: .270, bulk: .016, belly: .020, box: .024, flare: .080, trousers: PAL.ink, boots: PAL.ink, gloves: PAL.cream, skin: brown, hair: black, hairStyle: 'high', limb: 1.10, neck: 1.06, hand: { fat: 1.06, long: 1.03 }, ears: true, face: { base: 'broad', seed: 590, age: .35, F: { lip: 1.35, noseW: 1.1 }, lip: scarlet } } },
  // Has seen it done better, and stays to the end every time.
  'act:critic': { base: 'man', size: 1.0, gait: { walk: 'walkHandsBehind', v: 1.05 }, temper: { warm: .12, nerve: .9, greet: ['a_measure'], like: ['a_grudge'], sour: ['a_huff', 'a_shoo'], hands: true }, look: {
    cloth: PAL.soot, lapel: PAL.ink, lining: plum, neckwear: 'roll', shirt: plum, scarf: mustard, hem: .540, trousers: PAL.ink, shoes: PAL.ink, hat: 'brim', hatCol: PAL.soot, hatTrim: plum, glasses: 'clear', frames: scarlet, skin: fair, hair: silver, hairStyle: 'crop', limb: .90, neck: .93, hand: { bone: 1, long: 1.08, fat: .9 }, face: { base: 'long', seed: 602, age: .72, long: .012, browCol: grey } } },
  // Seventy-eight, and the music in the headphones is excellent.
  'act:skater': { base: 'woman', size: .955, gait: { walk: 'a_skate', run: 'a_skate', v: 2.1 }, lift: .072, temper: { warm: 1, nerve: .1, greet: ['a_skateWave'], like: ['a_spin', 'a_skateWave'], sour: ['shrug'] }, look: {
    cut: 'zip', cloth: mix(PAL.red, plum, .45), sleeves: mustard, trim: mustard, zip: PAL.white, lining: PAL.white, hem: .822, bulk: .008, box: .016, cinch: .010, collar: 'stand', pockets: 'none', band: PAL.white, hat: 'band', hatCol: mustard, glasses: 'dark', trousers: mix(PAL.red, plum, .45), trainers: PAL.white, sole: mustard, skates: { wheel: teal },
    skin: rosy, hair: silver, hairAlt: PAL.steel, hairStyle: 'part', ears: true, limb: .97, hand: { bone: .8, fat: .94, nails: scarlet }, face: { base: 'gentle', seed: 613, age: .85, lip: scarlet, browCol: silver } } },
  // Conducts the traffic, the crowd and the weather. All three are late.
  'act:conductor': { base: 'man', size: 1.015, gait: { walk: 'a_baton_walk', v: 1.15 }, temper: { warm: .6, nerve: .55, greet: ['a_cueYou'], like: ['h_bow', 'a_cueYou'], sour: ['a_shoo', 'a_huff'], hands: true }, look: {
    cloth: PAL.ink, lapel: PAL.soot, lining: mix(PAL.slate, PAL.ink, .6), neckwear: 'open', shirt: PAL.white, bow: PAL.white, hem: .700, flare: .022, trousers: PAL.soot, shoes: PAL.ink, skin: golden, hair: silver, hairAlt: PAL.white, hairStyle: 'wild', limb: .94, neck: .96, hand: { long: 1.08, bone: .6 }, face: { base: 'narrow', seed: 624, age: .68, browCol: silver } } },
  // Knows every pigeon personally, people not so much.
  'act:pigeons': { base: 'woman', size: .96, gait: { walk: 'walkEasy', v: .95 }, temper: { warm: .35, nerve: .6, greet: ['a_hush'], like: ['a_softWave'], sour: ['a_shoo', 'a_shrink'] }, look: {
    cut: 'zip', cloth: mix(PAL.slate, teal, .30), trim: PAL.umber, zip: PAL.ochre, lining: PAL.umber, hem: .600, bulk: .020, box: .026, patches: [PAL.umber, mix(royal, PAL.slate, .4), mix(PAL.brick, PAL.umber, .3), PAL.sand], collar: 'shirt', under: mustard, pockets: 'cargo', satchel: PAL.umber, scarf: mix(PAL.brick, PAL.sand, .2), hat: 'bucket', hatCol: mix(PAL.umber, PAL.sand, .35), hatTrim: mix(PAL.umber, PAL.sand, .25),
    trousers: mix(PAL.umber, PAL.slate, .4), boots: PAL.umber, skin: mix(golden, PAL.sand, .2), hair: grey, hairStyle: 'long', hand: { bone: .7 }, gloves: PAL.umber, face: { base: 'wide', seed: 635, age: .7, browCol: grey } } },
};

const CAP = 3; // of each there is one at a time; the rest is room for a change of scene
/** Adds them to the people the crowd knows. */
export function registerArtists(people) {
  const tall = {};
  for (const [kind, A] of Object.entries(ARTISTS)) {
    const base = people[A.base], shine = A.gloss; if (!base) continue;
    const build = (lod) => { const b = base.build(lod, A.look); if (shine) for (let i = 1; i < b.F.n; i += 2) b.F.a[i] = Math.max(b.F.a[i], shine); return b; };
    people[kind] ??= { bones: base.bones, clips: A.stilts ? (tall[A.base] ??= stiltClips(base)) : base.clips, stride: base.stride, build, cap: CAP, rare: true, size: A.size, lift: A.lift || 0, gait: A.gait, temper: A.temper, ...(A.stilts && { radius: 2.2 }) };
  }
  return people;
}
