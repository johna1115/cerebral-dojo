/* ---------- content banks ---------- */
const ESV=`la cuenta|the bill (restaurant)
el desayuno|breakfast
aprovechar|to make the most of
la vivienda|housing
el alquiler|the rent
quedar con alguien|to meet up with someone
echar de menos|to miss (someone)
darse cuenta|to realize
el plazo|the deadline / term
la reunión|the meeting
el presupuesto|the budget
el riesgo|the risk
cumplir|to comply / to fulfil
la empresa|the company
el sueldo|the salary
ahorrar|to save (money)
el préstamo|the loan
la farmacia|the pharmacy
ir de compras|to go shopping
el paraguas|the umbrella
la playa|the beach
perder el autobús|to miss the bus
caminar|to walk
a la parrilla|grilled
pasear al perro|to walk the dog
jubilarse|to retire
mudarse|to move (house)
el barrio|the neighbourhood
de hecho|in fact
sin embargo|however
por lo tanto|therefore
a pesar de|despite
en cuanto a|regarding
ojalá|hopefully / I wish
hace falta|it's necessary
tener ganas de|to feel like (doing)
llevar a cabo|to carry out
la receta|the recipe / the prescription
el periódico|the newspaper
los nietos|the grandchildren`.split('\n').map(l=>{const[w,m]=l.split('|');return{w,m}});
const ESS=[
['A1','Me llamo Juan y vivo en Valencia.','My name is Juan and I live in Valencia.','I called Juan, who lives in Valencia.','Juan calls me from Valencia.'],
['A1','¿Dónde está el baño?','Where is the bathroom?','Is the bathroom here?','When is the bath?'],
['A2','Ayer fuimos al cine con unos amigos.','Yesterday we went to the cinema with some friends.','Tomorrow we are going to the cinema with friends.','Yesterday they went to the cinema with some friends.'],
['A2','Tengo que llegar antes de las nueve.','I have to arrive before nine.','I arrived at nine.','I want to leave before nine.'],
['A2','Hace mucho frío hoy, ¿verdad?','It’s very cold today, isn’t it?','It was very cold yesterday, right?','I made it very cold today.'],
['B1','Si tuviera más tiempo, aprendería a tocar la guitarra.','If I had more time, I would learn to play the guitar.','If I have more time, I will learn the guitar.','I had more time, so I learned the guitar.'],
['B1','Cuando llegues, llámame.','When you arrive, call me.','When I arrived, you called me.','If you arrived, you would call me.'],
['B1','Llevo tres años viviendo en este barrio.','I’ve been living in this neighbourhood for three years.','I lived in this neighbourhood three years ago.','I will live in this neighbourhood for three years.'],
['B1','Es importante que entregues el informe mañana.','It’s important that you hand in the report tomorrow.','It was important that I handed in the report.','The report is important for tomorrow’s delivery.'],
['B2','Me extraña que no te lo hayan dicho.','I’m surprised they haven’t told you.','I miss them telling you.','They told me it was strange.'],
['B2','Por mucho que insista, no va a cambiar de opinión.','No matter how much he insists, he won’t change his mind.','Because he insists so much, he will change his mind.','He insisted so much that he changed his mind.'],
['B2','De haberlo sabido, habría venido antes.','Had I known, I would have come earlier.','Knowing it, I came earlier.','I knew it, so I will come earlier.']];
const FRS=[
['A1','Je m’appelle Marie et j’habite à Montréal.','My name is Marie and I live in Montreal.','I call Marie, who lives in Montreal.','Marie calls me from Montreal.'],
['A1','Où est la gare ?','Where is the train station?','Is the station far?','When is the train?'],
['A2','Hier, nous sommes allés au cinéma.','Yesterday we went to the cinema.','Tomorrow we are going to the cinema.','Yesterday they went to the cinema.'],
['A2','Je dois partir avant neuf heures.','I have to leave before nine.','I left at nine.','I want to arrive before nine.'],
['A2','Il fait très froid aujourd’hui.','It’s very cold today.','It was very cold yesterday.','He is making it cold today.'],
['B1','Si j’avais plus de temps, j’apprendrais la guitare.','If I had more time, I would learn the guitar.','If I have more time, I will learn the guitar.','I had more time, so I learned the guitar.'],
['B1','Quand tu arriveras, appelle-moi.','When you arrive, call me.','When I arrived, you called me.','If you arrived, you would call me.'],
['B1','J’habite dans ce quartier depuis trois ans.','I’ve been living in this neighbourhood for three years.','I lived in this neighbourhood three years ago.','I will live in this neighbourhood for three years.'],
['B1','Il est important que tu rendes le rapport demain.','It’s important that you hand in the report tomorrow.','It was important that I handed in the report.','The report is important for tomorrow.'],
['B2','Ça m’étonne qu’on ne te l’ait pas dit.','I’m surprised nobody told you.','I’m amazed you told them.','They told me it was surprising.'],
['B2','Si j’avais su, je serais venu plus tôt.','Had I known, I would have come earlier.','Knowing it, I came earlier.','I knew it, so I will come earlier.'],
['B2','Bien qu’il soit fatigué, il continue à travailler.','Although he is tired, he keeps working.','Because he is tired, he stops working.','He was tired, so he worked less.']];
const FRV=`la réunion|the meeting
le budget|the budget
le délai|the deadline
le risque|the risk
l’entreprise|the company
le salaire|the salary
économiser|to save (money)
le prêt|the loan
la pharmacie|the pharmacy
le parapluie|the umbrella
la plage|the beach
le marché|the market
marcher|to walk
grillé|grilled
promener le chien|to walk the dog
prendre sa retraite|to retire
déménager|to move (house)
le quartier|the neighbourhood
en fait|in fact
cependant|however
donc|therefore
malgré|despite
avoir envie de|to feel like (doing)
se rendre compte|to realize
le rapport|the report`.split('\n').map(l=>{const[w,m]=l.split('|');return{w,m}});
const UNIT=(n,w,p,o)=>Object.assign({n,w:w.split(';').map(x=>{const[a,b,c]=x.split('|');const r={w:a.trim(),m:b.trim()};if(c&&c.trim())r.r=c.trim();return r}),p:p.split(';').map(x=>x.split('|').map(s=>s.trim()))},o||{});
const UNITS={es:[
UNIT('Greetings','hola|hello;adiós|goodbye;por favor|please;gracias|thank you;sí|yes;no|no;buenos días|good morning;perdón|excuse me / sorry','Hello, good morning|Hola, buenos días;Thank you, goodbye|Gracias, adiós;Yes, please|Sí, por favor;Sorry, no thank you|Perdón, no gracias'),
UNIT('People and me','yo|I;tú|you (informal);él / ella|he / she;nosotros|we;me llamo|my name is;soy|I am;amigo / amiga|friend;la familia|the family','My name is Ana|Me llamo Ana;I am from here|Soy de aquí;She is my friend|Ella es mi amiga;We are a family|Somos una familia'),
UNIT('Key verbs','ser / estar|to be;tener|to have;querer (quiero)|to want (I want);ir (voy)|to go (I go);me gusta|I like;necesitar|to need;hablar|to speak;comer|to eat','I want to eat|Quiero comer;I like to speak Spanish|Me gusta hablar español;I have a friend|Tengo un amigo;I am going to Madrid|Voy a Madrid'),
UNIT('At the café','el café|the coffee;el agua|the water;el pan|the bread;la cuenta|the bill;una mesa|a table;quisiera|I would like;la carta|the menu;muy bueno|very good','I would like a coffee, please|Quisiera un café, por favor;The bill, please|La cuenta, por favor;A table for two|Una mesa para dos;The bread is very good|El pan está muy bueno'),
UNIT('Getting around','¿dónde está?|where is?;la estación|the station;el hotel|the hotel;el baño|the bathroom;a la izquierda|to the left;a la derecha|to the right;aquí|here;cerca|near','Where is the bathroom?|¿Dónde está el baño?;The hotel is near|El hotel está cerca;To the right|A la derecha;The station is here|La estación está aquí'),
UNIT('Time and numbers','hoy|today;mañana|tomorrow;ahora|now;uno|one;dos|two;tres|three;¿a qué hora?|at what time?;más tarde|later','Not today, tomorrow|Hoy no, mañana;At what time?|¿A qué hora?;Two coffees, please|Dos cafés, por favor;Not now, later|Ahora no, más tarde')],
fr:[
UNIT('Greetings','bonjour|hello / good morning;au revoir|goodbye;s’il vous plaît|please;merci|thank you;oui|yes;non|no;bonsoir|good evening;excusez-moi|excuse me','Hello, thank you|Bonjour, merci;Thank you, goodbye|Merci, au revoir;Yes, please|Oui, s’il vous plaît;Excuse me, good evening|Excusez-moi, bonsoir'),
UNIT('People and me','je|I;vous / tu|you (formal / informal);il / elle|he / she;nous|we;je m’appelle|my name is;je suis|I am;ami / amie|friend;la famille|the family','My name is Ana|Je m’appelle Ana;I am from here|Je suis d’ici;She is my friend|Elle est mon amie;We are a family|Nous sommes une famille'),
UNIT('Key verbs','être|to be;avoir|to have;vouloir (je veux)|to want (I want);aller (je vais)|to go (I go);aimer|to like / to love;avoir besoin de|to need;parler|to speak;manger|to eat','I want to eat|Je veux manger;I like to speak French|J’aime parler français;I have a friend|J’ai un ami;I am going to Paris|Je vais à Paris'),
UNIT('At the café','le café|the coffee;l’eau|the water;le pain|the bread;l’addition|the bill;une table|a table;je voudrais|I would like;la carte|the menu;très bon|very good','I would like a coffee, please|Je voudrais un café, s’il vous plaît;The bill, please|L’addition, s’il vous plaît;A table for two|Une table pour deux;The bread is very good|Le pain est très bon'),
UNIT('Getting around','où est ?|where is?;la gare|the train station;l’hôtel|the hotel;les toilettes|the toilets / restroom;à gauche|to the left;à droite|to the right;ici|here;près|near','Where is the station?|Où est la gare ?;The hotel is near here|L’hôtel est près d’ici;To the left|À gauche;The hotel is here|L’hôtel est ici'),
UNIT('Time and numbers','aujourd’hui|today;demain|tomorrow;maintenant|now;un|one;deux|two;trois|three;à quelle heure ?|at what time?;plus tard|later','Not today, tomorrow|Pas aujourd’hui, demain;At what time?|À quelle heure ?;Two coffees, please|Deux cafés, s’il vous plaît;Not now, later|Pas maintenant, plus tard')]};
/* Tagalog and Korean beginner units (MG-24). Written by Cerebral Dojo, not yet checked by a native speaker.
   Words: native|meaning|romanisation (Korean only). Phrases: English|target|romanisation (Korean only; one romanised word per Hangul word). */
