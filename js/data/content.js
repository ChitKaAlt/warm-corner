// All editable text lives here. Replace the placeholders with your own words.
// Keep the keys and array shapes intact.

export const roughDayLine = `and its okay
it's just one of those days
you don't have to do everything today
dont let it get to your head : )`;

export const dailyNotes = [
    'today, i hope you felt even a little bit special. you do. ♡',
    'your voice is my favorite sound. that is the whole note.',
    'if today was weird, you still showed up. that is enough.',
    'i like you in lowercase, in caps, and in every font there is.',
    'somewhere in this day, i was thinking about you. probably more than once.',
    'you are allowed to be tired and still be someone i adore.',
    'the little things you tell me are my favorite things to remember.',
    'if nobody else said it nicely today: i am really glad you exist.',
    'i would choose your weird little opinions over a perfect day any time.',
    'you make ordinary hours feel like they are going somewhere.',
    'i hope you ate something good today. if not, we should fix that.',
    'there is a version of us just being very silly on the couch. i am looking forward to it.',
    'you do not have to earn my patience. it is just yours.',
    'okay but genuinely, hearing from you makes any day better.',
];

export const reasons = [
    'the way you laugh at your own joke before you finish telling it',
    'how a two-word reply from you can change my whole mood',
    'that you remember tiny things i forgot i even said',
    'the way you call me out when i am being dumb, but kindly',
    'your 2am voice notes that i have replayed too many times',
    'how you say my name like it is a secret',
    'that you send me the small, boring parts of your day',
    'your opinions about songs that i secretly agree with',
    'the way you pretend not to care and then care the most',
    'that you let me be soft without making it weird',
    'how you turn a normal conversation into an inside joke',
    'the fact that you are still here when i am being a lot',
    'your "okay" that somehow feels like a hug',
    'the way you get excited about tiny things',
    'that you make me want to be a better person quietly',
    'how you can be chaotic and comforting at the same time',
    'the way you look at me when you think i am not looking',
    'that with you, i never feel like i have to perform',
];

export const openWhen = [
    {
        id: 'sad',
        label: 'open when you are sad',
        emoji: '🥺',
        title: 'okay, come here',
        body: [
            'you do not have to explain anything right now.',
            'just know that i am on your side, even from far away.',
            'cry if you need to. i am not going anywhere.',
        ],
        song: null,
    },
    {
        id: 'sleep',
        label: 'open when you cannot sleep',
        emoji: '🌙',
        title: 'still awake, huh',
        body: [
            'same. i am probably awake too, thinking about you.',
            'put the phone down when you are ready. tomorrow can wait.',
            'good night, my favorite person. i will be here in the morning.',
        ],
        song: null,
    },
    {
        id: 'miss',
        label: 'open when you miss me',
        emoji: '♡',
        title: 'i miss you too',
        body: [
            'not in a sad way. in a "i cannot wait to see you" way.',
            'every little thing reminding me of you is accurate.',
            'until then, i am in your phone and in your head. sorry about that.',
        ],
        song: null,
    },
    {
        id: 'stressed',
        label: 'open when you are stressed',
        emoji: '😮‍💨',
        title: 'small breath, big exhale',
        body: [
            'you are allowed to do less today. the world will survive.',
            'one thing at a time. not all of it at once.',
            'text me even if it is just "ugh". i will answer.',
        ],
        song: null,
    },
    {
        id: 'laugh',
        label: 'open when you need to laugh',
        emoji: '🤪',
        title: 'emergency silliness',
        body: [
            'official statement: you are a menace and i am obsessed.',
            'if you are reading this, i am probably being weird somewhere.',
            'please send me a selfie of your face right now. no context needed.',
        ],
        song: null,
    },
];

export const coupons = [
    { id: 'movie', emoji: '🎬', title: 'movie night', description: 'you pick the film. i will never complain about the choice.' },
    { id: 'dessert', emoji: '🍰', title: 'dessert run', description: 'anything you want, no questions, no sharing.' },
    { id: 'call', emoji: '☎️', title: 'long call', description: 'one call with no time limit and no "i have to go".' },
    { id: 'rant', emoji: '😤', title: 'one free rant', description: 'say everything. i will listen and take your side.' },
    { id: 'date', emoji: '💌', title: 'you pick the date', description: 'wherever you want to go. i am just happy to be there.' },
    { id: 'kiss', emoji: '😚', title: 'forehead kiss', description: 'redeemable on sight. no expiry date.' },
];

export const moods = {
    good: {
        emoji: '🥰',
        label: 'good!',
        message: 'my favorite version of you ♡ let us keep this energy.',
        actions: [
            { label: 'get a reason', screen: 'reasons' },
            { label: 'pick a coupon', screen: 'coupons' },
        ],
    },
    meh: {
        emoji: '😶',
        label: 'meh',
        message: 'okay days are okay. you do not have to be amazing every single day.',
        actions: [
            { label: 'today\'s note', feature: 'daily-note' },
            { label: 'a hug', screen: 'hug' },
        ],
    },
    sad: {
        emoji: '😢',
        label: 'sad',
        message: 'come here. i am holding you from right here. you can tell me or you can just sit with me.',
        actions: [
            { label: 'a big hug', screen: 'hug' },
            { label: 'open when...', screen: 'open-when' },
        ],
    },
    anxious: {
        emoji: '😵‍💫',
        label: 'anxious',
        message: 'breathe with me for a second. in... out... you are safe right now.',
        actions: [
            { label: 'quiet room', screen: 'quiet' },
            { label: 'a song', screen: 'music' },
        ],
    },
    tired: {
        emoji: '😴',
        label: 'tired',
        message: 'then rest. i will still be here when you wake up.',
        actions: [
            { label: 'quiet room', screen: 'quiet' },
            { label: 'today\'s note', feature: 'daily-note' },
        ],
    },
    silly: {
        emoji: '🤪',
        label: 'silly',
        message: 'there she is. my favorite chaos. let us do something stupid.',
        actions: [
            { label: 'a game', screen: 'game' },
            { label: 'reasons jar', screen: 'reasons' },
        ],
    },
};

export const insideJokes = [
    'we are both very normal about this ♡',
    'the group chat of two',
    'you said what now?',
];
