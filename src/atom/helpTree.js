import {FAQ} from './faq.js';
import {RULEBOOK} from './rulebook.js';
import {faqAnswer,faqQuestion} from '../i18n/content/faq.js';
import {constructionItem} from '../i18n/content/construction.js';
import {pageFor} from '../i18n/pages.js';
// Ten chapters, grouped by the official manual's subject matter. Each page has one home.
export const HELP_TREE = [
 [[2,['start'],[1,2,9,44]]],
 [[5,['build','build-fold','build-markers','build-equipment'],[5]],[6,['build-print','build-tiles'],[6]],[8,['build-grid'],[8]]],
 [[3,[],[3]],[4,['edition'],[4,40,41,42]]],
 [[11,['ap'],[11]],[12,['move'],[12]]],
 [[13,['dice','hit'],[13,14,16]],[15,['charge'],[15]],[17,['counter','evade','absorb'],[17]],[18,['push','ringout'],[18]]],
 [[19,['fields','fieldtime'],[19,20,21]],[22,['link'],[22,23,24]],[25,['group','groupcharge'],[25,26,27,28]]],
 [[29,['power','storage'],[29]],[30,['emp','laser','nano','turbo','warp'],[30,31,32,33,34]]],
 [[35,['upgrade'],[35]]],
 [[36,['terrain'],[36,37,38]],[39,['obstacles'],[39]]],
 [[7,['damage','build-track','build-digital'],[7]],[10,['captainlost','eliminate','win'],[10,43]]]
];
const labels={
en:['Getting started','Printing & building','Armies & editions','Turns, AP & movement','Combat & dice','Energy fields & formations','Special powers','Captain evolution','Terrain & hazards','Damage, elimination & victory'],
nl:['Spel beginnen','Printen en bouwen','Legers en edities','Beurten, AP en bewegen','Gevechten en dobbelstenen','Energievelden en formaties','Special Powers','Captain-evolutie','Terrein en gevaren','Schade, uitschakeling en overwinning'],
de:['Spielbeginn','Drucken und bauen','Armeen und Editionen','Züge, AP und Bewegung','Kampf und Würfel','Energiefelder und Formationen','Spezialkräfte','Captain-Entwicklung','Gelände und Gefahren','Schaden, Ausscheiden und Sieg'],
fr:['Premiers pas','Impression et assemblage','Armées et éditions','Tours, PA et déplacement','Combat et dés','Champs d’énergie et formations','Pouvoirs spéciaux','Évolution du Captain','Terrain et dangers','Dégâts, élimination et victoire'],
es:['Primeros pasos','Impresión y montaje','Ejércitos y ediciones','Turnos, AP y movimiento','Combate y dados','Campos de energía y formaciones','Poderes especiales','Evolución del Captain','Terreno y peligros','Daño, eliminación y victoria'],
it:['Primi passi','Stampa e montaggio','Eserciti ed edizioni','Turni, AP e movimento','Combattimento e dadi','Campi energetici e formazioni','Poteri speciali','Evoluzione del Captain','Terreno e pericoli','Danni, eliminazione e vittoria'],
pt:['Primeiros passos','Impressão e montagem','Exércitos e edições','Turnos, AP e movimento','Combate e dados','Campos de energia e formações','Poderes especiais','Evolução do Captain','Terreno e perigos','Danos, eliminação e vitória'],
pl:['Pierwsze kroki','Drukowanie i montaż','Armie i edycje','Tury, AP i ruch','Walka i kości','Pola energii i formacje','Moce specjalne','Ewolucja Captain','Teren i zagrożenia','Obrażenia, eliminacja i zwycięstwo'],
sv:['Kom igång','Skriv ut och bygg','Arméer och utgåvor','Turer, AP och förflyttning','Strid och tärningar','Energifält och formationer','Specialkrafter','Captain-utveckling','Terräng och faror','Skada, eliminering och seger'],
da:['Kom godt i gang','Print og byg','Hære og udgaver','Ture, AP og bevægelse','Kamp og terninger','Energifelter og formationer','Specialkræfter','Captain-udvikling','Terræn og farer','Skade, eliminering og sejr'],
nb:['Kom i gang','Skriv ut og bygg','Hærer og utgaver','Turer, AP og bevegelse','Kamp og terninger','Energifelt og formasjoner','Spesialkrefter','Captain-utvikling','Terreng og farer','Skade, eliminering og seier'],
tr:['Başlangıç','Baskı ve montaj','Ordular ve sürümler','Turlar, AP ve hareket','Savaş ve zarlar','Enerji alanları ve dizilişler','Özel güçler','Captain gelişimi','Arazi ve tehlikeler','Hasar, elenme ve zafer'],
el:['Ξεκινώντας','Εκτύπωση και κατασκευή','Στρατοί και εκδόσεις','Σειρές, AP και κίνηση','Μάχη και ζάρια','Ενεργειακά πεδία και σχηματισμοί','Ειδικές δυνάμεις','Εξέλιξη Captain','Έδαφος και κίνδυνοι','Ζημιά, αποκλεισμός και νίκη'],
ar:['البدء','الطباعة والتركيب','الجيوش والإصدارات','الأدوار ونقاط العمل والحركة','القتال والنرد','حقول الطاقة والتشكيلات','القوى الخاصة','تطوير Captain','التضاريس والمخاطر','الضرر والإقصاء والفوز']};
export const helpLabels=lang=>labels[lang]||labels.en;
export function helpAnswer(lang,id){
 const c=constructionItem(lang,id);if(id.startsWith('build-')&&c)return c;
 const f=FAQ.find(x=>x.id===id);if(!f)return null;
 return {...f,question:faqQuestion(lang,id)||f.question,answer:faqAnswer(lang,id)||f.answer};
}
export const helpPage=(lang,n)=>pageFor(lang,n);
export const helpVersion=RULEBOOK.version;
// Only exact subject illustrations, never a generic gallery.
export const helpFigures={ 'build-print':'build_page_06','build-tiles':'build_page_06','build-fold':'build_page_05','build-markers':'build_page_05','build-grid':'learn03_arena',move:'learn03_movement',push:'learn03_damage_or_push',ringout:'individual_ring_out',fields:'learn03_four_fields',link:'learn03_formation',group:'learn03_group_attack',groupcharge:'learn03_group_charge',emp:'learn03_emp',laser:'learn03_laser',nano:'learn03_nano',turbo:'learn03_turbo',warp:'learn03_warp',upgrade:'learn03_upgrade',obstacles:'learn03_solid_obstacles'};
