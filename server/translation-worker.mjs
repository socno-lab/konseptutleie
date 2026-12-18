// The pinned Bergamot worker uses CommonJS globals inside an ES module.
import {createRequire} from 'node:module';
import {dirname} from 'node:path';
globalThis.require=createRequire(import.meta.url);
globalThis.__filename=globalThis.require.resolve('@browsermt/bergamot-translator/worker/translator-worker.js');
globalThis.__dirname=dirname(globalThis.__filename);
await import('@browsermt/bergamot-translator/worker/translator-worker.js');
