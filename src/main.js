// Browser entry point. All logic lives in src/logic (pure, tested in Node)
// and src/ui (rendering + event wiring).
import { App } from './ui/app.js';

const app = new App(document.getElementById('app'), document.getElementById('live'));
// Handy for debugging in the console; never used by the app itself.
globalThis.__stacksmiths = app;
