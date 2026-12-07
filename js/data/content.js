// All editable text lives here. Replace the placeholders with your own words.
// Keep the keys and array shapes intact.

export const roughDayLine = `and its okay
it's just one of those days
you don't have to do everything today
dont let it get to your head : )`;

export const dailyNotes = [
    "i don't need a reason to think about you. you just happen to be my favorite thought.",
    'your voice is still the nicest thing i get to hear all day.',
    "we can talk about literally nothing for hours and i still don't want it to end.",
    "i am lucky to have you. not in a poetic way. in a 'i actually mean it' way.",
    "the way your eyes look at me when you're being soft still gets me.",
    'we skipped the awkward part somehow. we just went straight to being us.',
    "whatever this thing is between us, i wouldn't trade it for anything.",
    "you don't have to be interesting for me to want to talk to you. you just have to be you.",
    'if today felt heavy, put it down for a bit. i am here.',
    'i like that i can tell you the boring stuff and you actually care.',
    'somehow you make even the weird silences feel warm.',
    "i don't say it enough, but i am really glad you are mine.",
    'on the days you doubt yourself, remember that i chose you. every time.',
    'there is no version of this where i am not rooting for you.',
];

export const weatherLines = [
    'today: warm, with a 100% chance of being loved.',
    'today: soft light, low effort, high love.',
    'today: a little cloudy, but you are the sun. obviously.',
    'today: perfect weather for doing absolutely nothing together.',
    'today: mild chaos, followed by forehead kisses.',
    'today: cozy. bring a blanket.',
    'today: 0% chance of me not thinking about you.',
    'today: bright, with a chance of sudden hugs.',
    'today: quiet, warm, and yours.',
    'today: the kind of day that feels better with you in it.',
];

export const reasons = [
    'i love hearing your voice. i do not care what you are saying, i just want to keep listening.',
    'we can talk about literally anything and it never feels like a conversation with an ending.',
    'your eyes. i do not have a better explanation than that.',
    "this weird chemistry we have that i can't explain and honestly don't want to.",
    'we never had an awkward phase. we just somehow landed in the right place.',
    'i am lucky to have you. that is the simplest one and also the biggest one.',
    'the way you stay even when i am being too much.',
    'how you make an ordinary day feel like something actually happened.',
];

export const reminders = [
    'i am lucky to have you ♡',
    "you don't have to earn love here. it is just yours.",
    'we never had an awkward phase, and i think that says everything.',
    'your voice is my favorite sound.',
    'whatever this is, i would not trade it.',
    'i love that we can talk about literally anything.',
    'your eyes. that is the whole line.',
    'this weird chemistry still makes me stupid.',
    'you make ordinary days feel like they count.',
    'i am glad you are mine. quietly, but really.',
    "you don't have to be amazing every day. i am still here.",
    'i would listen to your voice about nothing forever.',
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
        emoji: '😌',
        title: 'okay, silly time',
        body: [
            'if today made you feel too serious, come be ridiculous with me for a minute.',
            'i will tell you the worst joke i know and we can both groan together.',
            'you are my favorite person to be dumb with ♡',
            'also, your laugh is a genuine problem. in the best way.',
        ],
        song: null,
    },
];

export const coupons = [
    { id: 'movie', emoji: '🎬', title: 'discord movie night', description: 'voice channel, screen share, snacks in our own rooms. same movie, same stupid comments.' },
    { id: 'call', emoji: '☎️', title: 'long call', description: 'one call with no time limit and no "i have to go".' },
    { id: 'rant', emoji: '😤', title: 'one free rant', description: 'say everything. i will listen and take your side.' },
    { id: 'kiss', emoji: '😚', title: 'forehead kiss', description: 'every tap adds one. there is no upper limit. i am not counting.' },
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
        message: "okay days are okay too, we dont have to be amazing every single day (and even when you're not trying, you're amazing to me)",
        actions: [
            { label: 'today\'s note', feature: 'daily-note' },
            { label: 'a hug', screen: 'hug' },
        ],
    },
    sad: {
        emoji: '😢',
        label: 'sad',
        message: 'come here baby, i am here for you, you can tell me what is bothering you my love, call me, text me, or just be with me, i am here',
        actions: [
            { label: 'a big hug', screen: 'hug' },
            { label: 'open when...', screen: 'open-when' },
            { label: 'message me ♡', contact: true },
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
        message: 'ohhhh we feeling silly ? lets do something stupid',
        actions: [
            { label: 'a game', feature: 'flappy' },
            { label: 'reasons jar', screen: 'reasons' },
            { label: 'message me ♡', contact: true },
        ],
    },
};

