'use strict';

const $ = id => document.getElementById(id);

let docs = [],
    selected = null,
    revision = 0,
    operation = 0,
    chart = null,
    uploading = false,
    chatBusy = false;

const tools = [...document.querySelectorAll('[data-mode]')];

// ========================================
// API UTILITIES
// ========================================

async function api(url, options = {}) {

    const response = await fetch(url, options);

    let data;

    try {
        data = await response.json();
    } catch {
        throw Error('Server returned an unexpected response.');
    }

    if (!response.ok) {
        throw Error(
            typeof data.detail === 'string'
                ? data.detail
                : `Request failed (${response.status})`
        );
    }

    return data;
}

const post = (url, body) => api(url, {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
});

function status(el, message, error = false, loading = false) {

    el.textContent = message;

    el.className = error
        ? 'error'
        : loading
            ? 'loading'
            : '';
}

function markdown(el, value) {

    el.className = 'markdown';

    if (window.marked && window.DOMPurify) {

        el.innerHTML = DOMPurify.sanitize(
            marked.parse(String(value ?? ''))
        );

    } else {

        el.textContent = value ?? '';
        el.style.whiteSpace = 'pre-wrap';
    }
}

// ========================================
// THEME
// ========================================

function theme() {

    const dark =
        document.documentElement.dataset.theme === 'dark';

    $('theme').textContent = dark
        ? '☀ Light mode'
        : '☾ Dark mode';

    if (chart) {

        const color = getComputedStyle(document.body)
            .getPropertyValue('--muted');

        chart.options.scales.x.ticks.color = color;
        chart.options.scales.y.ticks.color = color;
        chart.options.scales.x.title.color = color;

        chart.update();
    }
}

$('theme').onclick = () => {

    document.documentElement.dataset.theme =
        document.documentElement.dataset.theme === 'dark'
            ? 'light'
            : 'dark';

    try {

        localStorage.setItem(
            'notesme-theme',
            document.documentElement.dataset.theme
        );

    } catch {}

    theme();
};

theme();

// ========================================
// DOCUMENT LIBRARY
// ========================================

function renderLibrary() {

    const list = $('library');

    list.replaceChildren();

    if (!docs.length) {

        list.textContent = 'No documents yet.';
        return;
    }

    for (const doc of docs) {

        const row = document.createElement('div');

        row.className = 'doc' + (
            selected?.document_id === doc.document_id
                ? ' selected'
                : ''
        );

        const button = document.createElement('button');

        button.className = 'doc-select';
        button.textContent = '▧ ' + doc.filename;

        const small = document.createElement('small');

        small.textContent = `${doc.total_pages} pages · PDF`;

        button.append(small);

        button.onclick = () => select(doc);

        const del = document.createElement('button');

        del.className = 'delete';
        del.textContent = '✕';

        del.setAttribute(
            'aria-label',
            'Delete ' + doc.filename
        );

        del.onclick = async () => {

            if (!confirm(`Delete ${doc.filename}?`)) return;

            del.disabled = true;

            try {

                await api(
                    '/documents/' + encodeURIComponent(doc.document_id),
                    { method: 'DELETE' }
                );

                if (selected?.document_id === doc.document_id) {
                    select(null);
                }

                await loadLibrary();

            } catch (e) {

                status($('upload-status'), e.message, true);

                del.disabled = false;
            }
        };

        row.append(button, del);
        list.append(row);
    }
}

async function loadLibrary() {

    const data = await api('/documents/list');

    docs = data.documents;

    renderLibrary();
}

// ========================================
// DOCUMENT SELECTION
// ========================================

function clearResult() {

    operation++;

    if (chart) {

        chart.destroy();
        chart = null;
    }

    $('result').hidden = true;

    $('output').replaceChildren();
    $('output').className = '';
    $('output').style.whiteSpace = '';
}

function select(doc) {

    revision++;

    selected = doc;

    clearResult();

    $('selected').textContent = doc
        ? doc.filename
        : 'Select or upload a document';

    tools.forEach(b => b.disabled = !doc);

    $('assistant').disabled = !doc;

    $('chat-doc').textContent = doc?.filename || '';

    $('messages').replaceChildren();

    chatBusy = false;

    $('chat-form').querySelector('button').disabled = false;

    if (doc) {

        addMessage(
            'Ask me anything about this document.',
            'ai'
        );

    } else {

        toggleChat(false);
    }

    renderLibrary();
}

