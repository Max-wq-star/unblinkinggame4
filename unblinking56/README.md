# Unblinking

A dark-fantasy VR game for Meta Quest. It runs in the Quest's own Browser (WebXR), so there is nothing to install or sideload.

## Play it on a Quest

The headset only allows VR on an `https://` address.

1. **On your own:** put the contents of `dist/` on any https web host that takes plain files.
2. In the headset, open that address in Browser and press **Enter VR**.

**With friends (up to 8):** groups need the small server, so host this whole folder on something that runs Node:

```
npm install
npm run build
npm start          # serves the game and the groups on PORT (default 8080)
```

Put it behind https. One player opens a group from the pack menu, the others type the six-digit code.

## Controls

Only the buttons a Quest controller has:

| | |
|---|---|
| Swing your arms | Move. Harder swings go faster |
| Push both hands down | Jump |
| Grip | Grab, draw, sheathe, take things |
| Trigger | Hold to charge a swing. Use an item. Press menu buttons |
| A or X | Dash |
| B | Weapon power. Costs mana (the blue bar on your wrist) |
| Y | Magic, once Sven has taught you: tap to cast, hold to choose |
| Reach behind you, Grip | Backpack, map, group, settings, save. Pull it round to the front; put it back the same way |

### On a computer

Press **Play on this screen**. It fills the screen by default (untick that on the start page, or press P).

| | |
|---|---|
| W A S D, Shift | Walk, run |
| Left mouse | Swing. Hold to wind up, let go to release |
| Right mouse | Block |
| Space, Q | Jump, dash |
| 1 to 8, mouse wheel | Hotbar. In the pack, point at something and press a number to move it there |
| R, G, H | Weapon power, throw, drink |
| E | Talk, open, pick up. The screen says when it does something |
| F, C | Draw or put away, kneel or stand |
| X | Hammer: tap fast to build a storm. Any blessed weapon at 100 mana: hold, then let go |
| G (hold) | With The Long Thread on your arm: throw the line. R slams what it holds |
| T, Y | Cast magic, choose another |
| Z | The Narrow Eye: hold to fire |
| Tab, Esc | Pack, pause and settings (mouse speed, view, sound) |

The sword is in the sheath at your left hip. Block by putting the blade in the way, then hit back within a second to stun.
Mana comes back when you kill with normal hits, or when you pray.

**Stormbound Hammer:** hold the trigger, swing and let go of the grip to throw it; it comes back. After upgrades: B with the hammer over your head pulls you up and you crash down; B with it held forward sends out a line of lightning; later the landing sends lightning too; the last upgrade turns it gold.

**The Cursed Armory:** with the shield (The Closed Eye) in your possession, a gate appears on the first island of the Eye's Domain, beside the way home. It sells the Narrow Eye (a visor that pours out fire), Widow Claws, marks for any weapon, new ways to move, and the hammer's blessing. The five gods live in `src/game/gods.js`; only the first is awake.

**Magic:** after the Rotting Kingdom, Sven teaches fire, water, electric, psychic and dark in the village library.

**Blessings:** the hammer, the rings, the shield and the visor can each be blessed once Harrow can do no more for them. Nobody carries more than one, except the owner of the game, who has all four: the one being raised answers, or on a computer the one in the hand, then the visor, then the shield. A blessing can be given back for half the price. Three friends with the blessed hammer, rings and visor who all call at the same time get one attack together.

**Weather:** fog hides things, rain is only rain, thunder gives the blessed hammer mana and makes its powers hit harder. Everyone in a place shares the same weather. The owner can choose it in the Admin tab.

**No mouse, or a stubborn trackpad:** arrow keys look around, V (or Enter) strikes and winds up when held, B blocks.

**Harrow and Odo:** the smith and the painter are married. They wear the same flower, and both will tell you about the other.

**The cat:** Speedway Catboy Kitty Kitty lives in the village. Black, white chest. Follows you about, sits when you stop, naps when you leave. Pet by stroking it with an empty hand in VR (or trigger or grip near it), E on a computer.

**The storm:** with the Stormbound Hammer in hand, tap the trigger fast (X on a computer). Up to ten charges gather on you and stay for a while even if you put the hammer away: higher jumps, slow falls, harder hammer blows, and lightning that jumps to nearby creatures.

**Shield pull:** throw the shield, then press B (R on a computer) while it is away. It stops in the air and pulls you to it. Your next hit within two seconds is critical. One pull per jump: landing, or that critical hit, gives you the next one.

