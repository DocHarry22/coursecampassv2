import assert from 'node:assert/strict';
import test from 'node:test';
import { parseFitMark } from '../lib/catalogue/fit-form.ts';
import { catalogueFixture } from './catalogue-fixture.mjs';

test('page marks preserve missing versus zero and reject invalid percentages', () => {
  for (const raw of ['', '   ']) assert.deepEqual(parseFitMark(raw), {});
  for (const [raw, mark] of [['0',0], ['100',100], ['70',70], [' 80 ',80]]) assert.deepEqual(parseFitMark(raw), {mark});
  for (const raw of ['-1','101','70.5','NaN','Infinity','text']) assert.match(parseFitMark(raw).error, /0 to 100/);
});

test('empty and zero page entries reach the existing institution engine differently', async () => {
  const {load}=catalogueFixture();
  const o=(await load('lib/catalogue/server.ts').getPublishedOfferings())[0];
  const {assessOffering}=load('lib/catalogue/model.ts');
  const profile=[{subjectId:'home-language',subjectName:'English Home Language',mark:80},{subjectId:'first-additional-language',subjectName:'Setswana First Additional Language',mark:80},{subjectId:'physical-sciences',mark:80},{subjectId:'geography',mark:80},{subjectId:'life-sciences',mark:80},{subjectId:'life-orientation',mark:80}];
  const context={qualificationSystem:'NSC',bachelorsEntry:true}, now=new Date('2026-12-10');
  const missing=assessOffering(o,profile,context,now);
  const zero=assessOffering(o,[...profile,{subjectId:'mathematics',mark:parseFitMark('0').mark}],context,now);
  assert.ok(missing.missingInformation.some(text=>/Add mathematics/.test(text)));
  assert.ok(zero.requirementsNotMet.some(text=>/mathematics: 0%/.test(text)));
  assert.equal(zero.admissionGuaranteed,false);
  assert.equal(missing.scoreComplete,false);
  assert.equal(zero.scoreComplete,true);
});
