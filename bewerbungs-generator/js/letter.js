(function () {
    'use strict';

    if (document.body.dataset.page !== 'letter') return;

    const A = window.App;

    function renderEditor() {
        const st = A.state;
        const l = st.letter;
        const editor = document.getElementById('editor');

        const paras = (l.paragraphs || []).map((p, i) =>
            '<div class="sub-entry">' +
                '<div class="entry-head" style="cursor:default;">' +
                    '<span class="entry-title">Absatz ' + (i + 1) + '</span>' +
                    '<span class="entry-actions">' +
                        '<button class="icon-btn" data-act="movelp:' + i + ':up" title="Nach oben">' +
                            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 15l-6-6-6 6"/></svg>' +
                        '</button>' +
                        '<button class="icon-btn" data-act="movelp:' + i + ':down" title="Nach unten">' +
                            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>' +
                        '</button>' +
                        '<button class="icon-btn danger" data-act="dellp:' + i + '" title="L&ouml;schen">' +
                            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>' +
                        '</button>' +
                    '</span>' +
                '</div>' +
                '<div class="entry-body">' +
                    A.area('Text', 'lp.' + i + '.text', p.text, 'Inhalt des Absatzes', 4) +
                '</div>' +
            '</div>'
        ).join('');

        editor.innerHTML =
            '<section class="panel">' +
                '<div class="panel-head"><h2>Empf&auml;nger</h2></div>' +
                A.field('Unternehmen', 'l.firma', l.firma, 'Muster GmbH') + A.gap() +
                A.field('Ansprechpartner (optional)', 'l.ansprechpartner', l.ansprechpartner, 'Frau Schmidt') + A.gap() +
                '<div class="grid2">' +
                    A.field('Stra&szlig;e', 'l.strasse', l.strasse, 'Beispielallee 5') +
                    A.field('PLZ', 'l.plz', l.plz, '20095') +
                '</div>' + A.gap() +
                A.field('Ort', 'l.ort', l.ort, 'Hamburg') + A.gap() +
                A.field('Betreff', 'l.betreff', l.betreff, 'Bewerbung als ...') + A.gap() +
                '<div class="grid2">' +
                    A.field('Datum (leer = heute)', 'l.datum', l.datum, A.todayDE()) +
                '</div>' +
            '</section>' +
            '<section class="panel">' +
                '<div class="panel-head"><h2>Inhalt</h2></div>' +
                A.field('Anrede', 'l.anrede', l.anrede, 'Sehr geehrte Frau Schmidt,') + A.gap() +
                '<div class="sub-head"><span>Abs&auml;tze</span>' +
                    '<button class="btn" data-act="addlp">' +
                        '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg> Hinzuf&uuml;gen' +
                    '</button>' +
                '</div>' +
                (paras || '<p class="panel-hint">Noch keine Abs&auml;tze. F&uuml;ge deinen ersten Absatz hinzu.</p>') + A.gap() +
                A.field('Gru\u00dfformel', 'l.gruss', l.gruss, 'Mit freundlichen Gr\u00fc\u00dfen') + A.gap() +
                A.field('Name unter der Gru\u00dfformel (leer = Name aus Lebenslauf)', 'l.name', l.name, 'Max Mustermann') +
            '</section>' +
            '<div class="footer-actions">' +
                '<button class="btn" data-act="demo">Beispieldaten laden</button>' +
                '<button class="btn" data-act="reset">Alles zur&uuml;cksetzen</button>' +
            '</div>';
    }

    function refresh() {
        renderEditor();
        A.renderPreview(
            document.getElementById('pagesStack'),
            document.getElementById('pagePill'),
            'letter',
            'Dein Anschreiben erscheint hier.<br>F&uuml;lle das Formular links aus oder lade die Beispieldaten.'
        );
    }

    document.getElementById('editor').addEventListener('input', e => {
        const t = e.target;
        const path = t.dataset && t.dataset.path;
        if (!path) return;
        A.setByPath(path, t.type === 'checkbox' ? t.checked : t.value);
        clearTimeout(window.__pv);
        window.__pv = setTimeout(() => A.renderPreview(
            document.getElementById('pagesStack'),
            document.getElementById('pagePill'),
            'letter',
            'Dein Anschreiben erscheint hier.<br>F&uuml;lle das Formular links aus oder lade die Beispieldaten.'
        ), 120);
        A.scheduleSave();
    });

    document.getElementById('editor').addEventListener('click', e => {
        const btn = e.target.closest('[data-act]');
        if (!btn) return;
        const parts = btn.dataset.act.split(':');
        const act = parts[0], idx = +parts[1], dir = parts[2];
        const l = A.state.letter;

        if (act === 'addlp') {
            l.paragraphs.push({ id: A.uid(), text: '' });
        } else if (act === 'dellp') {
            l.paragraphs.splice(idx, 1);
        } else if (act === 'movelp') {
            const t = dir === 'up' ? idx - 1 : idx + 1;
            if (t >= 0 && t < l.paragraphs.length) {
                const tmp = l.paragraphs[idx];
                l.paragraphs[idx] = l.paragraphs[t];
                l.paragraphs[t] = tmp;
            }
        } else if (act === 'demo') {
            if (confirm('Beispieldaten laden? Die aktuellen Eingaben werden ersetzt.')) A.loadDemo();
            return;
        } else if (act === 'reset') {
            if (confirm('Wirklich alle Eingaben l\u00f6schen?')) A.resetAll();
            return;
        } else {
            return;
        }

        renderEditor();
        refreshPreviewOnly();
        A.scheduleSave();
    });

    function refreshPreviewOnly() {
        A.renderPreview(
            document.getElementById('pagesStack'),
            document.getElementById('pagePill'),
            'letter',
            'Dein Anschreiben erscheint hier.<br>F&uuml;lle das Formular links aus oder lade die Beispieldaten.'
        );
    }

    document.getElementById('pdfBtn').addEventListener('click', A.exportLetterPDF);
    const combinedBtn = document.getElementById('combinedBtn');
    if (combinedBtn) combinedBtn.addEventListener('click', A.exportCombinedPDF);
    const printBtn = document.getElementById('printBtn');
    if (printBtn) printBtn.addEventListener('click', () => window.print());

    window.addEventListener('resize', () => {
        clearTimeout(window.__rz);
        window.__rz = setTimeout(refreshPreviewOnly, 200);
    });

    document.addEventListener('app:data-changed', () => {
        renderEditor();
        refreshPreviewOnly();
    });

    (function init() {
        renderEditor();
        refresh();
    })();
})();
