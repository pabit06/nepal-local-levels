# Changelog

What changed in each version. The numbers mean:

- **0.1.0 to 0.1.1**: a mistake was corrected.
- **0.1.0 to 0.2.0**: something new was added.

## 0.1.1, 2026-12-27

- गोपालपुर (धनुषा): each of its nine wards now has one answer, not two. Wards 1 and 2 are in
  जनकपुरधाम 19, and 3 to 9 in क्षिरेश्वरनाथ 10.
- लक्ष्मीपुर बगेवा (धनुषा): wards 1 to 7 now have one answer. Wards 8 and 9 still have two,
  because two notices of the gazette do not agree.
- How to cite this in a thesis or a paper: `CITATION.cff`, and a part of its own in the README.
- The link to the page shows a picture when it is shared, and there is a form for mistakes.

## 0.1.0, 2026-12-27

The first version.

- Nepal's 7 provinces, 77 districts, 753 local levels and their 6,743 wards, in Nepali and
  English, the same as the Election Commission's list for the 2079 election.
- `searchLocalLevels`: finds a place in either script, misspelt, by an old name or with its
  district.
- The 3,915 former villages (VDCs) and 217 former municipalities, and where each of their
  wards is now: `searchFormerUnits`, `whereIsNow`, and `whatWasHere` for the other way.
- `wardIn`: the ward number in what a person typed.
- A page with a map that works without the internet, and two Excel files.
- `npm run check`: compares the list with the Election Commission's own.