$('home').onclick = () => {

    clearResult();

    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
};

$('close-result').onclick = clearResult;

// ========================================
// PDF UPLOAD
// ========================================

async function upload(file) {

    if (!file || uploading) return;

    if (
        !file.name.toLowerCase().endsWith('.pdf') ||
        file.size > 10 * 1024 * 1024
    ) {

        status(
            $('upload-status'),
            'Choose a PDF up to 10 MB.',
            true
        );

        return;
    }

    uploading = true;

    $('choose').disabled = true;

    status(
        $('upload-status'),
        'Extracting and indexing your document…',
        false,
        true
    );

    try {

        const form = new FormData();

        form.append('file', file);

        const doc = await api('/documents/upload', {
            method: 'POST',
            body: form
        });

        select(doc);

        await loadLibrary();

        status(
            $('upload-status'),
            'Document ready to study!'
        );

    } catch (e) {

        status($('upload-status'), e.message, true);

    } finally {

        uploading = false;

        $('choose').disabled = false;

        $('file').value = '';
    }
}

$('choose').onclick = () => $('file').click();

$('file').onchange = e => upload(e.target.files[0]);

const drop = $('drop');

for (const event of ['dragenter', 'dragover']) {

    drop.addEventListener(event, e => {

        e.preventDefault();

        drop.classList.add('drag');
    });
}

for (const event of ['dragleave', 'drop']) {

    drop.addEventListener(event, e => {

        e.preventDefault();

        drop.classList.remove('drag');
    });
}

drop.addEventListener(
    'drop',
    e => upload(e.dataTransfer.files[0])
);

// ========================================
// STUDY TOOLS
// ========================================

function openResult(mode) {

    clearResult();

    $('result').hidden = false;

    $('result-title').textContent = {
        notes: 'Smart notes',
        diagram: 'Diagrams',
        overview: 'Document overview',
        pdf: 'PDF reader'
    }[mode];

    $('diagram-form').hidden = mode !== 'diagram';

    $('result').scrollIntoView({
        behavior: 'smooth',
        block: 'start'
    });
}

async function runResult(mode, query = '') {

    if (!selected) return;

    // PDF reader does not use Gemini.

    if (mode === 'pdf') {

        await viewPDF();

        return;
    }

    const id = encodeURIComponent(selected.document_id);
    const token = ++operation;
    const out = $('output');

    status(
        out,
        mode === 'overview'
            ? 'Analyzing document…'
            : 'Generating with AI…',
        false,
        true
    );

    try {

        let data;

        if (mode === 'notes') {

            data = await api(`/documents/${id}/notes`, {
                method: 'POST'
            });

        } else if (mode === 'overview') {

            data = await api(`/documents/${id}/analytics`);

        } else {

            data = await post('/documents/diagram', {
                document_id: selected.document_id,
                query
            });
        }

        if (token !== operation) return;

        out.className = '';
        out.style.whiteSpace = '';

        out.replaceChildren();

        if (mode === 'notes') {

            markdown(out, data.notes);

        } else if (mode === 'overview') {

            overview(data.analytics);

        } else {

            await diagram(data.diagram, token);
        }

    } catch (e) {

        if (token === operation) {

            status(out, e.message, true);
        }
    }
}

tools.forEach(b => {

    b.onclick = () => {

        const mode = b.dataset.mode;

        openResult(mode);

        if (mode !== 'diagram') {

            runResult(mode);
        }
    };
});

$('diagram-form').onsubmit = e => {

    e.preventDefault();

    const q = $('diagram-query').value.trim();

    if (q) {

        runResult('diagram', q);
    }
};

// ========================================
// PDF VIEWER
// ========================================

