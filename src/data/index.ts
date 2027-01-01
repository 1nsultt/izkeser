import {chapter1} from './chapter1';import {chapter2} from './chapter2';import {chapter3} from './chapter3';import {chapter4} from './chapter4';import {chapter5} from './chapter5';
import {kkChapter1} from './chapter1.kk';import {kkChapter2} from './chapter2.kk';import {kkChapter3} from './chapter3.kk';import {kkChapter4} from './chapter4.kk';import {kkChapter5} from './chapter5.kk';
import {training as originalTraining} from './training';import {kkTraining} from './training.kk';
import {bonus as b,kkBonus} from './bonus';
import type {Case} from '../types';
export type Lang='ru'|'kk';
export const cases=[...chapter1,...chapter2,...chapter3,...chapter4,...chapter5];export const kkCases=[...kkChapter1,...kkChapter2,...kkChapter3,...kkChapter4,...kkChapter5];
export const training=originalTraining;export const bonus=b;export function localizedBonus(lang:Lang):Case{return lang==='kk'?kkBonus:b;}
export function localizedCases(lang:Lang):Case[]{return lang==='kk'?kkCases:cases;}
export function localizedTraining(lang:Lang):Case{return lang==='kk'?kkTraining:training;}
export const chapterNames={ru:['Город, который молчит','Следы на воде','Нить в архиве','По следам степи','Горизонты Казахстана'],kk:['Үнсіз қала','Су бетіндегі іздер','Мұрағаттағы із','Дала ізімен','Қазақстан көкжиегі']};
