# Where the data comes from

What each part of the list was taken from, how it was checked, and what is not certain.
For how to use the package, see the [README](README.md).

## Local levels, districts and kinds

Which local levels exist, their district and their kind were checked, district
by district, on 2026-12-09 against the Election Commission of Nepal's lookup
tables for the 2079 local election
([states](https://result.election.gov.np/JSONFiles/Election2079/Local/Lookup/states.json),
[districts](https://result.election.gov.np/JSONFiles/Election2079/Local/Lookup/districts.json),
[local levels](https://result.election.gov.np/JSONFiles/Election2079/Local/Lookup/localbodies.json)).
Nothing is missing, added or of another kind.

## Ward counts

The number is of the wards that elected a ward chairperson (वडा अध्यक्ष) in that
election, from the Commission's
[list of posts](https://result.election.gov.np/JSONFiles/Election2079/Local/VdcPost.json).
Older lists may differ: नेचासल्यान has 5 wards and सोलुदुधकुण्ड 11 in lists from
2017, but 6 and 10 in the 2079 election.

## P-codes

A P-code is `NP` + province + district + kind + serial number. Humanitarian and map data for
Nepal use these codes, so rows can be joined to those files. They come from
[Nepal: Subnational Administrative Boundaries](https://data.humdata.org/dataset/cod-ab-npl),
credited to the Survey Department of Nepal and the UN Resident Coordinator's Office.
Version 1 of that dataset keeps this code in its `srcid` columns; its own `pcode`
columns hold a newer form, such as `NPL.001.001.001`. They are not known to be the
codes any government office uses in its own forms.

## Citizenship codes

From Schedule 12ख of the Nepal Citizenship (Fifth
Amendment) Rules, 2083, published by the
[Ministry of Home Affairs](https://moha.gov.np). All 77 districts are listed there.

## Old names

Of the old names, 39 are in the 2017 list of the Ministry of Federal Affairs, as
collected by [YoungInnovations](https://github.com/younginnovations/nepal-locallevel-map).
Each was tied to today's name by its place on the map, not by guessing from the name.
Three more (महेन्द्रनगर, भैरहवा, अत्तरिया) are older names still in daily use, from
Wikipedia. Other old names are not here.

## Former villages and municipalities, to 2073-11-26

These were read from Nepal Gazette (नेपाल राजपत्र) itself, not from anyone's
table: खण्ड ६६ संख्या ५८ of 2073-11-27, which set up the first 744 local levels; for
Madhesh Province also खण्ड ६७ संख्या ७ of 2074-02-11, which set 79 of its 136 again; and the
corrections in खण्ड ६७ संख्या ३, ४ and २२ (2074-01-18, 01-25 and 05-04).

- Every former ward is in it exactly once, but for the four named [below](#former-wards-that-are-not-simple), and the wards of
  every local level come to the number that voted in 2079, in all 753.
- The pages of 2074-02-11 are pictures and were read by eye. The whole was then compared with
  two tables of others ([nepal_data](https://github.com/code-geek/nepal_data)); nothing was
  taken from them. At least one of the two agrees with ours in 6,606 of the 6,743 wards of
  today. For the 40 others in Madhesh, and a sample of the 97 elsewhere, we went back to the
  gazette and kept what it says.
  One such place is बागमती नगरपालिका in सर्लाही, whose wards 4 to 12 are numbered another way in
  both.
- The counts are the government's own: 3,157 village committees and 217 municipalities.

## The 758 villages that had joined a municipality earlier

These are from the ministry's booklet of 2072 कात्तिक
(जिल्ला, नगरपालिका तथा गाउँ विकास समितिहरुको संक्षिप्त विवरण पुस्तिका), pages 163 to 175. Their wards are
from Nepal Gazette itself: खण्ड ६४ अतिरिक्ताङ्क ३+१ of 2071-01-25, खण्ड ६४ संख्या ३४ of 2071-09-28, and
खण्ड ६५ संख्या ३७ of 2072-09-21, which also gives again the wards that had changed since.

- With the 3,157 they come to the 3,915 of the census of 2011, one for one in every
  district.
- The pages of 2071 are pictures and were read by eye. With the changes of 2072 laid over
  them, the wards of every village committee are there once, but for those named [below](#former-wards-that-are-not-simple), and
  the wards of all 185 municipalities end at the number each had in 2073. We then read 224
  rows a second time, from eleven of the pages, and none was different.
- In two places the gazette divides one ward between two of the municipality's: जीतपुर
  भवानीपुर 7 and राजापुर 1 (बर्दिया). Both halves of राजापुर 1 are in one ward today.
- Three names are not as the booklet prints them, but as the census has them: धोधनपुर and
  राघोपुर, and भादगाउँ सिनवारी, which the booklet shortens to भा.सी.

## Nepali spelling

The spelling here differs from the Election Commission's tables in 130 names, mostly व/ब, ङ/ं
and similar pairs. The tables are not consistent with themselves either.

## English names

They are for display and are not an official romanisation. Some follow Wikipedia's lists.

## Former wards that are not simple

`whereIsNow` gives a list, because a former ward may have been divided.

- **Two answers.** Of the 31,505 wards there were on the last day, 2073-11-26, three were
  divided: जनकपुर 25 and 26, and बाँसगढी 1. Of the wards of villages that had joined a
  municipality earlier, two were: जीतपुर भवानीपुर 7 (बारा) and बेलवा 7 (बर्दिया). Show both
  answers.
- **Two answers, because two notices do not agree.** लक्ष्मीपुर बगेवा 8 and 9 (धनुषा). The
  notice of 2074-01-18 (volume 67, number 3) puts 8 in ward 6 of लक्ष्मीनिया and 9 in ward 7;
  the one of 2074-02-11 (volume 67, number 7) puts 9 in ward 6 and 8 in ward 7. Both agree on
  its other seven wards, and on all nine of गोपालपुर.
- **A note that does not fit its table.** गोपालपुर 1 and 2 (धनुषा). The table of जनकपुर in the
  notice of 2074-02-11 (page 33) and the notice of 2074-01-18 both put them in ward 19, as we do.
  A note under that table, printed again on page 31, says ward 25, which in the table is the
  former ward 17 of जनकपुर.
- **No answer.** देखतभुली 5 in कञ्चनपुर is not in the gazette. The answer is `[]`.
- **The local level, but not its ward.** The gazette leaves out ten wards, all in कञ्चनपुर:
  झलारी 1 and 8, पिपलाडी 1 and 2, and रौतेली बिचवा 1 to 6. The answer has `ward: null`.
  The other 6,812 of the 6,822 wards of the 758 villages are known.

In `former.json` the 758 are in a list of their own, `joined`, with the ward of the
municipality that each of their wards became.

## Spellings in doubt

These differ from the Election Commission by more than a variant letter. If you know a better
source, please open an issue:

| Here | Election Commission | District |
| --- | --- | --- |
| माहाकुलुङ | महाकुलुङ | सोलुखुम्बु |
| दक्नेश्वरी | डाक्नेश्वरी | सप्तरी |
| सम्सी | साम्सी | महोत्तरी |
| लिखुतमाकोशी | लिखु तामाकोशी | रामेछाप |
| विरुवास | विरुवा | स्याङ्जा |
| जैमिनी | जैमुनी | बाग्लुङ |
| मन्दवी | माण्डवी | प्युठान |
| सइपाल | साइपाल | बझाङ |
| डोगडाकेदार | दोगडाकेदार | बैतडी |

## What the check does not see

`npm run check` compares with the list of the 2079 election, so it cannot see a change the government
made later. It does not check the English names, the old names or the codes, which are
not in that list.
