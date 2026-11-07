(function () {
    'use strict';

    if (document.body.dataset.page !== 'resume') return;

    const A = window.App;

    const I = {
        up: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 15l-6-6-6 6"/></svg>',
        down: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
        trash: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>',
        plus: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
        chev: '<svg class="chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
        image: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>'
    };

    function projCard(kind, i, j, p) {
        return '<div class="sub-entry">' +
            '<div class="entry-head" style="cursor:default;">' +
                '<span class="entry-title">' + A.esc(p.title) + '</span>' +
                '<span class="entry-actions">' +
                    '<button class="icon-btn" data-act="movep:' + kind + ':' + i + ':' + j + ':up" title="Nach oben">' + I.up + '</button>' +
                    '<button class="icon-btn" data-act="movep:' + kind + ':' + i + ':' + j + ':down" title="Nach unten">' + I.down + '</button>' +
                    '<button class="icon-btn danger" data-act="delp:' + kind + ':' + i + ':' + j + '" title="L&ouml;schen">' + I.trash + '</button>' +
                '</span>' +
            '</div>' +
            '<div class="grid2">' +
                A.field('Projektname', 'px.' + kind + '.' + i + '.' + j + '.title', p.title, 'z.B. Smart Home App') +
                A.field('Zeitraum (optional)', 'px.' + kind + '.' + i + '.' + j + '.date', p.date, 'z.B. Q1 2024') +
            '</div>' +
            A.area('Beschreibung (optional)', 'px.' + kind + '.' + i + '.' + j + '.desc', p.desc, 'Kurze Beschreibung', 2) +
        '</div>';
    }

    function entryCard(kind, i, e, title, body, subLabel) {
        const open = !A.collapsed.has(e.id);
        const projects = e.projects || [];
        return '<div class="entry ' + (open ? 'open' : '') + '" data-id="' + e.id + '">' +
            '<div class="entry-head" data-act="toggle:' + kind + ':' + i + '">' +
                '<button class="icon-btn" tabindex="-1" title="Ein-/Ausklappen">' + I.chev + '</button>' +
                '<span class="entry-title">' + A.esc(title) + '</span>' +
                '<span class="entry-actions">' +
                    '<button class="icon-btn" data-act="move:' + kind + ':' + i + ':up" title="Nach oben">' + I.up + '</button>' +
                    '<button class="icon-btn" data-act="move:' + kind + ':' + i + ':down" title="Nach unten">' + I.down + '</button>' +
                    '<button class="icon-btn danger" data-act="del:' + kind + ':' + i + '" title="L&ouml;schen">' + I.trash + '</button>' +
                '</span>' +
            '</div>' +
            '<div class="entry-body">' + body +
                (subLabel ?
                    '<div class="sub-head"><span>' + subLabel + '</span>' +
                        '<button class="btn" data-act="addp:' + kind + ':' + i + '">' + I.plus + ' Hinzuf&uuml;gen</button>' +
                    '</div>' +
                    projects.map((p, j) => projCard(kind, i, j, p)).join('')
                : '') +
            '</div>' +
        '</div>';
    }

    function renderEditor() {
        const st = A.state;
        const p = st.personal;
        const editor = document.getElementById('editor');

        const personalBody =
            '<div class="photo-row">' +
                (p.image
                    ? '<img class="photo-thumb" src="' + A.esc(p.image) + '" alt="Profilbild">'
                    : '<div class="photo-placeholder">' + I.image + '</div>') +
                '<div style="display:flex; flex-direction:column; gap:6px;">' +
                    '<button class="btn" data-act="photo" style="align-self:flex-start;">' + (p.image ? 'Foto ersetzen' : 'Foto hochladen') + '</button>' +
                    (p.image ? '<button class="btn" data-act="photo-del" style="align-self:flex-start;">Foto entfernen</button>' : '') +
                '</div>' +
            '</div>' +
            '<div class="grid2">' +
                A.field('Vorname', 'p.vorname', p.vorname, 'Max') +
                A.field('Nachname', 'p.nachname', p.nachname, 'Mustermann') +
            '</div>' + A.gap() +
            A.field('Stra&szlig;e &amp; Hausnummer', 'p.strasse', p.strasse, 'Musterstra&szlig;e 12a') + A.gap() +
            '<div class="grid2">' +
                A.field('PLZ', 'p.plz', p.plz, '12345') +
                A.field('Ort', 'p.ort', p.ort, 'Musterstadt') +
            '</div>' + A.gap() +
            '<div class="grid2">' +
                A.field('Telefonnummer', 'p.telefon', p.telefon, '+49 123 456789', 'tel') +
                A.field('E-Mail-Adresse', 'p.email', p.email, 'max@example.com', 'email') +
            '</div>' + A.gap() +
            A.field('Geburtsdatum', 'p.geburtsdatum', p.geburtsdatum, 'z.B. 15.08.1998') +
            '<div class="grid2" style="margin-top:12px; align-items:end;">' +
                '<label class="field"><span>Akzentfarbe</span>' +
                    '<input type="color" data-path="st.accent" value="' + A.esc(st.settings.accent) + '"></label>' +
                '<label class="check" style="padding-bottom:8px;">' +
                    '<input type="checkbox" data-path="st.breakBeforeEducation"' + (st.settings.breakBeforeEducation ? ' checked' : '') + '>' +
                    'Ausbildung auf neuer Seite' +
                '</label>' +
            '</div>';

        const expCards = st.experiences.map((e, i) => {
            const title = [e.role, e.company].filter(Boolean).join(' \u00b7 ') || 'Neue Station';
            const body =
                A.field('Arbeitgeber / Firma', 'exp.' + i + '.company', e.company, 'Muster GmbH') + A.gap() +
                A.field('Position', 'exp.' + i + '.role', e.role, 'z.B. Softwareentwickler') + A.gap() +
                '<div class="grid2">' +
                    A.field('Zeitraum', 'exp.' + i + '.date', e.date, 'z.B. 2022 - Heute') +
                    A.field('Ort', 'exp.' + i + '.location', e.location, 'z.B. Berlin') +
                '</div>';
            return entryCard('exp', i, e, title, body, 'Projekte');
        }).join('');

        const eduCards = st.educations.map((e, i) => {
            const title = [e.degree, e.school].filter(Boolean).join(' \u00b7 ') || 'Neue Ausbildung';
            const body =
                A.field('Institution / Schule / Universit&auml;t', 'edu.' + i + '.school', e.school, 'Hochschule Musterstadt') + A.gap() +
                A.field('Abschluss / Studienrichtung', 'edu.' + i + '.degree', e.degree, 'z.B. B.Sc. Informatik') + A.gap() +
                '<div class="grid2">' +
                    A.field('Zeitraum', 'edu.' + i + '.date', e.date, 'z.B. 2018 - 2021') +
                    A.field('Ort', 'edu.' + i + '.location', e.location, 'z.B. Hamburg') +
                '</div>' + A.gap() +
                A.field('Note / ECTS (optional)', 'edu.' + i + '.grade', e.grade, 'z.B. Note: 1,3');
            return entryCard('edu', i, e, title, body, 'Projekte / Schwerpunkte');
        }).join('');

        const ppCards = st.personalProjects.map((e, i) => {
            const body =
                A.field('Projektname', 'pp.' + i + '.title', e.title, 'z.B. Smart Home App') + A.gap() +
                A.field('Technologien / Zweck', 'pp.' + i + '.subtitle', e.subtitle, 'z.B. Flutter, Firebase, IoT') + A.gap() +
                '<div class="grid2">' +
                    A.field('Zeitraum', 'pp.' + i + '.date', e.date, 'z.B. 2023') +
                    A.field('Link / GitHub (optional)', 'pp.' + i + '.link', e.link, 'github.com/...') +
                '</div>' + A.gap() +
                A.area('Beschreibung', 'pp.' + i + '.desc', e.desc, 'Kurze Beschreibung des Projekts');
            return entryCard('pp', i, e, e.title || 'Neues Projekt', body, '');
        }).join('');

        editor.innerHTML =
            '<section class="panel">' +
                '<div class="panel-head"><h2>Pers&ouml;nliche Daten</h2></div>' +
                personalBody +
            '</section>' +
            '<section class="panel">' +
                '<div class="panel-head"><h2>Berufserfahrung</h2>' +
                    '<button class="btn" data-act="add:exp">' + I.plus + ' Hinzuf&uuml;gen</button></div>' +
                (expCards || '<p class="panel-hint">Noch keine Eintr&auml;ge. F&uuml;ge deine beruflichen Stationen hinzu.</p>') +
            '</section>' +
            '<section class="panel">' +
                '<div class="panel-head"><h2>Ausbildung</h2>' +
                    '<button class="btn" data-act="add:edu">' + I.plus + ' Hinzuf&uuml;gen</button></div>' +
                (eduCards || '<p class="panel-hint">Noch keine Eintr&auml;ge. F&uuml;ge deine Ausbildungsstationen hinzu.</p>') +
            '</section>' +
            '<section class="panel">' +
                '<div class="panel-head"><h2>Eigene / Private Projekte</h2>' +
                    '<button class="btn" data-act="add:pp">' + I.plus + ' Hinzuf&uuml;gen</button></div>' +
                (ppCards || '<p class="panel-hint">Eigene Projekte erscheinen nur im Lebenslauf, wenn sie ausgef&uuml;llt sind.</p>') +
            '</section>' +
            '<section class="panel">' +
                '<div class="panel-head"><h2>Fertigkeiten &amp; Skills</h2></div>' +
                A.field('Fremdsprachen (kommagetrennt)', 'sk.languages', st.skills.languages, 'Deutsch (Muttersprache), Englisch (C1)') + A.gap() +
                A.field('IT-Skills (kommagetrennt)', 'sk.it', st.skills.it, 'Python, JavaScript, SQL') + A.gap() +
                A.field('Tools &amp; Frameworks (kommagetrennt)', 'sk.tools', st.skills.tools, 'Git, Docker, Excel') +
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
            'resume',
            'Dein Lebenslauf erscheint hier.<br>F&uuml;lle das Formular links aus oder lade die Beispieldaten.'
        );
    }

    function setZoom(z) {
        z = Math.min(1.5, Math.max(0.4, z));
        document.getElementById('pagesStack').style.zoom = z;
        document.getElementById('zoomLabel').textContent = Math.round(z * 100) + '%';
    }

    document.getElementById('editor').addEventListener('input', e => {
        const t = e.target;
        const path = t.dataset && t.dataset.path;
        if (!path) return;
        const value = t.type === 'checkbox' ? t.checked : t.value;
        A.setByPath(path, value);
        if (path === 'st.accent') A.setAccent(value);
        clearTimeout(window.__pv);
        window.__pv = setTimeout(() => A.renderPreview(
            document.getElementById('pagesStack'),
            document.getElementById('pagePill'),
            'resume',
            'Dein Lebenslauf erscheint hier.<br>F&uuml;lle das Formular links aus oder lade die Beispieldaten.'
        ), 120);
        A.scheduleSave();
    });

    document.getElementById('editor').addEventListener('click', e => {
        const head = e.target.closest('.entry-head[data-act^="toggle:"]');
        if (head && !e.target.closest('[data-act^="move"], [data-act^="del"]')) {
            const entry = head.closest('.entry');
            const id = entry ? entry.dataset.id : null;
            if (id) {
                if (A.collapsed.has(id)) A.collapsed.delete(id); else A.collapsed.add(id);
                renderEditor();
            }
            return;
        }
        const btn = e.target.closest('[data-act]');
        if (!btn) return;
        const parts = btn.dataset.act.split(':');
        const act = parts[0], kind = parts[1], idx = +parts[2], j = +parts[3], dir = parts[4];
        const st = A.state;

        if (act === 'photo') {
            document.getElementById('photoInput').click();
            return;
        }
        if (act === 'photo-del') {
            st.personal.image = '';
            renderEditor();
            refreshPreviewOnly();
            A.scheduleSave();
            return;
        }
        if (act === 'demo') {
            if (confirm('Beispieldaten laden? Die aktuellen Eingaben werden ersetzt.')) A.loadDemo();
            return;
        }
        if (act === 'reset') {
            if (confirm('Wirklich alle Eingaben l\u00f6schen?')) A.resetAll();
            return;
        }

        const list = kind === 'exp' ? st.experiences : kind === 'edu' ? st.educations : st.personalProjects;

        if (act === 'add') {
            if (kind === 'exp') st.experiences.unshift({ id: A.uid(), company: '', role: '', date: '', location: '', projects: [] });
            else if (kind === 'edu') st.educations.unshift({ id: A.uid(), school: '', degree: '', date: '', location: '', grade: '', projects: [] });
            else st.personalProjects.unshift({ id: A.uid(), title: '', subtitle: '', date: '', link: '', desc: '' });
        } else if (act === 'del') {
            list.splice(idx, 1);
        } else if (act === 'move') {
            const t = dir === 'up' ? idx - 1 : idx + 1;
            if (t >= 0 && t < list.length) {
                const tmp = list[idx];
                list[idx] = list[t];
                list[t] = tmp;
            }
        } else if (act === 'addp') {
            list[idx].projects.push({ id: A.uid(), title: '', date: '', desc: '' });
        } else if (act === 'delp') {
            list[idx].projects.splice(j, 1);
        } else if (act === 'movep') {
            const arr = list[idx].projects;
            const t = dir === 'up' ? j - 1 : j + 1;
            if (t >= 0 && t < arr.length) {
                const tmp = arr[j];
                arr[j] = arr[t];
                arr[t] = tmp;
            }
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
            'resume',
            'Dein Lebenslauf erscheint hier.<br>F&uuml;lle das Formular links aus oder lade die Beispieldaten.'
        );
    }

    document.getElementById('photoInput').addEventListener('change', e => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = ev => {
            A.state.personal.image = ev.target.result;
            renderEditor();
            refreshPreviewOnly();
            A.scheduleSave();
        };
        reader.readAsDataURL(file);
        e.target.value = '';
    });

    document.getElementById('pdfBtn').addEventListener('click', A.exportResumePDF);
    const printBtn = document.getElementById('printBtn');
    if (printBtn) printBtn.addEventListener('click', () => window.print());

    const zoomIn = document.getElementById('zoomIn');
    const zoomOut = document.getElementById('zoomOut');
    let zoom = 1;
    if (zoomIn) zoomIn.addEventListener('click', () => setZoom(zoom + 0.1));
    if (zoomOut) zoomOut.addEventListener('click', () => setZoom(zoom - 0.1));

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
        refreshPreviewOnly();
        const pane = document.getElementById('previewPane');
        if (pane) setZoom(Math.min(1, Math.max(0.4, (pane.clientWidth - 80) / 794)));
    })();
})();
