// The story of salvation: the periods of the history the Bible tells, with the books that tell each and the books
// read alongside, and the threads (types and their fulfilment) that run from one book to another, as the Church
// reads them (CCC 128–130: "the Church … has always elucidated the unity of the divine plan in the two Testaments
// through typology"). References are in modern numbering. Our own arrangement; dates are approximate.

export const ERAS = [
  {
    id: 'beginnings', title: 'In the Beginning', when: 'Before history',
    summary: 'God creates the world good and makes man in his image; sin enters through Adam, and spreads, yet God promises a Redeemer and saves Noah through water.',
    tell: ['Genesis 1-11'], alongside: [],
    events: [['Creation', 'Genesis 1:1-2:3'], ['The Fall and the first promise', 'Genesis 3:1-15'], ['Cain and Abel', 'Genesis 4:1-16'], ['The Flood', 'Genesis 7:1-24'], ['God’s covenant with Noah', 'Genesis 9:8-17'], ['Babel', 'Genesis 11:1-9']],
  },
  {
    id: 'patriarchs', title: 'The Patriarchs', when: 'c. 2000–1700 BC',
    summary: 'God calls Abraham and promises him land, descendants and a blessing for all nations; the promise passes to Isaac, Jacob and Jacob’s twelve sons, and Joseph brings the family into Egypt.',
    tell: ['Genesis 12-50'], alongside: ['Job'],
    events: [['The call of Abraham', 'Genesis 12:1-3'], ['Melchizedek’s bread and wine', 'Genesis 14:18-20'], ['The covenant with Abraham', 'Genesis 15:1-18'], ['The sacrifice of Isaac', 'Genesis 22:1-18'], ['Jacob’s ladder', 'Genesis 28:10-17'], ['Joseph forgives his brothers', 'Genesis 45:1-15']],
  },
  {
    id: 'exodus', title: 'Exodus and the Covenant at Sinai', when: 'c. 13th century BC',
    summary: 'God frees his people from slavery through Moses, feeds them in the desert, gives them the Law and his dwelling among them, and leads them forty years to the edge of the land.',
    tell: ['Exodus', 'Numbers'], alongside: ['Leviticus', 'Deuteronomy'],
    events: [['The burning bush', 'Exodus 3:1-15'], ['The Passover', 'Exodus 12:1-14'], ['The crossing of the Red Sea', 'Exodus 14:21-31'], ['Manna from heaven', 'Exodus 16:4-15'], ['The Ten Commandments', 'Exodus 20:1-17'], ['The blood of the covenant', 'Exodus 24:3-8'], ['The bronze serpent', 'Numbers 21:4-9'], ['“Hear, O Israel”', 'Deuteronomy 6:4-9']],
  },
  {
    id: 'land', title: 'The Promised Land', when: 'c. 1250–1050 BC',
    summary: 'Joshua leads the people across the Jordan into the land; under the judges they fall away and are rescued again and again.',
    tell: ['Joshua', 'Judges'], alongside: ['Ruth'],
    events: [['Crossing the Jordan', 'Joshua 3:14-17'], ['Jericho', 'Joshua 6:1-20'], ['“Choose this day whom you will serve”', 'Joshua 24:14-25'], ['Gideon', 'Judges 6:11-24'], ['Ruth’s faithfulness', 'Ruth 1:16-17']],
  },
  {
    id: 'kingdom', title: 'The Kingdom', when: 'c. 1050–930 BC',
    summary: 'God gives Israel kings: Saul, then David, the shepherd to whom God promises an everlasting throne, and Solomon, who builds the Temple.',
    tell: ['1 Samuel', '2 Samuel', '1 Kings 1-11'], alongside: ['1 Chronicles', 'Psalms', 'Proverbs', 'Ecclesiastes', 'Song of Songs'],
    events: [['God calls Samuel', '1 Samuel 3:1-10'], ['David anointed', '1 Samuel 16:1-13'], ['David and Goliath', '1 Samuel 17:32-51'], ['The Ark comes to Jerusalem', '2 Samuel 6:1-16'], ['God’s covenant with David', '2 Samuel 7:8-16'], ['The Temple dedicated', '1 Kings 8:1-13']],
  },
  {
    id: 'divided', title: 'The Divided Kingdom and the Prophets', when: '930–587 BC',
    summary: 'The kingdom splits in two. The prophets call both back to the covenant; the north falls to Assyria, and at last Jerusalem and the Temple fall to Babylon.',
    tell: ['1 Kings 12-22', '2 Kings'], alongside: ['2 Chronicles', 'Isaiah', 'Jeremiah', 'Lamentations', 'Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah'],
    events: [['The kingdom divided', '1 Kings 12:1-20'], ['Elijah on Mount Carmel', '1 Kings 18:20-39'], ['Elijah taken up', '2 Kings 2:1-14'], ['Naaman washed in the Jordan', '2 Kings 5:1-14'], ['“A virgin shall conceive”', 'Isaiah 7:10-14'], ['The fall of Jerusalem', '2 Kings 25:1-21']],
  },
  {
    id: 'exile', title: 'Exile in Babylon', when: '587–538 BC',
    summary: 'Far from the land and the Temple, God keeps faith with his people: through Ezekiel and Daniel he promises a new heart, a new spirit and a kingdom without end.',
    tell: ['Daniel 1-6'], alongside: ['Ezekiel', 'Baruch', 'Tobit', 'Esther'],
    events: [['The dry bones live', 'Ezekiel 37:1-14'], ['“A new heart and a new spirit”', 'Ezekiel 36:24-28'], ['The three young men in the furnace', 'Daniel 3:19-28'], ['One like a son of man', 'Daniel 7:13-14']],
  },
  {
    id: 'return', title: 'The Return', when: '538–c. 400 BC',
    summary: 'The exiles come home, rebuild the Temple and the walls of Jerusalem, and hear the Law read again; the prophets look ahead to the Lord coming to his Temple.',
    tell: ['Ezra', 'Nehemiah'], alongside: ['Haggai', 'Zechariah', 'Malachi', 'Judith'],
    events: [['Cyrus lets the exiles return', 'Ezra 1:1-4'], ['The Temple rebuilt', 'Ezra 6:14-18'], ['Ezra reads the Law', 'Nehemiah 8:1-12'], ['“Your king comes to you, humble”', 'Zechariah 9:9-10'], ['The pure offering among the nations', 'Malachi 1:11']],
  },
  {
    id: 'maccabees', title: 'The Maccabees', when: '167–63 BC',
    summary: 'Under Greek rule the faith is outlawed; the Maccabees resist, cleanse the Temple, and martyrs die in hope of the resurrection.',
    tell: ['1 Maccabees', '2 Maccabees'], alongside: ['Wisdom', 'Sirach'],
    events: [['The Temple profaned', '1 Maccabees 1:41-64'], ['The Temple cleansed and rededicated', '1 Maccabees 4:36-59'], ['A mother and her seven sons', '2 Maccabees 7:1-41'], ['Prayer for the dead', '2 Maccabees 12:38-46']],
  },
  {
    id: 'messiah', title: 'The Messiah', when: 'c. 6 BC–AD 30',
    summary: 'The Word becomes flesh. Jesus, Son of David and Son of God, proclaims the Kingdom, gives himself in the Eucharist, dies on the Cross and rises on the third day.',
    tell: ['Matthew', 'Mark', 'Luke', 'John'], alongside: [],
    events: [['The Annunciation', 'Luke 1:26-38'], ['The Nativity', 'Luke 2:1-20'], ['The Baptism of the Lord', 'Matthew 3:13-17'], ['The Sermon on the Mount', 'Matthew 5:1-12'], ['The Bread of Life', 'John 6:35-58'], ['The keys of the Kingdom', 'Matthew 16:13-19'], ['The Last Supper', 'Luke 22:14-20'], ['The Crucifixion', 'John 19:16-37'], ['The Resurrection', 'John 20:1-18']],
  },
  {
    id: 'church', title: 'The Church', when: 'AD 30–c. 100',
    summary: 'The risen Lord ascends and sends the Spirit; the Apostles carry the Gospel from Jerusalem to Rome, and the Church waits for his coming in glory.',
    tell: ['Acts'], alongside: ['Romans', '1 Corinthians', '2 Corinthians', 'Galatians', 'Ephesians', 'Philippians', 'Colossians', '1 Thessalonians', '2 Thessalonians', '1 Timothy', '2 Timothy', 'Titus', 'Philemon', 'Hebrews', 'James', '1 Peter', '2 Peter', '1 John', '2 John', '3 John', 'Jude', 'Revelation'],
    events: [['The Ascension', 'Acts 1:6-11'], ['Pentecost', 'Acts 2:1-41'], ['St. Stephen, the first martyr', 'Acts 7:54-60'], ['Saul becomes Paul', 'Acts 9:1-19'], ['The Council of Jerusalem', 'Acts 15:1-29'], ['Paul reaches Rome', 'Acts 28:11-31'], ['The new Jerusalem', 'Revelation 21:1-5']],
  },
];

