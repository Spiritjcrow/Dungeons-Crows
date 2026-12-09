import assert from 'node:assert/strict';
import { createReactiveField, depositReaction } from '../src/engine/reactiveEnvironment.js';
import { cpuReactiveKernel, fieldToFloatState } from '../src/compute/reactiveKernel.js';
let f=createReactiveField({width:80,height:80,cellSize:20,seed:7});f=depositReaction(f,{x:40,y:40,ink:1,radius:1});const before=fieldToFloatState(f);const n=cpuReactiveKernel(f,.1);const after=fieldToFloatState(n);assert.equal(after.length,before.length);assert.ok(after.some((v,i)=>v!==before[i]));console.log('gpuKernel.test.mjs: CPU parity kernel passed');
