// LEARN-03 static visual controls. Page captions come from the already localized V1.24
// corpus; the original artwork itself retains its English labels.
const copy = {
 en:["Rulebook reference","Enlarge image","Close image","More reference images","Page","Original illustration (English labels)","Actual size","Fit image"],
 nl:["Referentie uit het regelboek","Afbeelding vergroten","Afbeelding sluiten","Meer referentieafbeeldingen","Pagina","Originele illustratie (Engelse labels)","Werkelijke grootte","Afbeelding passend maken"],
 de:["Regelbuch-Referenz","Bild vergrößern","Bild schließen","Weitere Referenzbilder","Seite","Originalabbildung (englische Beschriftung)","Originalgröße","Bild einpassen"],
 fr:["Référence du livret de règles","Agrandir l’image","Fermer l’image","Autres illustrations de référence","Page","Illustration originale (légendes en anglais)","Taille réelle","Ajuster l’image"],
 es:["Referencia del reglamento","Ampliar imagen","Cerrar imagen","Más imágenes de referencia","Página","Ilustración original (rótulos en inglés)","Tamaño real","Ajustar imagen"],
 it:["Riferimento al regolamento","Ingrandisci immagine","Chiudi immagine","Altre immagini di riferimento","Pagina","Illustrazione originale (didascalie in inglese)","Dimensione reale","Adatta immagine"],
 pt:["Referência do manual de regras","Ampliar imagem","Fechar imagem","Mais imagens de referência","Página","Ilustração original (legendas em inglês)","Tamanho real","Ajustar imagem"],
 pl:["Ilustracja z instrukcji","Powiększ obraz","Zamknij obraz","Więcej ilustracji","Strona","Oryginalna ilustracja (angielskie oznaczenia)","Rozmiar rzeczywisty","Dopasuj obraz"],
 sv:["Referens i regelboken","Förstora bild","Stäng bild","Fler referensbilder","Sida","Originalillustration (engelska etiketter)","Verklig storlek","Anpassa bild"],
 da:["Reference fra regelbogen","Forstør billede","Luk billede","Flere referencebilleder","Side","Original illustration (engelske betegnelser)","Faktisk størrelse","Tilpas billede"],
 nb:["Referanse fra regelboken","Forstørr bildet","Lukk bildet","Flere referansebilder","Side","Original illustrasjon (engelske etiketter)","Faktisk størrelse","Tilpass bildet"],
 tr:["Kural kitabı referansı","Görseli büyüt","Görseli kapat","Diğer referans görselleri","Sayfa","Orijinal görsel (İngilizce etiketler)","Gerçek boyut","Görseli sığdır"],
 el:["Παραπομπή στο εγχειρίδιο κανόνων","Μεγέθυνση εικόνας","Κλείσιμο εικόνας","Περισσότερες εικόνες αναφοράς","Σελίδα","Πρωτότυπη εικόνα (αγγλικές ενδείξεις)","Πραγματικό μέγεθος","Προσαρμογή εικόνας"],
 ar:["مرجع من كتاب القواعد","تكبير الصورة","إغلاق الصورة","المزيد من الصور المرجعية","صفحة","الرسم الأصلي (تسميات باللغة الإنجليزية)","الحجم الفعلي","ملاءمة الصورة"]
};
export const visualCopy = (lang) => {
 const [heading,enlarge,close,more,page,original,actual,fit] = copy[lang] || copy.en;
 return {heading,enlarge,close,more,page,original,actual,fit};
};