UNITS.tl=[
UNIT('Greetings','kumusta|hello, how are you;magandang umaga|good morning;magandang hapon|good afternoon;magandang gabi|good evening;paalam|goodbye;oo|yes;hindi|no;salamat|thank you','Good morning, how are you?|Magandang umaga, kumusta ka?;Thank you, goodbye|Salamat, paalam;Yes, thank you|Oo, salamat;Good evening|Magandang gabi'),
UNIT('Everyday phrases','ako|I, me;ikaw|you;ito|this;ano|what;nasaan|where is;nandito|is here;banyo|bathroom;gusto ko|I want, I like','What is this?|Ano ito?;Where is the bathroom?|Nasaan ang banyo?;I am here|Nandito ako;I want this|Gusto ko ito'),
UNIT('Numbers 1 to 10','isa|one;dalawa|two;tatlo|three;apat|four;lima|five;anim|six;pito|seven;walo|eight;siyam|nine;sampu|ten','One, two, three|Isa, dalawa, tatlo;Five and ten|Lima at sampu;Four, six, eight|Apat, anim, walo;Seven and nine|Pito at siyam'),
UNIT('Family','nanay|mother;tatay|father;lola|grandmother;lolo|grandfather;kapatid|brother or sister;anak|son or daughter, child;pamilya|family;kaibigan|friend','This is my mother|Ito ang nanay ko;My grandmother is here|Nandito ang lola ko;He or she is my friend|Kaibigan ko siya;I have a brother or sister|May kapatid ako'),
UNIT('Food','pagkain|food;tubig|water;kanin|cooked rice;kape|coffee;tinapay|bread;isda|fish;manok|chicken;masarap|delicious','I want water|Gusto ko ng tubig;Coffee and bread|Kape at tinapay;The chicken is delicious|Masarap ang manok;I am eating rice|Kumakain ako ng kanin'),
UNIT('Polite phrases','po|word that adds respect;opo|yes (respectful);salamat po|thank you (respectful);walang anuman|you’re welcome;pasensya na|I’m sorry;paumanhin po|excuse me;kumusta po kayo|how are you (respectful);ingat|take care','Yes, thank you|Opo, salamat po;You’re welcome|Walang anuman po;I’m sorry|Pasensya na po;How are you? (respectful)|Kumusta po kayo?')];
UNITS.ko=[
UNIT('Hangul letters','ㅏ|“ah”, like a in “father”|a;ㅓ|“uh”, like u in “sun”|eo;ㅗ|“oh”, like o in “go”|o;ㅜ|“oo”, like oo in “moon”|u;ㅣ|“ee”, like ee in “see”|i;ㄱ|g, like g in “go” (can sound like k)|g;ㄴ|n, like n in “no”|n;ㅁ|m, like m in “me”|m;ㅅ|s, like s in “sun”|s;ㅇ|silent at the start of a block, “ng” at the end|ng','tree|나무|namu;milk|우유|uyu;child|아이|ai;meat|고기|gogi',{rd:1,tip:'Hangul letters join into blocks: ㄴ + ㅏ = 나 (na), and ㅁ + ㅜ = 무 (mu). So 나무 reads “na-mu”. A vowel alone gets a silent ㅇ in front: 아 (a), 어 (eo), 오 (o), 우 (u), 이 (i).'}),
UNIT('Greetings','안녕하세요|hello|annyeonghaseyo;안녕히 가세요|goodbye (to someone leaving)|annyeonghi gaseyo;안녕히 계세요|goodbye (to someone staying)|annyeonghi gyeseyo;감사합니다|thank you|gamsahamnida;네|yes|ne;아니요|no|aniyo;죄송합니다|I’m sorry|joesonghamnida;실례합니다|excuse me|sillyehamnida','Hello, thank you|안녕하세요, 감사합니다|annyeonghaseyo gamsahamnida;Yes, thank you|네, 감사합니다|ne gamsahamnida;No, thank you|아니요, 감사합니다|aniyo gamsahamnida;Goodbye (to someone leaving)|안녕히 가세요|annyeonghi gaseyo'),
UNIT('Everyday phrases','저|I (polite)|jeo;이름|name|ireum;이거|this|igeo;여기|here|yeogi;어디|where|eodi;화장실|bathroom|hwajangsil;얼마예요|how much is it?|eolmayeyo;있어요|there is, I am (at a place)|isseoyo','Where is the bathroom?|화장실이 어디예요?|hwajangsiri eodiyeyo?;How much is this?|이거 얼마예요?|igeo eolmayeyo?;I am Minsu|저는 민수예요|jeoneun minsuyeyo;I am here|저는 여기 있어요|jeoneun yeogi isseoyo'),
UNIT('Numbers 1 to 10','일|one|il;이|two|i;삼|three|sam;사|four|sa;오|five|o;육|six|yuk;칠|seven|chil;팔|eight|pal;구|nine|gu;십|ten|sip','One, two, three|일, 이, 삼|il i sam;Four, five, six|사, 오, 육|sa o yuk;Seven, eight, nine|칠, 팔, 구|chil pal gu;Nine, ten|구, 십|gu sip',{tip:'These are the numbers Koreans use for phone numbers, dates and money. A second set is used for counting things. You will meet it later.'}),
UNIT('Family','가족|family|gajok;어머니|mother|eomeoni;아버지|father|abeoji;할머니|grandmother|halmeoni;할아버지|grandfather|harabeoji;아들|son|adeul;딸|daughter|ttal;동생|younger brother or sister|dongsaeng','My mother is here|어머니는 여기 있어요|eomeonineun yeogi isseoyo;My grandmother is here|할머니는 여기 있어요|halmeonineun yeogi isseoyo;I have a son|아들이 있어요|adeuri isseoyo;I have a daughter|딸이 있어요|ttari isseoyo'),
UNIT('Food','물|water|mul;밥|rice, a meal|bap;커피|coffee|keopi;빵|bread|ppang;생선|fish|saengseon;김치|kimchi|gimchi;맛있어요|it is delicious|masisseoyo;주세요|please give me|juseyo','Water, please|물 주세요|mul juseyo;Coffee, please|커피 주세요|keopi juseyo;The kimchi is delicious|김치가 맛있어요|gimchiga masisseoyo;Rice, please|밥 주세요|bap juseyo'),
UNIT('Polite phrases','만나서 반갑습니다|nice to meet you|mannaseo bangapseumnida;천만에요|you’re welcome|cheonmaneyo;괜찮아요|it’s okay, I’m fine|gwaenchanayo;잠깐만요|just a moment|jamkkanmanyo;또 만나요|see you again|tto mannayo;안녕히 주무세요|good night|annyeonghi jumuseyo;잘 지내요|I’m doing well|jal jinaeyo;도와주세요|please help me|dowajuseyo','Nice to meet you|만나서 반갑습니다|mannaseo bangapseumnida;You’re welcome|천만에요|cheonmaneyo;It’s okay, thank you|괜찮아요, 감사합니다|gwaenchanayo gamsahamnida;Good night|안녕히 주무세요|annyeonghi jumuseyo')];
/* Understand sentences: [level, sentence, right meaning, wrong 1, wrong 2, romanisation]. Beginner only. */
const TLS=[
['A1','Magandang umaga po.','Good morning.','Good night.','Goodbye.'],
['A1','Nasaan ang banyo?','Where is the bathroom?','What is this?','Is the bathroom clean?'],
['A1','Ito ang nanay ko.','This is my mother.','This is my sister.','My mother is here.'],
['A1','Gusto ko ng kape.','I want coffee.','I have coffee.','I like cooking.'],
['A1','Masarap ang isda.','The fish is delicious.','The fish is big.','I want fish.'],
['A1','Kumakain ako ng kanin.','I am eating rice.','I want rice.','I am cooking rice.'],
['A1','Nandito ang lola ko.','My grandmother is here.','My grandmother is a cook.','I am at my grandmother’s.'],
['A1','Salamat po sa tubig.','Thank you for the water.','Please give me water.','I want water.'],
['A1','Walang anuman.','You’re welcome.','Excuse me.','I’m sorry.'],
['A1','Lima at sampu.','Five and ten.','Four and ten.','Five and nine.']];
const KOS=[
['A1','안녕하세요, 만나서 반갑습니다.','Hello, nice to meet you.','Goodbye, see you again.','Hello, thank you.','annyeonghaseyo, mannaseo bangapseumnida'],
['A1','화장실이 어디예요?','Where is the bathroom?','How much is this?','Is the bathroom here?','hwajangsiri eodiyeyo?'],
['A1','물 주세요.','Water, please.','I want to drink coffee.','The water is here.','mul juseyo'],
['A1','저는 민수예요.','I am Minsu.','This is Minsu.','Minsu is here.','jeoneun minsuyeyo'],
['A1','김치가 맛있어요.','The kimchi is delicious.','I want kimchi.','There is no kimchi.','gimchiga masisseoyo'],
['A1','아들이 있어요.','I have a son.','I am a son.','My son is here.','adeuri isseoyo'],
['A1','이거 얼마예요?','How much is this?','What is this?','Where is this?','igeo eolmayeyo?'],
['A1','괜찮아요.','It’s okay.','I’m sorry.','Excuse me.','gwaenchanayo'],
['A1','할머니는 여기 있어요.','My grandmother is here.','I have a grandmother.','My mother is here.','halmeonineun yeogi isseoyo'],
['A1','안녕히 주무세요.','Good night.','Good morning.','Goodbye.','annyeonghi jumuseyo']];
const TLV=UNITS.tl.flatMap(u=>u.w),KOV=UNITS.ko.flatMap(u=>u.w);
const ENV=`cogent|clear, logical and convincing|She made a cogent case for selling the house in spring.
salient|most noticeable or important|Mention only the salient points.
obfuscate|to make unclear, often deliberately|The fine print obfuscates the real cost.
pragmatic|dealing with things sensibly and realistically|A pragmatic fix now beats a perfect one next year.
ubiquitous|present everywhere|Smartphones are now ubiquitous.
exacerbate|to make a problem worse|Skipping sleep exacerbates stress.
nuance|a subtle difference in meaning|There’s a nuance between being alone and being lonely.
corroborate|to confirm with evidence|The photos corroborate her account.
candid|truthful and straightforward|Thanks for a candid assessment.
succinct|briefly and clearly expressed|Keep your speech succinct.
equivocal|open to more than one reading; noncommittal|The mechanic’s answer was equivocal.
tenuous|very weak or slight|The link between the two incidents is tenuous.
delineate|to describe precisely; to mark the boundary of|The contract delineates who pays for repairs.
ameliorate|to make something bad better|The new crossing ameliorated traffic near the school.
conflate|to treat two distinct things as one|Don’t conflate being busy with being productive.
juxtapose|to place side by side for contrast|The exhibit juxtaposes old and new photos of the city.
prudent|acting with care for the future|Keeping some savings for emergencies is prudent.
expedite|to make happen faster|Can we expedite the passport renewal?
ostensibly|apparently, but perhaps not actually|The change was ostensibly minor.
reticent|not revealing thoughts readily|He was reticent about his past.
impetus|a force that drives something forward|The doctor’s advice gave her the impetus to walk daily.
perfunctory|done with minimal effort or care|The review was perfunctory.
galvanize|to shock or excite someone into action|The flood galvanized the neighbourhood.
intractable|hard to solve or manage|An intractable dispute between neighbours.`.split('\n').map(l=>{const[w,m,x]=l.split('|');return{w,m,x}});
const PRECISE=[
['Wearing a helmet will ___ the risk of a serious injury.',['alleviate','mitigate','ease'],1,'Risks are mitigated; pain or symptoms are alleviated.'],
['The two reports are ___: they cannot both be true.',['different','contradictory','divergent'],1,'Contradictory means one excludes the other; divergent only means they differ.'],
['Existing delays were ___ by a snowstorm.',['caused','exacerbated','precipitated'],1,'The delays already existed, so the storm made them worse: exacerbated.'],
['Her explanation was ___: short, with nothing missing.',['brief','concise','curt'],1,'Concise means short and complete; curt adds rudeness; brief may leave things out.'],
['The seller’s claims were ___ by the inspection.',['agreed','corroborated','argued'],1,'Corroborated means independent evidence confirmed them.'],
['The regulation is ___: it supports two distinct readings.',['vague','ambiguous','strict'],1,'Ambiguous means several specific meanings; vague means imprecise.'],
['The committee was ___ to approve the plan without more detail.',['reticent','reluctant','resistant'],1,'Reluctant means unwilling to act; reticent means unwilling to speak.'],
['The city will ___ the old power station in stages.',['delete','decommission','rename'],1,'Power stations and ships are decommissioned: formally taken out of service.'],
['His comments ___ that the deadline would slip.',['inferred','implied','denied'],1,'Speakers imply; listeners infer.'],
['The team’s morale was ___ by the reorganization.',['effected','affected','infected'],1,'Affect is the verb for influence; effect as a verb means to bring about.'],
['This signature is ___; nothing goes ahead without it.',['relevant','indispensable','helpful'],1,'Indispensable says it literally cannot be done without.'],
['Please ___ the cause of the leak before fixing it.',['notice','pinpoint','see'],1,'Pinpoint conveys precise identification.']];
const SHARPEN=[
['We should maybe look into potentially improving some of the processes going forward.','Let’s cut the three manual steps in the monthly report by the end of June.'],
['There were some issues with the thing last week that impacted stuff.','Last Tuesday’s power cut delayed the order by one day.'],
['Per my last email, as previously discussed, I just wanted to circle back and touch base regarding the status.','Quick check: is the plumber still coming on Friday?'],
['It is important to note that a decision needs to be made by someone fairly soon.','We need to choose a date for the family reunion by Thursday.'],
['Due to the fact that resources are constrained, timelines may potentially shift.','With two people away, the project will start one week later, on the 14th.'],
['I was just kind of wondering if you might possibly have a moment at some point?','Do you have ten minutes this afternoon to look at the budget?']];
const READ={title:'Why spacing beats cramming',text:'In the 1880s, the German psychologist Hermann Ebbinghaus memorized lists of nonsense syllables and tested himself at intervals. He found that memory fades quickly at first and then more slowly, a pattern now called the forgetting curve. He also noticed something more useful: when he reviewed material just as it was starting to fade, he needed fewer repetitions the next time. Modern studies confirm this spacing effect across languages, mathematics and professional skills. Spreading practice over days feels harder than cramming because recall takes effort, yet that effort is a big part of why spacing works. The practical lesson is counterintuitive: a short, slightly difficult review each day is worth more than a long, comfortable session once a week.',
qs:[['What did Ebbinghaus find about forgetting?',['It happens fast at first, then slows','It happens at a constant rate','It only affects nonsense syllables'],0],
['Why does spaced practice feel harder?',['The sessions are longer','Recall requires effort','The material is more difficult'],1],
['What does the passage recommend?',['One long weekly session','Short, effortful daily reviews','Avoiding difficult material'],1]]};
/* Communication drills: [category, title, task, framework, seconds, work type].
   Work type "all" shows for everyone; the others follow the work type chosen in setup. */
