# Reviewing Basic Law 2073986

[Open the section queue](https://matanpaul.github.io/lean-israel-law/review.html?registry=2073986&law=חוק-יסוד%3A+ישראל+–+מדינת+הלאום+של+העם+היהודי#new-law)
· [Model](../IlLaw/NationState.lean)
· [Versioned record](validation/2073986.json)

OpenAI Codex compared the [Hebrew publication, Gazette 2743, p. 898](https://fs.knesset.gov.il/20/law/20_lsr_504220.pdf#page=2)
with [Wikisource revision 994741](https://he.wikisource.org/w/index.php?oldid=994741)
on 12 December 2026. The baseline is the publication of 26 July 2018.
A reviewer checking present-day applicability must separately examine later
legislation and judicial decisions. The corpus table supplies the count of
numbered sections. The comparison used the linked revision, without assuming
the dump is byte-identical. Editorial cross-links were excluded.

## Reading notes

The comparison found corresponding substantive clauses across §§1–11.
Quotation marks and hyphenation differ. For §7 the PDF text extraction
includes definite articles that are absent from the pinned copy and
[the Knesset compilation, PDF page 23](https://main.knesset.gov.il/Activity/Legislation/documents/knesset_laws.pdf#page=23).
Check the printed page visually before classifying a transcription error.
No conclusion about legal effect follows from this extraction difference.

Each line describes one testable part of the text and a limit on the model.
A human can reject the interpretation even when the proof passes.

| Section | What the proof checks | What remains open |
| --- | --- | --- |
| 1(a–c) | Exclusivity applies within the national domain in Israel. An example permits individual exercise. | Founding and historical claims enter as assumptions. The model supplies no test for group identity. |
| 2(a–e) | The inscription matches the name and an eight-branch emblem fails. | The description abstracts the graphic design and takes statutory details as an input. |
| 3 | A divided city fails the conjunction of both qualifiers. | No territorial boundaries are encoded. |
| 4(a–c) | Losing any protected practice contradicts the preservation condition for effects of this section. | A reviewer must decide whether a set of practices models prior status adequately and which uses qualify. |
| 5 | Immigration openness alone cannot satisfy both commitments. | Individual admission rules require additional sources. |
| 6(a–c) | A citizen in the stipulated situation due to citizenship falls within the effort obligation. | Check the composite distress and captivity input, the causal alternatives and the scope of diaspora duties. |
| 7 | Recognition alone leaves promotion duties unsatisfied. | No policy instrument or individual land entitlement is encoded. |
| 8 | Each of the two enumerated calendars has official standing. | Operational usage depends on other legislation. |
| 9(a–b) | The two named memorial days exhaust the memorial category within the three listed days. | Other observances and employment effects are outside the domain. |
| 10 | A non-Jewish person's own festival supplies an independent route to protected observance. | Review the fixed-day abstraction, implementing law and employment context. |
| 11 | With 120 seats, a strict majority requires at least 61 affirmative votes and the amending instrument must be a Basic Law. | This is a necessary gate. Procedure and judicial review remain open. |

For §11 the denominator comes from [Basic Law: The Knesset §3](https://main.knesset.gov.il/Activity/Legislation/Documents/yesod4.pdf#page=1).
With 60 affirmative votes out of 90 cast, the gate still fails. The Lean file
checks 60, 61 and 120 votes on Basic Laws, excludes an ordinary law with
120 votes and rejects the impossible input 121. No assumption about the
number of readings is encoded.

## Reproduce

Run `lake env lean -DwarningAsError=true IlLaw/NationState.lean` from the
repository root. Run `python3 -m unittest discover -s tools -p test_validation.py`
to replay the theorem checks and exercise credit, reopening and stale decisions.
The [contribution guide](../CONTRIBUTING.md#record-a-section-review)
explains how to register an independent human decision.
