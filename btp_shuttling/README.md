# Electron shuttling in silicon quantum dots: MATLAB programs (Figures 1–16)

Four programs, one for each section of the specification. Each one prints `CHECK name: value (expected ...)`
lines, writes a log, and saves `figNN_*.png` (300 dpi) plus `figNN_*.csv` into `output/`.

| Program | Figures | What it does |
|---|---|---|
| `prog1_moving_potential.m` | 1–4 | Moving harmonic potential, trajectory, numerical velocity |
| `prog2_moving_dot.m` | 5–12 | Split-step propagation in the moving dot, sudden start/stop; infidelity vs velocity |
| `prog3_convergence_shaping.m` | 13–14 | Strang convergence in dt; sudden vs sin² ramps vs minimum-jerk trajectories |
| `prog4_bucket_brigade.m` | 15–16 | Buonacorsi 4-level double dot, constant-adiabaticity pulse; velocity vs dot length |

Run from this folder, e.g. `prog2_moving_dot` at the MATLAB prompt. The helper functions
(`phys_constants.m`, `shuttle_propagate.m`, `wf_diagnostics.m`, `bb_*.m`, ...) must stay in the same folder.
The code runs unchanged in MATLAB and GNU Octave (≥ 8). In Octave the plots use the gnuplot back end.

Approximate run times in GNU Octave: Program 1 a few seconds, Program 2 about 11 min, Program 3 about 11 min,
Program 4 about 7 min. MATLAB's FFT is faster, so expect shorter times there.

Notes
- Program 1 samples the trajectory every 0.1 ps (no propagation is done there), so the finite-difference
  round-off in Fig. 4 is ~1e-10 m/s. At a 1 fs sampling it would be ~1e-9 m/s, because the round-off scales as eps·|x0|/dt.
- Program 4, Fig. 16, uses D = 20:5:300 nm for the bucket-brigade curves.
- Smooth-trajectory simulations (Program 3) give |1 − F| ~ 1e-11. This is round-off and can be negative.