const LISTEN=[
['A friend, over coffee','Honestly, I’m a bit worn out. I offered to organise my mother’s move into her new apartment, but my brother keeps changing the plan and nobody tells me anything until the last minute. I spent all weekend packing boxes that might not even be going. I don’t mind helping. I just don’t want to waste the effort.','a friend over coffee','a friend'],
['A neighbour, at the door','Look, I know the renovation has to happen, but the noise starts at seven every morning, and last week the dust got into my car. I nearly missed a doctor’s appointment because the driveway was blocked. I just need to know when it will be done and what I can expect.','a neighbour at the door','a neighbour']];
const COACH=[
['Small talk','Waiting-room opener','You sit down next to someone you’ve never met while you both wait for an appointment. Open a friendly conversation in about 30 seconds.','Observe → ask → share: comment on something you both notice, ask an open question, offer a small detail about yourself.',30,'all'],
['Small talk','Keep it going','At a party, someone says: “I’ve just come back from Portugal.” Keep the conversation going for a minute without it turning into an interview.','Follow the energy: ask “what” and “how” questions, link to your own experience, then hand the turn back.',60,'all'],
['Storytelling','Recovery story','Tell the story of a time something went wrong and how you put it right.','Story in four steps: the situation, your task, what you did, and the result. Spend most of your time on what you did.',120,'all'],
['Storytelling','60-second intro','Introduce yourself to a new group: a club, a class or a team.','Now, then, next: what you do now, one experience that shaped you, what you hope to get or give here.',60,'all'],
['Structured speaking','Explain it simply','Explain something you know well (a hobby, a recipe, a tool) to a complete beginner in 60 seconds.','Main point first, then three supporting points, then one tip to get started.',60,'all'],
['Work','Update on a late piece of work','Give a 90-second update on a piece of work that will miss its date.','Four steps: where things stand, what went wrong, the question it raises, your answer. Lead with the new date and what you need.',90,'office'],
['Work','Push back on extra work','Someone asks you to take on a new task two weeks before a big deadline. Say no (or not now) while keeping the relationship.','Acknowledge → explain the trade-off → offer an option → confirm the next step.',90,'office'],
['Work','Feedback to a colleague','Give helpful feedback to a colleague whose work missed some important details.','Three steps: when it happened, what you saw, the effect it had. Then ask for their view and agree one change.',90,'office'],
['Work','Calm a worried family','A patient’s family member is anxious and frustrated about waiting for news. Respond in about a minute.','Acknowledge the feeling → say what you know → say what happens next and when.',60,'care'],
['Work','Clear handover','Hand over one person in your care to a colleague at the end of a shift, in 60 seconds.','Four steps: the situation, the background, what you think is going on, what you suggest.',60,'care'],
['Work','Explain the problem to a customer','Explain to a customer what went wrong with their repair and what it will cost to fix.','Plain words: the problem, why it matters, the options with prices, your recommendation.',90,'trades'],
['Work','Price change, politely','Tell a client the job will cost more than quoted because of something you found.','Acknowledge → explain what you found → give the new price and options → confirm the next step.',90,'trades'],
['Work','Talk to a parent','A parent is upset about their child’s grade. Open the conversation in about a minute.','Acknowledge → share one specific observation → invite their view → agree a next step.',60,'education'],
['Work','Explain it to the class','Explain a new topic to a group in 90 seconds so everyone can follow.','Hook → main idea → one example → quick check for understanding.',90,'education'],
['Everyday','Raise a concern','Tell your doctor, bank or landlord about a problem you want fixed, in about a minute.','Lead with the request, give two key facts, then ask what happens next.',60,'all'],
['Everyday','Say no kindly','A friend asks you for a big favour you can’t manage right now. Say no while keeping the friendship.','Thank → be honest about why → offer something smaller → leave the door open.',60,'all']];
const WORK_TYPES=[['office','Office or business'],['care','Health care or caring'],['trades','Trades or hands-on work'],['education','Teaching or training'],['home','Retired or at home'],['other','Something else']];