async function viewPDF() {

    if (!selected) return;

    const token = ++operation;
    const out = $('output');

    const doc = selected;

    const url = `/documents/${
        encodeURIComponent(doc.document_id)
    }/pdf`;

    status(out, 'Loading PDF…', false, true);

    try {

        // Check whether the original PDF exists.
        // Request only the first byte where supported.

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                Range: 'bytes=0-0'
            }
        });

        if (!response.ok) {

            if (response.body) {
                await response.body.cancel();
            }

            if (response.status === 404) {

                throw Error(
                    'Original PDF not available. Restore or reupload the document.'
                );
            }

            throw Error(
                `Unable to load PDF (${response.status}).`
            );
        }

        if (response.body) {
            await response.body.cancel();
        }

        if (token !== operation) return;

        out.className = '';
        out.style.whiteSpace = '';

        out.replaceChildren();

        // PDF toolbar

        const toolbar = document.createElement('div');

        toolbar.className = 'pdf-toolbar';

        const info = document.createElement('div');

        info.className = 'pdf-info';

        const filename = document.createElement('strong');

        filename.textContent = doc.filename;

        const details = document.createElement('small');

        details.textContent =
            `${doc.total_pages} pages · Original PDF`;

        info.append(filename, details);

        // PDF actions

        const actions = document.createElement('div');

        actions.className = 'pdf-actions';

        const openTab = document.createElement('a');

        openTab.className = 'diagram-button';

        openTab.textContent = 'Open in new tab ↗';

        openTab.href = url;
        openTab.target = '_blank';
        openTab.rel = 'noopener noreferrer';

        const download = document.createElement('a');

        download.className = 'diagram-button';

        download.textContent = '↓ Download';

        download.href = url;
        download.download = doc.filename;

        actions.append(openTab, download);

        toolbar.append(info, actions);

        // Embedded native PDF viewer

        const viewer = document.createElement('iframe');

        viewer.className = 'pdf-viewer';

        viewer.src = url;

        viewer.title = `PDF reader: ${doc.filename}`;

        out.append(toolbar, viewer);

    } catch (error) {

        if (token === operation) {

            status(out, error.message, true);
        }
    }
}

// ========================================
// MERMAID DIAGRAMS
// ========================================

async function diagram(code, token) {

    const out = $('output');

    if (token !== operation) return;

    out.replaceChildren();

    code = String(code ?? '').trim();

    // Diagram container

    const viewer = document.createElement('div');

    viewer.className = 'diagram-viewer';

    // Code controls

    const controls = document.createElement('div');

    controls.className = 'diagram-controls';

    const toggle = document.createElement('button');

    toggle.type = 'button';
    toggle.textContent = 'View code';
    toggle.className = 'diagram-button';

    toggle.setAttribute('aria-expanded', 'false');

    const copy = document.createElement('button');

    copy.type = 'button';
    copy.textContent = 'Copy code';
    copy.className = 'diagram-button';

    // Mermaid source

    const source = document.createElement('pre');

    source.className = 'diagram-source';
    source.textContent = code;
    source.hidden = true;

    function showSource(show) {

        source.hidden = !show;

        toggle.textContent = show
            ? 'Hide code'
            : 'View code';

        toggle.setAttribute(
            'aria-expanded',
            String(show)
        );
    }

    toggle.onclick = () => {

        showSource(source.hidden);
    };

    copy.onclick = async () => {

        try {

            await navigator.clipboard.writeText(code);

            copy.textContent = 'Copied!';

            setTimeout(() => {

                copy.textContent = 'Copy code';

            }, 1500);

        } catch {

            showSource(true);

            copy.textContent = 'Copy manually';

            setTimeout(() => {

                copy.textContent = 'Copy code';

            }, 1500);
        }
    };

    controls.append(toggle, copy);

    out.append(viewer, controls, source);

    try {

        if (!code) {

            throw Error('No Mermaid code was generated.');
        }

        if (!window.mermaid || !window.DOMPurify) {

            throw Error('Diagram renderer unavailable.');
        }

        mermaid.initialize({

            startOnLoad: false,

            securityLevel: 'strict',

            theme: 'base',

            // Prevent sanitizer from removing HTML labels.

            htmlLabels: false,

            flowchart: {

                htmlLabels: false,

                useMaxWidth: true,

                curve: 'basis',

                nodeSpacing: 40,

                rankSpacing: 50
            },

            themeVariables: {

                primaryColor: '#f2e9ff',

                primaryTextColor: '#351264',

                primaryBorderColor: '#6d28d9',

                lineColor: '#ff6b00',

                secondaryColor: '#fff0d4',

                tertiaryColor: '#ffffff',

                textColor: '#351264',

                fontSize: '15px'
            }
        });

        await mermaid.parse(code);

        const rendered = await mermaid.render(
            'diagram-' + token,
            code
        );

        if (token !== operation) return;

        viewer.innerHTML = DOMPurify.sanitize(
            rendered.svg,
            {
                USE_PROFILES: {
                    svg: true,
                    svgFilters: true
                }
            }
        );

    } catch (error) {

        if (token !== operation) return;

        console.error(
            'Diagram rendering failed:',
            error
        );

        viewer.textContent = 'Unable to render diagram.';

        showSource(true);
    }
}