/**
 * Threads: each step is [reference, title, a line on what it shows]. The last step(s) are the fulfilment.
 * ccc: where the Catechism teaches the link.
 */
export const THREADS = [
  {
    id: 'lamb', title: 'The Lamb of God', ccc: [[608, 608], [613, 613], [1340, 1340]],
    summary: 'From the ram Abraham found in Isaac’s place to the Lamb on the throne of heaven: the sacrifice God himself provides.',
    steps: [
      ['Genesis 22:6-14', 'God will provide the lamb', 'Isaac carries the wood up the mountain; God provides the victim in his place.'],
      ['Exodus 12:1-14', 'The Passover lamb', 'A lamb without blemish, its blood on the doors, eaten in haste: death passes over.'],
      ['Isaiah 53:4-7', 'Led like a lamb to the slaughter', 'The Servant bears our iniquities and is silent before his shearers.'],
      ['John 1:29-36', '“Behold the Lamb of God”', 'John the Baptist points to Jesus.'],
      ['John 19:31-37', 'Not a bone broken', 'Jesus dies at the hour the Passover lambs are slain, and no bone of his is broken.'],
      ['1 Corinthians 5:7-8', 'Christ our Passover', 'Christ our Passover has been sacrificed; let us keep the feast.'],
      ['Revelation 5:6-12', 'The Lamb that was slain', 'In heaven, the Lamb standing as though slain is worthy of all praise.'],
    ],
  },
  {
    id: 'bread', title: 'Bread from Heaven', ccc: [[1094, 1094], [1333, 1336]],
    summary: 'Melchizedek’s offering, the manna in the desert, Elijah’s bread for the journey: all point to the Bread that gives eternal life.',
    steps: [
      ['Genesis 14:18-20', 'Melchizedek’s bread and wine', 'A priest-king of Salem blesses Abraham and offers bread and wine.'],
      ['Exodus 16:4-15', 'Manna in the desert', 'God rains bread from heaven, given each day.'],
      ['1 Kings 19:4-8', 'Bread for the journey', 'Strengthened by bread from an angel, Elijah walks forty days to the mountain of God.'],
      ['John 6:30-35', '“I am the bread of life”', 'Not Moses, but the Father gives the true bread from heaven.'],
      ['John 6:48-58', '“My flesh is food indeed”', 'Your fathers ate the manna and died; whoever eats this bread will live for ever.'],
      ['Luke 22:14-20; Matthew 26:26-29; Mark 14:22-25', '“This is my body”', 'At the Last Supper Jesus gives his Body and Blood.'],
      ['Luke 24:28-35', 'Known in the breaking of the bread', 'At Emmaus the disciples recognize the risen Lord.'],
    ],
  },
  {
    id: 'water', title: 'Water that Saves', ccc: [[1217, 1222]],
    summary: 'The waters of creation, the Flood, the Red Sea and the Jordan prefigure Baptism, as the Church still sings at the Easter Vigil.',
    steps: [
      ['Genesis 1:1-2', 'The Spirit over the waters', 'At creation the Spirit moves over the waters, the source of life.'],
      ['Genesis 7:17-23', 'The Flood', 'Sin is destroyed and a remnant saved in the ark.'],
      ['Exodus 14:21-31', 'Through the Red Sea', 'Israel passes through the waters from slavery to freedom.'],
      ['Joshua 3:14-17', 'Across the Jordan', 'The people cross the Jordan into the land of promise.'],
      ['2 Kings 5:9-14', 'Naaman washed', 'Washed seven times in the Jordan, his flesh is made new like a child’s.'],
      ['Matthew 3:13-17; Mark 1:9-11; Luke 3:21-22', 'The Baptism of Jesus', 'Jesus goes down into the Jordan; the Spirit descends and the Father speaks.'],
      ['John 19:31-37', 'Blood and water', 'From the pierced side of Christ flow blood and water.'],
      ['1 Peter 3:18-22', 'Baptism now saves you', 'As eight were saved through water in the ark, Baptism now saves.'],
    ],
  },
  {
    id: 'adam', title: 'The New Adam', ccc: [[359, 359], [411, 411], [504, 504]],
    summary: 'What was lost through the first man is restored, and more than restored, through the second.',
    steps: [
      ['Genesis 2:7-9', 'The first man', 'Formed from the dust, made alive by the breath of God, placed by the tree of life.'],
      ['Genesis 3:1-15', 'The fall and the first promise', 'Adam disobeys; God promises that the woman’s offspring will crush the serpent.'],
      ['Romans 5:12-19', 'One man’s obedience', 'As by one man’s disobedience many were made sinners, so by one man’s obedience many are made righteous.'],
      ['1 Corinthians 15:20-22', 'In Christ all made alive', 'As in Adam all die, so also in Christ shall all be made alive.'],
      ['1 Corinthians 15:45-49', 'The last Adam', 'The first Adam became a living being; the last Adam a life-giving spirit.'],
    ],
  },
  {
    id: 'eve', title: 'The Woman: the New Eve', ccc: [[411, 411], [494, 494], [726, 726], [2618, 2618]],
    summary: 'The woman promised in Genesis, the virgin who conceives, the mother at Cana and at the Cross, the woman clothed with the sun.',
    steps: [
      ['Genesis 3:15', 'The woman and her offspring', 'Enmity between the serpent and the woman; her offspring will crush his head.'],
      ['Isaiah 7:10-14', 'A virgin shall conceive', 'The sign given to the house of David: a virgin with child, called Emmanuel.'],
      ['Luke 1:26-38', '“Be it done unto me”', 'Where Eve disobeyed, Mary believes and obeys.'],
      ['John 2:1-11', '“Woman”: the wedding at Cana', 'At her word Jesus works his first sign.'],
      ['John 19:25-27', '“Behold your mother”', 'At the Cross, the woman is given to the disciple as mother.'],
      ['Revelation 12:1-6', 'The woman clothed with the sun', 'The woman who bears the child who will rule the nations, pursued by the dragon.'],
    ],
  },
  {
    id: 'ark', title: 'The Ark of the Covenant', ccc: [[2676, 2676]],
    summary: 'The Ark carried the Law, the manna and Aaron’s rod; Mary carried the Word made flesh. St. Luke tells the Visitation in the words of David bringing up the Ark.',
    steps: [
      ['Exodus 25:10-22', 'The Ark made', 'A chest of gold for the tablets of the covenant, where God would meet his people.'],
      ['Exodus 40:34-35', 'The cloud overshadows', 'The glory of the Lord fills the tabernacle, and the cloud overshadows it.'],
      ['2 Samuel 6:2-16', 'David dances before the Ark', '“How can the Ark of the Lord come to me?” It stays three months in the hill country, and David leaps for joy.'],
      ['Luke 1:35', 'The power of the Most High will overshadow you', 'The Spirit overshadows Mary as the cloud the tabernacle.'],
      ['Luke 1:39-56', 'The Visitation', '“Why is this granted me, that the mother of my Lord should come to me?” John leaps for joy; Mary stays three months.'],
      ['Revelation 11:19-12:1', 'The Ark seen in heaven', 'The Ark of the covenant appears in the Temple of heaven, and a woman clothed with the sun.'],
    ],
  },
  {
    id: 'temple', title: 'God Dwelling with Us: the Temple', ccc: [[583, 586], [797, 798], [1197, 1197]],
    summary: 'From the tent in the desert to the Temple in Jerusalem, to the Body of Christ, the Church, and the city that needs no temple.',
    steps: [
      ['Exodus 40:34-38', 'The tabernacle filled with glory', 'God dwells in a tent among his people in the desert.'],
      ['1 Kings 8:10-13', 'Solomon’s Temple', 'The cloud fills the house of the Lord.'],
      ['Ezekiel 47:1-12', 'Water from the Temple', 'A river flows from the Temple and gives life wherever it goes.'],
      ['John 1:14', 'The Word dwelt among us', 'The Word became flesh and pitched his tent among us, and we saw his glory.'],
      ['John 2:18-22', '“Destroy this temple”', 'He spoke of the temple of his Body.'],
      ['1 Corinthians 3:16-17', 'You are God’s temple', 'The Spirit of God dwells in you.'],
      ['Revelation 21:22-23', 'No temple in the city', 'Its temple is the Lord God Almighty and the Lamb.'],
    ],
  },
  {
    id: 'covenant', title: 'The Covenants', ccc: [[56, 64], [762, 762], [1150, 1150]],
    summary: 'God binds himself to his people again and again, with Noah, Abraham, Moses and David, until the new and eternal covenant in Christ’s blood.',
    steps: [
      ['Genesis 9:8-17', 'With Noah', 'The rainbow: never again a flood to destroy all flesh.'],
      ['Genesis 15:1-18', 'With Abraham', 'Descendants as the stars, and the land.'],
      ['Exodus 24:3-8', 'At Sinai: the blood of the covenant', 'Moses sprinkles the people with the blood of the covenant.'],
      ['2 Samuel 7:8-16', 'With David', 'A son of David whose throne will stand for ever.'],
      ['Jeremiah 31:31-34', 'A new covenant promised', 'The law written on hearts, and sins remembered no more.'],
      ['Luke 22:19-20; Matthew 26:27-28; Mark 14:23-24; 1 Corinthians 11:23-26', 'The new covenant in my blood', 'At the Last Supper, the new covenant, poured out for you.'],
      ['Hebrews 9:11-15', 'The mediator of a new covenant', 'Christ enters the sanctuary once for all with his own blood.'],
    ],
  },
  {
    id: 'king', title: 'The Son of David, the King', ccc: [[439, 439], [559, 559], [709, 709]],
    summary: 'The promise of an everlasting king from David’s line, fulfilled in Jesus, born of David’s house and hailed as his son.',
    steps: [
      ['2 Samuel 7:12-16', 'A throne for ever', 'God promises David a son whose kingdom will last for ever.'],
      ['Psalm 2:6-8', '“You are my Son”', 'The Lord’s anointed, set as king on Zion.'],
      ['Isaiah 9:6-7', 'A child is born to us', 'Upon the throne of David, of peace without end.'],
      ['Isaiah 11:1-5', 'A shoot from the stump of Jesse', 'The Spirit of the Lord rests on him.'],
      ['Luke 1:30-33', 'The throne of his father David', 'Gabriel tells Mary her son will reign over the house of Jacob for ever.'],
      ['Matthew 21:1-11; Mark 11:1-10; Luke 19:28-40; John 12:12-16', '“Hosanna to the Son of David”', 'The King enters Jerusalem humble, riding on a donkey.'],
      ['Revelation 22:16', 'The root and offspring of David', 'The bright morning star.'],
    ],
  },
  {
    id: 'keys', title: 'The Keys of the Kingdom', ccc: [[553, 553], [881, 881]],
    summary: 'The steward of David’s house held the key; Christ gives the keys of the Kingdom to Peter.',
    steps: [
      ['Isaiah 22:20-23', 'The key of the house of David', 'Eliakim is made steward: what he opens none shall shut.'],
      ['Matthew 16:13-19', '“To you I will give the keys”', 'On this rock I will build my Church.'],
      ['John 21:15-17', '“Feed my sheep”', 'The risen Lord entrusts his flock to Peter.'],
    ],
  },
  {
    id: 'cross', title: 'Lifted Up: the Cross', ccc: [[2130, 2130], [662, 662]],
    summary: 'The wood Isaac carried and the serpent Moses lifted up foreshadow the Cross from which Christ draws all to himself.',
    steps: [
      ['Genesis 22:6-8', 'Isaac carries the wood', 'The beloved son carries the wood of his own sacrifice up the mountain.'],
      ['Numbers 21:4-9', 'The bronze serpent', 'Whoever looked on the serpent lifted up was healed.'],
      ['John 3:14-15', 'So must the Son of Man be lifted up', 'That whoever believes in him may have eternal life.'],
      ['John 12:31-33', '“I will draw all to myself”', 'He said this to show by what death he would die.'],
      ['Galatians 3:13-14', 'Cursed is he who hangs on a tree', 'Christ redeemed us from the curse by becoming a curse for us.'],
      ['Galatians 6:14', 'The Cross my only boast', 'Far be it from me to glory except in the Cross of our Lord Jesus Christ.'],
    ],
  },
  {
    id: 'three-days', title: 'On the Third Day', ccc: [[627, 627], [994, 994]],
    summary: 'Jonah three days in the fish, the promise of being raised on the third day, and the Resurrection.',
    steps: [
      ['Jonah 1:17-2:10', 'Jonah in the fish', 'Three days and three nights in the belly of the fish, and cast up alive.'],
      ['Hosea 6:1-2', 'On the third day he will raise us up', 'After two days he will revive us.'],
      ['Matthew 12:38-41; Luke 11:29-32', 'The sign of Jonah', 'So will the Son of Man be three days in the heart of the earth.'],
      ['Luke 24:44-48', 'As it is written', 'The Christ should suffer and rise from the dead on the third day.'],
      ['1 Corinthians 15:3-8', 'Raised according to the Scriptures', 'The Gospel Paul received and handed on.'],
    ],
  },
  {
    id: 'spirit', title: 'The Spirit Poured Out', ccc: [[696, 696], [731, 732], [1287, 1287]],
    summary: 'Babel scattered the nations; the fire at Sinai gave the Law; the prophets promised a new heart; at Pentecost the Spirit gathers the nations into one.',
    steps: [
      ['Genesis 11:1-9', 'Babel', 'Pride divides the one human family into many tongues.'],
      ['Exodus 19:16-20', 'Fire on Sinai', 'The Lord comes down on the mountain in fire, fifty days after the Passover.'],
      ['Ezekiel 36:25-27', 'A new heart and a new spirit', 'I will put my Spirit within you.'],
      ['Joel 2:28-29', 'I will pour out my Spirit on all flesh', 'Your sons and daughters shall prophesy.'],
      ['Acts 2:1-11', 'Pentecost', 'Tongues of fire, and every nation hears in its own language.'],
    ],
  },
  {
    id: 'shepherd', title: 'The Good Shepherd', ccc: [[754, 754], [764, 764]],
    summary: 'God himself will shepherd his people, as the psalm sings and the prophets promise, and Jesus says “I am the good shepherd.”',
    steps: [
      ['Psalm 23:1-6', '“The Lord is my shepherd”', 'He leads me beside still waters; he prepares a table before me.'],
      ['Ezekiel 34:11-16', 'I myself will shepherd my sheep', 'Against the false shepherds, God promises to seek the lost.'],
      ['Ezekiel 34:23-24', 'My servant David shall be their shepherd', 'One shepherd over them.'],
      ['John 10:11-16', '“I am the good shepherd”', 'The good shepherd lays down his life for the sheep.'],
      ['1 Peter 5:1-4', 'The chief Shepherd', 'Shepherds of the flock, until the chief Shepherd appears.'],
    ],
  },
  {
    id: 'servant', title: 'The Suffering Servant', ccc: [[601, 601], [440, 440]],
    summary: 'The Servant who suffers for others and the psalm of the abandoned just man are fulfilled, word for word, in the Passion.',
    steps: [
      ['Psalm 22:1-18', '“My God, why have you forsaken me?”', 'They pierced my hands and feet; they divided my garments.'],
      ['Isaiah 50:4-9', 'I gave my back to those who struck me', 'The Servant listens like a disciple and does not turn away from insult.'],
      ['Isaiah 52:13-53:12', 'He was wounded for our transgressions', 'By his stripes we are healed.'],
      ['Matthew 27:35-46; Mark 15:24-34; Luke 23:33-46', 'At the Cross', 'They divide his garments; he cries out the psalm’s first words.'],
      ['Philippians 2:5-11', 'He took the form of a servant', 'He emptied himself, obedient unto death, even death on a cross; therefore God exalted him.'],
      ['Acts 8:30-35', 'Philip and the Ethiopian', 'Beginning with this Scripture, Philip told him the good news of Jesus.'],
      ['1 Peter 2:21-25', 'By his wounds you have been healed', 'He bore our sins in his body on the tree.'],
    ],
  },
  {
    id: 'priest', title: 'A Priest for Ever', ccc: [[1544, 1545]],
    summary: 'Melchizedek, king of peace and priest of the Most High, foreshadows Christ the eternal High Priest.',
    steps: [
      ['Genesis 14:18-20', 'Melchizedek', 'King of Salem and priest of God Most High, who brought out bread and wine.'],
      ['Psalm 110:1-4', 'After the order of Melchizedek', '“You are a priest for ever.”'],
      ['Hebrews 5:5-10', 'Called by God a high priest', 'Christ, made perfect, the source of eternal salvation.'],
      ['Hebrews 7:1-17', 'A priest for ever', 'Without father or mother or genealogy, like the Son of God.'],
    ],
  },
];

export const THREAD_BY_ID = Object.fromEntries(THREADS.map((t) => [t.id, t]));
export const ERA_BY_ID = Object.fromEntries(ERAS.map((e) => [e.id, e]));
