import {hash, json} from './files.mjs';

console.log(hash(json(process.argv[2])));