**Critical points:** a burning crack opens on bosses and mini-bosses. Hitting it does 2.2 times the damage, then it moves. Everyone in a group sees their own. Numbers are in `src/combat/crits.js`.

**Astral Rings:** hold grip and punch to throw; without grip they stay on your arm. After upgrades they follow your hand, catch attacks (trigger throws them back), can be stood on, and at the last level a trigger tap locks them in place and B fires a laser.

**The Closed Eye (shield):** solve the saints' puzzle in the Sunken Cathedral (left of the path, just before the Hollow Saint): read six stones, touch six saints in the right order, then turn your back to the covered altar and pray. It blocks by itself while held. Throw it (trigger and fling in VR, G on a computer) and it comes back.

**Past the end (secret route):** after that prayer, climb the last tower to its summit with the shield and keep climbing. There are ruins, a crossing in the dark, and The Face of ███. In the dark, hold the shield's trigger (right mouse button on a computer) to open its eye and shine light. Each torch needs about 11 seconds of light. Normal mode has the good ending. Nightmare mode is much worse and has the bad one.

**Prayer:** kneel or press your palms together and hold still (C on a computer) to fill your mana. It works again after about a minute and a half.

**Library books:** six open books in Sven's library cover every creature: a picture, how it fights and how to beat it. Press E (or grip) on one, then Back, Next and Close. Text is in `src/game/creatures.js`.

**New people in the village:** they arrive once the first great one has fallen. David has lost a corgi called Socks; follow the clues, and when you find him, get low and keep still. Munson only speaks in rhyme. Max shows you how the world was made. Gracie knows about the visor, and Monk3 knows about the rings.

**Scenes:** hold the trigger (E on a computer) to skip one.

**Powers** go where the weapon points in a headset, and to the crosshair on a computer.

**Astral Rings:** from Stepping Stars on, tap the trigger to stop the rings in the air. Only stopped rings can be jumped on. Tap again to call them.

**Your color:** Settings > Your color. In a group nobody shares one. It colors the Pure Light, the rings and the hammer's last lightning.

**The library:** in the village, beside the road to the forest. Sven knows why the moon has an eye.

**The Last Tower:** you hang from the outside of it by your hands the whole way up; there is nothing to stand on until the top. Four breaks are too wide for anyone to leap: somebody has to give you a hand. Take hands under the break and one of you throws the other up, or leap and be caught by a friend above (VR: hold grip; computer: E, then click). If you climb alone, someone else reaches down. In VR grip any rough stone and pull, hand over hand; pull down hard and let go to fling yourself over a break. On a computer walk into the tower, then W A S D to climb, Shift to hurry, Space to leap. Black glass gives you nothing to hold, cracked pink stones break in your hand, and a red ring means something is falling: climb sideways. A gold hold carries one person: friends leap up to them, they catch them (hold grip, or E), pull up and let go (or click) to throw them past the break.

**Join randoms** is on the start page and in the pack's Group tab. With strangers your voice is off until you turn it on.

## Getting around

The whole world is joined up and you walk all of it. Every place has roads with a lit gateway and a sign. Past the gate the road goes on, through a gorge, over a bridge, down a stair or under roots, then through a crossing that comes out in the next place. You can walk back the same way. On the skyline you can see the places you have not reached yet. Thorns close a road, and everything beside it, until the great one guarding it has fallen. The road you need next has a lit eye above its gate. On the mountain, step onto the hanging platform and it carries you to the top.

## The long roads

Between the main places there are now four long roads you walk from end to end, each with its own music, its own people, a gate with a puzzle, things to climb, and a shop on a cart. The ways in and out are different too: hollow logs, a bog, a hall, a theatre, snow, a bridge, a stair of stars. Some are still caves.

- **People** ask for small things, and the Tasks page keeps track. Keep talking to them after they have run out of useful things to say.
- **The gates:** bells (play back the tune), stepping stones (ask the mushroom), four faces (the poster knows the order), five lamps (each one changes its neighbours).
- **Walls you can climb** are all over the world. VR: grip and pull, hand over hand. Computer: walk into them with W. There is usually something at the top, even if it is one Hope.
- **The Knitted Dark** is a whole cave under the Damp Road. Follow the side road marked "Down". Mind the threads on the floor.
- **Three great ones are on no map**, and each is harder than the last one in the story. Somebody on the roads will need your help before their doors open. Each leaves you something for good.

