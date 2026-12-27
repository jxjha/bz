# Sabarmati Riverfront, west lower promenade at Atal Bridge: reference pack

For procedural modelling: golden hour, northbound rider, river on the right. Compiled 2026-12-27.

**Evidence tags**
- **[V]** stated by a source. The pages were blocked here, so these come from search-result extracts of the linked page, not a full read.
- **[P]** observed in a photo that was opened and looked at (photo IDs below).
- **[C]** computed here.
- **[E]** estimate scaled from a photo. Expect about +/-25%.
- **[U]** unverified: general knowledge or a design suggestion. Replace it if better evidence turns up.

**Gaps that matter**
- Seven photos were seen, not the 8-15 planned (Commons throttled image downloads).
- There is **no daylight photo of the bridge** and **no daylight photo of the promenade at the bridge itself**.
- OpenStreetMap (Overpass) was unreachable. Bearings come from published bridge coordinates and photo geotags.

## Photos seen

| ID | Photo | Shows |
|---|---|---|
| A | [Ahmedabad Riverfront.JPG](https://commons.wikimedia.org/wiki/File:Ahmedabad_Riverfront.JPG) (2012) | Lower promenade by day: wall, lamps, trees, paving. Patang tower ahead. Best promenade reference. |
| B | [Atal Bridge 06](https://commons.wikimedia.org/wiki/File:Sabarmati_riverfront_and_Atal_Pedestrian_Bridge_06.jpg) (Dec 2022, night) | Close view from the west bank, just south of the bridge. Best truss reference. |
| C | [Atal Bridge 09](https://commons.wikimedia.org/wiki/File:Sabarmati_riverfront_and_Atal_Pedestrian_Bridge_09.jpg) (Dec 2022, night) | South elevation from the west bank, about 200 m south. Best profile and fabric order. |
| D | [River Cruise at Atal Bridge](https://commons.wikimedia.org/wiki/File:River_Cruise_at_Atal_Pedestrian_Bridge.jpg) (Aug 2023, night) | Truss, deck edge, cruise boat |
| E | [Panoramic view June 28 2015](https://commons.wikimedia.org/wiki/File:Panoramic_view_of_Sabarmati_Riverfront_June_28_2015,_Ahmedabad.jpg) | River surface, far wall and skyline in warm low light |
| F | [Aerial shot, Oct 2025](https://commons.wikimedia.org/wiki/File:Aerial_shot_of_Ahmedabad_city,_the_Sabarmati_river,_and_bridges.jpg) | River plan, colour, other bridges. Taken from well north of the site. |
| G | [Riverfront in evening](https://commons.wikimedia.org/wiki/File:Sabarmati_Riverfront_in_evening.jpg) (2019) | Dusk sky, river parapet. Geotag is about 7 km north of the bridge. |

IDs B and C: the local filenames `9.jpg` and `12.jpg` are list positions, not the Commons numbers 06 and 09.

## 1. Atal Bridge

**Dimensions**
- [V] 300 m long, 10-14 m wide, widest in the middle; 2,600 t of steel pipe. [Wikipedia](https://en.wikipedia.org/wiki/Atal_Pedestrian_Bridge), [DNA](https://dnaindia.com/india/photo-gallery-atal-bridge-inaugurated-in-ahmedabad-know-all-about-the-iconic-bridge-on-sabarmati-river-pm-modi-2980096/atal-bridge-300m-long-and-14m-wide-2980099)
- [V] Longest span 100 m. Wikipedia's infobox says 4 piers in water; its text says "single span with two additional foundations"; an official quoted in the press says three spans. Photo C supports **three spans on two river piers**.
- [E] Deck to top chord 8-10 m, scaled from people in B. No published height was found.

**Cross-section and truss**
- [V] The cross-section is a rhombus, kite-like; truss depth varies along the length; it sits on spherical bearings at the ends.
- [P: B, D] The rhombus reads as **four chords**: one top tube at the apex, one bottom tube at the lower apex, and two deck-edge tubes at the widest points. The deck runs across the waist, so people walk inside the upper triangle.
- [P: B, D] The two upper faces lean inwards to the top tube. The two lower faces lean inwards to the bottom tube.
- [P: B, D] Each face is a lattice of steep, near-vertical members and long shallower diagonals that cross them. The crossings make tall diamonds and triangles. It is not a plain Warren zigzag.
- [P: B] Members are smooth round tubes with welded joints and no gusset plates. Chords are visibly the thickest. [E] Chords 0.8-1.0 m, diagonals 0.4-0.5 m diameter.

**Profile along the length** [P: B, C]
- The top chord is one long smooth arch, highest near mid-river and falling to both banks.
- The deck also arches, but more gently.
- The bottom chord does the opposite of a hanging belly: it is **high and shallow under mid-span and drops towards the water near the banks**.
- So the upper half is deepest at mid-river and the lower half is deepest near the banks. This sweep is the bridge's signature.

**Piers** [P: B, C]
- Two in the river, near the third points. Each is a **splayed V of slim round struts** rising from one small base at the waterline. B shows several struts per base, so model four.
- They are the same pale steel as the truss. There are no solid concrete columns in the river spans.

**Colour**
- [P] Pale and near-white under coloured light. [U] Daylight paint `#E6E6E1`, shade side `#A9ADB0`.

**Fabric**
- [V] Colourful kite-inspired fabric panels. [Assystem](https://assystem.com/en/references/design-and-construction-supervision-of-bridge-in-india) calls them kite-shaped tensile fabric.
- [P: B, C, D] It is **not a continuous roof**. Separate small sails sit high in the truss, about one per bay per face, with concave edges and a point aimed down at a floodlight. Open sky shows between them.
- [P: C] South face, west to east, as seen by a northbound rider: yellow, peach, teal, yellow, coral, peach, blue, yellow, blue, peach, teal, coral, yellow, teal, peach, blue, yellow, blue, peach, coral, yellow. The far east end is too small to read. The first few at the west end are the least certain.
- [P: C, D] The north-face sails, seen through the gaps, are mostly orange, red and maroon.
- Sampled from night photos, so lit and oversaturated: yellow `#D8BA03`, peach `#FDCF90`, amber `#FBB45A`, coral `#F47F5A`, teal `#41B9A8`, blue `#526BAD`.
- [U] Suggested daylight albedo: yellow `#E3B81E`, peach `#E8A66A`, coral `#D9654A`, teal `#2F9E8C`, blue `#2F66B5`, maroon `#8E3A34`. Make it slightly translucent so it glows when back-lit.

**Railing and deck**
- [V] Railing of stainless steel and glass. [P: B, D] From below, the horizontal steel rails dominate and the glass barely shows.
- [V] Two food kiosks, 14 seat-planters, four glass floor panels of 24 sq m each, and a kinetic selfie structure. [Gujarat Tourism](https://www.gujarattourism.com/central-zone/ahmedabad/atal-bridge.html)
- [P: D] Small shrubs or trees are visible on the deck.
- Deck floor material: not established.

**Lighting** [P: B, C, D]
- Colour-changing wash on the upper tubes (cyan, violet and green all seen), warm white floodlights at the base of each sail, and a dotted LED line along the deck edge. The lower truss stays mostly unlit grey.
- At golden hour, use only a faint deck-edge line and a few warm sail lights.

## 2. Lower promenade

**Layout**
- [V] 6-18 m wide depending on location; one project slideshow gives 11 m and 6 m sections. [Riverfront page](https://en.wikipedia.org/wiki/Sabarmati_Riverfront), [slideshow](https://www.slideshare.net/slideshow/river-front-development-75862095/75862095). Width at the bridge itself is not established; use 11 m.
- [V] Built just above the water, for pedestrians and cyclists only. A scooter here is game licence.
- [V] Railings along the river edge, paved walkway, benches, trees; 31 ghats; stairs and ramps at intervals and under every bridge. [Official FAQ](https://sabarmatiriverfront.com/faq.html)

**Retaining wall** [P: A]
- Bare, unpainted in-situ concrete, vertical, very long and uninterrupted. It carries a regular grid: two or three horizontal joints and frequent vertical panel lines. Weathering streaks run down it, with occasional rust-orange stains.
- Sampled: see the table in section 8.
- [E] 6.5-7.5 m high in A. [V] One presentation gives 4.5-9.0 m. Use 6.5 m.
- [P: A, E] The top is a plain straight edge with trees and buildings showing above.

**Paving** [P: A]
- Pale cream-beige, large rectangular slabs with thin joints, laid plain. No bold pattern. Shallow puddles collect on it. Material not identified.

**Lamps** [P: A]
- Plain black round poles in one long straight row, with a thicker lower section. The head is a **flat pale disc on splayed black arms, like a shallow inverted cone**.
- [E] 5-6 m tall, one per tree or so, about 8-10 m apart.

**Trees and bins** [P: A]
- One row near the wall. Young slender trees, each in a **tall black square mesh guard** on a round concrete pad.
- Bright blue litter bins hang on some of the guards.
- A is from 2012, so the trees are now [U] probably mature enough to shade the wall, and the guards may be gone.

**River edge**
- [P: G] A solid low concrete parapet with a smooth rounded coping, but about 7 km north of the site.
- [V] The FAQ says railings. The form at the bridge is **not established**. A safe choice is a low concrete kerb with a simple dark steel rail.

## 3. River

- [V] Channel width 263 m in one source, 275 m in others.
- [P: F] Grey-green, `#8D9186` from the air under haze. [P: E] Dark slate-brown from low down, `#695F5E`, with pale sky glints.
- [P: B, C, E] Small wind ripples everywhere, with no mirror surface and no large waves. Reflections are long broken vertical streaks.
- [P: B, E] The far bank is the same system: a long level pale concrete wall, lit `#E2BF97` in low sun, over a darker strip at the waterline `#9F7654`, with a row of small trees in front.
- [P: D] A white two-deck cruise boat, "Akshar River Cruise", works the river here. It is a strong moving prop.

## 4. Skyline and bridges

- [P: E] Far bank: a continuous belt of dark green trees above the wall, then mid-rise blocks of roughly 5-10 storeys, in white, cream and brick-orange, with gaps between them. There are no towers or glass skyline. The bank is not named in the caption; the evening-lit wall suggests the east bank.
- [P: A] **Patang**, the mushroom-shaped revolving-restaurant tower: pale concrete shaft, inverted cone and a round banded drum. It is the one unmistakable skyline landmark. [U] It stands by Nehru Bridge on the west bank, so ahead and slightly left for the rider, roughly 1.1 km away.
- [C] Looking north from Atal: Ellis Bridge at 640 m, Nehru Bridge at 1,160 m.
- [V] Ellis Bridge: 1892 steel bowstring arch truss, with concrete road bridges added on both sides in 1997. [Wikipedia](https://en.wikipedia.org/wiki/Ellis_Bridge)
- [V] Sardar Bridge is on the opposite side of Atal from Ellis, so it is behind the rider. [U] About 500-600 m south, a plain concrete girder road bridge. No coordinates found.
- [P: F] The other city bridges are low flat concrete girders on short thick piers. The river bends gently, so the far north view closes on haze and trees.

## 5. Planting and people

- [P: A] Foliage in the row includes fine feathery compound leaves, consistent with neem, and one broader-leaved species. No species list was found.
- [U] For the upper level: neem, peepal, gulmohar, ashoka, palms, clipped hedges.
- [U] Crowd: families, couples, joggers, cyclists. Mostly shirts and trousers or jeans, kurtas, salwar-kameez with dupatta, some saris. Snack and balloon sellers belong on the upper level. In late December add light sweaters and shawls.
- [P: D] The boat and deck carry steady groups in the evening.

## 6. Orientation and sun

**Bearing** [C]
- Atal centre 23.01647, 72.57545; Ellis 23.02222, 72.57528; Nehru 23.02694, 72.57472.
- Atal to Ellis 358 degrees, Ellis to Nehru 354 degrees.
- A line through 14 west-bank photo geotags just south of the bridge gives 5 degrees. These are phone positions, so treat it as +/-5.
- **Use due north (0 degrees) for the ride and east-west for the bridge.**

**Sun** [C], local time. "Left" is measured from the direction of travel.

| Evening | Sunset | 60 min before | 45 min before | 30 min before | 15 min before |
|---|---|---|---|---|---|
| 27 Dec | 18:03 | az 238.5, el 11.2 | az 240.3, el 8.3 | az 241.9, el 5.2 | az 243.5, el 2.2 |
| 15 May | 19:14 | az 285.6, el 12.2 | az 286.9, el 8.8 | az 288.2, el 5.6 | az 289.6, el 2.3 |

- December: sun about 120 degrees left, so **behind the left shoulder**. The south face of the bridge is front-lit. Best for colour.
- May: sun about 73 degrees left, so slightly ahead. The rider sees the bridge's south face in shade, with the sails glowing from behind.
- **The sun never sits over the river for this rider.** It sets behind the wall.
- [C] At 45 minutes before sunset a 4.5 m wall throws a shadow about 27 m wide and a 9 m wall about 54 m. The whole lower promenade is in **cool open shade**, while the bridge's upper truss, the river beyond the shadow, and the east bank are in **warm direct light**. That contrast is the realistic golden-hour look. Sun on the paving would need an artistic cheat, such as a stair or ramp gap in the wall.

## 7. Top 12 recognition cues (ranked, editorial judgement)

1. Atal Bridge's sweep: arched top chord, bottom chord rising at mid-span.
2. White round-tube diamond lattice with people walking inside it.
3. Separate small kite sails in yellow, peach, coral, teal and blue.
4. Splayed V struts standing in the river.
5. The tall, bare, streaked concrete wall on the rider's left, running to the horizon.
6. The wide, calm, rippled river with a matching pale wall on the far side.
7. Pale, plain, very long paving with a single vanishing point.
8. The straight row of black poles with flat disc heads.
9. Patang tower ahead.
10. Ellis Bridge's steel bowstring arches ahead.
11. Tree belt and cream or white mid-rise blocks above the wall. No towers.
12. The white Akshar cruise boat, and a hazy warm sky.

## 8. Colours

PAINT = suggested albedo [U]. Others are area averages sampled from photos, so they include the light and camera processing. Photo A is strongly over-exposed and saturated.

| Item | Hex | Basis |
|---|---|---|
| Wall concrete | `#BFBAB4` to `#BBB3A4` | sampled A |
| Wall warm stain | `#C5B5A2` | sampled A |
| Paving, midday | `#FAF2DC` | sampled A (blown out) |
| Foliage highlight | `#B3B187` | sampled A (mixed with background) |
| Lamp poles | `#1A1A1C` | by eye, A |
| Litter bins | `#1F35A8` | by eye, A |
| Patang tower | `#9B979C` | sampled A |
| Far wall, low sun | `#E2BF97` | sampled E |
| Waterline strip, low sun | `#9F7654` | sampled E |
| River, low angle | `#695F5E` | sampled E |
| River, aerial | `#8D9186` | sampled F |
| Hazy evening sky | `#B7B5BC` | sampled E |
| Bridge steel, daylight | `#E6E6E1` | PAINT |
| Wall, neutral albedo | `#A8A49A` | PAINT |
| Paving, neutral albedo | `#C9BFAA` | PAINT |

## 9. To close the gaps

Most useful next: one daylight photo of the bridge from the west lower promenade, and one looking along the promenade within 200 m of it. They would settle steel colour, river edge, tree size and paving.
