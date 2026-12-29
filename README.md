# Solhelm | Geomagnetic risk research

**[Open the live Solhelm platform](https://solhelm-web.pages.dev/)**

Static React and TypeScript companion to the [research repository](https://github.com/Aarush2099/solhelm), [Zenodo release](https://doi.org/10.5281/zenodo.25638769) and [Python dashboard](https://solhelm.streamlit.app/).

Use Node 22.12 or later. Run npm ci, npm run dev, or npm run build followed by npm run preview. Publish dist at the domain root. For offline checks run npm run verify after building with the research checkout alongside this repository.

Illustrative research extension on synthetic case24_ieee_rts — not actuarial pricing or operational guidance. The static data are derived research outputs. No live instruments or forecast service are connected.

The four Phase 8A files under public/data are byte-for-byte copies. The separate citations.json records the coverage and lead-time tables, bridge findings and exclusions from docs/SECONDARY_EVAL_v1.2.0.md, timing from docs/RELEASE_READINESS.md and the late alert diagnostic from docs/PHYSICS_REALISM.md. The methodology view loads this citation index on demand. The two evaluation cohorts remain separate.
