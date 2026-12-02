// Journeys for a struggle: a vice, and the virtue that answers it. Each step joins a passage of
// Scripture, a saint's writing on that very passage (an entry of the commentary, by its id `w`), a
// chapter of the Imitation of Christ (`im`, 'book-chapter'), and one small thing to try (`try`).
// Psalms in modern numbering. Kept in this browser only; nothing about them leaves the device.

export const JOURNEYS = [
  {
    id: 'pride', vice: 'Pride', virtue: 'Humility', title: 'From pride to humility',
    blurb: 'Pride is the root the saints found under every other sin. Humility is not thinking little of yourself, but seeing yourself truly, as a creature loved by God.',
    keys: 'pride proud vanity vainglory ego arrogance humility self-importance praise',
    steps: [
      { ref: 'Isaiah 14:12-15', title: 'How art thou fallen, O Lucifer', note: 'The Fathers read this taunt against the king of Babylon as the fall of the devil: “I will ascend… I will be like the most High.” Pride began in heaven.', w: 43901, im: '1-2', try: 'Notice once today the wish to be thought well of, and quietly let it go.' },
      { ref: 'Luke 18:9-14', title: 'The Pharisee and the publican', note: 'Both men went up to pray. One listed his virtues; the other could only strike his breast. Only one went home justified.', w: 83030, im: '1-7', try: 'Pray the publican’s prayer slowly, several times: “O God, be merciful to me a sinner.”' },
      { ref: '1 Corinthians 4:6-7', title: 'What hast thou that thou hast not received?', note: 'Every good thing in you is a gift. St. Francis de Sales says not to ignore your gifts, but to thank God for each one.', w: 108070, im: '3-40', try: 'Name three of your gifts, and thank God for each as His.' },
      { ref: 'Luke 14:7-11', title: 'The lowest place', note: 'Advice at a dinner party that turns into a law of the Kingdom: he that humbleth himself shall be exalted.', w: 81612, im: '3-8', try: 'Take the lower place in one small thing: let someone else be right, or go first.' },
      { ref: 'Philippians 2:3-8', title: 'He humbled himself', note: 'The cure for pride is not an idea but a Person: God made Himself a servant, obedient unto death.', w: 118242, im: '2-2', try: 'Do one hidden service today that no one will thank you for.' },
      { ref: 'James 4:6-10', title: 'God resisteth the proud', note: 'And giveth grace to the humble. Humility is the open hand into which grace can be put.', w: 126703, im: '3-4', try: 'Before sleep, give back to God the good you did today, and ask pardon for the rest.' },
      { ref: 'Matthew 11:28-30', title: '“Learn of me, because I am meek, and humble of heart”', note: 'The one virtue He asked us to learn from Him by name. In it, He promises, we find rest.', w: 64242, im: '3-14', try: 'When you are slighted today, say nothing in your own defence, and offer it to Him.' },
    ],
  },
  {
    id: 'envy', vice: 'Envy', virtue: 'Rejoicing in another’s good', title: 'From envy to rejoicing',
    blurb: 'Envy is sorrow at another’s good. It is the sin of Cain and of the devil, and it hurts no one so much as the one who feels it. Its cure is learning to rejoice.',
    keys: 'envy jealousy jealous comparison resentment rivalry covet others success',
    steps: [
      { ref: 'Genesis 4:3-8', title: 'Cain and Abel', note: 'The first murder came from envy over an offering. God warned Cain first: sin is at the door, but thou shalt have dominion over it.', w: 1406, im: '3-22', try: 'Write down one way God has been good to you this week.' },
      { ref: 'Wisdom 2:23-24', title: 'By the envy of the devil', note: 'Death came into the world by envy. St. Cyprian wrote a whole treatise on it to his people in Carthage.', w: 39489, im: '2-3', try: 'When you catch yourself comparing, turn the thought into a prayer for that person.' },
      { ref: '1 Samuel 18:6-9', title: 'Saul did not look on David with a good eye', note: 'A song in the street, and a king could not bear it. St. Basil’s homily on envy takes Saul as its example.', w: 12753, im: '3-42', try: 'Praise someone sincerely today, especially someone you envy.' },
      { ref: 'Matthew 20:1-16', title: 'Is thy eye evil, because I am good?', note: 'The labourers who worked all day received what was promised; what troubled them was the generosity shown to others.', w: 67379, im: '3-58', try: 'Thank God for a good thing given to someone else, as if it were given to you.' },
      { ref: 'Luke 15:25-32', title: 'The elder brother', note: 'The son who never left home would not go in to the feast. “All I have is thine”: the father’s answer to every envious heart.', w: 82132, im: '1-16', try: 'Go into the feast: be glad, out loud, at someone else’s joy.' },
      { ref: '1 Corinthians 13:4-7', title: 'Charity envieth not', note: 'St. John of the Cross warns of a spiritual envy too: being displeased when others are thought holier.', w: 110487, im: '1-14', try: 'Pray for the spiritual progress of someone you are tempted to compare yourself with.' },
      { ref: 'Romans 12:15-16', title: 'Rejoice with them that rejoice', note: 'St. Chrysostom says this is harder than weeping with those who weep, and that is why St. Paul put it first.', w: 106084, im: '3-24', try: 'Rejoice with someone today: congratulate them, and mean it.' },
    ],
  },
  {
    id: 'anger', vice: 'Anger', virtue: 'Meekness', title: 'From anger to meekness',
    blurb: 'Anger can be just; but quick temper, resentment and the wish for revenge darken the soul. Meekness is not weakness: it is strength that has learned to wait.',
    keys: 'anger angry temper rage resentment revenge irritation impatience grudge meekness gentleness patience',
    steps: [
      { ref: 'Matthew 5:21-26', title: 'Whosoever is angry with his brother', note: 'The Lord goes beneath murder to the anger that begins it, and tells us to be reconciled before we bring our gift.', w: 61160, im: '2-3', try: 'If someone has something against you, take one step towards peace today.' },
      { ref: 'Psalm 4:4-5', title: 'Be angry, and sin not', note: 'The psalm the Church prays at night: anger felt, but brought to stillness on one’s bed.', w: 23464, im: '1-11', try: 'Before you answer in anger today, wait, and say a Hail Mary first.' },
      { ref: 'Proverbs 15:1', title: 'A mild answer breaketh wrath', note: 'Practical wisdom: harsh words stir up fury. St. Ephrem compares a gentle word to soft rain.', w: 35495, im: '1-16', try: 'Answer one sharp word today with a gentle one.' },
      { ref: 'Ephesians 4:26-32', title: 'Let not the sun go down upon your anger', note: 'St. Paul lists the family of anger (bitterness, clamour, blasphemy) and its remedy: be kind, merciful, forgiving.', w: 117138, im: '3-19', try: 'Do not let today end with a quarrel unmended, even if only in your heart.' },
      { ref: 'Matthew 18:21-35', title: 'Seventy times seven', note: 'The servant forgiven ten thousand talents would not forgive a hundred pence. Keeping anger in mind, says Chrysostom, wounds yourself.', w: 66899, im: '3-28', try: 'Name, before God, one person you are still angry with, and ask for the grace to forgive.' },
      { ref: 'Romans 12:17-21', title: 'Revenge not yourselves', note: 'Overcome evil by good. Cassian’s abbot Joseph explains “give place to wrath”.', w: 106156, im: '3-46', try: 'Do one kind thing for someone who has wronged you.' },
      { ref: 'Matthew 11:29', title: '“I am meek and humble of heart”', note: 'St. Francis de Sales opens his chapter on gentleness with these words: the two virtues that most draw us to Him.', w: 64249, im: '3-12', try: 'Speak gently today, especially at home.' },
    ],
  },
  {
    id: 'purity', vice: 'Lust', virtue: 'Purity', title: 'Towards purity of heart',
    blurb: 'For anyone who struggles with lust. It begins with what the saints are clear on: to feel a temptation is not to consent to it, and no fall is beyond God’s mercy. Purity is learned, with grace, a day at a time.',
    keys: 'lust purity chastity impurity pornography temptation desire flesh sexual',
    steps: [
      { ref: 'Romans 7:21-25', title: 'Another law in my members', note: 'St. Paul felt the war too. St. Francis de Sales explains that pleasure felt in temptation, against the will, is not sin.', w: 104126, im: '1-13', try: 'Next time you are tempted, do not argue with it or panic: turn your mind to something else at once.' },
      { ref: 'Luke 22:39-46', title: 'Pray, lest ye enter into temptation', note: 'Like children who see a wolf, says de Sales, run straight to your Father.', w: 84629, im: '3-35', try: 'Choose a short prayer now to use the moment temptation comes (“Jesus, help me”).' },
      { ref: '2 Samuel 11:1-5', title: 'David on the roof', note: 'It began at the time kings go to war, with David idle at home. Chrysostom: while the soul is watchful, the body stays pure.', w: 13622, im: '1-6', try: 'Name the time and place you are most often tempted, and plan to be elsewhere, or busy.' },
      { ref: 'Job 31:1', title: 'I made a covenant with my eyes', note: 'St. Gregory calls the senses the windows of the soul. Guarding them is not prudishness but freedom.', w: 21974, im: '2-4', try: 'Make Job’s covenant: one concrete guard on your eyes (your phone, a screen, a habit).' },
      { ref: 'Genesis 39:7-12', title: 'Joseph fled', note: 'He did not stay to argue: he left his garment and ran. In this battle, flight is victory.', w: 3993, im: '3-32', try: 'When it comes, get up and leave: change room, go outside, call someone.' },
      { ref: '1 Corinthians 6:15-20', title: 'Your members are the temple of the Holy Ghost', note: 'Not “abstain”, St. Paul says, but “flee”. And the reason is not shame but dignity: you were bought with a great price.', w: 108553, im: '3-37', try: 'If you have fallen, go to Confession this week, without waiting to feel worthy.' },
      { ref: 'Matthew 5:8', title: 'Blessed are the clean of heart', note: 'For they shall see God. Isaac the Syrian says purity is reached through tears and prayer, and once given, it remains.', w: 60711, im: '3-55', try: 'Thank God for one victory, however small, and begin again tomorrow.' },
    ],
  },
  {
    id: 'gluttony', vice: 'Gluttony', virtue: 'Temperance', title: 'From gluttony to temperance',
    blurb: 'For appetites that rule us: food, drink, comfort. The saints did not despise the body; they freed it, by learning to say no in small things so as to say yes to God.',
    keys: 'gluttony food eating drinking alcohol drunkenness appetite comfort fasting temperance addiction',
    steps: [
      { ref: 'Numbers 11:4-6', title: 'We remember the fish of Egypt', note: 'Fed by manna from heaven, Israel longed for the food of slavery. St. John of the Cross sees here every soul that clings to lesser tastes.', w: 7580, im: '1-6', try: 'Give up one small comfort today and offer it for someone.' },
      { ref: 'Matthew 4:1-4', title: 'Not by bread alone', note: 'The first temptation was hunger. Chrysostom calls fasting a shield against the devil.', w: 60289, im: '3-32', try: 'Keep one meal simple today, and pray before and after it.' },
      { ref: 'Luke 21:34-36', title: 'Lest your hearts be overcharged', note: 'Surfeiting and drunkenness weigh the heart down. Cassian: a heavy body makes heavy prayer.', w: 84238, im: '3-26', try: 'Pray before you eat or drink anything beyond what you need.' },
      { ref: 'Philippians 3:17-21', title: 'Whose god is their belly', note: 'Chrysostom on what we make our god. Our conversation, says St. Paul, is in heaven.', w: 118629, im: '1-11', try: 'Notice what you reach for when you are tired or sad, and reach for God first.' },
      { ref: 'Daniel 1:8-16', title: 'Daniel’s pulse and water', note: 'Young men at a royal court who kept a plain diet, and were the healthier for it.', w: 54146, im: '1-19', try: 'Choose water over something else once today.' },
      { ref: 'Luke 16:19-25', title: 'The rich man who feasted every day', note: 'He is not accused of cruelty, only of feasting while Lazarus lay at his gate. St. Ambrose, from his book on fasting.', w: 82366, im: '3-31', try: 'Give the cost of something you would have bought for yourself to someone in need.' },
      { ref: '1 Corinthians 9:24-27', title: 'I chastise my body', note: 'St. Paul’s image of the athlete: discipline for a crown that does not fade.', w: 109392, im: '3-12', try: 'Choose one small, regular discipline for the coming week, and keep it gently.' },
    ],
  },
  {
    id: 'greed', vice: 'Greed', virtue: 'Generosity', title: 'From greed to generosity',
    blurb: 'For the love of money and things, and the worry that goes with it. The answer of the saints is not contempt for the world, but an open hand.',
    keys: 'greed avarice money wealth possessions materialism shopping covetousness generosity giving',
    steps: [
      { ref: 'Luke 12:13-21', title: 'The rich fool', note: 'He planned bigger barns the night his soul was required of him. St. Ambrose: be rich in God.', w: 35824, im: '1-1', try: 'Give something away today that you would rather keep.' },
      { ref: 'Matthew 6:19-24', title: 'You cannot serve God and mammon', note: 'Where your treasure is, there is your heart. Chrysostom shudders that we put gold beside the name of God.', w: 61973, im: '3-10', try: 'Look honestly at where your money went this week. Is that where your heart is?' },
      { ref: '1 Timothy 6:6-10', title: 'Godliness with contentment', note: 'We brought nothing into this world. The desire of money is the root of all evils.', w: 121926, im: '3-44', try: 'Thank God for what you have, item by item, before wishing for anything more.' },
      { ref: 'Mark 10:17-27', title: 'The rich young man', note: 'Jesus, looking on him, loved him, and he went away sad. With God, Bede notes, it is hard, not impossible.', w: 73441, im: '3-31', try: 'Ask Him plainly what He would have you let go of.' },
      { ref: 'Acts 5:1-5', title: 'Ananias and Sapphira', note: 'They gave, but kept back part and pretended otherwise. Cassian: avarice is not cured by a sum, small or large.', w: 98275, im: '3-16', try: 'Be honest about one thing you hold on to “just in case”.' },
      { ref: 'Hebrews 13:5-6', title: 'Be content with such things as you have', note: 'He did not say possess nothing, says Chrysostom, but be free of covetousness. For He hath said: I will not leave thee.', w: 125972, im: '3-21', try: 'Go a day without buying anything you do not need.' },
      { ref: 'Luke 19:1-10', title: 'Zacchaeus', note: 'A rich man who climbed a tree, and gave half his goods to the poor the same day. His riches brought him to the door of the Kingdom.', w: 83320, im: '3-59', try: 'Plan one regular gift, to the poor or your parish, and begin it.' },
    ],
  },
  {
    id: 'sloth', vice: 'Sloth', virtue: 'Zeal', title: 'From sloth to zeal',
    blurb: 'Sloth is not only laziness: the Fathers called it acedia, a weariness of the soul with God and good things, the restlessness that makes prayer feel pointless. Its cure is faithfulness in small things.',
    keys: 'sloth laziness acedia procrastination boredom lukewarm weariness distraction motivation prayer dry',
    steps: [
      { ref: 'Psalm 91:5-6', title: 'The noonday devil', note: 'The monks of the desert knew the heavy hour after noon, when the cell felt like a prison. Cassian names it acedia.', w: 30882, im: '1-25', try: 'When restlessness comes, stay: finish what you are doing before you move.' },
      { ref: 'Proverbs 6:6-11', title: 'Go to the ant, O sluggard', note: 'A tiny creature that works without being told. St. Ambrose: smallness and weakness are no excuse.', w: 34783, im: '1-11', try: 'Do first the task you have been putting off.' },
      { ref: 'Revelation 3:15-19', title: 'Neither cold nor hot', note: 'The Lord would rather we were one or the other. St. Caesarius warns of small daily negligences.', w: 130164, im: '1-18', try: 'Keep your time of prayer today exactly, however dry it feels.' },
      { ref: 'Matthew 25:14-30', title: 'The buried talent', note: 'The slothful servant was afraid. St. Thomas notes that sloth is often fear in disguise.', w: 69497, im: '3-51', try: 'Use one gift you have been hiding, in a small way, today.' },
      { ref: 'Matthew 26:36-41', title: 'Could you not watch one hour with me?', note: 'The apostles slept in Gethsemane. St. Ambrose: He took on the weariness of my weakness, to give me His joy.', w: 70079, im: '2-9', try: 'Spend fifteen minutes with Him today, even if you only keep Him company.' },
      { ref: 'Hebrews 6:10-12', title: 'Be not slothful, but followers of them', note: 'The saints inherited the promises through faith and patience. Their example is a spur.', w: 124421, im: '3-47', try: 'Read a page about a saint, and do one thing they would have done.' },
      { ref: 'Luke 9:57-62', title: 'No man putting his hand to the plough', note: 'The one who looks back is not fit for the Kingdom. St. Cyril: keep the furrow straight.', w: 79518, im: '1-19', try: 'Make one small resolution for tomorrow, and write it down tonight.' },
    ],
  },
  {
    id: 'anxiety', vice: 'Anxiety', virtue: 'Trust', title: 'From anxiety to trust',
    blurb: 'For worry and fear about tomorrow. Not a sin to be ashamed of, but a burden He asks us to hand over. Trust grows, like any virtue, by practice.',
    keys: 'anxiety worry fear stress nervous panic future control trust peace overwhelmed',
    steps: [
      { ref: 'Matthew 6:25-34', title: 'Be not solicitous', note: 'Look at the birds of the air and the lilies of the field. Sufficient for the day is the evil thereof.', w: 62026, im: '3-39', try: 'Live only today: when tomorrow’s worries come, say “not now, Lord, tomorrow, with You.”' },
      { ref: 'Psalm 119:105-112', title: 'My soul is continually in my hands', note: 'St. Francis de Sales: birds caught in a net tangle themselves by struggling. Go quietly after what you need.', w: 32969, im: '3-17', try: 'Do the next thing calmly and slowly, even if it is urgent.' },
      { ref: 'Psalm 55:22', title: 'Cast thy care upon the Lord', note: 'And he shall sustain thee. Isaac the Syrian: if you believe God cares for you, you need not be anxious.', w: 28620, im: '3-29', try: 'Write down what worries you, and give each one to Him by name.' },
      { ref: '1 Peter 5:6-7', title: 'He hath care of you', note: 'All your solicitude, says de Sales: not only the events but how you feel about them.', w: 127626, im: '3-50', try: 'Pray “Jesus, I trust in You” whenever the worry returns.' },
      { ref: 'Mark 4:35-41', title: 'Master, doth it not concern thee?', note: 'He was asleep in the storm. Chrysostom: He let them feel fear, so they would know the miracle.', w: 72181, im: '3-38', try: 'Tell Him plainly what frightens you, as the disciples did. Then be still.' },
      { ref: 'Matthew 14:25-31', title: 'Peter on the water', note: 'He walked while he looked at Jesus, and sank when he looked at the wind. But even then, “Lord, save me” was enough.', w: 65501, im: '3-59', try: 'When you feel yourself sinking, look up: say “Lord, save me.”' },
      { ref: 'Philippians 4:4-7', title: 'The peace of God which surpasseth all understanding', note: 'Be nothing solicitous; in everything, by prayer and thanksgiving, let your petitions be made known.', w: 118732, im: '3-23', try: 'Thank God for three things before you ask Him for anything.' },
    ],
  },
  {
    id: 'discouragement', vice: 'Discouragement', virtue: 'Hope', title: 'From discouragement to hope',
    blurb: 'For sadness, weariness and the feeling that you will never change. The saints knew it, and the devil uses it more than any sin. Hope is a virtue: it can be chosen even when it cannot be felt.',
    keys: 'discouragement despair sadness depression hopeless failure weariness give up desolation hope',
    steps: [
      { ref: '1 Kings 19:1-8', title: 'Elijah under the juniper tree', note: 'The great prophet asked to die. God did not rebuke him: He let him sleep, and sent an angel with bread.', w: 14823, im: '1-12', try: 'Rest, eat, and let yourself be cared for. Discouragement is often tiredness.' },
      { ref: 'Psalm 42:1-11', title: 'Why art thou sad, O my soul?', note: 'The psalmist talks to his own sadness, and answers it with hope.', w: 27425, im: '2-9', try: 'Say to your soul, out loud if you can: “Hope in God, for I will still give praise to him.”' },
      { ref: 'Lamentations 3:19-26', title: 'His mercies are new every morning', note: 'In the middle of the darkest book, the turn. St. Thomas finds here three answers to despair.', w: 51046, im: '3-30', try: 'Begin tomorrow morning by thanking Him for His mercies, before anything else.' },
      { ref: 'Luke 22:31-34', title: '“I have prayed for thee, that thy faith fail not”', note: 'He knew Peter would fall, and prayed for him beforehand. Bede: so that none of us would despair of pardon.', w: 84541, im: '3-57', try: 'After a fall, do not stay down: ask pardon, and start again at once.' },
      { ref: 'John 21:15-17', title: '“Lovest thou me?”', note: 'Three denials, and three questions by the lake. He did not ask Peter for a promise, only for love.', w: 25453, im: '2-10', try: 'Tell Him simply that you love Him, however weak that love feels.' },
      { ref: '2 Corinthians 4:7-10', title: 'Treasure in earthen vessels', note: 'Perplexed, but not despairing. The weakness is the point: the power is God’s.', w: 112358, im: '3-20', try: 'Offer Him one weakness you are ashamed of, as the very place He can work.' },
      { ref: 'Romans 5:1-5', title: 'Hope confoundeth not', note: 'Tribulation worketh patience, patience trial, and trial hope, because the love of God is poured into our hearts.', w: 103162, im: '3-50', try: 'Write down one way God has brought good out of a past trial.' },
    ],
  },
  {
    id: 'tongue', vice: 'Sins of the tongue', virtue: 'Charity in speech', title: 'Guarding the tongue',
    blurb: 'For gossip, harsh words, rash judgment and talking too much. St. James says the one who does not offend in word is perfect. Few things change a life so quickly as changing how we speak.',
    keys: 'gossip tongue speech judging criticism slander complaining talking words lying',
    steps: [
      { ref: 'James 3:1-12', title: 'The tongue is a fire', note: 'A small member that boasts great things: a bit in a horse’s mouth, a rudder, a spark in a forest.', w: 126600, im: '1-10', try: 'Count, today, how often you speak of someone who is not there.' },
      { ref: 'Proverbs 18:21', title: 'Death and life are in the power of the tongue', note: 'Chrysostom: the tongue lies between us like a sword. You are its master.', w: 35776, im: '3-45', try: 'Before you speak, ask: is it true, is it kind, is it needed?' },
      { ref: 'Psalm 141:3', title: 'Set a watch, O Lord, before my mouth', note: 'St. Francis de Sales on slander: we have three lives, and a good name is one of them. Slander is a kind of murder.', w: 33854, im: '3-28', try: 'Pray this verse each morning this week.' },
      { ref: 'Matthew 7:1-5', title: 'Judge not', note: 'The mote and the beam. St. Augustine on judging hearts we cannot see.', w: 62181, im: '1-14', try: 'When you notice a fault in someone, look for one in yourself first.' },
      { ref: 'Proverbs 10:19', title: 'In the multitude of words there shall not want sin', note: 'St. Augustine turns it into a prayer: that I might speak only in praising Thee.', w: 35166, im: '1-20', try: 'Keep a little silence today: say less than you could.' },
      { ref: 'Matthew 12:34-37', title: 'Every idle word', note: 'Out of the abundance of the heart the mouth speaketh. By thy words thou shalt be justified.', w: 64608, im: '3-24', try: 'If you begin to gossip, stop mid-sentence. It is allowed.' },
      { ref: 'Ephesians 4:29-32', title: 'Speech that ministers grace', note: 'Not only to avoid evil words, but to speak what builds up and gives grace to those who hear.', w: 117109, im: '1-16', try: 'Say one encouraging thing to each person you speak with today.' },
    ],
  },
];

export const JOURNEY_BY_ID = Object.fromEntries(JOURNEYS.map((j) => [j.id, j]));