const HAB=[['aer','Moved for 10 minutes or more'],['food','A meal with vegetables, beans, fish or nuts'],['sleep','Slept about 7 hours or more'],['soc','Time with other people']];
/* More reading passages (Sprint 2, MG-11). Format matches READ: title, text, qs = [question, options, index of right answer]. */
const READS=[READ,
{title:'How bees make honey',text:'Worker bees visit flowers and drink a sugary liquid called nectar, which they store in a special stomach. Back at the hive, they pass the nectar to other bees, who chew it and share it from mouth to mouth. This adds natural substances that change the sugars and help the nectar keep. The bees then spread the nectar in thin layers inside wax cells, and fan it with their wings so that much of the water dries away. When the mixture is thick enough, they seal the cell with a cap of wax. The honey stays there until the bees need food, usually in winter, when few flowers are in bloom. One bee makes only a small part of a teaspoon of honey in its whole life, so a single jar is the work of thousands.',qs:[['What do bees collect from flowers to start making honey?',['Pollen only','Nectar','Wax','Water'],1],['Why do the bees fan the nectar with their wings?',['To cool the hive','To dry away water','To make wax','To call other bees'],1],['What does the passage say about a single jar of honey?',['It comes from one bee','It is the work of thousands of bees','It is made only in summer','It never keeps'],1]]},
{title:'Planning a small vegetable garden',text:'A good vegetable garden starts with sunlight. Most vegetables need about six hours of direct sun a day, so watch which parts of your garden stay bright before you dig. Next, think about the soil. Soil that crumbles in your hand and holds a little moisture is ideal; heavy clay can be improved by adding compost. Start small. A bed of about two metres by one metre is enough to grow salad leaves, beans and a few herbs, and it is easier to keep free of weeds. Water deeply but less often, in the morning, so the roots grow down rather than staying near the surface. Finally, write down what you planted and when. Next year, those notes will tell you what worked and what to change.',qs:[['How much direct sun do most vegetables need?',['About one hour','About six hours','Only morning light','None'],1],['What does the writer suggest for a first garden?',['A very large plot','A small bed','Only herbs in pots','Planting in the shade'],1],['Why does the writer suggest keeping notes?',['To sell the vegetables','To learn what worked for next year','To check the weather','To count the weeds'],1]]},
{title:'A short history of the bicycle',text:'The first bicycle-like machine, built in Germany in 1817, had no pedals. Riders sat on a wooden frame and pushed themselves along with their feet. Pedals fixed to the front wheel appeared in the 1860s, and soon after came the high-wheeler, with an enormous front wheel that was fast but tricky to climb onto and dangerous to fall from. In the 1880s the safety bicycle changed everything. It had two wheels of equal size, a chain driving the back wheel, and a seat low enough to put your feet on the ground. Later, air-filled tyres made rides far more comfortable. Because bicycles were cheap and let people travel farther than they could walk, they gave many families, and especially women, new freedom to go places on their own.',qs:[['What was missing on the first bicycle-like machine?',['Wheels','A frame','Pedals','A seat'],2],['What made the safety bicycle different from the high-wheeler?',['A larger front wheel','Two wheels of equal size and a chain','A wooden frame','No seat'],1],['Why did bicycles give people more freedom, according to the passage?',['They were cheap and let people travel farther','They were faster than cars','They needed no rider effort','They could be used only in towns'],0]]},
{title:'Why bridges use arches',text:'Look at an old stone bridge and you will almost always see arches. An arch works because of its curved shape. When a weight pushes down on the top, the curve turns that push into a force that travels sideways and down through the stones, pressing them tightly together. Stone is very strong when it is squeezed, though weak when it is stretched or bent, so an arch asks the stone to do the one thing it does best. The ends of the arch, called abutments, must be firmly anchored, or the sides would spread apart. Builders of long ago used wooden frames to hold the stones in place until the final stone at the top, the keystone, locked everything together. Many Roman arches are still standing after two thousand years.',qs:[['Why is stone good for an arch?',['It stretches easily','It is very strong when squeezed','It is light','It bends without breaking'],1],['What is the keystone?',['The first stone laid','The final stone at the top','A stone at the base','A wooden frame'],1],['What must the ends of an arch be?',['Painted','Firmly anchored','Made of wood','Left loose'],1]]}];

