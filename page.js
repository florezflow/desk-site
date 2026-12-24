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