## Answering back
When somebody has finished talking you can often say something back. In a headset, point at a line and pull the trigger, or touch it. On a computer, press 1 or 2. Say nothing and the moment passes. What everybody says is in `src/game/replies.js`. Doug, near the Village of Strangers gate, has been diagnosed with something.

## Music for every place
Each place has its own song for walking about (`tools/score/songs.py`, played by `amb` in the place's settings). Fights take over, and Nightmare keeps its own dread. The hidden places past the end stay silent on purpose.

## The Sunken Cathedral

It is a closed building now (`src/world/cathedral.js`): walls all round, a vaulted roof, one way in over the bridge and one way out behind the great room. The glowing blue windows (`src/world/glass.js`) show the five gods and the story of the bargain with the moon. Eight open books stand on stone desks, two of them in the side rooms. They tell why the moon was asked to watch. Read all eight for 80 Hopes, then talk to Sven. After the cathedral the Stage Road runs through broken pieces of it, and on the Road Nobody Finished the pieces have begun to float up towards the Eye's Domain.

## Surfaces with depth

Paving, stone, bark and (on a computer) bare ground are not flat pictures: `src/core/gfx.js` works out how deep every crack is and what each eye would see of it, and lets high stones shade low ones. It fades out with distance, is lighter in a headset, and switches off by itself when the headset cannot keep up, or with **Settings > Detail** set to Light.

## Dying

Your eyes close. A third of the Hopes you carry (never more than 400) stay kneeling where you fell. Walk back and touch them to get them back; fall again first, and they are gone. In a group a friend can still lift you before that happens. **Settings > Looks and sound > Danger** goes from Gentle to Cruel. Things hit harder as you beat more great ones.

## The story

**In the Meta store app only**, a new game first opens on a mirror. There you choose man, woman or neither, clothes, hair, face, beard and marks, five colors on a color wheel, and your name. Friends see it, wherever they play. Change it later in the village: backpack, You, **Change my look**. The website keeps its simple name box. To look at the mirror on a computer, add `?store=1` to the address and start in an empty bed.

**Between things.** Lanterns along the five roads wake when you walk near them, and each one shows the way to the next. The last blow of a fight lands harder, and clearing a fight gives back a little health. When one of the five great ones is beaten, the village gathers and keeps something to remember it by. After the end, the bed in the village can be slept in.

A new game starts at the bottom of a hole in the ground, and you climb out of it. Then comes a short prologue (any trigger, or E, moves it along; walking away ends it). Every place on the main road is a chapter with its own title. In each of them a drop of light hangs near the entrance, and another appears where the great one falls: touch it and pull the trigger (or press E) to watch what was remembered there. There are 13. The **Story** page in your pack keeps everything you have found and says where the rest are. The five you have set down speak to you on the last tower, and there is an ending and an epilogue in the village. After the ending the moon stays a plain moon, in every place, for that save.

**The old weapons:** four treasures were lost when the gods fell. The Closed Eye (shield) is hidden in the Sunken Cathedral, for those who pray. The visor is in the Cursed Armory. The hammer lies in a crater by the barracks of the Rotting Kingdom: stand over it and hold grip (E on a computer) until it gives in. The rings wait on the prayer mat at the summit of the Mountain of Hopes: stand on it and do nothing at all for a while. Each can also be earned the ways it always could.

**The great ones:** each has its own way of arriving, its own words, and its own way of falling. The first time you meet one it takes its time; after that it is quick. Nothing can hurt it, and it will not hurt you, until it has arrived. The arena breaks up as the fight goes on. The Moon has a new trick: when you are told not to look at it, **turn your head away** until it has passed.

**Two endings:** after the last fight there is a choice on the last island of the Eye's Domain. Look into the bowl (the Sacrifice) or touch the stone (the Fall of the Gods, a very hard last fight against Zareth). In a group everybody votes, and everybody has to agree. Afterwards a screen lets you go back to the menu, face him again, or choose differently.

## Playing against each other

- **Village of Strangers:** follow the red road out of the village, or Group tab > Strangers' village. You are put with whoever else is there. Everyone can hurt everyone, except inside the lantern circle. All weapons are evened out, so upgrades do not decide fights.
- **Be the Boss:** follow the pink road, or Group tab > Be the boss. Touch a statue to become it. Both triggers, both grips, B and X are its attacks, A dashes, and you strike where you look. The others have five minutes to bring you down. Alone, you practise on lanterns.

## Armor

Five sets of three pieces: leather, iron, crystal, shadow and crowned. Harrow sells some at the forge; chests, high places and bosses hold the rest. Change it in the backpack menu under Armor. A whole set gives an extra power.

## Nightmare mode

Tick it on the start page or in Settings. Darkness, blood, and something that follows you. It is only for your own headset and does not change how hard anything hits.

## Owner, mods and bans

Set an environment variable `ADMIN_KEY` (12 characters or more, kept secret, never in the code) on the host. Then open the game once on your own device with `?owner` on the end of the address, type the key and press **Unlock**. That device now has:

- mana that never runs out, with a switch in the Admin tab
- infinite mana, for the owner, co-owners, admins and mods. The button for it is on the Admin tab
- an **Admin** tab in the backpack menu: ban requests, players in your group, bans, mods, public groups
- for each player or request: kick (out of that group for five minutes), or ban for an hour, a day, 7 days or forever
- everything in the game: all weapons, armor, abilities and places, given once (a copy of the old save is kept first), and a **Spawn** page that places creatures, bosses, items and Hopes
- a way into full groups, without using up a place
- a red "Owner" title over your name, with a button to hide it. Hidden, other players' headsets are not told either
- **The Last Blink**: summon it from the Admin tab, hold the trigger until it glows, and hit a player. The button beside it sets what a hit does, from a kick to a permanent ban

Under Players, **Rank** makes somebody co-owner, mod or admin:

| Rank | Can do | Weapon |
|---|---|---|
| Co-owner (one person) | Kick, ban for an hour, a day or a week, report, spawn | The Second Eye |
| Mod | Ask you to ban (**Report** in the Group tab), spawn | The Caller |
| Admin | Spawn | The Caller |

The server checks every one of these. Weapons you **Give** to a player are theirs for good, also in new games on the same device.

Bans cover the device, and the network address for 30 days (stored scrambled). The list is kept on the owner's device, because free hosts forget everything when they sleep. Changing `ADMIN_KEY` signs out every owner device and ends all mod notes the owner's list does not restore. Rules live in `server/staff.mjs`.

## Too dark?

Settings has **Brightness** (60% to 180%), in the headset's pack and in the computer's pause menu.

## Changing things

| To change | Look in |
|---|---|
| How creatures look, and their hitboxes | `src/combat/creatures.js` |
| Creature health, speed, attacks | `src/combat/bestiary.js` |
| Weapons and items | `src/game/items.js`, `src/game/models.js` |
| Boss music | written in `tools/score/songs.py`, played by `src/core/music.js` |
| Boss entrances and deaths | `src/combat/drama.js` |
| The final battle | `src/game/finale.js` |
| PvP and Be the Boss | `src/game/arena.js` |
| Nightmare mode | `src/game/dread.js` |
| Armor | `src/game/armor.js` |
| Hammer and rings | `src/player/storm.js`, costs in `src/game/items.js` |
| Places, paths, encounters, chests | `src/world/places.js` |
| Villagers and dialogue | `src/world/npc.js`, `src/game/story.js` |
| Chapters, memories, journal | `src/game/tale.js` |
| Small sounds | `src/core/sfx.js` |

`npm run build` first sculpts the models into `static/models.bin` (about 40 seconds, only when a model changed).

Hitboxes are attached to body parts with `M.hit(part, position, radius, damageMultiplier)`, so they follow the animation.
After changing a creature's arms or weapon, run `npm run build && node test/reach.mjs --write && npm run build` so its attacks only hurt as far as they visibly reach.

`npm test` runs every check. `node test/models.mjs <folder>` photographs each creature with and without its hitboxes and prints how well they fit.

## Known limits

- A determined person can get round a ban by clearing the browser and changing network. Others on a banned person's home network are caught too, for 30 days.
- It is a web game, not a Horizon Store app.
- The realistic models have not been timed on a physical headset. Detail drops by itself if the headset falls behind; Settings > Detail > Light forces it.
- Voice connects players directly. On some strict networks it will not connect; everything else in the group still works.
- Saves live in the headset's Browser. Clearing its site data deletes them.

## The Windows app for Steam

`desktop/build.mjs` puts the finished game (`dist/`) inside [NW.js](https://nwjs.io), a browser engine that can use a headset through OpenXR and SteamVR. The game then runs without the website; only groups use the server. `desktop/app.js` is what the app adds: the server address, one window at a time, quitting, and reading rights so the headset part can start from any Steam folder.

    node desktop/build.mjs <unpacked NW.js for win-x64> <new folder> <server address> <folder with resedit installed>

`steam-store/` has the pictures, the trailer, the text and the steps for the Steam page. `meta-store/` has the same for the Meta store.