/* Word Match (MG-35): original short definitions, a synonym and an antonym for each word. tier 1 = everyday, 2 = less common, 3 = uncommon. */
const VOCAB=`1|brave|ready to face danger or pain|courageous|cowardly
1|scarce|hard to find, not enough|rare|plentiful
1|happy|feeling pleased and glad|cheerful|sad
1|ancient|very, very old|old|modern
1|tiny|extremely small|little|huge
1|silent|making no sound|quiet|noisy
1|rapid|moving or happening very fast|quick|slow
1|difficult|not easy to do or understand|hard|easy
1|begin|to make a start|start|finish
1|empty|with nothing inside|vacant|full
1|honest|telling the truth, not cheating|truthful|dishonest
1|generous|happy to give more than is needed|charitable|stingy
1|calm|quiet and peaceful, not upset|peaceful|worried
1|weak|without much strength|feeble|strong
1|permit|to let someone do something|allow|forbid
1|attractive|pleasing to look at|pretty|ugly
1|ordinary|usual, nothing special|normal|unusual
1|pause|a short stop before going on|break|continue
1|clever|quick to learn and understand|smart|foolish
1|damp|slightly wet|moist|dry
2|reluctant|not willing, holding back|unwilling|eager
2|transparent|easy to see through|clear|opaque
2|frugal|careful not to spend or waste much|thrifty|wasteful
2|abundant|present in very large amounts|plentiful|scarce
2|vague|not clear or exact|hazy|precise
2|humble|not proud, not showing off|modest|arrogant
2|hasty|done too quickly, without thought|rushed|careful
2|sincere|meaning what you say|genuine|insincere
2|conceal|to hide something from view|hide|reveal
2|prosper|to do well and succeed|thrive|struggle
2|diligent|working carefully and steadily|hardworking|lazy
2|tranquil|peaceful and still|serene|turbulent
2|ample|quite enough, with some to spare|sufficient|inadequate
2|brief|lasting only a short time|short|lengthy
2|candid|open and honest in speech|frank|evasive
2|fragile|easily broken or damaged|delicate|sturdy
2|reduce|to make smaller or less|lessen|increase
2|hostile|showing anger or dislike towards someone|unfriendly|friendly
2|tedious|long and uninteresting|boring|exciting
2|assist|to help someone|help|hinder
2|vivid|bright, clear and full of life|bright|dull
2|stubborn|not willing to change your mind|obstinate|flexible
2|inevitable|bound to happen|unavoidable|avoidable
3|benevolent|kind and wanting to do good|kindly|malicious
3|meticulous|very careful about every detail|thorough|careless
3|ephemeral|lasting only a very short time|fleeting|permanent
3|lucid|clear and easy to understand|clear|confusing
3|pragmatic|practical, dealing with things sensibly|practical|idealistic
3|ambiguous|having more than one possible meaning|unclear|definite
3|prudent|careful and sensible about the future|sensible|reckless
3|scrutinise|to examine very closely|inspect|skim
3|eloquent|able to speak clearly and well|articulate|inarticulate
3|tenacious|holding on firmly, not giving up|persistent|yielding
3|superfluous|more than is needed|unnecessary|essential
3|aloof|distant and not friendly|detached|warm
3|mundane|ordinary and dull|everyday|exciting
3|resilient|able to recover quickly after trouble|hardy|fragile
3|verbose|using more words than are needed|wordy|concise
3|serene|calm and untroubled|tranquil|troubled
3|lethargic|without energy, slow and sleepy|sluggish|energetic
3|gregarious|enjoying the company of others|sociable|solitary
3|amiable|friendly and pleasant|genial|hostile
3|obsolete|no longer used, out of date|outdated|current
3|innate|born with you, not learned|inborn|acquired
3|reticent|slow to speak or share feelings|reserved|outspoken
3|capricious|changing mood or mind suddenly|fickle|steady
3|austere|very plain, with no comforts|spartan|luxurious
3|zealous|full of eager energy for a cause|ardent|apathetic
3|lenient|not strict when punishing|tolerant|harsh
3|cautious|taking care to avoid danger|careful|rash
3|jovial|cheerful and full of good humour|merry|gloomy1|big|large in size|large|small
1|rich|having a lot of money|wealthy|poor
1|simple|easy to understand or do|easy|complicated
1|angry|feeling very cross|furious|calm
1|danger|a chance of being hurt|risk|safety
1|wide|large from side to side|broad|narrow
1|buy|to get something by paying for it|purchase|sell
2|enormous|extremely large|huge|tiny
2|rigid|stiff, does not bend|stiff|flexible
2|anxious|worried and uneasy|nervous|relaxed
2|trivial|of very little importance|minor|significant
2|reveal|to let something be seen or known|disclose|conceal
3|opulent|very rich and grand|lavish|austere
3|extravagant|spending far more than is needed|wasteful|thrifty
`.split('\n').map(l=>{const[t,w,d,s,a]=l.split('|');return{t:+t,w,d,s,a}});