export const hugGifs = [
    'https://media0.giphy.com/media/v1.Y2lkPTc5MGI3NjExdnY4ZG5saHBnMzMwMHVqYXZ0ZmV4dHhsM2tsNWFiYXRzczF0bXhxNSZlcD12MV9naWZzX3NlYXJjaCZjdD1n/axdG5dnKJ9MtO/giphy.gif',
    'https://media2.giphy.com/media/v1.Y2lkPTc5MGI3NjExdnY4ZG5saHBnMzMwMHVqYXZ0ZmV4dHhsM2tsNWFiYXRzczF0bXhxNSZlcD12MV9naWZzX3NlYXJjaCZjdD1n/1FkCqpyObTuo0/giphy.gif',
    'https://media0.giphy.com/media/v1.Y2lkPTc5MGI3NjExdnY4ZG5saHBnMzMwMHVqYXZ0ZmV4dHhsM2tsNWFiYXRzczF0bXhxNSZlcD12MV9naWZzX3NlYXJjaCZjdD1n/Gf54zTxt2QKru/giphy.gif',
    'https://media1.giphy.com/media/v1.Y2lkPTc5MGI3NjExdnY4ZG5saHBnMzMwMHVqYXZ0ZmV4dHhsM2tsNWFiYXRzczF0bXhxNSZlcD12MV9naWZzX3NlYXJjaCZjdD1n/CjzllG1RAnY3K/giphy.gif',
    'https://media3.giphy.com/media/v1.Y2lkPTc5MGI3NjExaXN5dHI4djJ3Ym1zdGZ0enZldmZycGFqbDh1cnBhYngydjJsZ2NxNSZlcD12MV9naWZzX3NlYXJjaCZjdD1n/1rudJ12avYIrSB0hiJ/giphy.gif',
    'https://media3.giphy.com/media/v1.Y2lkPTc5MGI3NjExaXN5dHI4djJ3Ym1zdGZ0enZldmZycGFqbDh1cnBhYngydjJsZ2NxNSZlcD12MV9naWZzX3NlYXJjaCZjdD1n/xMexZDCsE4ynTGefgZ/200.gif',
    'https://media4.giphy.com/media/v1.Y2lkPTc5MGI3NjExaXN5dHI4djJ3Ym1zdGZ0enZldmZycGFqbDh1cnBhYngydjJsZ2NxNSZlcD12MV9naWZzX3NlYXJjaCZjdD1n/KtLmyGP6MZN3FMaAJt/200.gif',
];

export const kissGifs = [
    'https://media0.giphy.com/media/v1.Y2lkPTc5MGI3NjExdWVobGtjNDRmNnAxZHZqYnE5bTJ3MXE4OTZobXZkYjl0bnhhNzZjdCZlcD12MV9naWZzX3NlYXJjaCZjdD1n/W1hd3uXRIbddu/200.gif',
    'https://media2.giphy.com/media/v1.Y2lkPTc5MGI3NjExdWVobGtjNDRmNnAxZHZqYnE5bTJ3MXE4OTZobXZkYjl0bnhhNzZjdCZlcD12MV9naWZzX3NlYXJjaCZjdD1n/naAaDvbAoOYdW/giphy.gif',
    'https://media1.giphy.com/media/v1.Y2lkPTc5MGI3NjExdWVobGtjNDRmNnAxZHZqYnE5bTJ3MXE4OTZobXZkYjl0bnhhNzZjdCZlcD12MV9naWZzX3NlYXJjaCZjdD1n/TFwEi08NRQXao/200.gif',
    'https://media1.giphy.com/media/v1.Y2lkPTc5MGI3NjExdWVobGtjNDRmNnAxZHZqYnE5bTJ3MXE4OTZobXZkYjl0bnhhNzZjdCZlcD12MV9naWZzX3NlYXJjaCZjdD1n/NkyzKz5kEOvNZ6RwD4/giphy.gif',
    'https://media1.giphy.com/media/v1.Y2lkPTc5MGI3NjExdWVobGtjNDRmNnAxZHZqYnE5bTJ3MXE4OTZobXZkYjl0bnhhNzZjdCZlcD12MV9naWZzX3NlYXJjaCZjdD1n/PPEFC1OJZvo2Zs3mrT/giphy.gif',
    'https://media2.giphy.com/media/v1.Y2lkPTc5MGI3NjExOWhkMTFyanNwcjlhcDIzMjlmbGlrYXc4YWkwcWpnaHJwdWVpczVpZSZlcD12MV9naWZzX3NlYXJjaCZjdD1n/wHdGKwzqZGsLK/200.gif',
    'https://media3.giphy.com/media/v1.Y2lkPTc5MGI3NjExOWhkMTFyanNwcjlhcDIzMjlmbGlrYXc4YWkwcWpnaHJwdWVpczVpZSZlcD12MV9naWZzX3NlYXJjaCZjdD1n/12vuLRThqQJZNwYFvj/giphy.gif',
    'https://media3.giphy.com/media/v1.Y2lkPTc5MGI3NjExOWhkMTFyanNwcjlhcDIzMjlmbGlrYXc4YWkwcWpnaHJwdWVpczVpZSZlcD12MV9naWZzX3NlYXJjaCZjdD1n/PBbFIL4bF8uS4/giphy.gif',
    'https://media4.giphy.com/media/v1.Y2lkPTc5MGI3NjExOWhkMTFyanNwcjlhcDIzMjlmbGlrYXc4YWkwcWpnaHJwdWVpczVpZSZlcD12MV9naWZzX3NlYXJjaCZjdD1n/vGui2cVNUAqti/200.gif',
];

export const insideJokes = [
    'we are both very normal about this ♡',
    'the group chat of two',
    'you said what now?',
];
