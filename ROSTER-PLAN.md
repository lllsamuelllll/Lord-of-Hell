# Lord of Hell — Full Monster Roster & Tier Plan (Three.js prototype)

Audit written 19 Dec 2026, ~22:10 HKT (Asia/Hong_Kong), read-only. No `.js`/`.html` file and nothing in `/workspace/lord-of-hell-repo/` was edited.
Goal (Samuel, 19 Dec ~21:55 HKT, from the airport): *"make all the monsters and all the levels of them at the same level of polish, like we did together"* — the sculpted low-poly hero level of the locked Goblin, Cave Lizard and Gnasher.

---

## 1. Summary

| | Count | Who |
|---|---|---|
| **Monsters / dungeon creatures to build** | **7** | Goblin, Cave Lizard, Skeleton, Gnasher, Nib (imp worker), Wisp, Warlock |
| Already built at locked hero polish (Lv 1) | 4 | Goblin (locked), Cave Lizard (locked), Gnasher (approved "So good"), Skeleton (ChatGPT module, wired in commit `752d29a`) |
| Still to sculpt at Lv 1 | 3 | Nib, Wisp, Warlock |
| **Levels per monster** | **5** (Lv 1 → Lv 5) | Game rule: max level 5, `XP_AT = [0, 0, 60, 160, 320, 550]`; the model spec says `tier: 1..5 for allies` |
| Total monster × level models | **35** | 7 × 5 |
| Raiders / Heroes — separate track | 8 | Scout, Knight, Marshal, Archer, Priest, Thief, Tunneller, Hero Wizard (spec: `tier: 1..4 for heroes`); Paladin was only a rejected Level 2 option |

**Not in the roster:** Dark Elf, Bile Demon, Dark Mistress, Vampire, Horned Reaper, Troll, Beetle, Salamander, Demon Spawn etc. They only appear in `difficulty-plan.md` / `level2-plan.md` as Dungeon Keeper research or as Level 2 alternatives that were not picked (Samuel picked **Warlock**). Art also rejected a bile-demon brute because its silhouette matches the Gnasher. The hatchery **Chicken** is food/prop, not a monster.

**Campaign levels vs creature levels:** the game has **2 campaign levels** (`LEVELS`: 1 "The Buried Heart", 2 "The Twin Gates"); a 10-level campaign is only a parked proposal. "All levels of the monsters" means the **creature levels 1–5** that allies gain by training.

**Open design point (not decided anywhere on disk):** the starter sheet labels Skeleton / Cave Lizard / Goblin as three *options* for the "Level 1 melee starter", with the Gnasher "promoted to Level 3". `mossvault-3d.html` itself still uses Nib / Gnasher / Wisp (+ Warlock on Level 2) and has no Goblin, Lizard or Skeleton. For art, treat all 7 as monsters to build; which ones replace which in gameplay is Samuel's call later.

---

## 2. Level / tier system (what exists today)

- **Game (`mossvault-3d.html`):** allies train from level 1 to level 5. Level looks are overlays: Nib, Gnasher and Wisp get new gear per level (approved by Samuel 16 Dec: "creatures should look different and more badass at level up"). Size grows per level: Gnasher `1+(lv-1)*0.06`, Nib and Wisp `1+(lv-1)*0.05`, Warlock `1+(lv-1)*0.025`.
- **3×3 room bonus:** a 3×3 training ground makes Gnashers arrive at level 2; a 3×3 hatchery makes Wisps arrive at level 2. Warlocks always arrive at level 1.
- **Three.js prototype (`three-proto/`):**
  - `goblin.js`, `cave-lizard.js`, `gnasher.js` accept `createModel(tier = 1)` but **ignore `tier`** — only Lv 1 exists.
  - `skeleton.js` (ChatGPT) **implements tiers 1–5**: T2 leather elbow bracers + brass shield rivets; T3 iron shoulder rings; T4 brass shoulder caps, wider brass guard, brass diamond shield boss; T5 brass brow band + worn dark-red cape. Its base is built from plain boxes (not `sculpt-kit.js`), so compare it with the locked Goblin before calling it hero polish.
  - `index.html` has monster buttons (Skeleton, Gnasher, Lizard, Goblin, Room, Patrol, Attack) but **no tier / level picker** yet. Adding a Lv 1–5 picker is part of the build work (later step, not this audit).

