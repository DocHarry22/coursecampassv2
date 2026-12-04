import {fillKeys,type FillKey} from './model';
export type PracticeAnswers=Partial<Record<FillKey,string>>;
/** Keep only recognised text answers in page memory; never retain files or credentials. */
export function capturePracticeAnswers(entries:Iterable<[string,unknown]>):PracticeAnswers {
 const allowed=new Set<string>(fillKeys),answers:PracticeAnswers={};
 for(const [name,value] of entries)if(allowed.has(name)&&typeof value==='string')answers[name as FillKey]=value.slice(0,240);
 return answers;
}
export function mergePracticeAnswers(previous:PracticeAnswers,entries:Iterable<[string,unknown]>):PracticeAnswers{return {...previous,...capturePracticeAnswers(entries)};}
