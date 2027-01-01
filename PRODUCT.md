# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Primary: anyone curious about typing on a different keyboard layout. They may never have heard of Colemak or Dvorak, so layouts and terms need explaining from scratch. Their job: pick a layout to learn and practise it in short lessons until they can type on it.

Also: people who want to type in another language (French or English), and people who want to type faster on the layout they already have. Nobody has to learn a new layout.

## Product Purpose
Keyboard Bilingual teaches a new keyboard layout through structured lessons with live feedback, results and progress tracking. Success means someone can type on the new layout and still type on their old one.

## Positioning
You keep both layouts. You learn a new one without losing the one you already use, practising on the keyboard you already own.

## Operating Context
- Sign up, say what you want to do, answer one or two questions about it, take a test of up to a minute, then set a typing speed goal.
- The dashboard leads with one button to go on with (`nextUp`): the story for those who typed it last, what helps most for those who want to type faster, or else the next lesson. The others are in the menu of that button. Then come the stats in short, what there is besides lessons, and all lessons grouped by topic. A lesson shows the text and an on-screen keyboard, followed by a results page that compares it with the last tries.
- Stats have a page of their own, in the header. The dashboard has four numbers, the speed graph, ten weeks of practice days and a link to it, and no comparison of layouts. The page is about one layout or language at a time (speed and accuracy graphs, missed keys, kinds of practice), then about everything together (speed on each layout and in each language, a year of practice days, latest results). No rankings, and no streaks that start over after a missed day.
- Lessons are made for a physical keyboard. On a phone, tapping the text opens the phone's keyboard, which works but does not teach finger positions.

## Capabilities and Constraints
- Layouts offered: QWERTY, Colemak, Colemak DH, Dvorak and Workman. Each has 63 lessons that only use keys taught so far (some French ones more, for accents): the three rows, letter groups, capitals, punctuation, numbers and mindful lessons, plus three shared speed tests. 14 of them are mindful lessons: calm, connected texts to type slowly (two after each row, eight in the topic Mindful Practice). Their descriptions say what to pay attention to and make no health claims.
- The first login opens the setup, which asks for the goal first. *Learn a new layout*: the layout to learn, the keyboard, a placement test. *Type in another language*: the language, how to type its accents if the keyboard has none, a test in that language (words and accents only for those who know the letters). *Type faster*: the keyboard and a speed test, whose result is the starting point and decides between lessons (under 25 WPM), Weak Keys (under 90% accuracy) and speed tests. The browser is asked for the keyboard, so most people only confirm it. All end with something to start with and a speed goal a little above the test. Nothing is locked, and the test can be skipped. "Just Look Around" goes to the dashboard. Placement tests aren't part of the statistics; the starting point is.
- The goal (`goalOf` in `frontend/src/hooks/goal.js`) decides what the stats are about, layouts or languages. Switch Training is offered there only for a new layout. Settings can change the goal; results are always kept. People from before the question count as learning a new layout if their two layouts differ, and as typing faster otherwise.
- The language someone types in is separate from that of the menus. Lessons have their title and description in the language of the menus.
- A lesson is completed once it was typed to the end, and mastered with the accuracy goal from Settings. Lessons with real words choose new ones each time; patterns, sentences and speed tests stay the same.
- Besides lessons: Switch Training (lines that take turns between the new and the old layout), Weak Keys (words with the keys missed most in the last 30 results), Stories (17 books and short stories whose copyright has ended, with search and sorting; the place and the score are saved after every passage and work in every browser; the clock can be paused, and pauses by itself when the user leaves; Short, Medium and Long decide how much is typed at a time, but places and scores are always about the same passages; a chapter ends with a summary; focus mode hides everything but the text; any passage can be typed again without losing the place) and Word Puzzles (Finger Code and Word Hunt, without a clock; nothing about them is stored).
- Terms used in the product: "learning layout" (the one being learned) and "keyboard layout" (the one on the physical keyboard).
- Typing goes by the place of the key, so UK, US International and other national keyboards count as QWERTY. The on-screen keyboard shows the US characters. Settings and the setup can detect the keyboard layout: the browser says it, or the user presses five keys. People who practise the layout they already have are judged by the character instead: what is printed on their keys is right.
- Built with React, React Bootstrap and Vite.
- The website is a test, not a commercial product. The home and signup pages say so and ask visitors not to sign up yet (`testNotice` in `frontend/src/main.jsx`).
- Everything is free. There is no premium and nothing to buy, so designs must not show prices, upgrades or locked features. The Stripe code is kept but switched off.
- Settings saves each change right away and has a place to try it. Sounds are off until the user switches them on. The on-screen keyboard can outline the next key (never, after a mistake, or always).
- Terms of Use and Privacy Policy (`frontend/src/pages/legal`) stay hidden until `details.js` has a contact email. A new kind of data, cookie or outside service has to be added to the Privacy Policy, with a new `TERMS_VERSION`.
- Background music, custom lessons, notifications and reminders are stored but not built. Settings does not show them.

## Brand Commitments
- Name: Keyboard Bilingual. Website: keyboardbilingual.com.
- Logo: the Talking Key, `frontend/public/logo.svg`. It is a key with the outline of the next key to press, the bump of F and J, and the tail of a speech bubble. `favicon.svg` and `favicon.png` (browser tab) have a thicker bump, so it stays visible when small. `apple-touch-icon.png`, `icon-192.png` and `icon-512.png` are for phone home screens, `share.jpg` for shared links.
- Colours: teal `#00ADB5` and coral `#FF6F61` on charcoal, dark theme only. Text on teal and coral is dark (`#1C1C1C`), because white is too faint on both.
- Each colour has one job. Teal: what to press, what is selected, and progress. Coral: the user's goal, and the landing page. Green, with an icon and words: a goal is reached. Red: a mistake, and the notice on the home and signup pages that this is a test website. Everything else is white or grey on charcoal.
- One main (teal) button per page. Others are grey.
- Motion answers an action or shows where something went. Nothing in the app moves by itself; on the landing page, the letters of the small keyboard move once to show what a layout is. Its first keyboard (`HelloDemo.jsx`) is for the visitor: typing "hello" in a new layout is the argument for signing up. With reduced motion nothing travels.
- The keyboard has one colour per finger. Neighbouring fingers stay apart for colour-blind people, and none is red. Keys that no lesson asks for are grey.

## Evidence on Hand
- The landing page (`frontend/src/pages/introPages/LandingPage.jsx`) shows one testimonial, from Anjali Anjali, which is real (confirmed by the owner). Add others only when they are real too.
- There are no usage numbers, case studies or press quotes. Do not invent any.

## Product Principles
1. Explain layouts to someone who has never heard of them.
2. Show that the old layout is safe. Keeping both is the reason to choose this product.
3. Promise only what works today.