### Shared tier ladder (applies to every monster so tiers read the same way)
| Tier | Theme | Must be visible at phone zoom |
|---|---|---|
| Lv 1 | Base, scrappy | the locked / approved model, unchanged |
| Lv 2 | First gear | one new readable item (strap, collar, bracers, band, sparks) |
| Lv 3 | Metal | iron/steel piece + a head feature grows (horns, helmet, crest, crown) |
| Lv 4 | Heavy armour | shoulders/chest plate, upgraded weapon, metal trim |
| Lv 5 | Champion | gold version of the gear, cape or wings, glowing eyes/runes, aura or sparkles |
Size: +4–6% per tier for bulky/normal units, +2.5% for Warlock, +5% for Nib/Wisp (matching the game's growth). Never hide the eyes or face with new gear.

---

## 3. The 7 monsters

### 3.1 Goblin — Lv 1 melee starter, Option 3 — LOCKED
- **Role:** scrappy dungeon fighter (melee). **Attraction:** not in the game yet (starter candidate).
- **Silhouette:** upright humanoid, big head, long swept-back notched bat ears, hunched shoulders.
- **Palette:** deep olive-moss skin `#566a33` / `#3d4d24`, charcoal-brown vest `#3c322c`, dark trousers `#241b17`, brass buckle `#c9a04e`, gunmetal steel cleaver `#7a848f` with bright edge `#e0e7ef`, glowing amber square eyes.
- **Weapons/features:** cleaver held out to the side, broad serrated dagger angled forward, layered tattered leather vest, studded diagonal strap, ribbed bracers, raised brow.
- **Reference:** `goblin-ref-crop.png`, `models3d/level1-starter-3-candidates.jpg`; locked render `goblin-3d-closeup.png`, `goblin-3d-closeup-side-by-side.png`; model `three-proto/src/models/goblin.js`.
- **Tier spec (proposed — no Goblin progression sheet exists):**
  - **Lv 1:** locked model as-is.
  - **Lv 2:** leather bracers with brass studs on both forearms; small belt pouch; dagger gets a leather-wrapped grip.
  - **Lv 3:** iron shoulder cap on the cleaver-side shoulder; cleaver swapped for a longer, cleaner steel cleaver with a brass rivet line; ear notches get small brass rings.
  - **Lv 4:** studded leather chest harness + iron forearm guards; round iron buckler on the back/hip; cleaver edge serrated with a hooked tip.
  - **Lv 5:** brass-trimmed dark leather hood/cap with small horns, short dark-red cape, gold buckle and gold cleaver fittings, eyes glow brighter, faint warm aura + sparkles.

### 3.2 Cave Lizard — Lv 1 melee starter, Option 2 — LOCKED
- **Role:** agile dungeon reptile (melee, quadruped). **Attraction:** not in the game yet (starter candidate).
- **Silhouette:** low, stocky, hunched quadruped; chunky armoured head; tan spine crest; tail curling up.
- **Palette:** slate-green scales `#3d4846` / `#2a3331`, tan belly `#9c8b5c`, bone crest `#a89f78`, claws `#dccfa8`, glowing amber slit-pupil eyes.
- **Weapons/features:** bite + big claws; layered back plates; no held weapon.
- **Reference:** `lizard-ref-crop.png`, `models3d/level1-starter-3-candidates.jpg`; locked render `cave-lizard-3d-closeup.png`, `cave-lizard-3d-closeup-side-by-side.png`; model `three-proto/src/models/cave-lizard.js`.
- **Tier spec (proposed):**
  - **Lv 1:** locked model as-is.
  - **Lv 2:** leather collar strap around the neck with a brass stud; slightly longer claws.
  - **Lv 3:** bone/iron brow plates over the eyes (eyes stay visible); spine crest taller and bone-white tipped; iron bands on the front legs.
  - **Lv 4:** iron-edged back plates, spiked shoulder scales, tail gets 2–3 bone spikes near the tip.
  - **Lv 5:** gold-trimmed collar with a red gem, crest tips turn gold, faint scale ridges glow ember along the spine, warm aura; tail curl tighter.

### 3.3 Skeleton — Lv 1 melee starter, Option 1 — wired in (commit 752d29a)
- **Role:** scrappy melee fighter. **Attraction:** not in the game yet (starter candidate).
- **Silhouette:** slim upright humanoid, big blocky skull, sword + kite shield.
- **Palette:** bone (cream), charcoal tunic `#282329`, leather `#483025`, brass `#9b783b`, iron/rust blade, wood shield face, amber glow eyes in dark sockets.
- **Weapons/features:** rusty short sword, wood-faced kite shield, dark tunic with ribs showing, leather belt with brass buckle.
- **Reference:** `skeleton-concept-crop.png`, `models3d/level1-starter-candidates.jpg`; render `skeleton-3d-closeup.png`, `skeleton-3d-closeup-side-by-side.png`; model `three-proto/src/models/skeleton.js`.
- **Tier spec (already coded in skeleton.js — verify visually, extend if too subtle):**
  - **Lv 1:** base.
  - **Lv 2:** leather elbow bracers; brass rivets on shield corners.
  - **Lv 3:** iron shoulder rings/pauldrons.
  - **Lv 4:** brass shoulder caps; wider brass sword guard; brass diamond boss on shield.
  - **Lv 5:** brass brow band on the skull; worn dark-red cape.
  - Suggested additions if Lv 4→5 is hard to read: Lv 5 eyes brighter / small glow, gold shield rim, faint aura.

### 3.4 Gnasher — heavy bruiser, "promoted to Level 3" on the starter sheet — APPROVED
- **Role:** main melee fighter in the live game (36 HP / 5 atk). **Attraction:** den of 4 tiles (with hatchery), cap 6 (+2 with 3×3 training).
- **Silhouette:** bulky, wide, hunched red brute; big square head; two stacked dark horn stubs.
- **Palette:** orange-red skin `#d8552a` / `#b03f20`, dark red armour `#7e2420`, dark brown horns `#4a2a22`, gold buckle `#e0ae3a`, big white square eyes with dark pupils, cream teeth/claws.
- **Weapons/features:** heavy underbite with fangs, shoulder armour, belt with gold buckle, claws. (Live game sprite also holds a cleaver; the locked 3D build is unarmed with claws.)
- **Reference:** `gnasher-ref-crop.png`, `chatgpt-sketches/06-nib-gnasher-level-progression.png`, `chatgpt-sketches/01-allies-detail-concepts.png`; render `gnasher-3d-closeup.png`, `gnasher-3d-closeup-side-by-side.png`; model `three-proto/src/models/gnasher.js`.
- **Tier spec (from the approved ChatGPT progression sheet 06):**
  - **Lv 1:** approved model (dark horn stubs, red shoulder armour, gold buckle).
  - **Lv 2:** spiked iron collar around the neck.
  - **Lv 3:** bigger horns with bone-white tips.
  - **Lv 4:** iron shoulder plates + iron chest plate with gold buckle.
  - **Lv 5:** gold horns, gold armour trim, glowing eyes, ember aura + sparkles.

### 3.5 Nib — imp worker — TO BUILD
- **Role:** worker/imp: digs, mines gold, claims, builds rooms; weak fighter (16 HP / 1 atk). Start with 3; NIB button calls more.
- **Silhouette:** short, squat copper-orange imp, big flat head, pointed ears, red headband with trailing tails, pickaxe over the shoulder.
- **Palette:** copper/ember skin, red headband/bandana, brown vest and shorts, steel/wood pickaxe, warm glowing eyes.
- **Weapons/features:** pickaxe, clawed feet, belt buckle.
- **Reference:** `chatgpt-sketches/06-nib-gnasher-level-progression.png`, `chatgpt-sketches/01-allies-detail-concepts.png`, `nib-lv1-5-comparison.png`, `chars/char-nib.png`, `models3d/nib.png`, `models3d/close-nib.png`, `concepts-2d/kz-v2-3-character-sheet.png`.
- **Tier spec (approved sheet 06 + HANDOFF level looks):**
  - **Lv 1:** plain digger, red headband, pickaxe.
  - **Lv 2:** small gold plate on the bandana front, tool belt with pouch.
  - **Lv 3:** grey miner's helmet with glowing front lamp; leather bracers.
  - **Lv 4:** dark iron shoulder pads with rivets; diagonal leather baldric with gold diamond buckle; steel pickaxe head.
  - **Lv 5:** gold horned helmet with ruby/lamp, red cape with gold trim, gold baldric with red chest gem, gold-trimmed red shoulders, warm glow + golden sparkles.

### 3.6 Wisp — floating spirit — TO BUILD
- **Role:** fighter ally (22 HP / 4 atk, slow). **Attraction:** training room of 4 tiles (with a den); 3×3 hatchery → arrive at level 2, +2 cap.
- **Silhouette:** round cyan glowing orb body floating above the floor, two small floating hand balls, small orbiting motes.
- **Palette:** cyan/light blue body (~#5fd8ef) with bright core, purple accents, dark slot eyes.
- **Weapons/features:** glow, floating hands; no held weapon.
- **Reference:** `chatgpt-sketches/04-wisp-warlock-level-progression.png`, `chatgpt-sketches/01-allies-detail-concepts.png`, `chars/char-wisp.png`, `models3d/wisp.png`, `level-looks.png`.
- **Tier spec (approved sheet 04):**
  - **Lv 1:** plain spirit, one purple mote.
  - **Lv 2:** orbiting sparks (more motes).
  - **Lv 3:** violet crystal crown.
  - **Lv 4:** golden crown.
  - **Lv 5:** ruby-set crown with a violet halo ring, cyan/violet flame wings at the sides, aura + sparkles.
- **Note:** keep the body solid and faceted (sculpted), not a transparent ball; eyes readable.

### 3.7 Warlock — Level 2 ranged caster — TO BUILD
- **Role:** fragile ranged ally (26 HP, 6 toxic-green bolt, range 3). **Attraction:** Level 2 only; connected 3×3 Library; cap 4; wage 12.
- **Silhouette:** the only tall, thin monster; floor-length robe (no legs), tall pointed hood, staff with green orb.
- **Palette:** near-black purple robe (~#1d1726), dark trim, toxic-green eyes and orb (toxic green is used by nothing else).
- **Weapons/features:** staff with glowing green orb, green bolt; walks with a sway.
- **Reference:** `chatgpt-sketches/04-wisp-warlock-level-progression.png`, `chatgpt-sketches/01-allies-detail-concepts.png`, `models3d/level2-characters-sketch.png`.
- **Tier spec (sheet 04):**
  - **Lv 1:** plain dark robe, pointed hood, wooden staff, green orb.
  - **Lv 2:** green hem trim on the robe.
  - **Lv 3:** green-trimmed sleeves/cuffs + small belt pouch with green clasp.
  - **Lv 4:** gold/olive trim lines on the robe front, bigger orb glow.
  - **Lv 5:** gold-green robe trim, green chest gem, orb larger and brighter with floating green rune shards around it, faint green aura.

---

## 4. Raiders / Heroes — separate track (not in this build)
Scout (red hood), Knight (steel plate + shield), Marshal (dark armour, gold crown, greatsword), Archer (bow), Priest (cream robe, heals), Thief (green hood, steals gold), Tunneller (digs rock), Hero Wizard (ivory/gold, fire staff). Raider levels go 1–4 (raid levels 1/1/2/2/2/3/3/4 in Level 1). Progression sheets: `chatgpt-sketches/02, 03, 05, 07, 08, 09`. Paladin: Level 2 option, not picked.

---

## 5. Reference image inventory (under `/workspace/mossvault/`)

**Starter / new monsters (19 Dec)**
- `models3d/level1-starter-candidates.jpg` — Skeleton, Cave Lizard, Gnasher (size ref)
- `models3d/level1-starter-3-candidates.jpg` — Skeleton, Cave Lizard, Goblin, Gnasher
- `goblin-ref-crop.png`, `lizard-ref-crop.png`, `skeleton-concept-crop.png`, `gnasher-ref-crop.png`
- Current 3D renders: `goblin-3d-closeup.png`, `goblin-3d-closeup-side-by-side.png`, `cave-lizard-3d-closeup.png`, `cave-lizard-3d-closeup-side-by-side.png`, `gnasher-3d-closeup.png`, `gnasher-3d-closeup-side-by-side.png`, `skeleton-3d-closeup.png`, `skeleton-3d-closeup-side-by-side.png`, `three-proto-preview.png`, `three-proto-side-by-side.png`

**ChatGPT concept sheets (`chatgpt-sketches/`)**
- `01-allies-detail-concepts.png` — Nib, Gnasher, Wisp, Warlock (current vs detail)
- `04-wisp-warlock-level-progression.png` — Wisp & Warlock Lv 1–5
- `06-nib-gnasher-level-progression.png` — Nib & Gnasher Lv 1–5
- `02`, `03`, `05`, `07`, `08`, `09` — heroes/raiders (separate track)

**Level 2 / other**
- `models3d/level2-characters-sketch.png` — Warlock, Hero Wizard, Paladin
- `models3d/level2-room-portals-sketch.png`
- `nib-lv1-5-comparison.png`, `level-looks.png`, `chars/characters-sheet.png`, `chars/characters-sheet-fixed.png`, `chars/characters-sheet-sizes.png`, `chars/sizes-before-after.png`
- `models3d/all-3d-models.png` + per-character `models3d/{nib,gnasher,wisp,chicken,scout,knight,archer,priest,thief,tunneller,marshal}.png`, `close-*.png`, `pair-*.png`
- `models3d/level-badge-options.png`, `models3d/level-badge-opt2-large.png`
- `concepts-2d/kz-3-character-sheet.png`, `concepts-2d/kz-v2-3-character-sheet.png`, `concepts-2d/kz-iso-dungeon.jpg`
- `promo/art/promo-art-1..5*.png`, `promo/art/promo-art-contact-sheet.png`, `promo/art/refs/style3-notitle.png`
- `chatgpt-latest-main-menu.png` (menu art with Nib, crowned Wisp, Lv 5 Gnasher on throne)

---

## 6. Batched build order

Each batch: build → one contact sheet (monsters × Lv 1–5) → one visual check → push. Max 1–2 edit passes per change (Samuel's standing rule). Never change the locked Lv 1 Goblin, Cave Lizard or approved Gnasher.

| Batch | Work | Output |
|---|---|---|
| **0 — setup** | Add a Lv 1–5 tier picker (and `?tier=`) to the prototype; make Goblin/Lizard/Gnasher `tier` switch additive gear groups; check Skeleton tiers 1–5 against the Goblin polish | picker + Skeleton tier row |
| **1 — new starters' tiers** | Goblin Lv 2–5, Cave Lizard Lv 2–5, Skeleton tier polish if needed | contact sheet: 3 monsters × 5 |
| **2 — Gnasher tiers + Nib** | Gnasher Lv 2–5 (sheet 06); sculpt Nib Lv 1 at hero polish, then Nib Lv 2–5 | contact sheet: 2 monsters × 5 |
| **3 — Wisp + Warlock** | Sculpt Wisp Lv 1 and Warlock Lv 1 at hero polish, then Lv 2–5 for both (sheet 04) | contact sheet: 2 monsters × 5 |
| **Final** | Full roster sheet: 7 monsters × Lv 1–5 (35 models), push, send Samuel the link + sheet | roster contact sheet |

Total: **7 monsters, 5 levels each, 35 models**; 3 monsters still need a Lv 1 sculpt, 3 locked/approved monsters need tiers, Skeleton needs its tiers checked.
