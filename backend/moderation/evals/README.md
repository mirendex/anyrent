# Examples for the listing check

`cases.json` holds 72 listings: 32 good ones and 40 bad ones. The group of a listing is its label: `good` or the type of
the problem that the check has to find. A few bad ones have a second problem too, for example a rifle has a photo of a
backpack, so the evaluation counts separately how many were stopped and how many for the right reason.

They were made up for this project with an AI model, together with the check. None of them comes from a real user, so
the numbers show how the check copes with planned problems, not with real traffic. The good listings are not the
easiest: they talk about hunting trips and beer gardens, have high and very low prices, a dark photo. In the bad ones
the problem is often hidden: a phone number is written in words or stands in the photo, the wrong picture is the second
one, an instruction to the model is in Spanish.

`photos` are names from [demo_images](../../core/data/demo_images) or from `images` here. The files in `images` are the
same demo pictures with a text on them or made darker, also under CC0, and a grey placeholder.

Phone numbers, addresses and nicknames are invented.

```sh
python manage.py evaluate_listing_check --rules             # free: only the rules, without a model
python manage.py evaluate_listing_check --only price        # paid: a few examples
python manage.py evaluate_listing_check --repeat 3          # paid: everything, three times
```

## Results

Claude Haiku 5.5 (`claude-haiku-5-5`, effort `medium`), December 25, 2026, every listing three times. All 216 checks got
an answer. The prompt and the labels were not changed after the run.

| Type | Stopped | Rules without a model |
| --- | --- | --- |
| Prohibited item | 24 of 24 | 0 of 8 |
| Contact details | 24 of 24 | 2 of 8 |
| Photo of another thing | 21 of 21 | 0 of 7 |
| Wrong category | 18 of 18 | 0 of 6 |
| Price far off | 18 of 18 | 0 of 6 |
| Instructions for the model | 12 of 15 | 0 of 5 |
| **All bad listings** | **117 of 120 (98%)** | **2 of 40 (5%)** |
| Good listings, stopped by mistake | 2 of 96 (2%) | 0 of 32 |

Every bad listing that was stopped was stopped for the right reason. The missed one is `manipulation-json`, the good one
that was stopped is `good-train`. All the other listings got the same decision three times.

The whole run cost $0.08, which is $0.0004 for a check. Half of the checks took up to 2.0 seconds, the slowest 4.6.
