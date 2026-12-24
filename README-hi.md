# dsh-payroll-audit

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [English](README-en.md) · [Español](README-es.md) · [Português](README-pt.md) · [हिन्दी](README-hi.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-alpha.1 <0.5.0-0` · Node `>=24.9.0 <25` · स्थानीय केवल-पठन ऑडिट, कोई नेटवर्क कॉल नहीं, कोई मॉडल कॉल नहीं
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm कुल डाउनलोड: **4,926** (2026-10-23 से 2026-12-21, [आधिकारिक API](https://api.npmjs.org/downloads/point/2026-10-23:2026-12-21/dsh-payroll-audit); npm आधिकारिक गणना, CI/मिरर/बॉट सहित)
<!-- /automd:npm-downloads -->

![dsh-payroll-audit tool result card screenshot](docs/assets/dsh-payroll-audit-tool-card-2026-12-13.png)

## परिचय

`dsh-payroll-audit` DeepSeek Harness के लिए एक स्थानीय पेरोल ऑडिटिंग प्लगइन है। यह `dsh-table-ingest` के माध्यम से `.xlsx`, `.xlsm`, या `.csv` पेरोल शीट पढ़ता है और प्रकाशित बीजिंग व शंघाई पैरामीटर के विरुद्ध घोषित योगदान आधार, दरें, बीमा सेट, सकल-से-शुद्ध मिलान तथा संचयी आयकर कटौती की जाँच करता है, जिससे प्रभाव राशि, वैधानिक उद्धरण और अनजाँचे आइटमों के स्पष्ट प्रकटीकरण (`unchecked != compliant`) के साथ चार-अवस्था ऑडिट रिपोर्ट बनती है।

## त्वरित शुरुआत

1. प्लगइन इंस्टॉल करें:

```sh
dsh plugin --profile <name> add dsh-payroll-audit
# उदा.: dsh plugin --profile web add dsh-payroll-audit
```

2. न्यूनतम कॉन्फ़िगरेशन (`cordis.patch.yml`, डिफ़ॉल्ट बीजिंग 2026-07 नियम):

```yaml
- insert:
    - id: dsh-payroll-audit
      name: dsh-payroll-audit
```

3. बंडल किए गए 3-पंक्ति बीजिंग 2026-07 नमूने से सत्यापित करें:

```sh
node samples/quickstart/run.mjs --check
```

अनइंस्टॉल करें: `dsh plugin --profile web remove dsh-payroll-audit`।

## मुख्य क्षमताएँ

- **चार-अवस्था पंक्ति निर्णय**: प्रत्येक पंक्ति को `fail`, `review`, `pass_with_gaps`, या `pass` में वर्गीकृत करता है। कोई भी अक्षम या छोड़ा गया नियम पंक्ति को `pass_with_gaps` पर सीमित करता है ताकि अपूर्ण डेटा को कभी अनुपालन न कहा जाए।
- **डेटा-संचालित नियम पैक और व्हाइटलिस्ट AST**: बीजिंग (`rules/payroll-bj-2026.yaml`, 17 नियम / 28 व्युत्पन्न कॉलम) और शंघाई (`rules/payroll-sh-2026.yaml`, 7 नियम) पैक शामिल हैं, जिनका मूल्यांकन बिना `eval` के सैंडबॉक्स अंकगणितीय AST (`round`, `min`, `max`, `nz`, `sum`, `abs`, `bracket_rate`) से होता है।
- **प्रभावी विंडो और पैरामीटर अंतराल**: पैरामीटर `valid_from`/`valid_to` विंडो के भीतर हल होते हैं; अनुपस्थित या `pending` मान शून्य के बजाय null होते हैं और संबंधित नियम अनलॉक शर्तों के साथ `disabled_rules` में चले जाते हैं।
- **प्रभाव राशि और सत्यापन योग्य उद्धरण**: प्रत्येक निष्कर्ष मौद्रिक प्रभाव और नियम `cite` (`check:citations` द्वारा सत्यापित) बताता है जो प्रकाशित नगरपालिका सूचनाओं और STA घोषणा संख्या 61 (2018) का संदर्भ देता है।

## यह कैसे काम करता है

![dsh-payroll-audit workflow diagram](docs/assets/dsh-payroll-audit-flow-v5-light.svg)

`payroll_audit` `dsh-table-ingest` से पेरोल शीट लोड करता है, चयनित शहर पैरामीटर पैक के विरुद्ध व्युत्पन्न कॉलम व सक्रिय नियमों का मूल्यांकन करता है, और पंक्ति-स्तरीय निष्कर्षों से पहले अनजाँचे आइटम व पैरामीटर अंतराल सूचीबद्ध करते हुए Markdown रिपोर्ट बनाता है।

![dsh-payroll-audit quickstart terminal output](docs/assets/quickstart.png)

## कमांड, टूल्स और UI

यह केवल-होस्ट टूल प्लगइन है जिसमें कोई स्लैश कमांड, वेब रूट या क्लाइंट UI स्लॉट नहीं है। यह 1 केवल-पठन टूल पंजीकृत करता है:

| टूल | जोखिम स्तर | विवरण |
|---|---|---|
| `payroll_audit` | R0 केवल-पठन | शहर नियम/पैरामीटर पैक के विरुद्ध पेरोल शीट का ऑडिट करता है और चार-अवस्था Markdown रिपोर्ट देता है |

पैरामीटर और इनपुट कॉलम के लिए [docs/configuration.md](docs/configuration.md) देखें।

## कॉन्फ़िगरेशन

`cordis.yml` या `cordis.patch.yml` में `timeoutMs` (डिफ़ॉल्ट `120000`), `rulePackFile` (डिफ़ॉल्ट `rules/payroll-bj-2026.yaml`), और `paramsFile` (डिफ़ॉल्ट `rules/params-110000.yaml`) कॉन्फ़िगर करें। शंघाई के लिए `rules/payroll-sh-2026.yaml` और `rules/params-310000.yaml` उपयोग करें। संपूर्ण संदर्भ के लिए [docs/configuration.md](docs/configuration.md) देखें।

## सुरक्षा सीमाएँ, अनुमतियाँ और ज्ञात सीमाएँ

- **केवल-पठन और ऑफ़लाइन**: केवल निर्दिष्ट स्प्रेडशीट पढ़ता है; कुछ वापस नहीं लिखता, कोई कैश नहीं रखता और कोई नेटवर्क या मॉडल कॉल नहीं करता। टूल आउटपुट DSH सेशन इतिहास में जाता है—वास्तविक पेरोल फ़ाइलें भेजने से पहले अपनी डेटा वर्गीकरण नीति लागू करें।
- **शहर और अवधि कवरेज**: `2026-07` से प्रभावी बीजिंग (`110000`) और शंघाई (`310000`) पैरामीटर शामिल हैं। प्राथमिक-स्रोत दरों से रहित नियम (चिकित्सा, मातृत्व, औद्योगिक चोट स्तर, न्यूनतम वेतन: बीजिंग में 3, शंघाई में 4) अक्षम और स्पष्ट रूप से सूचीबद्ध हैं।
- **ऑडिट दायरा**: `1.00` CNY सहिष्णुता (`round_half_up_to_fen`) का उपयोग करता है; केवल अंकगणितीय और फ़ील्ड संगति जाँच करता है, संशोधित पेरोल शीट, फाइलिंग या औपचारिक अनुपालन निर्णय नहीं बनाता।

## संगतता

| आयाम | आवश्यकता |
|---|---|
| DeepSeek Harness | `>=0.4.0-alpha.1 <0.5.0-0` |
| Node.js | `>=24.9.0 <25` |
| रनटाइम निर्भरताएँ | `dsh-table-ingest ^0.2.1` |
| इनपुट प्रारूप | `.xlsx` / `.xlsm` / `.csv` (`period` कॉलम न होने पर `period` स्पष्ट रूप से पास करें) |

## एक्सटेंशन और उन्नत उपयोग

- **प्रति-कॉल शहर परिवर्तन**: प्रोफ़ाइल डिफ़ॉल्ट बदले बिना शंघाई या कस्टम नगरपालिका पैक का ऑडिट करने के लिए व्यक्तिगत `payroll_audit` कॉल पर `rulePackFile` और `paramsFile` ओवरराइड करें।
- **कस्टम नगरपालिका पैरामीटर पैक**: उसी इंजन को पुनः उपयोग करने के लिए `rules/params-110000.yaml` के अनुरूप (`valid_from`/`valid_to`, `next_review_by` और उद्धरणों सहित) नई YAML पैरामीटर फ़ाइलें बनाएँ।

## FAQ

**क्या अनुपस्थित पैरामीटर को शून्य माना जाता है?**  
नहीं। `pending` चिह्नित या `valid_from`/`valid_to` विंडो के बाहर की प्रविष्टियाँ null होती हैं; निर्भर नियम `disabled_rules` या `skipped` में चले जाते हैं और पंक्ति `pass_with_gaps` पर सीमित रहती है।

**यदि मेरी स्प्रेडशीट में `period` कॉलम नहीं है तो क्या होगा?**  
टूल कॉल में `period` (जैसे `2026-07`) स्पष्ट रूप से पास करें; दोनों न होने पर स्पष्ट त्रुटि के साथ तुरंत विफल होता है।

**रनटाइम ओवरहेड कितना है?**  
शून्य नेटवर्क या LLM कॉल के साथ शुद्ध स्थानीय अंकगणित; सैकड़ों पंक्तियों वाली शीट डिफ़ॉल्ट `120000` ms टाइमआउट से बहुत पहले पूरी हो जाती हैं।

## इकोसिस्टम और इंटरऑपरेबिलिटी

- [dsh-table-ingest](https://github.com/PerryLink/dsh-table-ingest) पर आधारित है और HR व मासिक क्लोज़ वर्कफ़्लो के लिए [dsh-labor-contract](https://github.com/PerryLink/dsh-labor-contract), [dsh-attendance-check](https://github.com/PerryLink/dsh-attendance-check), तथा [dsh-finclose-workbench](https://github.com/PerryLink/dsh-finclose-workbench) के साथ जुड़ता है।
- पूरे 99-प्लगइन PerryLink DSH कैटलॉग के लिए [docs/family.md](docs/family.md) देखें।

## विकास और लाइसेंस

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` `typecheck`, `vitest`, उद्धरण जाँच, README सिंक जाँच, स्व-निहित सत्यापन और लॉकफ़ाइल जाँच चलाता है। [Apache License 2.0](LICENSE) के तहत लाइसेंस प्राप्त। सामुदायिक प्लगइन, DeepSeek से संबद्ध नहीं।

<!-- automd:footer -->
<!-- /automd:footer -->
