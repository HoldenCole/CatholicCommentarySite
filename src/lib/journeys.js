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
      { ref: 'Isaiah 14:12-15', title: 'How art thou fallen, O Lucifer', note: 'The Fathers read this taunt against the king of Babylon as the fall of the devil: “I will ascend… I will be like the most High.” Pride began in heaven.', w: 43901, wa: 'john-cassian', wq: 'And so God, the Creator and Healer of all, knowi', im: '1-2', try: 'Notice once today the wish to be thought well of, and quietly let it go.' },
      { ref: 'Luke 18:9-14', title: 'The Pharisee and the publican', note: 'Both men went up to pray. One listed his virtues; the other could only strike his breast. Only one went home justified.', w: 83030, wa: 'john-chrysostom', wq: '(de Inc. Dei Nat. Hom. 5.) This parable represen', im: '1-7', try: 'Pray the publican’s prayer slowly, several times: “O God, be merciful to me a sinner.”' },
      { ref: '1 Corinthians 4:6-7', title: 'What hast thou that thou hast not received?', note: 'Every good thing in you is a gift. St. Francis de Sales says not to ignore your gifts, but to thank God for each one.', w: 108070, wa: 'francis-de-sales', wq: 'TO you however, my daughter, I would teach a dee', im: '3-40', try: 'Name three of your gifts, and thank God for each as His.' },
      { ref: 'Luke 14:7-11', title: 'The lowest place', note: 'Advice at a dinner party that turns into a law of the Kingdom: he that humbleth himself shall be exalted.', w: 81612, wa: 'cyril-of-alexandria', wq: 'A modest mind therefore is a great and surpassin', im: '3-8', try: 'Take the lower place in one small thing: let someone else be right, or go first.' },
      { ref: 'Philippians 2:3-8', title: 'He humbled himself', note: 'The cure for pride is not an idea but a Person: God made Himself a servant, obedient unto death.', w: 118242, wa: 'john-chrysostom', wq: 'Learn ye what humility is, ye who have a devilis', im: '2-2', try: 'Do one hidden service today that no one will thank you for.' },
      { ref: 'James 4:6-10', title: 'God resisteth the proud', note: 'And giveth grace to the humble. Humility is the open hand into which grace can be put.', w: 126703, wa: 'bonaventure', wq: 'Humility preserves this return and connection, a', im: '3-4', try: 'Before sleep, give back to God the good you did today, and ask pardon for the rest.' },
      { ref: 'Matthew 11:28-30', title: '“Learn of me, because I am meek, and humble of heart”', note: 'The one virtue He asked us to learn from Him by name. In it, He promises, we find rest.', w: 64242, wa: 'isaac-of-nineveh', wq: 'In the humble there is never violence nor terror', im: '3-14', try: 'When you are slighted today, say nothing in your own defence, and offer it to Him.' },
    ],
  },
  {
    id: 'envy', vice: 'Envy', virtue: 'Rejoicing in another’s good', title: 'From envy to rejoicing',
    blurb: 'Envy is sorrow at another’s good. It is the sin of Cain and of the devil, and it hurts no one so much as the one who feels it. Its cure is learning to rejoice.',
    keys: 'envy jealousy jealous comparison resentment rivalry covet others success',
    steps: [
      { ref: 'Genesis 4:3-8', title: 'Cain and Abel', note: 'The first murder came from envy over an offering. God warned Cain first: sin is at the door, but thou shalt have dominion over it.', w: 1406, wa: 'clement-of-rome', wq: 'Every kind of honour and happiness was bestowed ', im: '3-22', try: 'Write down one way God has been good to you this week.' },
      { ref: 'Wisdom 2:23-24', title: 'By the envy of the devil', note: 'Death came into the world by envy. St. John Cassian: envy is harder to cure than any other fault, for it hates even kindness.', w: 36277, wa: 'john-cassian', wq: 'However you should know that the evil of envy is', im: '2-3', try: 'When you catch yourself comparing, turn the thought into a prayer for that person.' },
      { ref: '1 Samuel 18:6-9', title: 'Saul did not look on David with a good eye', note: 'A song in the street, and a king could not bear it. Haydock: the proud cannot bear to hear others praised.', w: 10656, wa: 'haydock', wq: 'A thousand. These women were guilty of an indisc', im: '3-42', try: 'Praise someone sincerely today, especially someone you envy.' },
      { ref: 'Matthew 20:1-16', title: 'Is thy eye evil, because I am good?', note: 'The labourers who worked all day received what was promised; what troubled them was the generosity shown to others.', w: 67379, wa: 'jerome', wq: 'The kingdom of heaven is like a householder who ', im: '3-58', try: 'Thank God for a good thing given to someone else, as if it were given to you.' },
      { ref: 'Luke 15:25-32', title: 'The elder brother', note: 'The son who never left home would not go in to the feast. “All I have is thine”: the father’s answer to every envious heart.', w: 82132, wa: 'ambrose-of-milan', wq: 'There follows the passage teaching that we ought', im: '1-16', try: 'Go into the feast: be glad, out loud, at someone else’s joy.' },
      { ref: '1 Corinthians 13:4-7', title: 'Charity envieth not', note: 'St. John of the Cross warns of a spiritual envy too: being displeased when others are thought holier.', w: 110487, wa: 'john-of-the-cross', wq: 'WITH respect likewise to the other two vices, wh', im: '1-14', try: 'Pray for the spiritual progress of someone you are tempted to compare yourself with.' },
      { ref: 'Romans 12:15-16', title: 'Rejoice with them that rejoice', note: 'St. Chrysostom says this is harder than weeping with those who weep, and that is why St. Paul put it first.', w: 106084, wa: 'john-chrysostom', wq: '"Rejoice with them that do rejoice, and weep wit', im: '3-24', try: 'Rejoice with someone today: congratulate them, and mean it.' },
    ],
  },
  {
    id: 'anger', vice: 'Anger', virtue: 'Meekness', title: 'From anger to meekness',
    blurb: 'Anger can be just; but quick temper, resentment and the wish for revenge darken the soul. Meekness is not weakness: it is strength that has learned to wait.',
    keys: 'anger angry temper rage resentment revenge irritation impatience grudge meekness gentleness patience',
    steps: [
      { ref: 'Matthew 5:21-26', title: 'Whosoever is angry with his brother', note: 'The Lord goes beneath murder to the anger that begins it, and tells us to be reconciled before we bring our gift.', w: 61160, wa: 'john-cassian', wq: 'But you should know that in this, which is found', im: '2-3', try: 'If someone has something against you, take one step towards peace today.' },
      { ref: 'Psalm 4:4-5', title: 'Be angry, and sin not', note: 'The psalm the Church prays at night: anger felt, but brought to stillness on one’s bed.', w: 20297, wa: 'ambrosiaster', wq: 'Be angry and do not sin. Since one cannot be for', im: '1-11', try: 'Before you answer in anger today, wait, and say a Hail Mary first.' },
      { ref: 'Proverbs 15:1', title: 'A mild answer breaketh wrath', note: 'Practical wisdom: harsh words stir up fury. St. Bede: whoever takes a rebuke humbly is already near pardon.', w: 32877, wa: 'bede', wq: 'A soft answer turns away wrath, etc. He who humb', im: '1-16', try: 'Answer one sharp word today with a gentle one.' },
      { ref: 'Ephesians 4:26-32', title: 'Let not the sun go down upon your anger', note: 'St. Paul lists the family of anger (bitterness, clamour, blasphemy) and its remedy: be kind, merciful, forgiving.', w: 117138, wa: 'jerome', wq: 'Let all bitterness, and rage, and anger, and cla', im: '3-19', try: 'Do not let today end with a quarrel unmended, even if only in your heart.' },
      { ref: 'Matthew 18:21-35', title: 'Seventy times seven', note: 'The servant forgiven ten thousand talents would not forgive a hundred pence. Keeping anger in mind, says Chrysostom, wounds yourself.', w: 66899, wa: 'john-chrysostom', wq: 'What then means the parable? "So likewise shall ', im: '3-28', try: 'Name, before God, one person you are still angry with, and ask for the grace to forgive.' },
      { ref: 'Romans 12:17-21', title: 'Revenge not yourselves', note: 'Overcome evil by good. Cassian’s abbot Joseph explains “give place unto wrath”.', w: 106156, wa: 'john-cassian', wq: 'Something of the same kind too is this which is ', im: '3-46', try: 'Do one kind thing for someone who has wronged you.' },
      { ref: 'Matthew 11:29', title: '“I am meek and humble of heart”', note: 'St. Francis de Sales opens his chapter on gentleness with these words: the two virtues that most draw us to Him.', w: 64249, wa: 'francis-de-sales', wq: 'THE holy Chrism, used by the Church according to', im: '3-12', try: 'Speak gently today, especially at home.' },
    ],
  },
  {
    id: 'purity', vice: 'Lust', virtue: 'Purity', title: 'Towards purity of heart',
    blurb: 'For anyone who struggles with lust. It begins with what the saints are clear on: to feel a temptation is not to consent to it, and no fall is beyond God’s mercy. Purity is learned, with grace, a day at a time.',
    keys: 'lust purity chastity impurity pornography temptation desire flesh sexual',
    steps: [
      { ref: 'Romans 7:21-25', title: 'Another law in my members', note: 'St. Paul felt the war too. St. Francis de Sales explains that pleasure felt in temptation, against the will, is not sin.', w: 104126, wa: 'francis-de-sales', wq: 'But again, as to the pleasure which may be taken', im: '1-13', try: 'Next time you are tempted, do not argue with it or panic: turn your mind to something else at once.' },
      { ref: 'Luke 22:39-46', title: 'Pray, lest ye enter into temptation', note: 'Like children who see a wolf, says de Sales, run straight to your Father.', w: 84629, wa: 'francis-de-sales', wq: 'SO soon as you feel yourself anywise tempted, do', im: '3-35', try: 'Choose a short prayer now to use the moment temptation comes (“Jesus, help me”).' },
      { ref: '2 Samuel 11:1-5', title: 'David on the roof', note: 'It began at the time kings go to war, with David idle at home. St. Jerome: even in his own house a man cannot use his eyes without danger.', w: 11418, wa: 'jerome', wq: 'David was a man after God\'s own heart, and his l', im: '1-6', try: 'Name the time and place you are most often tempted, and plan to be elsewhere, or busy.' },
      { ref: 'Job 31:1', title: 'I made a covenant with my eyes', note: 'St. Gregory calls the senses the windows of the soul. Guarding them is not prudishness but freedom.', w: 21974, wa: 'gregory-the-dialogist', wq: 'I made a covenant with mine eyes that I should n', im: '2-4', try: 'Make Job’s covenant: one concrete guard on your eyes (your phone, a screen, a habit).' },
      { ref: 'Genesis 39:7-12', title: 'Joseph fled', note: 'He did not stay to argue: he left his garment and ran. In this battle, flight is victory.', w: 3339, wa: 'ambrose-of-milan', wq: 'And she said to him: Sleep with me. The first we', im: '3-32', try: 'When it comes, get up and leave: change room, go outside, call someone.' },
      { ref: '1 Corinthians 6:15-20', title: 'Your members are the temple of the Holy Ghost', note: 'Not “abstain”, St. Paul says, but “fly”: “Fly fornication.” And the reason is not shame but dignity: you were bought with a great price.', w: 108553, wa: 'john-chrysostom', wq: '"Flee fornication." He said not, "abstain from f', im: '3-37', try: 'If you have fallen, go to Confession this week, without waiting to feel worthy.' },
      { ref: 'Matthew 5:8', title: 'Blessed are the clean of heart', note: 'For they shall see God. Isaac the Syrian says purity is reached through tears and prayer, and once given, it remains.', w: 60711, wa: 'isaac-of-nineveh', wq: 'If we come to solitude, we can also get accustom', im: '3-55', try: 'Thank God for one victory, however small, and begin again tomorrow.' },
    ],
  },
  {
    id: 'gluttony', vice: 'Gluttony', virtue: 'Temperance', title: 'From gluttony to temperance',
    blurb: 'For appetites that rule us: food, drink, comfort. The saints did not despise the body; they freed it, by learning to say no in small things so as to say yes to God.',
    keys: 'gluttony food eating drinking alcohol drunkenness appetite comfort fasting temperance addiction',
    steps: [
      { ref: 'Numbers 11:4-6', title: 'We remember the fish of Egypt', note: 'Fed by manna from heaven, Israel longed for the food of slavery. St. John of the Cross sees here every soul that clings to lesser tastes.', w: 7580, wa: 'john-of-the-cross', wq: '3. Of this we have a figure in Exodus, wherein w', im: '1-6', try: 'Give up one small comfort today and offer it for someone.' },
      { ref: 'Matthew 4:1-4', title: 'Not by bread alone', note: 'The first temptation was hunger. Chrysostom calls fasting a shield against the devil.', w: 60289, wa: 'john-chrysostom', wq: 'Having then found Him in the wilderness, and in ', im: '3-32', try: 'Keep one meal simple today, and pray before and after it.' },
      { ref: 'Luke 21:34-36', title: 'Lest your hearts be overcharged', note: 'Surfeiting and drunkenness weigh the heart down. Cassian: a heavy body makes heavy prayer.', w: 84238, wa: 'john-cassian', wq: 'For the nature of the soul is not inaptly compar', im: '3-26', try: 'Pray before you eat or drink anything beyond what you need.' },
      { ref: 'Philippians 3:17-21', title: 'Whose god is their belly', note: 'Chrysostom on what we make our god. Our conversation, says St. Paul, is in heaven.', w: 118629, wa: 'john-chrysostom', wq: '"Whose God," saith he, "is the belly." For this ', im: '1-11', try: 'Notice what you reach for when you are tired or sad, and reach for God first.' },
      { ref: 'Daniel 1:8-16', title: 'Daniel’s pulse and water', note: 'Young men at a royal court who kept a plain diet, and were the healthier for it.', w: 49478, wa: 'jerome', wq: 'And Daniel, who might have had rich food from th', im: '1-19', try: 'Choose water over something else once today.' },
      { ref: 'Luke 16:19-25', title: 'The rich man who feasted every day', note: 'He is not accused of cruelty, only of feasting while Lazarus lay at his gate. St. Ambrose, from his book on fasting.', w: 82366, wa: 'ambrose-of-milan', wq: 'Not very long did his intemperance delight that ', im: '3-31', try: 'Give the cost of something you would have bought for yourself to someone in need.' },
      { ref: '1 Corinthians 9:24-27', title: 'I chastise my body', note: 'St. Paul’s image of the athlete: discipline for a crown that does not fade.', w: 109392, wa: 'john-chrysostom', wq: '"But I buffet my body, and bring it into bondage', im: '3-12', try: 'Choose one small, regular discipline for the coming week, and keep it gently.' },
    ],
  },
  {
    id: 'greed', vice: 'Greed', virtue: 'Generosity', title: 'From greed to generosity',
    blurb: 'For the love of money and things, and the worry that goes with it. The answer of the saints is not contempt for the world, but an open hand.',
    keys: 'greed avarice money wealth possessions materialism shopping covetousness generosity giving',
    steps: [
      { ref: 'Luke 12:13-21', title: 'The rich fool', note: 'He planned bigger barns the night his soul was required of him. St. Ambrose: be rich in God.', w: 35824, wa: 'ambrose-of-milan', wq: 'You do not know, O man, how to pile up riches. I', im: '1-1', try: 'Give something away today that you would rather keep.' },
      { ref: 'Matthew 6:19-24', title: 'You cannot serve God and mammon', note: 'Where your treasure is, there is your heart. Chrysostom shudders that we put gold beside the name of God.', w: 61973, wa: 'john-chrysostom', wq: 'Having thus, you see, spoken generally, that He ', im: '3-10', try: 'Look honestly at where your money went this week. Is that where your heart is?' },
      { ref: '1 Timothy 6:6-10', title: 'Godliness with contentment', note: 'We brought nothing into this world. The desire of money is the root of all evils.', w: 121926, wa: 'thomas-aquinas', wq: 'Then when he says, for the desire of money is th', im: '3-44', try: 'Thank God for what you have, item by item, before wishing for anything more.' },
      { ref: 'Mark 10:17-27', title: 'The rich young man', note: 'Jesus, looking on him, loved him, and he went away sad. With God, Bede notes, it is hard, not impossible.', w: 73441, wa: 'bede', wq: 'Little children, how difficult it is for those w', im: '3-31', try: 'Ask Him plainly what He would have you let go of.' },
      { ref: 'Acts 5:1-5', title: 'Ananias and Sapphira', note: 'They gave, but kept back part and pretended otherwise. Cassian: avarice is not cured by a sum, small or large.', w: 98275, wa: 'john-cassian', wq: 'Lastly, the chief of the apostles, taught by the', im: '3-16', try: 'Be honest about one thing you hold on to “just in case”.' },
      { ref: 'Hebrews 13:5-6', title: 'Be content with such things as you have', note: 'He did not say possess nothing, says Chrysostom, but be free of covetousness. For He hath said: I will not leave thee.', w: 125972, wa: 'john-chrysostom', wq: '"Let your conversation be without covetousness,"', im: '3-21', try: 'Go a day without buying anything you do not need.' },
      { ref: 'Luke 19:1-10', title: 'Zacchaeus', note: 'A rich man who climbed a tree, and gave half his goods to the poor the same day. His riches brought him to the door of the Kingdom.', w: 76893, wa: 'ambrose-of-milan', wq: 'Zacchaeus was little of stature, that is, he was', im: '3-59', try: 'Plan one regular gift, to the poor or your parish, and begin it.' },
    ],
  },
  {
    id: 'sloth', vice: 'Sloth', virtue: 'Zeal', title: 'From sloth to zeal',
    blurb: 'Sloth is not only laziness: the Fathers called it acedia, a weariness of the soul with God and good things, the restlessness that makes prayer feel pointless. Its cure is faithfulness in small things.',
    keys: 'sloth laziness acedia procrastination boredom lukewarm weariness distraction motivation prayer dry',
    steps: [
      { ref: 'Psalm 91:5-6', title: 'The noonday devil', note: 'The monks of the desert knew the heavy hour after noon, when the cell felt like a prison. Cassian names it acedia.', w: 30882, wa: 'john-cassian', wq: 'Our sixth combat is with what the Greeks call a0', im: '1-25', try: 'When restlessness comes, stay: finish what you are doing before you move.' },
      { ref: 'Proverbs 6:6-11', title: 'Go to the ant, O sluggard', note: 'A tiny creature that works without being told. St. Ambrose: smallness and weakness are no excuse.', w: 34783, wa: 'ambrose-of-milan', wq: 'There is in the nature of quadrupeds something w', im: '1-11', try: 'Do first the task you have been putting off.' },
      { ref: 'Revelation 3:15-19', title: 'Neither cold nor hot', note: 'The Lord would rather we were one or the other. St. Bede: the lukewarm know the Lord’s will and do not do it.', w: 116922, wa: 'bede', wq: 'I know your works, that you are neither cold nor', im: '1-18', try: 'Keep your time of prayer today exactly, however dry it feels.' },
      { ref: 'Matthew 25:14-30', title: 'The buried talent', note: 'The slothful servant was afraid. St. Thomas notes that sloth is often fear in disguise.', w: 69497, wa: 'thomas-aquinas', wq: 'And his lord answering said to him. Here the con', im: '3-51', try: 'Use one gift you have been hiding, in a small way, today.' },
      { ref: 'Matthew 26:36-41', title: 'Could you not watch one hour with me?', note: 'The apostles slept in Gethsemane. St. Ambrose: He took on the weariness of my weakness, to give me His joy.', w: 70079, wa: 'ambrose-of-milan', wq: 'Father, if it is possible, take this cup from me', im: '2-9', try: 'Spend fifteen minutes with Him today, even if you only keep Him company.' },
      { ref: 'Hebrews 6:10-12', title: 'Be not slothful, but followers of them', note: 'The saints inherited the promises through faith and patience. Their example is a spur.', w: 124421, wa: 'john-chrysostom', wq: 'Why then did we say these things? "But we desire', im: '3-47', try: 'Read a page about a saint, and do one thing they would have done.' },
      { ref: 'Luke 9:57-62', title: 'No man putting his hand to the plough', note: 'The one who looks back is not fit for the Kingdom. St. Cyril: keep the furrow straight.', w: 79518, wa: 'cyril-of-alexandria', wq: 'But He, as it were by gentle reproofs, corrected', im: '1-19', try: 'Make one small resolution for tomorrow, and write it down tonight.' },
    ],
  },
  {
    id: 'anxiety', vice: 'Anxiety', virtue: 'Trust', title: 'From anxiety to trust',
    blurb: 'For worry and fear about tomorrow. Not a sin to be ashamed of, but a burden He asks us to hand over. Trust grows, like any virtue, by practice.',
    keys: 'anxiety worry fear stress nervous panic future control trust peace overwhelmed',
    steps: [
      { ref: 'Matthew 6:25-34', title: 'Be not solicitous', note: 'Look at the birds of the air and the lilies of the field. Sufficient for the day is the evil thereof.', w: 62026, wa: 'thomas-aquinas', wq: 'Therefore I say to you. After the Lord had shown', im: '3-39', try: 'Live only today: when tomorrow’s worries come, say “not now, Lord, tomorrow, with You.”' },
      { ref: 'Psalm 119:105-112', title: 'My soul is continually in my hands', note: 'St. Francis de Sales: birds caught in a net tangle themselves by struggling. Go quietly after what you need.', w: 32969, wa: 'francis-de-sales', wq: 'Anxiety arises from an unregulated desire to be ', im: '3-17', try: 'Do the next thing calmly and slowly, even if it is urgent.' },
      { ref: 'Psalm 55:22', title: 'Cast thy care upon the Lord', note: 'And he shall sustain thee. Isaac the Syrian: if you believe God cares for you, you need not be anxious.', w: 28620, wa: 'isaac-of-nineveh', wq: 'If it is certain to thee and thou believest that', im: '3-29', try: 'Write down what worries you, and give each one to Him by name.' },
      { ref: '1 Peter 5:6-7', title: 'He hath care of you', note: 'All your solicitude, says de Sales: not only the events but how you feel about them.', w: 127626, wa: 'francis-de-sales', wq: 'Thus should we be, Theotimus, pliable and tracta', im: '3-50', try: 'Pray “Jesus, I trust in You” whenever the worry returns.' },
      { ref: 'Mark 4:35-41', title: 'Master, doth it not concern thee?', note: 'He was asleep in the storm. Chrysostom: He let them feel fear, so they would know the miracle.', w: 72181, wa: 'john-chrysostom', wq: '(Hom. in Matt. 28) The Lord took the disciples i', im: '3-38', try: 'Tell Him plainly what frightens you, as the disciples did. Then be still.' },
      { ref: 'Matthew 14:25-31', title: 'Peter on the water', note: 'He walked while he looked at Jesus, and sank when he looked at the wind. But even then, “Lord, save me” was enough.', w: 65501, wa: 'john-chrysostom', wq: '"When the disciples," it is said, "saw Him walki', im: '3-59', try: 'When you feel yourself sinking, look up: say “Lord, save me.”' },
      { ref: 'Philippians 4:4-7', title: 'The peace of God which surpasseth all understanding', note: 'Be nothing solicitous; in everything, by prayer and thanksgiving, let your petitions be made known.', w: 118732, wa: 'john-chrysostom', wq: '"And the peace of God which passeth all understa', im: '3-23', try: 'Thank God for three things before you ask Him for anything.' },
    ],
  },
  {
    id: 'discouragement', vice: 'Discouragement', virtue: 'Hope', title: 'From discouragement to hope',
    blurb: 'For sadness, weariness and the feeling that you will never change. The saints knew it, and the devil uses it more than any sin. Hope is a virtue: it can be chosen even when it cannot be felt.',
    keys: 'discouragement despair sadness depression hopeless failure weariness give up desolation hope',
    steps: [
      { ref: '1 Kings 19:1-8', title: 'Elijah under the juniper tree', note: 'The great prophet asked to die. God did not rebuke him: He let him sleep, and sent an angel with bread.', w: 12406, wa: 'jerome', wq: 'When Elijah, in his flight from Jezebel, lay wea', im: '1-12', try: 'Rest, eat, and let yourself be cared for. Discouragement is often tiredness.' },
      { ref: 'Psalm 42:1-11', title: 'Why art thou sad, O my soul?', note: 'The psalmist talks to his own sadness, and answers it with hope.', w: 27425, wa: 'augustine-of-hippo', wq: 'But seeing, brethren, so long as “we are at home', im: '2-9', try: 'Say to your soul, out loud if you can: “Hope in God, for I will still give praise to him.”' },
      { ref: 'Lamentations 3:19-26', title: 'His mercies are new every morning', note: 'In the middle of the darkest book, the turn. St. Thomas finds here three answers to despair.', w: 51046, wa: 'thomas-aquinas', wq: 'Here is indicated arguments to wipe out despair.', im: '3-30', try: 'Begin tomorrow morning by thanking Him for His mercies, before anything else.' },
      { ref: 'Luke 22:31-34', title: '“I have prayed for thee, that thy faith fail not”', note: 'He knew Peter would fall, and prayed for him beforehand. Bede: so that none of us would despair of pardon.', w: 84541, wa: 'bede', wq: '"And when you have turned back, strengthen your ', im: '3-57', try: 'After a fall, do not stay down: ask pardon, and start again at once.' },
      { ref: 'John 21:15-17', title: '“Lovest thou me?”', note: 'Three denials, and three questions by the lake. He did not ask Peter for a promise, only for love.', w: 25453, wa: 'ambrose-of-milan', wq: 'Who, then, has concealed and covered more than h', im: '2-10', try: 'Tell Him simply that you love Him, however weak that love feels.' },
      { ref: '2 Corinthians 4:7-10', title: 'Treasure in earthen vessels', note: 'Perplexed, but not despairing. The weakness is the point: the power is God’s.', w: 112358, wa: 'john-chrysostom', wq: '"We are pressed on every side, yet not straitene', im: '3-20', try: 'Offer Him one weakness you are ashamed of, as the very place He can work.' },
      { ref: 'Romans 5:1-5', title: 'Hope confoundeth not', note: 'Tribulation worketh patience, patience trial, and trial hope, because the love of God is poured into our hearts.', w: 103162, wa: 'john-chrysostom', wq: 'Tribulations; that is, are so far from confuting', im: '3-50', try: 'Write down one way God has brought good out of a past trial.' },
    ],
  },
  {
    id: 'tongue', vice: 'Sins of the tongue', virtue: 'Charity in speech', title: 'Guarding the tongue',
    blurb: 'For gossip, harsh words, rash judgment and talking too much. St. James says the one who does not offend in word is perfect. Few things change a life so quickly as changing how we speak.',
    keys: 'gossip tongue speech judging criticism slander complaining talking words lying',
    steps: [
      { ref: 'James 3:1-12', title: 'The tongue is a fire', note: 'A small member that boasts great things: a bit in a horse’s mouth, a rudder, a spark in a forest.', w: 126600, wa: 'bede', wq: 'And the tongue is a fire, a world of iniquity. T', im: '1-10', try: 'Count, today, how often you speak of someone who is not there.' },
      { ref: 'Proverbs 18:21', title: 'Death and life are in the power of the tongue', note: 'St. Bonaventure: had Eve kept silent, the devil would have had no opening. The tongue is yours to master.', w: 33114, wa: 'bonaventure', wq: '"Death and life are in the power of the tongue."', im: '3-45', try: 'Before you speak, ask: is it true, is it kind, is it needed?' },
      { ref: 'Psalm 141:3', title: 'Set a watch, O Lord, before my mouth', note: 'St. Francis de Sales on slander: we have three lives, and a good name is one of them. Slander is a kind of murder.', w: 33854, wa: 'francis-de-sales', wq: 'He who unjustly takes away his neighbour’s good ', im: '3-28', try: 'Pray this verse each morning this week.' },
      { ref: 'Matthew 7:1-5', title: 'Judge not', note: 'The mote and the beam. St. John Chrysostom: set a bridle upon thy mouth, and correct others first by your own example.', w: 56672, wa: 'john-chrysostom', wq: '"For with what measure ye mete," He saith, "it s', im: '1-14', try: 'When you notice a fault in someone, look for one in yourself first.' },
      { ref: 'Proverbs 10:19', title: 'In the multitude of words there shall not want sin', note: 'St. Augustine turns it into a prayer: that I might speak only in praising Thee.', w: 35166, wa: 'augustine-of-hippo', wq: 'I know it is written, "In the multitude of speec', im: '1-20', try: 'Keep a little silence today: say less than you could.' },
      { ref: 'Matthew 12:34-37', title: 'Every idle word', note: 'Out of the abundance of the heart the mouth speaketh. By thy words thou shalt be justified.', w: 64608, wa: 'john-chrysostom', wq: '"For by thy words thou shall be justified, and b', im: '3-24', try: 'If you begin to gossip, stop mid-sentence. It is allowed.' },
      { ref: 'Ephesians 4:29-32', title: 'Speech that ministers grace', note: 'Not only to avoid evil words, but to speak what builds up and gives grace to those who hear.', w: 117109, wa: 'jerome', wq: 'Let no evil speech proceed out of your mouth. Bu', im: '1-16', try: 'Say one encouraging thing to each person you speak with today.' },
    ],
  },
];

export const JOURNEY_BY_ID = Object.fromEntries(JOURNEYS.map((j) => [j.id, j]));
