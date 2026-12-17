# GerminAI2

Counts germinated spores in a microscope field photo, in the browser.

Open `index.html` (or the hosted page), take a photo through the eyepiece or upload a
field image, and the app finds every spore, measures its germ tube and reports the
germination percentage, the counts and the mean tube length. Every spore can be
corrected with a tap.

Nothing is uploaded: the whole analysis runs on the device, offline.

## How it works

1. **Find the spores.** Lightness is thresholded automatically (Otsu); the polarity
   (dark spores on a light field, or the reverse) is taken from the image border.
   Connected objects smaller than the minimum spore size are discarded.
2. **Body and tube.** For each object a Euclidean distance transform gives the local
   thickness. An opening with a disc of 0.6 × the largest inner radius keeps the thick
   part — the spore body — and leaves the thin part attached to it as the germ tube.
   The tube length is its geodesic (along-the-tube) distance from the body, and the
   spore length is the major axis of the body (PCA).
3. **Germinated or not.** The rule is yours: tube longer than the spore, longer than
   half the spore, or longer than a length in µm.
4. **Correct by tap.** Tapping a spore cycles it through automatic → germinated →
   not germinated → left out.

Objects more than 2.2 × the median body area are taken to be clumps of touching
spores. They are marked grey and left out of the count rather than split, so you
decide what to do with them.

## Scale

Calibration is per objective and is remembered. Either type the µm per pixel for the
objective, or use **Calibrate with a micrometer**: tap two points a known distance
apart on a stage micrometer and type that distance.

## Fields and CSV

Each saved field records laboratory, rater, pathogen, isolate, treatment, replicate
and hours after inoculation, plus the seconds taken from loading the photo to saving
it. The CSV has one block of field rows and one row per spore (body length, width,
tube length, germinated or not).

## Tests

```
npm test
```

Playwright, running the page from `file://` with the network blocked.

---

Plant Disease Epidemiology Lab - Departamento de Fitopatologia - IDATA - UFV