/* Words that could be a fair answer to the same question. Word Match never offers two words from one group together, so there is only one right choice. */
const VCLUST=['calm serene tranquil quiet silent peaceful noiseless still hushed agitated troubled turbulent noisy loud','honest candid sincere truthful frank forthright genuine open real false deceit dishonest secretive evasive','abundant ample plentiful sufficient enough adequate inadequate scarce rare lacking','diminish dwindle lessen reduce shrink decrease fade grow increase expand enlarge','aloof detached distant cold unfriendly friendly warm amiable genial hostile sociable gregarious solitary reserved outspoken','zealous ardent eager keen enthusiastic apathetic unwilling reluctant willing','cautious prudent wary careful wise reckless rash careless','vague unclear ambiguous confusing lucid clear precise definite transparent opaque','brief short lengthy fleeting ephemeral permanent lasting','hardworking diligent lazy persistent tenacious yielding stubborn obstinate flexible','modest humble boastful arrogant proud','merry jovial cheerful happy glad sad gloomy miserable','common ordinary mundane everyday usual unusual rare uncommon','hide conceal reveal','sluggish lethargic energetic slow','hasty hurried rushed rapid quick fast swift slow careful','clever smart bright foolish stupid slow','superfluous unnecessary needless essential abundant ample plentiful excess','verbose wordy concise short brief lengthy','clever smart bright wise sensible foolish stupid prudent','weak feeble fragile delicate frail strong sturdy tough hardy resilient','ancient old antique modern outdated obsolete current','lenient tolerant merciful harsh severe strict austere spartan lavish luxurious opulent','tiny little small miniature huge enormous big large','big large wide broad narrow','rich wealthy poor','angry furious cross calm peaceful worried relaxed anxious nervous','danger risk safety safe','buy purchase sell','trivial minor significant important','stiff rigid flexible','plain simple easy complicated fancy','extravagant wasteful thrifty frugal economical lavish'].map(s=>s.split(' '));
