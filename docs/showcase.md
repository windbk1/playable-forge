# Showcase: gameplay video → playable

Three runs of the whole pipeline. Left: the input video. Right: the playable made from it, being auto-played.

| | video | playable |
|---|---|---|
| **Bakery Merge**<br>template `merge` | <img src="images/showcase/bakery-merge-video.gif" width="200" alt="Bakery Merge gameplay video"> | <img src="images/showcase/bakery-merge-playable.gif" width="200" alt="Bakery Merge playable"> |
| **Reef Sort**<br>template `sort` | <img src="images/showcase/reef-sort-video.gif" width="200" alt="Reef Sort gameplay video"> | <img src="images/showcase/reef-sort-playable.gif" width="200" alt="Reef Sort playable"> |
| **UFO Sling**<br>template `aim` | <img src="images/showcase/ufo-sling-video.gif" width="200" alt="UFO Sling gameplay video"> | <img src="images/showcase/ufo-sling-playable.gif" width="200" alt="UFO Sling playable"> |

**What these are:** the videos are recordings of three small games written for this repo, so everything here is free to reuse. They are not store games. Footage from a finished game is busier, so expect to spend more time picking clean frames to crop.

## What came from the video
- **Sprites**: cut out of single frames with `video --crops`, background removed.
- **Mechanic and look**: chosen by reading the contact sheet, then written into `spec.json` and `game.js`.

## Results
| | video | largest package | browser test |
|---|---|---|---|
| Bakery Merge | 12.5 s | 105 KB | 11 of 11 networks pass |
| Reef Sort | 14.1 s | 63 KB | 11 of 11 networks pass |
| UFO Sling | 13.0 s | 49 KB | 11 of 11 networks pass |

Each package was played in portrait and landscape by `playable-forge test`, against mocked ad APIs. They have not been through the ad networks' own preview tools.

## Run it yourself
```bash
node scripts/showcase.js              # all three, into playables/showcase
node scripts/showcase.js ufo-sling    # just one
```
Each folder in [`examples/showcase`](../examples/showcase) holds the video, `crops.json`, the finished `playable/` and the `source/` game the video was recorded from.
