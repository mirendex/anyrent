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
