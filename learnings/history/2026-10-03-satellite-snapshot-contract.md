# Historical snapshots need their own compatibility contract

Case: 2026-10-03 test-cleanup-satellite, review-B N1.

Evidence: question-records.test.ts compares partner_business output to a historical byte fixture. The skill’s Quality Criteria require byte-identical repeated invocations with identical inputs. The verdict row cites the test itself without identifying a consumer that requires historical bytes. The test is green and no real false failure was demonstrated, so the finding remains a Nit.

Learning: Repeat determinism and historical output compatibility are different guarantees. Cite the consumer or compatibility requirement for a historical byte fixture. A missing citation alone does not establish a blocking defect.
