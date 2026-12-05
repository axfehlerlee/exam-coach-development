import {readFileSync,statSync} from 'node:fs';
import {inspectMockInventory} from '../src/domain/inventory.mjs';
try{const file=process.argv[2];if(!file||statSync(file).size>1024*1024)throw new Error('invalid file');const result=inspectMockInventory(JSON.parse(readFileSync(file,'utf8')));console.log(JSON.stringify(result,null,2));process.exitCode=result.valid?0:1;}catch{console.error('Metadata inventory could not be read. No source contents printed.');process.exitCode=1;}
