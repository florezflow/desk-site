const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
document.documentElement.classList.add('js'); // without this script the page shows everything at once

// The sentence: two choices, nine texts that are all in the page already.
const [format, audience, shown] = ['format', 'audience', 'shown'].map(id => document.getElementById(id));
const texts = $$('[data-text]');
const lines = $$('.lines li');
const count = document.getElementById('count');
function choose(event) {
    const wanted = `${format.value} ${audience.value}`;
    texts.forEach((text) => { text.hidden = text.dataset.text !== wanted; });
    // The lines of the release this text is made of light up.
    const used = texts.find(text => !text.hidden).dataset.uses.split(' ');
    lines.forEach((line, n) => line.classList.toggle('off', !used.includes(String(n))));
    count.textContent = `${used.length} of ${lines.length} lines are in this text.`;
    if (event) {
        shown.textContent = `Now showing ${format.selectedOptions[0].textContent} for ${audience.selectedOptions[0].textContent}. ${count.textContent}`;
    }
}
[format, audience].forEach((select) => {
    select.value = select.querySelector('[selected]').value; // browsers keep the choice from before a reload
    select.addEventListener('change', choose);
});
choose();

function press(button, group) {
    group.forEach(other => other.setAttribute('aria-pressed', other === button));
}

// News from others: one of three at a time.
const news = $$('[data-news]');
const picks = $$('[data-shows]');
function read(button) {
    press(button, picks);
    news.forEach((piece) => { piece.hidden = piece.dataset.news !== button.dataset.shows; });
}
picks.forEach(button => button.addEventListener('click', () => read(button)));
read(picks[0]);

// How it works: one step and its picture at a time.
const steps = $$('.steps>li');
const heads = steps.map((step) => {
    const heading = step.querySelector('h3');
    const button = Object.assign(document.createElement('button'), {type: 'button', textContent: heading.textContent});
    heading.replaceChildren(button);
    button.addEventListener('click', () => open(step));
    return button;
});
function open(step) {
    steps.forEach((other, n) => {
        other.classList.toggle('open', other === step);
        heads[n].setAttribute('aria-expanded', other === step);
    });
}
open(steps[0]);

// What happens to a release at each level. "routine" fits the rules; the other one asks customers to act before a date.
const RELEASES = {
    fix: {title: 'Recurring classes an hour late in your calendar: fixed', routine: true},
    action: {title: 'Replace your old website key before 1 March 2027', routine: false}
};
const COMES_IN = ['10:02', 'Your team publishes the release.'];
const LOOKED = 'Desk opens the page like a reader would and checks it.';
function start(level, {routine}) {
    if (level === 'ask') {
        return {line: [COMES_IN, ['10:04', 'Desk has written the update, and asks what the release does not say.'], ['', 'It waits for your yes, as long as you need.', 'hold']],
            part: 'Your part: read it and publish it.', moves: ['yes']};
    }
    const line = [COMES_IN, ['10:04', 'Desk has written the update and checked every statement against the release.']];
    if (!routine) {
        return {line: [...line, ['', 'It stops: customers have to do something before a date.', 'hold']], part: 'Your part: read it and decide. This never goes out by itself.', moves: ['yes']};
    }
    return level === 'tell'
        ? {line: [...line, ['10:05', 'You get a mail: this goes out at 16:00.', 'hold']], part: 'Your part: nothing, or stop it before 16:00.', moves: ['wait', 'stop']}
        : {line: [...line, ['10:05', 'It goes live.', 'live'], ['', LOOKED]], live: 'rule', part: 'Your part: nothing.', moves: ['back']};
}
const MOVES = {
    yes: ['Say yes', () => ({line: [['', 'You say yes. It goes live.', 'live'], ['', LOOKED]], live: 'you', part: 'Done. You approved exactly this text.', moves: ['back', 'again']})],
    wait: ['Let the time run', () => ({line: [['16:00', 'It goes live.', 'live'], ['16:01', LOOKED]], live: 'rule', part: 'Done, without a click from you.', moves: ['back', 'again']})],
    stop: ['Stop it', () => ({line: [['', 'You stop it. Now it waits for your yes.', 'hold']], part: 'Nothing goes out.', moves: ['yes', 'again']})],
    back: ['Take it back', now => ({line: [['', now.live === 'rule' ? 'You take it back. From now on, this source asks you again.' : 'You take it back. The page is gone.', 'hold']], live: null, part: 'Your customers no longer see it.', moves: ['again']})],
    again: ['Start again', null]
};
const [line, page, part, moves, when] = ['line', 'page', 'part', 'moves', 'when'].map(id => document.getElementById(id));
const levels = $$('[name=level]');
const releases = $$('[data-release]');
let now;

function draw(fresh) {
    line.replaceChildren(...now.line.map(([time, words, kind], n) => {
        const item = document.createElement('li');
        const clock = Object.assign(document.createElement('time'), {textContent: time});
        item.append(clock, Object.assign(document.createElement('span'), {textContent: words, className: kind || ''}));
        item.style.setProperty('--n', Math.max(0, n - fresh));
        if (n < fresh) {
            item.style.animation = 'none';
        }
        return item;
    }));
    page.className = now.live ? 'page up' : 'page';
    page.replaceChildren(...now.live
        ? [Object.assign(document.createElement('b'), {textContent: now.title}), Object.assign(document.createElement('span'), {textContent: now.live === 'rule' ? 'Written by AI, published under the rules you set.' : 'Written with AI, approved by you.'})]
        : ['Nothing yet.']);
    part.textContent = now.part;
    moves.replaceChildren(...now.moves.map((name, n) => {
        const button = Object.assign(document.createElement('button'), {type: 'button', textContent: MOVES[name][0], className: n || name === 'back' || name === 'again' ? 'quiet' : ''});
        button.addEventListener('click', () => {
            if (name === 'again') {
                begin();
            } else {
                const next = MOVES[name][1](now);
                const before = now.line.length;
                now = {...now, live: null, ...next, line: [...now.line, ...next.line]};
                draw(before);
            }
            moves.querySelector('button').focus();
        });
        return button;
    }));
}
function begin() {
    const level = levels.find(({checked}) => checked).value;
    const release = RELEASES[releases.find(button => button.getAttribute('aria-pressed') === 'true').dataset.release];
    now = {...start(level, release), title: release.title};
    when.textContent = level === 'ask' ? 'Every new source starts like this.' : 'Your customers can see that AI wrote it and that no person read it before.';
    draw(0);
}
levels.forEach(level => level.addEventListener('change', begin));
releases.forEach(button => button.addEventListener('click', () => {
    press(button, releases);
    begin();
}));
document.getElementById('play').hidden = false;
levels[0].checked = true; // browsers keep the choice from before a reload
begin();
