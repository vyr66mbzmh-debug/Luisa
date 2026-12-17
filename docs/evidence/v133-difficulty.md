# Difficulty ratings for v1.33

P133-01 to P133-05, issue #273. Run `python3 -m scripts.ratings` from the repository root. The deterministic output contains numeric ratings and keys only. The paper catalogues retain the existing ratings of Integral, tiered Practice sets, Madas, PMT and past papers. Independently graded sources with a shared history ID retain their own source grade. Mixed exercise links and the duplicate skill exercise use the original exercise rating.

## Moderation

- Of 8,355 new paper ratings, 2,209 come from Practice and 6,146 from the skills library. The 820 other skill exercises retain their existing eligibility. The 220 Integral entries also needed in Questions are copied from the Integral catalogue.
- The rubric flagged 406 cases including 214 six-mark decisions. The item decisions in scripts/difficulty_six.json retain 137 Medium for routine or scaffolded work and 77 Difficult for independent method choice or linked reasoning. Pure Year 1 section 10.6 question 8 has eight marks but no E or E/P tag. The owner's no-tag rule takes priority, so this stays Easy.
- The other flags covered 145 compressed solutions, 41 diagram cases, five linked model cases and 14 calibration examples. See the skill rubric in scripts/difficulty_draft.py and the exceptions in scripts/ratings.py. For instance, the length of the geometric progression threshold solution overstates its difficulty. By contrast, a short proof about the number of primes requires a construction.
- The four Very difficult skills involve linked techniques or constraints. Practice cannot receive that rating. The classifications are estimates based on the mathematical content and worked steps. They have not been calibrated against pupil performance.

## Verification

The question library test checks all 9,659 distinct non-reference questions, including mixed selections. The paper selection tests cover restored searches and the four active filters. The catalogue check rejects missing ratings. The new visual badges have accessible names in Questions and are decorative alongside visible words in the builder. The older paper print layout is preserved.
