// Study paths: a few passages in order, each with a short word on why it is here, and where to go
// deeper (a Word of Scripture, a Teaching, a chapter of the Imitation). Psalms in modern numbering.
// steps: { ref, title, note, word?, topic?, im? ('book-chapter') }

export const PATHS = [
  {
    id: 'pray', title: 'Learning to pray', short: 'Prayer',
    blurb: 'What Jesus taught about prayer, in seven passages: how to ask, how to persevere, how to listen.',
    keys: 'prayer pray praying our father contemplation meditation lectio listen silence',
    steps: [
      { ref: 'Luke 11:1-13', title: '“Lord, teach us to pray”', note: 'The disciples ask, and He answers with the Our Father and a story about a friend at midnight: ask, seek, knock. Prayer begins by asking, as children do.', topic: 'lords-prayer' },
      { ref: 'Matthew 6:5-15', title: 'In secret, and in few words', note: 'Not to be seen, not to heap up phrases: the Father knows what you need. Notice the one petition He comments on afterwards.', word: 'epiousios' },
      { ref: 'Luke 10:38-42', title: 'Martha and Mary', note: 'One thing is necessary. The Fathers read Mary at His feet as the picture of contemplation: listening before doing.', topic: 'contemplation', im: '2-1' },
      { ref: 'Luke 18:1-14', title: 'Persevere, and be humble', note: 'Two parables side by side: the widow who will not stop asking, and the publican who can only say “be merciful to me”.', topic: 'humility' },
      { ref: 'Psalm 63:1-8', title: 'Thirsting for God', note: 'The Church has prayed this psalm at dawn for centuries. Read it slowly, as your own words.', topic: 'scripture-prayer' },
      { ref: 'Romans 8:14-27', title: 'The Spirit prays in us', note: 'We do not know how to pray as we ought; the Spirit cries “Abba” in us. Prayer is His work before it is ours.', word: 'abba', topic: 'holy-spirit' },
      { ref: 'Matthew 26:36-46', title: 'Gethsemane', note: 'His own prayer at the hardest hour: honest, repeated, and ending in “Thy will be done”.', im: '3-37' },
    ],
  },
  {
    id: 'jesus', title: 'Who is Jesus?', short: 'Jesus',
    blurb: 'From the Word who was in the beginning to “My Lord and my God”: seven passages on who He is.',
    keys: 'jesus christ lord son of god divinity incarnation gospel who is',
    steps: [
      { ref: 'John 1:1-18', title: 'The Word was made flesh', note: 'St. John begins before creation. Everything the Gospel says afterwards is said of this Word.', word: 'logos', topic: 'incarnation' },
      { ref: 'Mark 1:14-20', title: '“Repent, and believe”', note: 'His first words in St. Mark, and the first disciples leaving their nets. Notice how quickly they follow.', word: 'metanoia' },
      { ref: 'Mark 8:27-35', title: '“Whom do you say that I am?”', note: 'Peter answers rightly, and is then rebuked for refusing the cross. To know Him is to follow Him there.', topic: 'divinity-christ' },
      { ref: 'John 6:35-51', title: 'The bread of life', note: '“I am the bread of life.” One of the seven “I am” sayings of St. John; the chapter goes on to the Eucharist.', topic: 'eucharist' },
      { ref: 'Philippians 2:5-11', title: 'He emptied Himself', note: 'Probably an early Christian hymn: equal to God, He took the form of a servant, and every knee shall bow.', word: 'kenosis' },
      { ref: 'John 19:25-30', title: '“It is consummated”', note: 'His mother at the cross, and His last word in St. John: not a cry of defeat but of a work finished.', word: 'tetelestai' },
      { ref: 'John 20:19-29', title: '“My Lord and my God”', note: 'The risen Lord shows His wounds, and Thomas makes the fullest confession of faith in the Gospels.', topic: 'resurrection' },
    ],
  },
  {
    id: 'mass', title: 'Understanding the Mass', short: 'The Mass',
    blurb: 'The Passover, the Last Supper and the Bread of Life: where the Mass comes from in Scripture.',
    keys: 'mass eucharist communion liturgy sacrifice last supper bread wine body blood',
    steps: [
      { ref: 'Exodus 12:1-14', title: 'The Passover lamb', note: 'The meal that freed Israel, eaten every year in memory. The Last Supper was a Passover meal.', word: 'pascha' },
      { ref: 'Isaiah 6:1-8', title: 'Holy, holy, holy', note: 'The prophet sees the Lord in the Temple and hears the seraphim. The Church sings their song before the consecration.', topic: 'liturgy' },
      { ref: 'Luke 22:14-20', title: '“Do this for a commemoration of me”', note: 'The words of institution. “Commemoration” translates a word that means far more than remembering.', word: 'anamnesis', topic: 'mass-sacrifice' },
      { ref: 'John 6:51-58', title: '“My flesh is meat indeed”', note: 'The plainest words in the Gospels on the Real Presence; many disciples left over them.', topic: 'eucharist', im: '4-1' },
      { ref: '1 Corinthians 11:23-29', title: 'St. Paul hands on what he received', note: 'The oldest written account of the Last Supper, and a warning to receive worthily.', word: 'eucharistia' },
      { ref: 'Hebrews 9:11-15', title: 'The High Priest of the new covenant', note: 'Christ enters the true sanctuary with His own blood. The Mass makes present this one sacrifice.', word: 'diatheke' },
      { ref: 'Luke 24:13-35', title: 'Emmaus', note: 'The Scriptures opened, then the bread broken: the two parts of every Mass, on the first Easter evening.', im: '4-11' },
    ],
  },
  {
    id: 'mary', title: 'Our Lady in Scripture', short: 'Our Lady',
    blurb: 'From the first promise in Genesis to the woman clothed with the sun.',
    keys: 'mary our lady mother of god virgin blessed annunciation rosary marian',
    steps: [
      { ref: 'Genesis 3:9-15', title: 'The first promise', note: 'After the fall, God promises enmity between the serpent and the woman, and her seed. The Fathers called it the first Gospel.', word: 'ipsa' },
      { ref: 'Isaiah 7:10-14', title: 'A virgin shall conceive', note: 'The sign given to King Ahaz, which St. Matthew reads as fulfilled in Mary.', word: 'almah' },
      { ref: 'Luke 1:26-38', title: 'The Annunciation', note: 'The angel’s greeting and her “be it done to me”. Look at the word the angel uses for her.', word: 'kecharitomene', topic: 'theotokos' },
      { ref: 'Luke 1:39-56', title: 'The Visitation and the Magnificat', note: 'Elizabeth’s greeting gives us half of the Hail Mary; Mary’s song is sung every evening at Vespers.', topic: 'marian-prayer' },
      { ref: 'John 2:1-11', title: 'Cana', note: '“Whatsoever he shall say to you, do ye.” Her last recorded words in the Gospels, and the first of His signs.', word: 'gynai' },
      { ref: 'John 19:25-27', title: '“Behold thy mother”', note: 'From the cross He gives her to the beloved disciple, and the disciple to her.' },
      { ref: 'Revelation 12:1-6', title: 'A woman clothed with the sun', note: 'The Church reads this vision of Mary, and of the Church herself; it is read on the Assumption.', topic: 'assumption' },
    ],
  },
  {
    id: 'mercy', title: 'Sin, repentance and mercy', short: 'Mercy',
    blurb: 'What sin is, what turning back means, and how far God’s mercy goes to meet us.',
    keys: 'sin mercy forgiveness confession repentance penance conversion prodigal',
    steps: [
      { ref: 'Genesis 3:1-13', title: 'The first sin', note: 'Doubt about God’s goodness, then the hiding and the blaming. Every sin since has had something of this shape.', topic: 'original-sin' },
      { ref: 'Psalm 51:1-12', title: 'Have mercy on me, O God', note: 'David’s psalm after his sin with Bathsheba: the great prayer of repentance, the Miserere.' },
      { ref: 'Luke 15:11-32', title: 'The prodigal son', note: 'The father runs to meet him. Notice the elder brother too: the parable is left open for him.', word: 'metanoia' },
      { ref: 'Luke 7:36-50', title: 'The woman who loved much', note: 'Her sins, which are many, are forgiven, because she loved much.' },
      { ref: 'John 8:1-11', title: '“Neither will I condemn thee”', note: 'Mercy and truth together: “go, and now sin no more.”' },
      { ref: 'John 20:19-23', title: '“Whose sins you shall forgive”', note: 'On Easter evening He breathes on the apostles and gives them power to forgive sins.', topic: 'penance' },
      { ref: '1 John 1:5-2:2', title: 'If we confess our sins', note: 'He is faithful and just to forgive us, and He is the propitiation for our sins.', word: 'hilasterion', im: '4-7' },
    ],
  },
  {
    id: 'suffering', title: 'Suffering and the cross', short: 'Suffering',
    blurb: 'For a hard time: how Scripture and the saints speak of suffering, and of the cross.',
    keys: 'suffering pain grief cross trial sorrow illness death hard why',
    steps: [
      { ref: 'Job 1:13-22', title: '“The Lord gave, and the Lord hath taken away”', note: 'Job loses everything in a day, and blesses God. The rest of the book is honest about how hard that is.' },
      { ref: 'Psalm 22:1-11', title: '“O God my God, why hast thou forsaken me?”', note: 'The psalm He prayed on the cross. It begins in desolation and ends in praise.', word: 'eli' },
      { ref: 'Isaiah 53:1-12', title: 'The suffering servant', note: 'By his bruises we are healed. Read on Good Friday.', topic: 'redemption' },
      { ref: 'Matthew 16:21-26', title: 'Take up your cross', note: 'Peter cannot accept a suffering Messiah. Then the call to every disciple.', im: '2-12' },
      { ref: '2 Corinthians 12:7-10', title: 'Power made perfect in weakness', note: 'St. Paul asked three times for his trial to be taken away, and was answered differently.' },
      { ref: 'Romans 8:28-39', title: 'Nothing can separate us', note: 'All things work together for good to those who love God.', im: '3-19' },
      { ref: 'Colossians 1:24-27', title: 'What is lacking in the sufferings of Christ', note: 'St. Paul rejoices in his sufferings for the Church: suffering joined to His becomes fruitful.', topic: 'suffering' },
    ],
  },
  {
    id: 'story', title: 'The whole story in seven passages', short: 'The whole story',
    blurb: 'Creation to the new creation: the shape of the Bible in seven readings.',
    keys: 'bible story history covenant old testament overview beginning salvation',
    steps: [
      { ref: 'Genesis 1:1-2:3', title: 'In the beginning', note: 'God makes all things good, and makes man in His image. The week ends in rest.', word: 'bereshit', topic: 'creation' },
      { ref: 'Genesis 12:1-3', title: 'The call of Abraham', note: 'After the fall and the flood, God begins again with one man: in thee shall all the kindred of the earth be blessed.' },
      { ref: 'Exodus 19:1-8', title: 'The covenant at Sinai', note: 'Freed from Egypt, Israel is called to be a kingdom of priests and a holy nation.', topic: 'commandments' },
      { ref: '2 Samuel 7:8-16', title: 'The promise to David', note: 'A son of David whose kingdom will have no end. The angel’s words to Mary echo it.' },
      { ref: 'Jeremiah 31:31-34', title: 'A new covenant', note: 'The law written on the heart. The Last Supper takes up these words.', word: 'diatheke' },
      { ref: 'Luke 24:44-49', title: 'All things must be fulfilled', note: 'The risen Lord opens their minds to understand the Scriptures: the Law, the Prophets and the Psalms are about Him.' },
      { ref: 'Revelation 21:1-7', title: 'Behold, I make all things new', note: 'The last chapters answer the first: a new heaven and a new earth, and God with His people.', topic: 'heaven' },
    ],
  },
  {
    id: 'spirit', title: 'The Holy Spirit', short: 'The Holy Spirit',
    blurb: 'From the Spirit over the waters to Pentecost and the fruits of the Spirit.',
    keys: 'holy spirit holy ghost pentecost confirmation gifts fruits paraclete',
    steps: [
      { ref: 'Genesis 1:1-2', title: 'Over the waters', note: 'At the very beginning, the Spirit of God moved over the waters.' },
      { ref: 'Ezekiel 37:1-14', title: 'The dry bones', note: 'God breathes on a valley of bones and they live: a promise of the Spirit to a people without hope.' },
      { ref: 'Isaiah 11:1-3', title: 'The spirit of wisdom and understanding', note: 'The source of the seven gifts of the Holy Spirit, first said of the Messiah.', topic: 'holy-spirit-gifts' },
      { ref: 'John 14:15-26', title: 'Another Paraclete', note: 'At the Last Supper He promises the Spirit, who will teach them all things.', word: 'paraclete' },
      { ref: 'Acts 2:1-13', title: 'Pentecost', note: 'Wind and fire, and the apostles speaking so that every nation hears. The Church goes out.', topic: 'holy-spirit' },
      { ref: 'Galatians 5:16-25', title: 'The fruit of the Spirit', note: 'The works of the flesh, and the fruit of the Spirit: charity, joy, peace…', topic: 'confirmation' },
    ],
  },
];

export const PATH_BY_ID = Object.fromEntries(PATHS.map((p) => [p.id, p]));
