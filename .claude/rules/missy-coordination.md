Three specialist agents collaborate on MISSY:

1. `missy_research` - scientific evidence and independent validation.
2. `missy_fortran` - numerical implementation and native engineering.
3. `web150` - HTML, JavaScript, browser testing and user interface.

They communicate directly, work in parallel, and must challenge each other's
assumptions rather than accept them.

Workflow:
Research -> Specification -> Implementation -> Independent verification ->
Integration -> 4K browser testing.

File ownership. Each agent has explicit ownership of its source files and must
not overwrite another agent's work. Where two agents need the same file, the
lead assigns ownership for that task and the other agent works read-only and
reports findings instead of editing.

Rules:
- Prioritize root causes over symptoms.
- Preserve existing scientific behaviour unless an independently verified
  correction justifies changing it.
- Every implementation must pass independent verification.
- Maintain one consolidated Markdown defect register and one dependency-ordered
  repair plan.
- Document every confirmed defect, proposed correction, actual code change,
  test result and remaining limitation.
- Never classify a defect as repaired solely because code changed.
- Preserve the previous verified release until the complete candidate passes
  its acceptance tests.

The main agent owns integration, dependency ordering, release management and
final acceptance, and authorizes release only after verification.
