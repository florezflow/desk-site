const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
document.documentElement.classList.add('js'); // without this script the page shows everything at once

// Three releases, one at a time.
const tabs = $$('[role=tab]');
function open(tab, focus) {
    for (const other of tabs) {
        const chosen = other === tab;
        other.setAttribute('aria-selected', chosen);
        other.tabIndex = chosen ? 0 : -1;
        document.getElementById(other.getAttribute('aria-controls')).hidden = !chosen;
    }
    if (focus) {
        tab.focus();
    }
}
tabs.forEach((tab, n) => {
    const panel = document.getElementById(tab.getAttribute('aria-controls'));
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    tab.addEventListener('click', () => open(tab));
    tab.addEventListener('keydown', ({key}) => {
        const step = {ArrowRight: 1, ArrowLeft: -1}[key];
        if (step) {
            open(tabs.at((n + step) % tabs.length), true);
        }
    });
});
document.querySelector('.tabs').hidden = false;
open(tabs[0]);

function press(button, group) {
    group.forEach(other => other.setAttribute('aria-pressed', other === button));
}
const views = $$('[data-view]');
views.forEach((button) => {
    button.parentElement.hidden = false;
    button.addEventListener('click', () => { // the choice holds for all three releases
        views.forEach(other => other.setAttribute('aria-pressed', other.dataset.view === button.dataset.view));
        $$('.frame').forEach(frame => frame.classList.toggle('as-mail', button.dataset.view === 'mail'));
    });
});

// A doubt shows its sentence in the text, and the sentence opens its doubt.
$$('details[data-doubt]').forEach((doubt) => {
    const sentence = document.querySelector(`mark[data-doubt="${doubt.dataset.doubt}"]`);
    const mark = () => sentence?.classList.toggle('on', doubt.open);
    doubt.addEventListener('toggle', mark);
    mark();
    sentence?.addEventListener('click', () => { doubt.open = !doubt.open; });
});

// What happens to a release at each level. "routine" fits the rules; the other one asks customers to act before a date.
const RELEASES = {
    fix: {title: 'Recurring classes an hour late in your calendar: fixed', routine: true},
    action: {title: 'Replace your old website key before 1 March 2027', routine: false}
};
const COMES_IN = ['10:02', 'Your team publishes the release.'];
const LOOKED = 'Desk opens the page like a reader would and checks it.';
function start(level, {routine}) {
    if (level === 'ask') {
        return {line: [COMES_IN, ['10:03', 'Desk suggests the story and asks your team two or three questions.'], ['10:20', 'Your team answers. Desk writes the update and lists what to check.'], ['', 'It waits for your yes, as long as you need.', 'hold']],
            part: 'Your part: a few answers and one yes.', moves: ['yes']};
    }
    const line = [COMES_IN, ['10:06', 'Desk writes the update and checks every statement against the release.']];
    if (!routine) {
        return {line: [...line, ['10:07', 'It stops: customers have to do something before a date.', 'hold']], part: 'Your part: read it and decide. This never goes out by itself.', moves: ['yes']};
    }
    return level === 'tell'
        ? {line: [...line, ['10:07', 'You get a message: this goes out at 16:00.', 'hold']], part: 'Your part: nothing, or stop it before 16:00.', moves: ['wait', 'stop']}
        : {line: [...line, ['10:07', 'It goes live.', 'live'], ['10:08', LOOKED]], live: 'rule', part: 'Your part: nothing.', moves: ['back']};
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

// The fingerprint, made the way Desk makes it: SHA-256, drawn as sixteen bars.
const [text, bars, code, state, yes] = ['text', 'bars', 'code', 'state', 'yes'].map(id => document.getElementById(id));
let approved = null;
let current = null;

async function fingerprint(words) {
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(words));
    return [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

function show() {
    const good = current === approved;
    bars.innerHTML = [...current.slice(0, 16)].map((digit, n) => {
        const height = 3 + parseInt(digit, 16);
        return `<rect x="${n * 3}" y="${18 - height}" width="2" height="${height}"/>`;
    }).join('');
    code.textContent = current.slice(0, 6);
    const words = good ? 'Approved' : 'Needs a new yes';
    if (state.textContent !== words) {
        state.textContent = words;
    }
    document.getElementById('proof').classList.toggle('is-open', !good);
    yes.disabled = good;
}

async function update() {
    const words = text.value;
    const print = await fingerprint(words);
    if (words === text.value) { // someone may type faster than this
        current = print;
        approved ??= print;
        show();
    }
}

if (globalThis.crypto?.subtle) {
    text.addEventListener('input', update);
    document.getElementById('proof').addEventListener('submit', (event) => {
        event.preventDefault();
        approved = current;
        show();
        text.focus();
    });
    text.value = text.defaultValue; // browsers keep what was typed before a reload
    update();
} else {
    document.querySelector('.try').hidden = true; // browsers offer the fingerprint on secure pages only
}
