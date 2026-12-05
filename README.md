# Petri Net Tool

Petri net editor, simulator and analysis tool for the Formal Methods lab.

Maintainer · [npanu420](https://github.com/npanu420)

[Open Petri Net Tool](https://npanu420.github.io/petri-net-tool/)

## Run locally

From the project directory, with Node.js and npm installed:

```powershell
npm.cmd ci
npm.cmd start
```

Open [localhost:3000](http://localhost:3000). On macOS or Linux, use `npm` in place of `npm.cmd`.

## Lab workflow

- **Petri Net Editor** supports weighted arcs, an editable initial marking and optional place capacities. An enabled firing must leave each capped place at or below its capacity. The editor saves locally in the browser and can open or download JSON net files.
- **Token Game** starts at M₀. Click an enabled transition to animate consumption and production. The trace shows each firing as M′ = M − Pre + Post. Undo and reset work within the simulation.
- **Reachability & Coverability** offers two graphs and two trees with labeled arcs, selectable markings and finite marking queries. A tree retains repeated leaf occurrences. The coverability tree introduces ω when a successor grows relative to an ancestor on its branch. The graph merges equal markings.
- **Behavioral analysis** reports place bounds, safety, token conservation, liveness, deadlocks, reversibility and bounded fairness. Checks requiring a complete reachability graph report an undetermined result when it is unavailable. The app marks computations that stop at the display limit as partial.
- **Structural analysis** shows C (places × transitions), A (Cᵀ), pre/post matrices and neighborhoods. Invariant pages show the homogeneous equations and check user-entered vectors. Siphons & Traps checks selected place sets. Reduction Rules can download a copy of the net with a single transformation applied.

The theory follows the course slides in `petri-nets_Part1four.pptx` and `9) Petri-nets A.Y. 2025-2026.pdf`. The app uses the untimed place/transition model.

## Acknowledgments

- **[@reactjs](https://reactjs.org/)**
- **[@redux_toolkit](https://redux-toolkit.js.org/)**
- **[@reactflow](https://reactflow.dev/)**
- **[@tailwind_css](https://tailwindcss.com/)**
- **[@feather_icons](https://feathericons.com/)**

## License

Distributed under the [MIT](https://choosealicense.com/licenses/mit/) License. See `LICENSE` for more information.