// ========================================
// DOCUMENT ANALYTICS
// ========================================

function overview(a) {

    const out = $('output');

    const stats = document.createElement('div');

    stats.className = 'stats';

    for (const [label, value] of [

        ['Pages', a.total_pages],

        ['Words', a.total_words],

        ['Reading time', a.reading_time_minutes + ' min']

    ]) {

        const card = document.createElement('div');

        card.className = 'stat';

        const strong = document.createElement('strong');

        strong.textContent = value;

        card.append(
            strong,
            document.createTextNode(label)
        );

        stats.append(card);
    }

    out.append(stats);

    const heading = document.createElement('h3');

    heading.textContent = 'Content by page';

    out.append(heading);

    if (!window.Chart) {

        const p = document.createElement('p');

        p.textContent = a.page_distribution.map(
            x => `Page ${x.page_number}: ${x.word_count} words`
        ).join(' · ');

        out.append(p);

        return;
    }

    const wrap = document.createElement('div');

    wrap.className = 'chart-wrap';

    const canvas = document.createElement('canvas');

    wrap.append(canvas);

    out.append(wrap);

    const color = getComputedStyle(document.body)
        .getPropertyValue('--muted');

    chart = new Chart(canvas, {

        type: 'bar',

        data: {

            labels: a.page_distribution.map(
                x => x.page_number
            ),

            datasets: [{

                label: 'Words',

                data: a.page_distribution.map(
                    x => x.word_count
                ),

                backgroundColor: '#a779f6',

                borderRadius: 4
            }]
        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            plugins: {

                legend: {
                    display: false
                }
            },

            scales: {

                x: {

                    ticks: { color },

                    title: {

                        display: true,

                        text: 'Page',

                        color
                    }
                },

                y: {

                    beginAtZero: true,

                    ticks: { color }
                }
            }
        }
    });
}

// ========================================
// AI ASSISTANT
// ========================================

function toggleChat(open) {

    $('chat').hidden = !open;

    $('assistant').setAttribute(
        'aria-expanded',
        String(open)
    );

    if (open) {

        $('question').focus();
    }
}

$('assistant').onclick = () => {

    toggleChat($('chat').hidden);
};

$('close-chat').onclick = () => {

    toggleChat(false);
};

function addMessage(text, role) {

    const el = document.createElement('div');

    el.className = 'message ' + role;

    if (role === 'ai') {

        const inner = document.createElement('div');

        markdown(inner, text);

        el.append(inner);

    } else {

        el.textContent = text;
    }

    $('messages').append(el);

    $('messages').scrollTop = $('messages').scrollHeight;

    return el;
}

$('chat-form').onsubmit = async e => {

    e.preventDefault();

    if (!selected || chatBusy) return;

    const q = $('question').value.trim();

    if (!q) return;

    const rev = revision;

    const id = selected.document_id;

    chatBusy = true;

    const button = e.currentTarget.querySelector('button');

    button.disabled = true;

    addMessage(q, 'user');

    $('question').value = '';

    const pending = addMessage('Thinking…', 'ai');

    pending.classList.add('loading');

    try {

        const data = await post('/documents/chat', {

            document_id: id,

            query: q
        });

        if (rev !== revision) return;

        pending.remove();

        const answer = addMessage(data.answer, 'ai');

        const pages = [...new Set(
            (data.sources || []).map(s => s.page_number)
        )];

        if (pages.length) {

            const source = document.createElement('small');

            source.textContent =
                'Retrieved pages: ' + pages.join(', ');

            answer.append(source);
        }

    } catch (err) {

        if (rev === revision) {

            pending.remove();

            addMessage(err.message, 'ai');
        }

    } finally {

        if (rev === revision) {

            chatBusy = false;

            button.disabled = false;
        }
    }
};

// ========================================
// INITIALIZATION
// ========================================

loadLibrary().catch(e => {

    status($('upload-status'), e.message, true);
});