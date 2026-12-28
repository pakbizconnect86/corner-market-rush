Corner Market Rush
Upload index.html and game.js (zipped, index.html at the root) to the CrazyGames developer portal.
Local run: python -m http.server, then open http://localhost:8000
Needs internet for Three.js r128 (cdnjs) and the CrazyGames SDK v3. To bundle Three.js, save three.min.js beside index.html and change its script src.
In the submission form, enable the data/progress-save option, since saves use SDK.data (localStorage outside CrazyGames).
Test ads, mute and saving in the CrazyGames QA tool before submitting.