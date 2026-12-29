// The grammar topics: what each card of "By topic" says, and the rules behind it.
//   lesson    the lesson of the book that teaches it. Choosing lessons, it is not asked before that one.
//   group     the heading it goes under
//   example   Czech and English
//   rules     [example, explanation]
export const TOPICS = {
  present: {
    label: 'Present', group: 'Verbs', lesson: 1, example: ['dělám, děláš, dělá', 'I do, you do, he does'],
    rules: [
      ['dělám, děláš, dělá, děláme, děláte, dělají', 'Verbs in -at.'],
      ['mluvím, mluvíš, mluví, mluvíme, mluvíte, mluví', 'Verbs in -it, and most in -et and -ět.'],
      ['pracuju, pracuješ, pracuje, pracujeme, pracujete, pracujou', 'Verbs in -ovat change it to -uj-. In writing also pracuji and pracují.'],
      ['jsem, mám, jdu, píšu, čtu, chci', 'Many short verbs have forms of their own. You see them all in the word lists.'],
      ['nedělám, nemám', 'For “not”, put ne- in front. Only není is different.'],
    ],
  },
  past: {
    label: 'Past', group: 'Verbs', lesson: 6, example: ['dělal jsem, dělala jsem', 'I did'],
    rules: [
      ['dělal, dělala, dělali', 'Swap the final -t for -l. Add -a for a woman and -i for several people.'],
      ['dělal jsem, dělal jsi, dělali jsme, dělali jste', 'Add the little word for I, you and we. He, she and they have none.'],
      ['Včera jsem dělal', 'The little word always goes second in the sentence. So does se: Včera jsem se učil.'],
      ['učil ses', 'With “you”, jsi and se join into ses.'],
    ],
  },
  future: {
    label: 'Future', group: 'Verbs', lesson: 8, example: ['budu dělat, půjdu', 'I will do, I will go'],
    rules: [
      ['budu dělat, budeš dělat, bude dělat', 'Most verbs: budu, budeš, bude, budeme, budete, budou and the infinitive.'],
      ['budu', 'Of být, only budu. Never “budu být”.'],
      ['půjdu, pojedu, poletím', 'Jít, jet and letět have their own future.'],
      ['koupím, prodám, najdu', 'Perfective verbs (one finished action) look like the present, but mean the future. Never with budu.'],
      ['Zítra se budu učit', 'Se and si go second in the sentence.'],
    ],
  },
  pairs: {
    label: 'Verb pairs', group: 'Verbs', lesson: 12, example: ['dělat, udělat', 'to be doing, to get done'],
    rules: [
      ['dělat, udělat. kupovat, koupit', 'Most verbs live in pairs with the same meaning. Learn them together.'],
      ['dělat: Každý den dělám snídani', 'The first one (imperfective) is a film: it is going on, it takes time or it happens again and again.'],
      ['udělat: Udělal jsem snídani', 'The second one (perfective) is a photo: one action, finished, with a result.'],
      ['právě teď, každý den, často, celý den', 'With these, the first one: dělat.'],
      ['za hodinu, až, hned, a pak', 'With these (in an hour, when it is done, right away, and then), usually the second one: udělat.'],
      ['budu dělat, začal dělat, přestal dělat', 'After budu, začít and přestat, always the first one.'],
      ['Udělám to', 'The second one has no present. This form means the future: I will do it.'],
      ['psát, napsat. dávat, dát', 'The second one often adds a beginning (na-, u-, vy-, za-) or has a shorter ending. A few are different words: brát, vzít.'],
    ],
  },
  conditional: {
    label: 'Conditional', group: 'Verbs', lesson: 13, example: ['šel bych, kdybych měl čas', 'I would go, if I had time'],
    rules: [
      ['dělal bych, dělala bych', 'The past form (dělal, dělala, dělali) and a little word: “I would do”.'],
      ['bych, bys, by, bychom, byste, by', 'The little word changes with the person. In spoken Czech, bychom is often bysme.'],
      ['Zítra bych dělal', 'The little word goes second in the sentence, and se after it: Zítra bych se učil.'],
      ['učil by ses', 'With “you”, bys and se become by ses.'],
      ['kdybych měl čas, kdybys měl čas', '“If I had time”. Kdyby and the little word are one word, and se goes after it: kdyby ses učil.'],
      ['měl bys, mohl bys, chtěl bych', 'You should, you could, I would like.'],
      ['Mohl byste mi pomoct? Nechtěla bys kávu?', 'It makes questions polite: could you help me, would you like a coffee.'],
      ['Co kdybychom šli do kina?', 'For suggesting something: how about going to the cinema?'],
    ],
  },
  imperative: {
    label: 'Commands', group: 'Verbs', lesson: 19, example: ['Počkej! Počkejte!', 'Wait!'],
    rules: [
      ['pracujou, pracuj. mluví, mluv. jedou, jeď', 'Take the ending off the “oni” form. The letters d, t and n become ď, ť and ň.'],
      ['čtou, čti. řeknou, řekni', 'If two consonants are left, add -i.'],
      ['čekají, čekej. dají, dej', 'Verbs with -ají or -ejí take -ej.'],
      ['mluvte, čekejte. čtěte, řekněte, zavřete', 'With vy, add -te. The -i changes to -ete, or to -ěte after d, t, n, b, p, v, m and f.'],
      ['koupí, kup. vrátí, vrať. píšou, piš', 'A long vowel often gets shorter.'],
      ['být, buď. jíst, jez. mít, měj. pomoct, pomoz', 'The irregular ones.'],
      ['Jdi domů! Pojď sem!', 'Jdi is “go”, and pojď is “come”.'],
      ['Otevři okno! Neotvírej okno!', 'For one action, the “once, finished” verb. With “don’t”, usually the “often, or right now” verb.'],
      ['Uč se! Neboj se!', 'Se and si go after the verb.'],
    ],
  },
  aby: {
    label: 'I want you to… (aby)', group: 'Verbs', lesson: 19, example: ['Chci, abys přišel.', 'I want you to come.'],
    rules: [
      ['Chci přijít. Chci, abys přišel.', '“I want to come” takes the infinitive. “I want you to come” takes aby and the past form.'],
      ['abych, abys, aby, abychom, abyste, aby', 'Aby changes with the person, like kdyby. In spoken Czech, abychom is often abysme.'],
      ['Chci, aby ses učil.', 'Se and si go right after aby. “Abys se” becomes “aby ses”.'],
      ['Prosím tě, abys přišel. Doporučuju ti, abys přišel.', 'Also after prosit, říct, radit, doporučit and žádat.'],
      ['Nosím brýle, abych dobře viděl.', 'It also says what something is for: “so that”.'],
      ['Řekni mu, ať přijde.', 'In spoken Czech you also hear ať, with the present or the future.'],
    ],
  },
  liking: {
    label: 'Líbí se mi, chutná mi', group: 'Verbs', lesson: 16, example: ['Líbí se mi ten dům.', 'I like that house.'],
    rules: [
      ['Mám rád kávu. Mám ráda Petra.', 'For what you like in general, and for people. Rád for a man, ráda for a woman, rádi for several people. Then the accusative.'],
      ['Líbí se mi ten svetr. Líbí se mi Praha.', 'For how something looks or what you think of it.'],
      ['Chutná mi ta polévka.', 'Only for food and drink.'],
      ['Líbí se mi ten dům. Líbí se mi ty domy.', 'The thing you like is the subject and stays in the basic form. The person goes in the dative: mi, ti, mu, jí, nám, vám, jim.'],
      ['Ta barva ti sluší.', 'Slušet: it looks good on somebody.'],
      ['Hodí se mi to v pátek.', 'Hodit se: a time or a plan works for you.'],
      ['Ten hluk mi vadí.', 'Vadit: it bothers you. Nevadí mi to means you don’t mind.'],
    ],
  },
  prepositions: {
    label: 'Verbs with prepositions', group: 'Verbs', lesson: 18, example: ['Čekám na tramvaj.', 'I’m waiting for the tram.'],
    rules: [
      ['seznámit se s, pohádat se s, rozejít se s, rozvést se s', 'With s and the instrumental: what two people do together.'],
      ['oženit se s Evou. vdát se za Petra', 'A man marries s and the instrumental. A woman marries za and the accusative.'],
      ['zamilovat se do Evy', 'Do and the genitive.'],
      ['potkat Evu. sejít se s Evou. seznámit se s Evou', 'Meeting by chance, by arrangement, and for the first time.'],
      ['čekat na, dívat se na, těšit se na, zeptat se na', 'Na and the accusative.'],
      ['starat se o, zajímat se o, požádat o', 'O and the accusative.'],
      ['mluvit o, přemýšlet o', 'O and the locative: what you talk or think about.'],
      ['děkovat za, omlouvat se za', 'Za and the accusative.'],
    ],
  },
  reflexive: {
    label: 'Se or si', group: 'Verbs', lesson: 23, example: ['Myju se. Myju si ruce.', 'I wash. I wash my hands.'],
    rules: [
      ['dívat se, zeptat se, stěžovat si', 'Many verbs always have se or si. Learn them together.'],
      ['Myju se. Holím se. Češu se.', 'Se: you do it to yourself.'],
      ['Myju si ruce. Češu si vlasy.', 'Si: when you also say what you wash, comb or put on.'],
      ['Koupím si boty. Dám si kávu.', 'Si also means “for myself”.'],
      ['Milujeme se. Vidíme se.', '“Each other”: se with the verbs that take the accusative.'],
      ['Pomáháme si. Píšeme si.', '“Each other”: si with the verbs that take the dative (pomáhat, psát, telefonovat, rozumět).'],
      ['Tom se myje. Večer se díváme na film.', 'Se and si go second in the sentence.'],
    ],
  },
  passive: {
    label: 'It is done (se)', group: 'Verbs', lesson: 23, example: ['Tady se mluví česky.', 'Czech is spoken here.'],
    rules: [
      ['Pivo se vaří v Plzni.', 'Se and the verb: beer is brewed. You don’t say who does it.'],
      ['Víno se pije. Knihy se čtou.', 'The thing is the subject. One thing takes the on/ona form, and several take the oni form.'],
      ['Říká se, že… Jak se to píše?', 'Without a subject, always the on/ona form: people say, how do you spell it.'],
      ['Tady se nekouří.', 'Also for what is not done: no smoking here.'],
    ],
  },
  comparison: {
    label: 'Comparatives', group: 'Adjectives', lesson: 14, example: ['velký, větší, největší', 'big, bigger, the biggest'],
    rules: [
      ['nový, novější, nejnovější', 'Most adjectives change -ý to -ejší or -ější. For “the most”, add nej- in front.'],
      ['dobrý, lepší. špatný, horší. velký, větší. malý, menší. vysoký, vyšší. dlouhý, delší', 'The irregular ones. They are the most used.'],
      ['starý, starší. mladý, mladší. hezký, hezčí', 'A small group takes only -ší, or -čí.'],
      ['drahý, dražší. tichý, tišší. chytrý, chytřejší. typický, typičtější', 'Some letters change before the ending: h, ch, r, ck and sk.'],
      ['Petr je starší než já', 'Than is než. In spoken Czech you also hear jak.'],
      ['větší dům, větší kniha, větší auto', 'They end in -í with every gender.'],
    ],
  },
  adjplural: {
    label: 'Adjectives in the plural', group: 'Adjectives', lesson: 21, example: ['malí psi, malé kočky, malá prasata', 'small dogs, small cats, small pigs'],
    rules: [
      ['mladí studenti, malí psi', 'Men and animals: -ý becomes a soft -í.'],
      ['velký, velcí. drahý, drazí. tichý, tiší. dobrý, dobří', 'With them the letters k, h, ch and r change.'],
      ['český, čeští. americký, američtí', 'And -ský becomes -ští, and -cký becomes -čtí.'],
      ['velké kočky, velké domy', 'Feminine words and things: -é.'],
      ['velká auta, malá prasata', 'Neuter words: -á.'],
      ['Vidím dva velké psy.', 'In the accusative, men and animals take -é too.'],
      ['moderní domy, moderní auta', 'Adjectives in -í stay the same.'],
      ['velký psi, velký auta', 'In spoken Czech you hear -ý with all of them.'],
    ],
  },
  adverbs: {
    label: 'Comparing adverbs', group: 'Adjectives', lesson: 22, example: ['rychle, rychleji, nejrychleji', 'fast, faster, the fastest'],
    rules: [
      ['rychle, rychleji. často, častěji', 'Most take -eji, or -ěji after d, t, n, b, p, v, m and f.'],
      ['nejrychleji, nejčastěji', 'For “the most”, add nej- in front.'],
      ['dobře, líp. špatně, hůř. hodně, víc. málo, míň', 'The irregular ones. They are the most used.'],
      ['brzy, dřív. dlouho, déle. daleko, dál. blízko, blíž', 'These are irregular too.'],
      ['lépe, hůře, více, méně, dříve', 'In writing you also see them with -e at the end.'],
      ['co nejdřív, co nejvíc, co nejlíp', 'As soon as possible, as much as possible, as well as possible.'],
    ],
  },
  ordinals: {
    label: 'First, second, third…', group: 'Adjectives', lesson: 23, example: ['první, druhý, třetí', 'first, second, third'],
    rules: [
      ['druhý muž, druhá žena, druhé auto', 'They change like any other adjective.'],
      ['první láska, třetí místo', 'První and třetí end in -í, so they change little.'],
      ['v pátém patře, do šestého patra', 'After a preposition they take the ending of the case, like the noun.'],
      ['3. místo, 20. století', 'In numbers, Czech writes a dot after them.'],
      ['dvacátý první, dvacátý druhý', '21st, 22nd: both parts change.'],
      ['Je sedmá hodina.', 'Also for the time and for dates: osmého května.'],
    ],
  },
  acc: {
    label: 'Accusative', group: 'Cases', lesson: 3, example: ['Dám si kávu.', 'I’ll have a coffee.'],
    rules: [
      ['Dám si kávu. Znám doktora.', 'For the object. Feminine words change -a to -u and -e to -i. Men and animals add -a or -e. The rest stay the same: Vidím kino.'],
      ['Jdu na poštu. Čekám na Petra.', 'Also after na when you go somewhere or wait for someone.'],
      ['tatínek, tatínka', 'The last -e- often drops out.'],
    ],
  },
  loc: {
    label: 'Locative', group: 'Cases', lesson: 6, example: ['Jsem v kině.', 'I’m at the cinema.'],
    rules: [
      ['Jsem v kině. Jsem ve škole.', 'For where you are, after v and na. Most end in -e or -ě, many in -u (v hotelu, v parku), and soft endings in -i (v restauraci).'],
      ['v Praze, v bance, na hoře', 'The letters h, k and r change before -e: Praha, banka, hora.'],
      ['Mluvíme o tatínkovi, o práci, o fotbalu.', 'Also after o (about), with mluvit, přemýšlet, číst, vědět and others. Men and animals take -ovi or -i, as in the dative.'],
    ],
  },
  gen: {
    label: 'Genitive', group: 'Cases', lesson: 10, example: ['Jdu do školy.', 'I’m going to school.'],
    rules: [
      ['Jdu do obchodu, do školy, do kina, do restaurace', 'After do, z, od, u, bez, vedle and blízko. Feminine words change -a to -y, neuter words -o to -a. Things add -u or -e, men -a or -e.'],
      ['Jdu do kina. Jdu na poštu.', 'Do (genitive) for buildings and most countries. Na (accusative) for events, open places and a few others: pošta, policie, nádraží, Slovensko.'],
      ['pátek, do pátku', 'The last -e- often drops out.'],
      ['trochu soli, kilo mouky, litr mléka, sklenice vody', 'After words that say how much.'],
      ['To pivo je Petra.', 'It also says whose something is.'],
    ],
  },
  dat: {
    label: 'Dative', group: 'Cases', lesson: 15, example: ['Telefonuju mamince.', 'I’m phoning Mum.'],
    rules: [
      ['Telefonuju kamarádovi. Pomáhám mamince.', 'For the person you call, help or give something to.'],
      ['Jdu ke škole. Je to naproti kinu.', 'Also after k, díky, kvůli, proti and naproti.'],
      ['doktorovi, učiteli, obchodu, kinu, restauraci', 'Men take -ovi or -i, things and neuter words -u or -i. Feminine words are the same as in the locative.'],
    ],
  },
  ins: {
    label: 'Instrumental', group: 'Cases', lesson: 17, example: ['Mluvím s kamarádem.', 'I’m talking to a friend.'],
    rules: [
      ['s kamarádem, s autem, s maminkou, s kolegou', 'After s (with). Masculine and neuter words take -em, and all the words in -a take -ou.'],
      ['s přítelkyní, s rýží, za nádražím', 'Feminine words in -e or a consonant take -í, and words in -í add -m.'],
      ['Je to pod stolem. Je to za domem.', 'Also after před, za, nad, pod and mezi when you say where something is.'],
      ['Dám to pod stůl. Dám to za dům.', 'With the same words, “where to?” takes the accusative.'],
      ['Cestuju vlakem.', 'Without a preposition: how you travel or what you do it with.'],
      ['se sestrou, se psem', 'S becomes se when it is hard to say.'],
    ],
  },
  voc: {
    label: 'Vocative', group: 'Cases', lesson: 19, example: ['Ahoj, Petře! Ahoj, Evo!', 'Hi, Petr! Hi, Eva!'],
    rules: [
      ['Eva, Evo. maminka, maminko. kolega, kolego', 'For calling somebody. Words in -a change it to -o, also those of men.'],
      ['Martin, Martine. pan doktor, pane doktore', 'Men usually add -e.'],
      ['Petr, Petře. bratr, bratře', 'After another consonant, -r becomes -ře.'],
      ['Marek, Marku. tatínek, tatínku', 'After k, h, ch and g comes -u.'],
      ['Tomáš, Tomáši. učitel, učiteli', 'After a soft ending or -tel comes -i.'],
      ['Lucie, Marie, Jiří, paní', 'Those in -e and -í stay the same.'],
      ['pane Nováku, paní Nováková, slečno Nováková', 'Surnames in -ová stay the same too.'],
    ],
  },
  pronouns: {
    label: 'Me, you, him, her…', group: 'Pronouns', lesson: 16, example: ['Telefonuju mu. Jdu k němu.', 'I’m phoning him. I’m going to his place.'],
    rules: [
      ['mě, tě, ho, ji, nás, vás, je', 'Accusative, for the object: Znám ho. Hledám ji.'],
      ['mi, ti, mu, jí, nám, vám, jim', 'Dative, for the person you call, help or give something to: Telefonuju mu.'],
      ['pro tebe, bez něho, k němu, o něm, s ním', 'After a preposition they are longer. Those of on, ona and oni start with n-.'],
      ['k(e) mně, tobě, němu, ní, nám, vám, nim', 'After k and díky.'],
      ['o mně, tobě, něm, ní, nás, vás, nich', 'After o.'],
      ['s(e) mnou, tebou, ním, ní, námi, vámi, nimi', 'After s.'],
      ['Zítra ti zavolám. Ten dům se mi líbí.', 'The short ones never start a sentence. They go second, after jsem and se.'],
    ],
  },
  questions: {
    label: 'Who, what, nobody', group: 'Pronouns', lesson: 17, example: ['S kým mluvíš? S nikým.', 'Who are you talking to? Nobody.'],
    rules: [
      ['kdo, koho, komu, o kom, s kým', 'Who: basic form, genitive and accusative, dative, locative, instrumental.'],
      ['co, čeho, čemu, o čem, s čím', 'What. The accusative stays co: Na co čekáš?'],
      ['někdo, někoho, někomu. něco, něčeho, něčemu', 'Somebody and something change in the same way, with ně- in front.'],
      ['nikdo, nikoho, nikomu. nic, ničeho, ničemu', 'Nobody and nothing, with ni-.'],
      ['S kým mluvíš? O čem přemýšlíš?', 'In a question the preposition goes first.'],
      ['Nikoho tady neznám.', 'With nikdo and nic, the verb also takes ne-.'],
    ],
  },
  own: {
    label: 'My own (svůj)', group: 'Pronouns', lesson: 22, example: ['David píše svůj životopis.', 'David is writing his CV.'],
    rules: [
      ['Hledám svého kamaráda. Hledáš svého kamaráda.', 'When the thing belongs to the person who does it, Czech says svůj for all persons: my, your, his, her, our, their.'],
      ['Petr hledá svoje auto. Petr hledá jeho auto.', 'His own car. Somebody else’s car.'],
      ['svůj byt, svoji práci, svoje auto', 'It changes like můj: with the gender and the case.'],
      ['svého, svému, o svém, se svým', 'Masculine and neuter words.'],
      ['svojí, svoji, se svojí', 'Feminine words. In writing also své and svou.'],
      ['Hledám mýho kamaráda.', 'In everyday spoken Czech you often hear můj instead.'],
      ['Můj byt je malý.', 'Never with the subject of the sentence: there you say můj, tvůj, jeho…'],
    ],
  },
  which: {
    label: 'Who, which, that (který)', group: 'Pronouns', lesson: 24, example: ['To je film, který se mi líbí.', 'That is a film that I like.'],
    rules: [
      ['turista, který. kniha, která. auto, které', 'It takes the gender of the word before it.'],
      ['film, který jsem viděl. doktor, kterého znám', 'And the case that its own part of the sentence needs. Here it is the accusative.'],
      ['škola, ve které studuju. kamarád, se kterým hraju', 'The preposition goes before it, never at the end.'],
      ['lidi, kteří. knihy, které. auta, která', 'The plural.'],
      ['To je film, který se mi líbí.', 'There is always a comma before it, or before its preposition.'],
      ['ten pán, co přišel', 'In spoken Czech you often hear co instead.'],
    ],
  },
  plurals: {
    label: 'Plural', group: 'Nouns', lesson: 21, example: ['To jsou psi. Vidím dva psy.', 'Those are dogs. I can see two dogs.'],
    rules: [
      ['domy, školy. pokoje, restaurace', 'Things and feminine words take -y, or -e after a soft ending. Místnost, místnosti.'],
      ['města, auta', 'Neuter words in -o take -a.'],
      ['kuře, kuřata. zvíře, zvířata', 'Young animals and a few more take -ata.'],
      ['doktor, doktoři. student, studenti', 'Men and animals usually take -i.'],
      ['pták, ptáci. Čech, Češi. tygr, tygři', 'Before it, k becomes c, ch becomes š, h becomes z and r becomes ř.'],
      ['učitelé, Španělé. kolegové, šéfové, Italové', 'Some words for men take -é or -ové.'],
      ['To jsou psi. Vidím dva psy.', 'In the accusative, men and animals take -y or -e. The other words don’t change.'],
      ['pes, psi. kůň, koně. člověk, lidi. dítě, děti', 'The irregular ones.'],
      ['ti psi, ty kočky, ta zvířata', '“Those”: ti for men and animals, ty for feminine words and things, ta for neuter words.'],
    ],
  },
  plural: {
    label: 'Counting', group: 'Nouns', lesson: 20, example: ['tři piva, pět piv', 'three beers, five beers'],
    rules: [
      ['jeden dolar, jedna koruna, jedno euro', 'One: the singular.'],
      ['dva dolary, dvě koruny, dvě eura', '2, 3 and 4: the plural. Dva is for masculine words, dvě for the rest.'],
      ['pět dolarů, pět korun, pět eur', '5 and more: the genitive plural. Also after několik, hodně, málo and kolik.'],
      ['studentů, rohlíků, pomerančů', 'Masculine words take -ů.'],
      ['korun, piv, škol', 'Feminine words in -a and neuter words in -o lose the last letter.'],
      ['holka, holek. vajíčko, vajíček. okno, oken', 'If it is hard to say, an -e- comes in.'],
      ['restaurací, židlí, místností. ulice, ulic', 'Many feminine words take -í. Those in -ice lose the last letter.'],
      ['lidí, dětí, peněz, let', 'The irregular ones: people, children, money, years.'],
      ['Jsou tady tři studenti. Je tady pět studentů.', 'From 5 up the verb is singular.'],
    ],
  },
  whose: {
    label: 'Whose is it?', group: 'Nouns', lesson: 20, example: ['Petrův dům, Evin dům', 'Petr’s house, Eva’s house'],
    rules: [
      ['Petrův dům, Petrova kniha, Petrovo auto', 'For a man: -ův, -ova, -ovo. The ending goes with the thing, not with Petr.'],
      ['Evin dům, Evina kniha, Evino auto', 'For a woman: -in, -ina, -ino.'],
      ['maminka, maminčin. sestra, sestřin', 'Before -in, k becomes č and r becomes ř.'],
      ['Čí je to? To je dům Petra Nováka.', 'With more than one word, the genitive goes after the thing.'],
    ],
  },
  genders: {
    label: 'Genders', group: 'Nouns', lesson: 1, example: ['ten dům, ta škola, to kino', 'the house, the school, the cinema'],
    rules: [
      ['ten muž, ten dům', 'Masculine words usually end in a consonant. People and animals (Ma) change differently from things (Mi).'],
      ['ta škola, ta restaurace', 'Feminine words usually end in -a or -e. Some end in a consonant: ta tramvaj.'],
      ['to kino, to nádraží', 'Neuter words usually end in -o or -í, some in -e: to moře.'],
    ],
  },  spoken: {
    label: 'Everyday spoken Czech', group: 'Spoken Czech', lesson: 24, example: ['Dobrej den! Dobrý den!', 'What you hear, and what you write.'],
    rules: [
      ['velkej dům, dobrej den', 'In most of Bohemia, -ý sounds like -ej.'],
      ['malý pivo, studený pivo', 'And -é sounds like -ý: malé pivo.'],
      ['von, vona, voběd, vokno', 'Words that start with o- get a v-.'],
      ['polívka, mlíko', 'Inside a word, é often becomes í.'],
      ['pracujem, hledaj, řek', 'The ends of verbs get lost: pracujeme, hledají, řekl.'],
      ['jo, barák, fotit, Václavák', 'Some words are only for speaking: ano, dům, fotografovat, Václavské náměstí.'],
      ['já su z Brna, chcu, šalina', 'In Brno and Moravia you hear other things: jsem, chci, tramvaj.'],
      ['Dobrý den!', 'You will hear it everywhere, but write standard Czech.'],
    ],
  },
};
