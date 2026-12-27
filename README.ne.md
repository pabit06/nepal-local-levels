# nepal-local-levels

[Read in English](README.md)

नेपालका सबै प्रदेश, जिल्ला र पालिकाको सूची, नेपाली र English दुवैमा। फारम र app मा
चलाउन मिल्छ। पहिलेको गा.वि.स. अहिले कहाँ पर्छ, त्यो पनि बताउँछ।

- **७ प्रदेश, ७७ जिल्ला, ७५३ पालिका, ६,७४३ वडा।** निर्वाचन आयोगको २०७९ को चुनावको सूचीसँग
  मिल्छ। एउटा command ले [आफैं जाँच्न](#सूची-सही-छ-कि-छैन) सकिन्छ।
- **गलत हिज्जे लेखे पनि भेटिन्छ।** `pokhra`, `काठमान्डु`, `Chitwan`, `रुपा गापा` सबैले सही ठाउँ
  भेट्छन्।
- **पहिलेका सबै ३,९१५ गा.वि.स.** र तिनको कुन वडा अहिले कुन वडामा पर्छ। नेपाल राजपत्रबाट उतारिएको।
- **अरू केही थप्नु पर्दैन।** JavaScript र TypeScript मा सिधै चल्छ। अरू भाषाका लागि JSON फाइल छ।

![सँगै आउने पाना: पहिलेको थुम्की गा.वि.स. वडा ७ अहिले रूपा गाउँपालिका वडा २](site/page.png)

## Code नलेखी हेर्न

**[पाना खोल्नुहोस्](https://pabit06.github.io/nepal-local-levels/)**। नाम लेख्नुहोस्, वा प्रदेश, जिल्ला र पालिका छान्नुहोस्।
Internet बिना चलाउन download गरेर double click गर्नुहोस्।

दुवैतिरबाट खोज्न मिल्छ: `थुम्की ७` लेख्दा त्यो वडा अहिले कहाँ पर्छ, र `रूपा २` लेख्दा त्यहाँ पहिले
कुन गाउँका कुन वडा थिए। हरेक उत्तरको छुट्टै link हुन्छ, अरूलाई पठाउन, जस्तै
[यो](https://pabit06.github.io/nepal-local-levels/#old-ogp7l6-7)।

पाना र Excel फाइल [पछिल्लो release](https://github.com/pabit06/nepal-local-levels/releases/latest) बाट download गर्न मिल्छ।

Excel का लागि दुई फाइल छन्:

- `excel/local-levels.xlsx`: ७५३ पालिका, हरेक लाइनमा एउटा।
- `excel/former-wards.xlsx`: पहिलेका गा.वि.स. र नगरपालिकाका सबै वडा, र ती अहिले कहाँ पर्छन्।

यहाँदेखि तलका कुरा programmer का लागि हुन्।

## राख्ने तरिका

अहिले npm मा छैन। यहीँबाट राख्नुहोस्:

```bash
npm install github:pabit06/nepal-local-levels#v0.1.1
```

Node 18 वा त्यसपछिको चाहिन्छ। अहिलेका browser मा पनि चल्छ।

## फारममा प्रदेश, जिल्ला र पालिका छनाउन

```js
import { PROVINCES, getDistricts, getLocalLevels } from "nepal-local-levels";

PROVINCES.map((p) => p.name); // ["कोशी प्रदेश", "मधेश प्रदेश", …]
getDistricts("गण्डकी प्रदेश").map((d) => d.name); // ["गोरखा", "लमजुङ", …]
getLocalLevels("कास्की").map((l) => l.name); // ["पोखरा महानगरपालिका", "अन्नपूर्ण गाउँपालिका", …]
```

नाम नेपाली वा English जुनमा दिए पनि हुन्छ। `getLocalLevels("Kaski")` ले पनि त्यही दिन्छ। नचिनेको
नाम दिए खाली सूची आउँछ, अनुमान गर्दैन।

एउटा पालिका यस्तो हुन्छ:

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

- `kind`: `metropolitan` महानगरपालिका, `sub_metropolitan` उपमहानगरपालिका, `municipality` नगरपालिका,
  `rural_municipality` गाउँपालिका।
- `wards`: कति वडा छन्। वडा १ बाट सुरु हुन्छ।
- `pcode`: त्यो ठाउँको code। नेपालभर एउटै code दुई ठाउँमा हुँदैन। नक्साका फाइलमा पनि यही चल्छ।
- `oldNames`: पहिले अर्कै नाम थियो भने मात्र हुन्छ।

> **नाम मात्र होइन, `pcode` पनि राख्नुहोस्।** सुनकोशी गाउँपालिका तीन जिल्लामा छ।

## खोज्न

```js
import { searchLocalLevels } from "nepal-local-levels";

searchLocalLevels("pokhra")[0].name; // "पोखरा महानगरपालिका"
searchLocalLevels("रुपा गापा, कास्की")[0].name; // "रूपा गाउँपालिका"
searchLocalLevels("sukidaha")[0].name; // "गंगादेव गाउँपालिका"
searchLocalLevels("कास्की जिल्ला").length; // 5
```

नेपाली वा English, गलत हिज्जे, पुरानो नाम (सुकिदह अहिले गंगादेव हो), सुरुका केही अक्षर, वा नामसँगै जिल्ला
लेखे पनि बुझ्छ। जिल्लाको नाम मात्र लेखे त्यहाँका सबै पालिका आउँछन्। सबैभन्दा मिल्ने पहिले आउँछ। बढीमा १०
वटा आउँछ, धेरै चाहिए `{ limit: 25 }` दिनुहोस्।

**नतिजा देखाउनुहोस्, छान्ने काम मान्छेलाई दिनुहोस्।** पहिलो नतिजा आफैं save नगर्नुहोस्। ठाउँको नामै
नभएको शब्द लेख्दा पनि नजिकको नाम आउन सक्छ।

अरूका सूचीमा भेटिएका फरक हिज्जेले जाँच्दा:

| के लेखियो | कति पटक | सही पहिलोमै | पहिलो तीनभित्र |
| --- | --- | --- | --- |
| मन्त्रालयको २०१७ को सूचीका फरक नेपाली हिज्जे | १०२ | ९५% | ९९% |
| त्यही सूचीका फरक English हिज्जे | १७६ | ९६% | ९९% |
| जथाभाबी एउटा अक्षर बिगारिएका English नाम | १,५०६ | ९३% | ९८% |

नामसँगै जिल्ला लेख्दा ७५३ वटै पहिलोमा आउँछन्।

## पहिलेको गा.वि.स. अहिले कहाँ?

पुरानो नागरिकता वा लालपुर्जामा "थुम्की गा.वि.स., वडा नं. ७" लेखिएको छ। त्यो अहिले कहाँ पर्छ?

```js
import { searchFormerUnits, whereIsNow } from "nepal-local-levels/former";

const [thumki] = searchFormerUnits("थुम्की गा.वि.स.");
thumki.district; // "कास्की"
whereIsNow(thumki, "७").map((l) => `${l.name} ${l.ward}`); // ["रूपा गाउँपालिका 2"]
```

अर्थात् अहिले रूपा गाउँपालिकाको वडा २ हो। पानामा पनि `थुम्की ७` लेखे यही उत्तर सिधै आउँछ।

मान्छेले नामसँगै वडा पनि लेख्छन्। `wardIn` ले त्यो नम्बर छुट्याइदिन्छ:

```js
import { searchFormerUnits, wardIn, whereIsNow } from "nepal-local-levels/former";

const text = "थुम्की गा.वि.स., वडा नं. ७";
const [unit] = searchFormerUnits(text);
whereIsNow(unit, wardIn(text, unit.name)).map((l) => l.ward); // [2]
```

उल्टो पनि सोध्न मिल्छ: अहिलेको वडा पहिले कहाँ थियो?

```js
import { searchLocalLevels } from "nepal-local-levels";
import { whatWasHere } from "nepal-local-levels/former";

const [rupa] = searchLocalLevels("रूपा कास्की");
whatWasHere(rupa, "२").map((u) => `${u.name} ${u.oldWards}`); // ["थुम्की 6,7,8,9"]
```

- **उत्तर सूचीमा आउँछ**, किनकि केही वडा टुक्रिएका छन्। एकभन्दा बढी आए सबै देखाउनुहोस्।
- **कञ्चनपुरका १० वडामा `ward` को ठाउँमा `null` आउँछ।** कुन पालिका हो थाहा छ, कुन वडा हो राजपत्रमा
  लेखिएको छैन। हामीले अनुमान गरेका छैनौँ।
- **जिल्ला पनि त्यतिबेलाकै हो।** रुकुम र नवलपरासी त्यतिबेला एउटै जिल्ला थिए।
- पहिलेका २१७ नगरपालिका पनि छन्।

यो भाग छुट्टै import गर्नुपर्छ, त्यसैले नचाहिने पानामा यसको बोझ पर्दैन।

## अरू भाषामा

JSON फाइल मात्र लिनुहोस्। `data.json` मा अहिलेका पालिका छन्, `former.json` मा पहिलेका गा.वि.स.।

```python
import json

provinces = json.load(open("data.json", encoding="utf-8"))
for district in provinces[3]["districts"]:
    print(district["name"], len(district["localLevels"]))
```

`former.json` मा `"now": { "NP0439404": { "1": "1-5", "2": "6-9" } }` को अर्थ: पहिलेको वडा १ देखि ५
अहिले त्यो code भएको पालिकाको वडा १ हो, र ६ देखि ९ चाहिँ वडा २।

## के-के छ

`nepal-local-levels` मा:

| नाम | के दिन्छ |
| --- | --- |
| `PROVINCES` | सबै कुरा: प्रदेश, त्यसभित्र जिल्ला, त्यसभित्र पालिका |
| `LOCAL_LEVELS` | ७५३ पालिका एउटै सूचीमा, जिल्ला र प्रदेशसहित |
| `getDistricts(province)` | प्रदेशका जिल्ला |
| `getLocalLevels(district)` | जिल्लाका पालिका |
| `getProvinceOfDistrict(district)` | जिल्ला कुन प्रदेशमा पर्छ, नभेटिए `null` |
| `findLocalLevels(name)` | ठ्याक्कै यही नाम भएका सबै पालिका |
| `getLocalLevelByPcode(pcode)` | यो P-code भएको पालिका, नभेटिए `null` |
| `getDistrictByCitizenshipCode(code)` | नागरिकता नम्बरको जिल्ला: `"46"`, `"४६"` वा `46` भनेको कास्की |
| `searchLocalLevels(text, { limit })` | मिल्दोजुल्दो नाम, सबैभन्दा मिल्ने पहिले |

`nepal-local-levels/former` मा:

| नाम | के दिन्छ |
| --- | --- |
| `FORMER_UNITS` | पहिलेका सबै गा.वि.स. र नगरपालिका |
| `searchFormerUnits(text, { limit })` | मिल्दोजुल्दो नाम, सबैभन्दा मिल्ने पहिले |
| `whereIsNow(unit, ward)` | पहिलेको वडा अहिले कहाँ पर्छ |
| `whatWasHere(localLevel, ward)` | अहिलेको वडा पहिले कहाँ थियो, पहिलेका वडा नम्बरसहित |
| `wardIn(text, name)` | लेखेको कुराबाट वडा नम्बर, नभेटिए `null` |

## एउटै जिल्लाका दुई नम्बर

कास्की नागरिकता नम्बरमा **४६** हो, P-code भित्र **३९**। दुवै सही हुन्, दुई छुट्टै सूची हुन्। नमिसाउनुहोस्।

`46-01-83-00001` को पहिलो भागले नागरिकता कुन जिल्लाबाट जारी भयो भन्ने बताउँछ, मान्छे कहाँ बस्छ भन्ने
होइन। फारम भर्न सजिलो बनाउन चलाउनुहोस्, नम्बर अस्वीकार गर्न होइन। पुराना नागरिकतामा नम्बर अर्कै
किसिमको हुन सक्छ।

## सूची सही छ कि छैन

हाम्रो भर नपर्नुहोस्, आफैं जाँच्नुहोस्। यो command ले निर्वाचन आयोगको साइटबाट त्यही बेला सूची ल्याएर
दाँज्छ:

```bash
npm run check
```

सबै मिल्यो भने चारैवटा अङ्क 0 आउँछ:

```
Compared 7 provinces, 77 districts, 753 local levels, 6,743 wards.

✓ In their list, not in ours: 0
✓ In ours, not in theirs: 0
✓ Of another kind: 0
✓ Another number of wards: 0
  Spelt in another way: 18 districts, 130 local levels (add --spelling to see them)
```

चलाउनुअघि थाहा पाउनुपर्ने:

- **यो सरकारी प्रकाशन होइन।** कर, कानुनी कागज वा चुनावको काममा सरकारको अहिलेको सूची पनि हेर्नुहोस्।
- **सूची २०७९ को चुनावको हो।** त्यसपछि फेरिएको कुरा यहाँ नहुन सक्छ।
- **केही नामको हिज्जे पक्का छैन।** English नाम पनि सरकारले तोकेको होइन।
- **नक्सामा सीमाना जानाजान कोरिएको छैन।** हामीले भेटेका सीमानाका फाइलमा लिम्पियाधुरा, कालापानी र
  लिपुलेक छुटेका छन्।

कुन कुरा कहाँबाट आयो, कसरी जाँचियो र केमा शङ्का छ, सबै [DATA.md](DATA.md) मा छ (English मा)।

## गल्ती भेटियो?

[Issue खोलेर](https://github.com/pabit06/nepal-local-levels/issues/new?template=mistake.yml) भन्नुहोस्, सकेसम्म सरकारी स्रोतसहित। आफैं सच्याउने भए `data.json` वा `former.json`
सच्याएर:

```bash
npm run build
npm test
```

कुन version मा के फेरियो, [CHANGELOG.md](CHANGELOG.md) मा छ।

पाना `site/page.html` मा लेखिएको छ। `site/index.html` र Excel का फाइल build ले बनाउँछ, तिनलाई नछुनुहोस्।

## अनुसन्धानमा चलाउँदा

Thesis, लेख वा प्रतिवेदनमा यसरी उद्धरण गर्नुहोस्:

> Bhandari, P. (2026). *nepal-local-levels: Nepal's 753 local levels, and where the wards of the
> former villages are now* (Version 0.1.1) [Data set]. https://github.com/pabit06/nepal-local-levels

आफूले चलाएको version नै लेख्नुहोस्, किनकि पछिको version मा केही सच्याइएको हुन सक्छ। GitHub को पानाको छेउमा
रहेको "Cite this repository" ले यही कुरा BibTeX मा पनि दिन्छ। लेखकको ORCID:
[0009-0004-8475-0972](https://orcid.org/0009-0004-8475-0972)

## Licence

[MIT](LICENSE) © 2026 [Prem Bhandari](https://prembhandari.com)। जुनसुकै काममा, पैसा लिने काममा पनि, चलाउन पाइन्छ। Licence सँगै
राख्नुहोस्। दुई भाग भने अरूका हुन्:

- **P-code र थोप्लाको ठाउँ**
  [Nepal: Subnational Administrative Boundaries](https://data.humdata.org/dataset/cod-ab-npl) बाट,
  © यसका प्रकाशक, नेपालको नापी विभाग र UN Resident Coordinator's Office,
  [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/) अन्तर्गत। कुन code कुन पालिकाको
  हो भन्ने हामीले जिल्ला, प्रकार र नामबाट मिलायौँ, र थोप्लाको ठाउँ क्षेत्रको आकारबाट निकाल्यौँ। यी चलाउँदा
  यो श्रेय राख्नुहोस्।
- **पानाका font** `site/fonts/` मा छन्, SIL Open Font Licence अन्तर्गत: Ek Type का Baloo 2 र Mukta,
  र Indian Type Foundry को Kalam (खोज्ने कोठाको हल्का अक्षर मात्र)।
