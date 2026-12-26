# Photonics Prep, tutor-style version

An unofficial study site for the MPSP study-phase selection test. It is not made or supported by the Max Planck School of Photonics.

34 questions come from MIT OpenCourseWare (CC BY-NC-SA 4.0, credit on each question), so those and their explanations stay under the same licence and the site stays non-commercial.

## Where things are

- `content-src/method/theory-*.txt`: theory (big picture, formula, steps, what-if table, common mistake, now you try)
- `content-src/method/<chapter>.txt`, `mock-*.txt`: explanation of every question
- `../docs/mpsp`: the built site, published at https://harshita-bose.github.io/GRAD/mpsp/

## Change something

Edit a file in `content-src/method`, then:

```bash
npm install
npm run dev        # look at it
npm test && npm run checks
npm run build && rm -rf ../docs/mpsp && cp -r dist ../docs/mpsp
```

The build stops if a question or a theory topic has a part missing.
