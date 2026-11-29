import type { Kind, Pattern } from '../lib/types';

/** Weekly templates per goal (index = days per week - 1), day placement, session types and rep schemes. */
export const TEMPLATES: Record<string, string[]> = {
 strength:['full','full full','full full full','upper lower upper lower','upper lower mobility upper lower','upper lower cardio upper lower mobility','upper lower cardio upper lower mobility recovery'],
 muscle:['full','full full','full full full','upper lower upper lower','upper lower push pull legs','push pull legs push pull legs','push pull legs push pull legs mobility'],
 fat:['full','full full','full hiit full','full cardio full hiit','upper lower hiit full cardio','upper lower hiit upper lower cardio','upper lower hiit upper lower cardio mobility'],
 endurance:['cardio','cardio full','cardio full hiit','cardio full hiit cardio','cardio full hiit cardio full','cardio full hiit cardio full mobility','cardio full hiit cardio full mobility recovery'],
 general:['full','full full','full cardio full','full cardio full mobility','upper lower cardio full mobility','upper lower cardio full hiit mobility','upper lower cardio full hiit mobility recovery']};
export const DAYMAP: number[][] = [[2],[0,3],[0,2,4],[0,1,3,4],[0,1,2,4,5],[0,1,2,3,4,5],[0,1,2,3,4,5,6]];
export const TYPES: Record<string, [string, Kind]> = {full:['Full-body strength','str'],upper:['Upper body','str'],lower:['Lower body','str'],push:['Push: chest, shoulders, triceps','str'],pull:['Pull: back and biceps','str'],legs:['Legs and glutes','str'],hiit:['HIIT intervals','hiit'],cardio:['Cardio','cardio'],mobility:['Mobility flow','mob'],recovery:['Active recovery','rec'],rest:['Rest day','rest'],other:['Other activity','other']};
export const SHORT: Record<string, string> = {full:'Full',upper:'Upper',lower:'Lower',push:'Push',pull:'Pull',legs:'Legs',hiit:'HIIT',cardio:'Cardio',mobility:'Mobility',recovery:'Recover',rest:'Rest',other:'Other'};
export const SLOTS: Record<string, string> = {full:'sq hi ph rh lu pv rv co',upper:'ph rh pv rv ac ac co',lower:'sq hi lu hi co ac',push:'ph pv ph pv ac co',pull:'rv rh rh rv ac co',legs:'sq hi lu hi ac co'};
export const ACFOR: Record<string, string[]> = {lower:['calf'],legs:['calf'],push:['tri','tpd','dip'],pull:['curl','bcurl']};
export const FALL: Record<string, Pattern> = {rv:'rh',pv:'ph',lu:'sq',hi:'sq',ac:'co',sq:'lu',ph:'pv',rh:'rv'};
export const RX: Record<string, { m: number[]; a: number[] }> = {strength:{m:[4,4,6,150],a:[3,8,10,75]},muscle:{m:[4,8,12,90],a:[3,12,15,60]},fat:{m:[3,10,15,45],a:[3,12,15,40]},weight:{m:[3,10,15,45],a:[3,12,15,40]},endurance:{m:[3,15,20,30],a:[2,15,20,30]},general:{m:[3,8,12,60],a:[3,10,15,45]}};
export const FOCUS: Record<string, string> = {strength:'strength',muscle:'hypertrophy',fat:'fat-loss circuit',weight:'fat-loss circuit',endurance:'muscular endurance',general:'general fitness'};
