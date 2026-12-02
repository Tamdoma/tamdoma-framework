# Brief: test-isolation final-shape check

Read /home/ivan/Work/infra/tamdoma/framework/issues/chart/test-isolation/slots/test-isolation-final.md. It holds A's picks with the corrections from the rebuttals marked [corr].

Run one focused check. Is any line wrong against the live code or your probes? Would anything as written break a run, a test, or a caller? Is a cover item or a call site missing? Report only defects, each with its evidence: a file, a probe or a quoted line. Do not argue preferences or re-open a pick. Probes run in the background in a scratch folder outside the checkout, with no visible window.

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/test-isolation/slots/test-isolation-final-<your slot letter>.md ("no defects" is a valid answer), then run:

hc send t1xr "done <your slot letter>: <absolute return path>"
