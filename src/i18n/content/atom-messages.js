// Fixed local response messages for the 14 launch languages. No runtime translation.
const messages = {
  en: [
    "Enter a rule question of 1–500 characters.",
    "I cannot find that in the TITAN STEEL V1.24 customer rulebook. Try naming a dice result, action, field, power or upgrade.",
    "These are matching V1.24 rulebook sections, not a confirmed answer to the exact question. Open a page below to read the official rule.",
  ],
  nl: [
    "Voer een regelvraag van 1–500 tekens in.",
    "Ik kan dit niet vinden in het TITAN STEEL V1.24-regelboek. Probeer een dobbelresultaat, actie, veld, kracht of upgrade te noemen.",
    "Dit zijn relevante gedeelten uit het V1.24-regelboek, geen bevestigd antwoord op de exacte vraag. Open hieronder een pagina om de officiële regel te lezen.",
  ],
  de: [
    "Gib eine Regelfrage mit 1–500 Zeichen ein.",
    "Ich kann das im TITAN STEEL V1.24-Spielerhandbuch nicht finden. Versuche, ein Würfelergebnis, eine Aktion, ein Feld, eine Kraft oder ein Upgrade zu nennen.",
    "Dies sind passende Abschnitte des V1.24-Regelbuchs, keine bestätigte Antwort auf die genaue Frage. Öffne unten eine Seite, um die offizielle Regel zu lesen.",
  ],
  fr: [
    "Saisissez une question sur les règles de 1 à 500 caractères.",
    "Je ne trouve pas cela dans le livre de règles TITAN STEEL V1.24. Essayez de nommer un résultat de dé, une action, un champ, un pouvoir ou une amélioration.",
    "Voici des sections pertinentes du livre de règles V1.24, et non une réponse confirmée à la question exacte. Ouvrez une page ci-dessous pour lire la règle officielle.",
  ],
  es: [
    "Introduce una pregunta sobre las reglas de 1 a 500 caracteres.",
    "No encuentro eso en el reglamento de TITAN STEEL V1.24. Intenta nombrar un resultado del dado, una acción, un campo, un poder o una mejora.",
    "Estas son secciones pertinentes del reglamento V1.24, no una respuesta confirmada a la pregunta exacta. Abre una página a continuación para leer la regla oficial.",
  ],
  it: [
    "Inserisci una domanda sulle regole da 1 a 500 caratteri.",
    "Non riesco a trovare questa informazione nel regolamento TITAN STEEL V1.24. Prova a indicare un risultato del dado, un'azione, un campo, un potere o un potenziamento.",
    "Queste sono sezioni pertinenti del regolamento V1.24, non una risposta confermata alla domanda esatta. Apri una pagina qui sotto per leggere la regola ufficiale.",
  ],
  pt: [
    "Introduz uma pergunta sobre as regras de 1 a 500 caracteres.",
    "Não encontro isso no manual de regras TITAN STEEL V1.24. Tenta indicar um resultado do dado, uma ação, um campo, um poder ou uma melhoria.",
    "Estas são secções pertinentes do manual de regras V1.24, não uma resposta confirmada à pergunta exata. Abre uma página abaixo para ler a regra oficial.",
  ],
  pl: [
    "Wpisz pytanie dotyczące zasad o długości od 1 do 500 znaków.",
    "Nie mogę znaleźć tego w instrukcji TITAN STEEL V1.24. Spróbuj podać wynik rzutu, akcję, pole, moc lub ulepszenie.",
    "To odpowiednie fragmenty instrukcji V1.24, a nie potwierdzona odpowiedź na konkretne pytanie. Otwórz stronę poniżej, aby przeczytać oficjalną zasadę.",
  ],
  sv: [
    "Ange en regelfråga på 1–500 tecken.",
    "Jag hittar inte detta i regelboken TITAN STEEL V1.24. Försök ange ett tärningsresultat, en handling, ett fält, en kraft eller en uppgradering.",
    "Det här är relevanta avsnitt i regelboken V1.24, inte ett bekräftat svar på den exakta frågan. Öppna en sida nedan för att läsa den officiella regeln.",
  ],
  da: [
    "Indtast et spørgsmål om reglerne på 1–500 tegn.",
    "Jeg kan ikke finde det i regelbogen TITAN STEEL V1.24. Prøv at nævne et terningresultat, en handling, et felt, en kraft eller en opgradering.",
    "Dette er relevante afsnit i regelbogen V1.24, ikke et bekræftet svar på det præcise spørgsmål. Åbn en side nedenfor for at læse den officielle regel.",
  ],
  nb: [
    "Skriv inn et regelspørsmål på 1–500 tegn.",
    "Jeg finner ikke dette i regelboken TITAN STEEL V1.24. Prøv å nevne et terningresultat, en handling, et felt, en kraft eller en oppgradering.",
    "Dette er relevante avsnitt i regelboken V1.24, ikke et bekreftet svar på det nøyaktige spørsmålet. Åpne en side nedenfor for å lese den offisielle regelen.",
  ],
  tr: [
    "1–500 karakterlik bir kural sorusu girin.",
    "Bunu TITAN STEEL V1.24 oyuncu kural kitabında bulamıyorum. Bir zar sonucu, eylem, alan, güç veya yükseltme belirtmeyi deneyin.",
    "Bunlar V1.24 kural kitabındaki ilgili bölümlerdir; sorunun tam olarak doğrulanmış cevabı değildir. Resmî kuralı okumak için aşağıdaki bir sayfayı açın.",
  ],
  el: [
    "Εισαγάγετε μια ερώτηση για τους κανόνες με 1–500 χαρακτήρες.",
    "Δεν βρίσκω αυτό το θέμα στο εγχειρίδιο κανόνων TITAN STEEL V1.24. Δοκιμάστε να αναφέρετε ένα αποτέλεσμα ζαριού, μια ενέργεια, ένα πεδίο, μια δύναμη ή μια αναβάθμιση.",
    "Αυτές είναι σχετικές ενότητες του εγχειριδίου V1.24, όχι επιβεβαιωμένη απάντηση στην ακριβή ερώτηση. Ανοίξτε μια σελίδα παρακάτω για να διαβάσετε τον επίσημο κανόνα.",
  ],
  ar: [
    "أدخل سؤالاً عن القواعد يتراوح بين 1 و500 حرف.",
    "لم أجد ذلك في كتاب قواعد TITAN STEEL V1.24. حاول ذكر نتيجة نرد أو إجراء أو حقل أو قوة أو ترقية.",
    "هذه أقسام ذات صلة من كتاب القواعد V1.24 وليست إجابة مؤكدة على السؤال المحدد. افتح إحدى الصفحات أدناه لقراءة القاعدة الرسمية.",
  ],
};
const index = { invalid: 0, unknown: 1, reference: 2 };
export const atomMessage = (locale, kind) => (Object.hasOwn(messages, locale) ? messages[locale] : messages.en)[index[kind]];