// Existing four-field teaching cards: localized without changing field IDs/artwork or rules.
const fields = {
 en:["Damage (red)","×2 Close Combat or Shooting damage.","Shield (blue)","−1 damage per strike and target.","Repair (green)","+1 HP at next own turn start.","Targeting (yellow)","Shooting range 5 instead of 3."],
 nl:["Damage (rood)","×2 schade bij Close Combat of Shooting.","Shield (blauw)","−1 schade per aanval en doelwit.","Repair (groen)","+1 HP aan het begin van de volgende eigen beurt.","Targeting (geel)","Shooting-bereik 5 in plaats van 3."],
 de:["Damage (rot)","×2 Schaden bei Close Combat oder Shooting.","Shield (blau)","−1 Schaden pro Treffer und Ziel.","Repair (grün)","+1 HP zu Beginn des nächsten eigenen Zuges.","Targeting (gelb)","Shooting-Reichweite 5 statt 3."],
 fr:["Damage (rouge)","×2 dégâts en Close Combat ou Shooting.","Shield (bleu)","−1 dégât par frappe et cible.","Repair (vert)","+1 HP au début du prochain tour du joueur.","Targeting (jaune)","Portée de Shooting : 5 au lieu de 3."],
 es:["Damage (rojo)","×2 daño de Close Combat o Shooting.","Shield (azul)","−1 daño por golpe y objetivo.","Repair (verde)","+1 HP al inicio del siguiente turno propio.","Targeting (amarillo)","Alcance de Shooting: 5 en vez de 3."],
 it:["Damage (rosso)","×2 danni in Close Combat o Shooting.","Shield (blu)","−1 danno per colpo e bersaglio.","Repair (verde)","+1 HP all'inizio del prossimo turno proprio.","Targeting (giallo)","Gittata Shooting: 5 invece di 3."],
 pt:["Damage (vermelho)","×2 dano de Close Combat ou Shooting.","Shield (azul)","−1 dano por golpe e alvo.","Repair (verde)","+1 HP no início do próximo turno próprio.","Targeting (amarelo)","Alcance de Shooting: 5 em vez de 3."],
 pl:["Damage (czerwone)","×2 obrażenia w Close Combat lub Shooting.","Shield (niebieskie)","−1 obrażenie na trafienie i cel.","Repair (zielone)","+1 HP na początku następnej własnej tury.","Targeting (żółte)","Zasięg Shooting: 5 zamiast 3."],
 sv:["Damage (röd)","×2 skada vid Close Combat eller Shooting.","Shield (blå)","−1 skada per träff och mål.","Repair (grön)","+1 HP i början av nästa egna tur.","Targeting (gul)","Shooting-räckvidd 5 i stället för 3."],
 da:["Damage (rød)","×2 skade ved Close Combat eller Shooting.","Shield (blå)","−1 skade pr. træffer og mål.","Repair (grøn)","+1 HP ved starten af næste egen tur.","Targeting (gul)","Shooting-rækkevidde 5 i stedet for 3."],
 nb:["Damage (rød)","×2 skade ved Close Combat eller Shooting.","Shield (blå)","−1 skade per treff og mål.","Repair (grønn)","+1 HP ved starten av neste egen tur.","Targeting (gul)","Shooting-rekkevidde 5 i stedet for 3."],
 tr:["Damage (kırmızı)","Close Combat veya Shooting hasarı ×2.","Shield (mavi)","Her vuruş ve hedef için −1 hasar.","Repair (yeşil)","Sonraki kendi turun başında +1 HP.","Targeting (sarı)","Shooting menzili 3 yerine 5."],
 el:["Damage (κόκκινο)","×2 ζημιά με Close Combat ή Shooting.","Shield (μπλε)","−1 ζημιά ανά χτύπημα και στόχο.","Repair (πράσινο)","+1 HP στην αρχή της επόμενης δικής σου σειράς.","Targeting (κίτρινο)","Εμβέλεια Shooting 5 αντί για 3."],
 ar:["Damage (أحمر)","ضرر Close Combat أو Shooting مضاعف ×2.","Shield (أزرق)","−1 ضرر لكل ضربة وهدف.","Repair (أخضر)","+1 HP عند بداية دورك التالي.","Targeting (أصفر)","مدى Shooting هو 5 بدلاً من 3."]
};
export const visualFieldCopy = (lang, index) => {
 const values = fields[lang] || fields.en;
 return [values[index*2],values[index*2+1]];
};
