# nepal-local-levels

[नेपालीमा पढ्नुहोस्](README.ne.md)

Every province, district and municipality of Nepal, in Nepali and English, for your forms
and apps. It can also tell you where an old village (गा.वि.स.) is today.

- **7 provinces, 77 districts, 753 local levels, 6,743 wards**, the same as the Election
  Commission's list for the 2079 election. One command [checks it](#is-it-right).
- **A search that forgives.** `pokhra`, `काठमान्डु`, `Chitwan` and `रुपा गापा` all find the
  right place.
- **All 3,915 former villages (VDCs)**, and which ward each of their wards is in now, read from
  Nepal Gazette.
- **No dependencies.** JavaScript with types, or plain JSON for any other language.

![The page that comes with it: ward 7 of the former Thumki village is now ward 2 of Rupa Rural Municipality](site/page.png)

## Try it without writing code

**[Open the page](https://pabit06.github.io/nepal-local-levels/)**. Type a name, or choose a province, a district and a local level.
To have it without the internet, download it and open it with a double click.

It answers both ways: `थुम्की ७` shows that ward 7 of the former Thumki is now ward 2 of Rupa,
and `रूपा २` shows what ward 2 of Rupa was before. Each answer has a link of its own to send
to someone, like [this one](https://pabit06.github.io/nepal-local-levels/#old-ogp7l6-7).

The page and the Excel files can be downloaded from [the latest release](https://github.com/pabit06/nepal-local-levels/releases/latest).

For Excel there are two files:

- `excel/local-levels.xlsx`: the 753 local levels, one on each row.
- `excel/former-wards.xlsx`: every ward of the former VDCs and municipalities, and where it is now.

## Install

It is not on npm yet. Install it from here:

```bash
npm install github:pabit06/nepal-local-levels#v0.1.1
```

It needs Node 18 or later, or any present-day browser or bundler.

## Fill a form: province, district, local level

```js
import { PROVINCES, getDistricts, getLocalLevels } from "nepal-local-levels";

PROVINCES.map((p) => p.name); // ["कोशी प्रदेश", "मधेश प्रदेश", …]
getDistricts("गण्डकी प्रदेश").map((d) => d.name); // ["गोरखा", "लमजुङ", …]
getLocalLevels("कास्की").map((l) => l.name); // ["पोखरा महानगरपालिका", "अन्नपूर्ण गाउँपालिका", …]
```

You can give the name in Nepali or in English: `getLocalLevels("Kaski")` is the same. A name
it does not know gives an empty list, never a guess.

This is one local level:

```js
getLocalLevels("Kaski")[0];
// {
//   name: "पोखरा महानगरपालिका",
//   nameEn: "Pokhara Metropolitan City",
//   kind: "metropolitan",
//   wards: 33,
//   oldNames: [{ name: "पोखरा लेखनाथ", nameEn: "Pokhara Lekhnath" }],
//   pcode: "NP0439101"
// }
```

- `kind` is `metropolitan`, `sub_metropolitan`, `municipality` or `rural_municipality`.
- `wards` is how many there are. They are numbered from 1.
- `pcode` is a code for the place, used once in all Nepal. Map data uses the same code.
- `oldNames` is there when the place had another name before.

> **Save the `pcode`, not only the name.** Three districts have a सुनकोशी गाउँपालिका.

## Search

```js
import { searchLocalLevels } from "nepal-local-levels";

searchLocalLevels("pokhra")[0].name; // "पोखरा महानगरपालिका"
searchLocalLevels("रुपा गापा, कास्की")[0].name; // "रूपा गाउँपालिका"
searchLocalLevels("sukidaha")[0].name; // "गंगादेव गाउँपालिका"
searchLocalLevels("कास्की जिल्ला").length; // 5
```

It understands both scripts, wrong spelling, old names (सुकिदह is now गंगादेव), the first few
letters, and a district beside the name. A district alone gives all its local levels. The best
answer comes first. You get 10 at most; ask for more with `{ limit: 25 }`.

**Show the results and let the person choose.** Do not save the first one by yourself: a word
that is no place at all can still bring back the nearest name.

How often it is right, on spellings taken from other lists:

| What was typed | Tries | Right one first | In the first three |
| --- | --- | --- | --- |
| Nepali, spelt otherwise by the ministry in 2017 | 102 | 95% | 99% |
| English, spelt otherwise in the same list | 176 | 96% | 99% |
| English, with one letter made wrong at random | 1,506 | 93% | 98% |

With the district beside the name, all 753 come first.

## Where is that old village now?

An old citizenship certificate or land paper says "थुम्की गा.वि.स., वडा नं. ७". Where is that
today?

```js
import { searchFormerUnits, whereIsNow } from "nepal-local-levels/former";

const [thumki] = searchFormerUnits("thumki vdc");
thumki.district; // "कास्की"
whereIsNow(thumki, 7).map((l) => `${l.name} ${l.ward}`); // ["रूपा गाउँपालिका 2"]
```

So it is ward 2 of Rupa Rural Municipality. The page does this too: type `थुम्की ७`.

The ward may be in what the person types. `wardIn` takes it out:

```js
import { searchFormerUnits, wardIn, whereIsNow } from "nepal-local-levels/former";

const text = "थुम्की गा.वि.स., वडा नं. ७";
const [unit] = searchFormerUnits(text);
whereIsNow(unit, wardIn(text, unit.name)).map((l) => l.ward); // [2]
```

The other way, from a ward of today to what was there:

```js
import { searchLocalLevels } from "nepal-local-levels";
import { whatWasHere } from "nepal-local-levels/former";

const [rupa] = searchLocalLevels("rupa kaski");
whatWasHere(rupa, 2).map((u) => `${u.name} ${u.oldWards}`); // ["थुम्की 6,7,8,9"]
```

- **It gives a list**, because a few wards were divided. Then show every answer.
- **`ward` is `null` for ten wards** in Kanchanpur. The gazette names their local level but
  not the ward, and we do not guess.
- **Districts are as they were then.** रुकुम and नवलपरासी were one district each.
- The 217 former municipalities are here too.

This part is a separate import, so your page does not carry it unless you use it.

## Other languages

Take the JSON files alone. `data.json` has the local levels, `former.json` the former villages.

```python
import json

provinces = json.load(open("data.json", encoding="utf-8"))
for district in provinces[3]["districts"]:
    print(district["name"], len(district["localLevels"]))
```

In `former.json`, `"now": { "NP0439404": { "1": "1-5", "2": "6-9" } }` means: former wards 1 to
5 are now ward 1 of the local level with that P-code, and 6 to 9 are ward 2.

## Everything it has

From `nepal-local-levels`:

| Name | What it gives |
| --- | --- |
| `PROVINCES` | Everything, as provinces, their districts, their local levels |
| `LOCAL_LEVELS` | The 753 in one flat list, each with its district and province |
| `getDistricts(province)` | The districts of a province |
| `getLocalLevels(district)` | The local levels of a district |
| `getProvinceOfDistrict(district)` | The province a district is in, or `null` |
| `findLocalLevels(name)` | Every local level with exactly this name; a list, as names repeat |
| `getLocalLevelByPcode(pcode)` | The one with this P-code, or `null` |
| `getDistrictByCitizenshipCode(code)` | The district of a citizenship number: `"46"`, `"४६"` or `46` is कास्की |
| `searchLocalLevels(text, { limit })` | The nearest names, best first |

From `nepal-local-levels/former`:

| Name | What it gives |
| --- | --- |
| `FORMER_UNITS` | Every former village and municipality |
| `searchFormerUnits(text, { limit })` | The nearest names, best first |
| `whereIsNow(unit, ward)` | Where a former ward is today |
| `whatWasHere(localLevel, ward)` | What was at a ward of today, and its former wards |
| `wardIn(text, name)` | The ward number in what a person typed, or `null` |

## Two numbers for one district

Kaski is **46** in a citizenship number and **39** inside a P-code. Both are right; they are two
separate lists. Do not mix them.

The first part of a citizenship number, as in `46-01-83-00001`, says which district issued it,
not where the person lives. Use it to help someone fill a form, never to refuse a number: older
certificates may be numbered in another way.

## Is it right?

Do not take our word for it. This asks the Election Commission's site for its list, there and
then, and compares:

```bash
npm run check
```

```
Compared 7 provinces, 77 districts, 753 local levels, 6,743 wards.

✓ In their list, not in ours: 0
✓ In ours, not in theirs: 0
✓ Of another kind: 0
✓ Another number of wards: 0
  Spelt in another way: 18 districts, 130 local levels (add --spelling to see them)
```

What to know before you depend on it:

- **It is not a government publication.** Look at the government's present list before a tax, a
  legal paper or an election depends on this one.
- **It is as of the 2079 election.** A change made after that may not be here.
- **Some spellings are in doubt**, and the English names are not official.
- **No border is drawn on the map, on purpose.** The boundary files we could find leave out
  Limpiyadhura, Kalapani and Lipulekh.

[DATA.md](DATA.md) says where every part came from, how it was checked, and what is in doubt.

## Found a mistake?

Please [open an issue](https://github.com/pabit06/nepal-local-levels/issues/new?template=mistake.yml), with a government source if you can. To change it yourself, edit
`data.json` or `former.json`, then:

```bash
npm run build
npm test
```

[CHANGELOG.md](CHANGELOG.md) says what changed in each version.

The page is written in `site/page.html`. Do not edit `site/index.html` or the Excel files: the build
writes them.

## Use it in research

In a thesis, a paper or a report, cite it like this:

> Bhandari, P. (2026). *nepal-local-levels: Nepal's 753 local levels, and where the wards of the
> former villages are now* (Version 0.1.1) [Data set]. https://github.com/pabit06/nepal-local-levels

Give the version you used, as a later one may correct something. "Cite this repository", at the
side of the GitHub page, gives the same for BibTeX. The author's ORCID is
[0009-0004-8475-0972](https://orcid.org/0009-0004-8475-0972).

## Licence

[MIT](LICENSE) © 2026 [Prem Bhandari](https://prembhandari.com). Use it for anything, also in paid work; keep the licence
with it. Two parts belong to others:

- **P-codes and the places of the dots** are from
  [Nepal: Subnational Administrative Boundaries](https://data.humdata.org/dataset/cod-ab-npl),
  © its publishers, the Survey Department of Nepal and the UN Resident Coordinator's Office,
  under [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/). We matched each code
  to its local level by district, kind and name, and worked out each dot from the area's
  outline. Keep this credit if you reuse them.
- **The fonts of the page**, in `site/fonts/`, are under the SIL Open Font Licence: Baloo 2 and
  Mukta by Ek Type, and Kalam by Indian Type Foundry, cut down to the letters of the search
  box's placeholder.
