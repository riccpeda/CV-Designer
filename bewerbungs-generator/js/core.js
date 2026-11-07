(function () {
    'use strict';

    const STORAGE_KEY = 'bewerbung-generator-v9';

    function defaultState() {
        return {
            version: 9,
            personal: { vorname: '', nachname: '', strasse: '', plz: '', ort: '', telefon: '', email: '', geburtsdatum: '', image: '' },
            experiences: [],
            educations: [],
            personalProjects: [],
            skills: { languages: '', it: '', tools: '' },
            letter: {
                firma: '', ansprechpartner: '', strasse: '', plz: '', ort: '',
                betreff: '', datum: '', anrede: 'Sehr geehrte Damen und Herren,',
                paragraphs: [], gruss: 'Mit freundlichen Gr\u00fc\u00dfen', name: ''
            },
            settings: { accent: '#2563eb', breakBeforeEducation: true }
        };
    }

    let state = defaultState();
    const collapsed = new Set();
    let saveTimer = null;

    const uid = () => 'id' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36);

    const esc = s => String(s == null ? '' : s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    function escapeXML(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&apos;');
    }

    function hexToRgb(hex) {
        const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(String(hex).trim());
        if (!m) return { r: 37, g: 99, b: 235 };
        return { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) };
    }

    function setAccent(color) {
        const c = hexToRgb(color);
        const root = document.documentElement.style;
        root.setProperty('--accent', color);
        root.setProperty('--accent-soft', 'rgba(' + c.r + ', ' + c.g + ', ' + c.b + ', 0.16)');
        root.setProperty('--accent-line', 'rgba(' + c.r + ', ' + c.g + ', ' + c.b + ', 0.6)');
    }

    function setByPath(path, value) {
        const p = path.split('.');
        if (p[0] === 'p') state.personal[p[1]] = value;
        else if (p[0] === 'sk') state.skills[p[1]] = value;
        else if (p[0] === 'st') state.settings[p[1]] = value;
        else if (p[0] === 'l') state.letter[p[1]] = value;
        else if (p[0] === 'lp') state.letter.paragraphs[+p[1]].text = value;
        else if (p[0] === 'exp') state.experiences[+p[1]][p[2]] = value;
        else if (p[0] === 'edu') state.educations[+p[1]][p[2]] = value;
        else if (p[0] === 'pp') state.personalProjects[+p[1]][p[2]] = value;
        else if (p[0] === 'px') {
            const arr = p[1] === 'exp' ? state.experiences[+p[2]].projects : state.educations[+p[2]].projects;
            arr[+p[3]][p[4]] = value;
        }
    }

    const field = (label, path, value, placeholder, type) =>
        '<label class="field"><span>' + label + '</span>' +
        '<input type="' + (type || 'text') + '" data-path="' + path + '" value="' + esc(value) + '" placeholder="' + esc(placeholder || '') + '"></label>';

    const area = (label, path, value, placeholder, rows) =>
        '<label class="field"><span>' + label + '</span>' +
        '<textarea data-path="' + path + '" rows="' + (rows || 3) + '" placeholder="' + esc(placeholder || '') + '">' + esc(value) + '</textarea></label>';

    const gap = () => '<div style="height:10px;"></div>';

    function todayDE() {
        return new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
    }

    function normalizeState(s) {
        const d = defaultState();
        const withProjects = arr => (arr || []).map(e => {
            const c = Object.assign({}, e, { id: e.id || uid() });
            c.projects = (e.projects || []).map(p => Object.assign({ id: uid() }, p));
            return c;
        });
        const out = {
            personal: Object.assign({}, d.personal, s.personal || {}),
            experiences: withProjects(s.experiences),
            educations: withProjects(s.educations),
            personalProjects: (s.personalProjects || []).map(e => Object.assign({ id: uid() }, e)),
            skills: Object.assign({}, d.skills, s.skills || {}),
            letter: Object.assign({}, d.letter, s.letter || {}),
            settings: Object.assign({}, d.settings, s.settings || {})
        };
        out.letter.paragraphs = ((s.letter && s.letter.paragraphs) || []).map(p => Object.assign({ id: uid() }, p));
        return out;
    }

    function saveLocal() {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    }

    function loadLocal() {
        try {
            const s = localStorage.getItem(STORAGE_KEY);
            if (!s) return null;
            return normalizeState(JSON.parse(s));
        } catch (e) { return null; }
    }

    function scheduleSave() {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(saveLocal, 400);
    }

    function dataChanged() {
        document.dispatchEvent(new CustomEvent('app:data-changed'));
    }

    function buildResumeHTML() {
        const p = state.personal;
        const name = [p.vorname, p.nachname].filter(Boolean).join(' ');
        const addr = [p.strasse, [p.plz, p.ort].filter(Boolean).join(' ')].filter(Boolean).join(', ');
        const line1 = [addr, p.geburtsdatum ? 'Geb. ' + p.geburtsdatum : ''].filter(Boolean).join('  \u00b7  ');
        const line2 = [p.telefon ? 'Tel. ' + p.telefon : '', p.email].filter(Boolean).join('  \u00b7  ');

        let h = '';
        h += '<header class="r-header" data-t="rule">' +
            (p.image ? '<img class="r-photo" data-t="photo" src="' + esc(p.image) + '" alt="">' : '') +
            '<div class="r-head-main">' +
                '<h1 class="r-name" data-t="text">' + (esc(name) || 'Vorname Nachname') + '</h1>' +
                '<div class="r-contact" data-t="text">' + esc(line1) + '</div>' +
                '<div class="r-contact" data-t="text">' + esc(line2) + '</div>' +
            '</div>' +
        '</header>';

        const projectsList = projects => {
            let out = '<div class="r-projects">';
            (projects || []).forEach(pr => {
                if (!(pr.title || pr.desc)) return;
                out += '<li data-t="li">' +
                    '<div class="r-proj-title" data-t="text">' + esc(pr.title) + '</div>' +
                    (pr.date ? '<div class="r-proj-date" data-t="text">' + esc(pr.date) + '</div>' : '') +
                    (pr.desc ? '<div class="r-proj-desc" data-t="text">' + esc(pr.desc) + '</div>' : '') +
                '</li>';
            });
            return out + '</div>';
        };

        if (state.experiences.some(e => e.company || e.role || e.date)) {
            h += '<section><h2 class="r-title" data-t="heading">Berufserfahrung</h2>';
            state.experiences.forEach(e => {
                if (!(e.company || e.role || e.date)) return;
                h += '<div class="r-item">' +
                    '<div class="r-date" data-t="text">' + esc(e.date) + '</div>' +
                    '<div class="r-body">' +
                        '<div class="r-item-title" data-t="text">' + esc(e.role || e.company) + '</div>' +
                        '<div class="r-sub" data-t="text">' + esc([e.role && e.company ? e.company : '', e.location].filter(Boolean).join(' \u00b7 ')) + '</div>' +
                        projectsList(e.projects) +
                    '</div>' +
                '</div>';
            });
            h += '</section>';
        }

        if (state.educations.some(e => e.school || e.degree || e.date)) {
            const brk = state.settings.breakBeforeEducation ? ' page-break-before' : '';
            h += '<section><h2 class="r-title' + brk + '" data-t="heading">Ausbildung</h2>';
            state.educations.forEach(e => {
                if (!(e.school || e.degree || e.date)) return;
                h += '<div class="r-item">' +
                    '<div class="r-date" data-t="text">' + esc(e.date) + '</div>' +
                    '<div class="r-body">' +
                        '<div class="r-item-title" data-t="text">' + esc(e.degree || e.school) + '</div>' +
                        '<div class="r-sub" data-t="text">' + esc([e.degree && e.school ? e.school : '', e.location, e.grade].filter(Boolean).join(' \u00b7 ')) + '</div>' +
                        projectsList(e.projects) +
                    '</div>' +
                '</div>';
            });
            h += '</section>';
        }

        if (state.personalProjects.some(x => x.title)) {
            h += '<section><h2 class="r-title" data-t="heading">Eigene Projekte</h2>';
            state.personalProjects.forEach(x => {
                if (!x.title) return;
                h += '<div class="r-item">' +
                    '<div class="r-date" data-t="text">' + esc(x.date) + '</div>' +
                    '<div class="r-body">' +
                        '<div class="r-item-title" data-t="text">' + esc(x.title) + '</div>' +
                        '<div class="r-sub" data-t="text">' + esc([x.subtitle, x.link].filter(Boolean).join(' \u00b7 ')) + '</div>' +
                        (x.desc ? '<div class="r-desc" data-t="text">' + esc(x.desc) + '</div>' : '') +
                    '</div>' +
                '</div>';
            });
            h += '</section>';
        }

        const cats = [
            ['Fremdsprachen', state.skills.languages],
            ['IT-Skills', state.skills.it],
            ['Tools &amp; Frameworks', state.skills.tools]
        ];
        const skillsHtml = cats.map(cat => {
            const tags = String(cat[1] || '').split(',').map(s => s.trim()).filter(Boolean);
            if (!tags.length) return '';
            return '<div class="r-skill-cat">' +
                '<div class="r-skill-label" data-t="text">' + cat[0] + '</div>' +
                '<div class="r-tags">' + tags.map(t => '<span class="r-tag" data-t="tag">' + esc(t) + '</span>').join('') + '</div>' +
            '</div>';
        }).join('');
        if (skillsHtml) {
            h += '<section><h2 class="r-title" data-t="heading">Skills &amp; Kompetenzen</h2>' + skillsHtml + '</section>';
        }

        return h;
    }

    function buildLetterHTML() {
        const p = state.personal;
        const l = state.letter;
        const name = [p.vorname, p.nachname].filter(Boolean).join(' ');
        const sender = [name, p.strasse, [p.plz, p.ort].filter(Boolean).join(' ')].filter(Boolean).join(' \u00b7 ');

        let h = '';
        h += '<div class="l-sender" data-t="text">' + esc(sender) + '</div>';
        h += '<div class="l-recipient">';
        h += '<div class="l-recipient-line" data-t="text">' + esc(l.ansprechpartner) + '</div>';
        h += '<div class="l-recipient-line" data-t="text">' + esc(l.firma) + '</div>';
        h += '<div class="l-recipient-line" data-t="text">' + esc(l.strasse) + '</div>';
        h += '<div class="l-recipient-line" data-t="text">' + esc([l.plz, l.ort].filter(Boolean).join(' ')) + '</div>';
        h += '</div>';
        h += '<div class="l-date" data-t="text">' + esc(l.datum || todayDE()) + '</div>';
        h += '<h2 class="l-subject" data-t="text">' + (esc(l.betreff) || 'Bewerbung') + '</h2>';
        h += '<div class="l-greeting" data-t="text">' + esc(l.anrede) + '</div>';
        (l.paragraphs || []).forEach(par => {
            if (!par.text) return;
            h += '<div class="l-para" data-t="text">' + esc(par.text) + '</div>';
        });
        h += '<div class="l-signature" data-t="rule">' + esc(l.gruss) +
            '<div style="margin-top:16mm;">' + esc(l.name || name) + '</div></div>';
        return h;
    }

    function collectFlow(root) {
        const flow = [];
        Array.from(root.children).forEach(ch => {
            if (ch.tagName === 'SECTION') {
                Array.from(ch.children).forEach(child => {
                    flow.push({
                        el: child,
                        keep: child.classList.contains('r-title'),
                        forced: child.classList.contains('page-break-before')
                    });
                });
            } else {
                flow.push({ el: ch, keep: false, forced: false });
            }
        });
        return flow;
    }

    function paginate(flow, cap) {
        const pages = [];
        let current = [];
        let pageStart = 0;

        flow.forEach((item, idx) => {
            const top = item.el.offsetTop;
            const bottom = top + item.el.offsetHeight;
            const relBottom = bottom - pageStart;
            const needsBreak = current.length > 0 && ((idx > 0 && relBottom > cap) || item.forced);

            if (needsBreak) {
                let carry = null;
                if (current.length && current[current.length - 1].keep) carry = current.pop();
                pages.push(current);
                current = [];
                if (carry) {
                    current.push(carry);
                    pageStart = carry.el.offsetTop;
                } else {
                    pageStart = top;
                }
            }
            current.push(item);
        });
        if (current.length) pages.push(current);
        return pages;
    }

    function measureAndPaginate(html, pageClass) {
        const m = document.createElement('div');
        m.className = 'measure-page' + (pageClass === 'letter' ? ' page-letter' : '');
        m.innerHTML = html;
        document.body.appendChild(m);
        const cap = m.clientHeight;
        const pages = paginate(collectFlow(m), cap);
        document.body.removeChild(m);
        return pages;
    }

    function renderPreview(stack, pill, kind, emptyText) {
        const pages = measureAndPaginate(kind === 'letter' ? buildLetterHTML() : buildResumeHTML(), kind);
        stack.innerHTML = '';

        if (!pages.length || pages.every(pg => !pg.length)) {
            const page = document.createElement('div');
            page.className = 'a4-page anim';
            page.innerHTML = '<div class="page-content"><div class="r-empty">' + emptyText + '</div></div>';
            stack.appendChild(page);
            if (pill) pill.textContent = '1 Seite';
            return;
        }

        const changed = pages.length !== (stack.dataset.lastCount ? +stack.dataset.lastCount : -1);
        pages.forEach((items, pi) => {
            const page = document.createElement('div');
            page.className = 'a4-page anim';
            page.style.animationDelay = (pi * 0.06) + 's';
            const content = document.createElement('div');
            content.className = 'page-content';
            items.forEach((it, idx) => {
                const clone = it.el.cloneNode(true);
                if (idx === 0) clone.classList.remove('page-break-before');
                content.appendChild(clone);
            });
            page.appendChild(content);
            stack.appendChild(page);
        });
        stack.dataset.lastCount = pages.length;
        if (changed) {
            stack.classList.remove('anim');
            void stack.offsetWidth;
            stack.classList.add('anim');
        }
        if (pill) pill.textContent = pages.length === 1 ? '1 Seite' : pages.length + ' Seiten';
    }

    function parseColorRGBA(str) {
        const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/.exec(str || '');
        if (!m) return null;
        return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
    }

    function overWhite(c) {
        const a = c.a === undefined ? 1 : c.a;
        return [Math.round(c.r * a + 255 * (1 - a)), Math.round(c.g * a + 255 * (1 - a)), Math.round(c.b * a + 255 * (1 - a))];
    }

    function drawVectorPage(pdf, pageEl) {
        const mm = 25.4 / 96;
        const pageRect = pageEl.getBoundingClientRect();
        const rel = el => {
            const r = el.getBoundingClientRect();
            return { x: (r.left - pageRect.left) * mm, y: (r.top - pageRect.top) * mm, w: r.width * mm, h: r.height * mm };
        };

        function textEl(el, forceUpper) {
            const cs = getComputedStyle(el);
            const raw = forceUpper ? el.textContent.toUpperCase() : el.textContent;
            const text = raw.replace(/\s+/g, ' ').trim();
            if (!text) return;
            const b = rel(el);
            const fsPx = parseFloat(cs.fontSize);
            const lhPx = parseFloat(cs.lineHeight) || fsPx * 1.45;
            const col = parseColorRGBA(cs.color) || { r: 17, g: 24, b: 39, a: 1 };
            pdf.setTextColor(col.r, col.g, col.b);
            pdf.setFont('helvetica', parseInt(cs.fontWeight, 10) >= 600 ? 'bold' : 'normal');
            pdf.setFontSize(fsPx * 0.75);
            const lines = pdf.splitTextToSize(text, Math.max(b.w, 5));
            const lead = (lhPx - fsPx) / 2 * mm;
            const ls = parseFloat(cs.letterSpacing) || 0;
            const align = cs.textAlign === 'right' ? 'right' : (cs.textAlign === 'center' ? 'center' : 'left');
            lines.forEach((ln, i) => {
                const opts = { baseline: 'top' };
                if (align !== 'left') opts.align = align;
                if (ls > 0) opts.charSpace = ls * mm;
                pdf.text(ln, align === 'right' ? b.x + b.w : (align === 'center' ? b.x + b.w / 2 : b.x), b.y + lead + i * lhPx * mm, opts);
            });
        }

        function drawBorderBottom(el) {
            const cs = getComputedStyle(el);
            const wPx = parseFloat(cs.borderBottomWidth);
            const col = parseColorRGBA(cs.borderBottomColor);
            if (!wPx || !col || col.a === 0) return;
            const b = rel(el);
            const f = overWhite(col);
            pdf.setDrawColor(f[0], f[1], f[2]);
            pdf.setLineWidth(wPx * mm);
            pdf.line(b.x, b.y + b.h - wPx * mm / 2, b.x + b.w, b.y + b.h - wPx * mm / 2);
        }

        function drawTag(el) {
            const cs = getComputedStyle(el);
            const b = rel(el);
            const bg = parseColorRGBA(cs.backgroundColor);
            const bd = parseColorRGBA(cs.borderTopColor);
            if (bg) { const f = overWhite(bg); pdf.setFillColor(f[0], f[1], f[2]); }
            if (bd) { const s = overWhite(bd); pdf.setDrawColor(s[0], s[1], s[2]); }
            pdf.setLineWidth(0.15);
            pdf.roundedRect(b.x, b.y, b.w, b.h, b.h / 2, b.h / 2, bg ? 'FD' : 'D');
            const col = parseColorRGBA(cs.color) || { r: 37, g: 99, b: 235, a: 1 };
            pdf.setTextColor(col.r, col.g, col.b);
            pdf.setFont('helvetica', 'bold');
            pdf.setFontSize(parseFloat(cs.fontSize) * 0.75);
            pdf.text(el.textContent.trim(), b.x + b.w / 2, b.y + b.h / 2, { align: 'center', baseline: 'middle' });
        }

        function drawPhoto(el) {
            const img = state.personal.image;
            if (!img) return;
            const b = rel(el);
            const fmt = /^data:image\/png/i.test(img) ? 'PNG' : 'JPEG';
            pdf.addImage(img, fmt, b.x, b.y, b.w, b.h);
        }

        function drawLi(el) {
            const b = rel(el);
            const title = el.querySelector('.r-proj-title');
            const date = el.querySelector('.r-proj-date');
            const desc = el.querySelector('.r-proj-desc');
            const fsPx = title ? parseFloat(getComputedStyle(title).fontSize) : 9.5 / 0.75;
            const lhPx = fsPx * 1.45;
            const lead = (lhPx - fsPx) / 2 * mm;
            pdf.setFont('helvetica', 'normal');
            pdf.setFontSize(9.5 * 0.75);
            pdf.setTextColor(55, 65, 81);
            pdf.text('\u2022', b.x - 2.2, b.y + lead, { baseline: 'top' });
            if (title) textEl(title, false);
            if (date) textEl(date, false);
            if (desc) textEl(desc, false);
        }

        function walk(el) {
            const cl = el.classList;
            const t = el.dataset.t;
            if (cl.contains('r-photo')) return drawPhoto(el);
            if (cl.contains('r-tag')) return drawTag(el);
            if (el.tagName === 'LI') return drawLi(el);
            if (t === 'heading') { textEl(el, true); return drawBorderBottom(el); }
            if (t === 'rule') { walkChildren(el); return drawBorderBottom(el); }
            if (t === 'text') return textEl(el, false);
            walkChildren(el);
        }

        function walkChildren(el) {
            Array.from(el.children).forEach(walk);
        }

        walkChildren(pageEl);
    }

    function makePdf() {
        return new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
    }

    function buildOffscreenPages(html, pageClass) {
        const host = document.createElement('div');
        host.style.cssText = 'position:absolute;left:-10000px;top:0;';
        host.innerHTML = html;
        document.body.appendChild(host);
        const pages = measureAndPaginate(html, pageClass);
        const stack = document.createElement('div');
        pages.forEach(items => {
            const page = document.createElement('div');
            page.className = 'a4-page' + (pageClass === 'letter' ? ' page-letter' : '');
            const content = document.createElement('div');
            content.className = 'page-content';
            items.forEach((it, idx) => {
                const clone = it.el.cloneNode(true);
                if (idx === 0) clone.classList.remove('page-break-before');
                content.appendChild(clone);
            });
            page.appendChild(content);
            stack.appendChild(page);
        });
        host.appendChild(stack);
        return { host: host, pages: Array.from(stack.querySelectorAll('.a4-page')) };
    }

    function drawPagesToPdf(pdf, pages, firstPageNew) {
        pages.forEach((pageEl, i) => {
            if (i > 0 || !firstPageNew) pdf.addPage();
            drawVectorPage(pdf, pageEl);
        });
    }

    function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

    function pdfName(suffix) {
        const p = state.personal;
        const base = [p.nachname, p.vorname].filter(Boolean).join('_');
        return (base ? base + '_' : '') + suffix + '.pdf';
    }

    function runVectorExport(pages, pageClass, filename) {
        const pdf = makePdf();
        drawPagesToPdf(pdf, pages, true);
        pdf.save(filename);
        return true;
    }

    async function exportResumePDF() {
        const built = buildOffscreenPages(buildResumeHTML(), 'resume');
        try {
            runVectorExport(built.pages, 'resume', pdfName('Lebenslauf'));
        } catch (e) {
            alert('PDF-Export fehlgeschlagen (' + e.message + ').\nBitte nutze den Druckdialog, um als PDF zu speichern.');
        } finally {
            document.body.removeChild(built.host);
        }
    }

    async function exportLetterPDF() {
        const built = buildOffscreenPages(buildLetterHTML(), 'letter');
        try {
            runVectorExport(built.pages, 'letter', pdfName('Anschreiben'));
        } catch (e) {
            alert('PDF-Export fehlgeschlagen (' + e.message + ').\nBitte nutze den Druckdialog, um als PDF zu speichern.');
        } finally {
            document.body.removeChild(built.host);
        }
    }

    async function exportCombinedPDF() {
        const letter = buildOffscreenPages(buildLetterHTML(), 'letter');
        const resume = buildOffscreenPages(buildResumeHTML(), 'resume');
        try {
            const pdf = makePdf();
            drawPagesToPdf(pdf, letter.pages, true);
            drawPagesToPdf(pdf, resume.pages, false);
            pdf.save(pdfName('Bewerbung'));
        } catch (e) {
            alert('PDF-Export fehlgeschlagen (' + e.message + ').\nBitte nutze den Druckdialog, um als PDF zu speichern.');
        } finally {
            document.body.removeChild(letter.host);
            document.body.removeChild(resume.host);
        }
    }

    function downloadFile(name, content, mime) {
        const blob = new Blob([content], { type: mime });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }

    function serializeJSON() {
        return JSON.stringify({ app: 'bewerbungsgenerator', version: 9, exported: new Date().toISOString(), data: state }, null, 2);
    }

    function loadFromJSON(str) {
        const obj = JSON.parse(str);
        if (!obj || obj.app !== 'bewerbungsgenerator' || !obj.data) throw new Error('Keine g\u00fcltige Bewerbungsdaten-Datei');
        state = normalizeState(obj.data);
        setAccent(state.settings.accent);
        collapsed.clear();
        saveLocal();
        dataChanged();
    }

    function exportJSON() {
        downloadFile(pdfName('Bewerbung').replace(/\.pdf$/, '.json'), serializeJSON(), 'application/json');
    }

    function importJSONFile(file) {
        if (!file) return;
        const reader = new FileReader();
        reader.onload = e => {
            try {
                loadFromJSON(e.target.result);
            } catch (err) {
                alert('Import fehlgeschlagen: ' + err.message);
            }
        };
        reader.readAsText(file);
    }

    function exportXMLString() {
        const s = state;
        let x = '<?xml version="1.0" encoding="UTF-8"?>\n<resume>\n';
        x += '  <personal>\n';
        ['vorname', 'nachname', 'strasse', 'plz', 'ort', 'telefon', 'email', 'geburtsdatum'].forEach(k => {
            x += '    <' + k + '>' + escapeXML(s.personal[k]) + '</' + k + '>\n';
        });
        x += '    <image>' + s.personal.image + '</image>\n';
        x += '  </personal>\n';

        const projectsXML = projects => {
            let out = '      <projects>\n';
            (projects || []).forEach(p => {
                out += '        <project>\n';
                out += '          <title>' + escapeXML(p.title) + '</title>\n';
                out += '          <date>' + escapeXML(p.date) + '</date>\n';
                out += '          <desc>' + escapeXML(p.desc) + '</desc>\n';
                out += '        </project>\n';
            });
            return out + '      </projects>\n';
        };

        x += '  <experiences>\n';
        s.experiences.forEach(e => {
            x += '    <experience>\n';
            x += '      <company>' + escapeXML(e.company) + '</company>\n';
            x += '      <role>' + escapeXML(e.role) + '</role>\n';
            x += '      <date>' + escapeXML(e.date) + '</date>\n';
            x += '      <location>' + escapeXML(e.location) + '</location>\n';
            x += projectsXML(e.projects);
            x += '    </experience>\n';
        });
        x += '  </experiences>\n';

        x += '  <educations>\n';
        s.educations.forEach(e => {
            x += '    <education>\n';
            x += '      <school>' + escapeXML(e.school) + '</school>\n';
            x += '      <degree>' + escapeXML(e.degree) + '</degree>\n';
            x += '      <date>' + escapeXML(e.date) + '</date>\n';
            x += '      <location>' + escapeXML(e.location) + '</location>\n';
            x += '      <grade>' + escapeXML(e.grade) + '</grade>\n';
            x += projectsXML(e.projects);
            x += '    </education>\n';
        });
        x += '  </educations>\n';

        x += '  <personalProjects>\n';
        s.personalProjects.forEach(p => {
            x += '    <personalProject>\n';
            x += '      <title>' + escapeXML(p.title) + '</title>\n';
            x += '      <subtitle>' + escapeXML(p.subtitle) + '</subtitle>\n';
            x += '      <date>' + escapeXML(p.date) + '</date>\n';
            x += '      <link>' + escapeXML(p.link) + '</link>\n';
            x += '      <desc>' + escapeXML(p.desc) + '</desc>\n';
            x += '    </personalProject>\n';
        });
        x += '  </personalProjects>\n';

        x += '  <skills>\n';
        x += '    <languages>' + escapeXML(s.skills.languages) + '</languages>\n';
        x += '    <it>' + escapeXML(s.skills.it) + '</it>\n';
        x += '    <tools>' + escapeXML(s.skills.tools) + '</tools>\n';
        x += '  </skills>\n';

        const l = s.letter;
        x += '  <letter>\n';
        ['firma', 'ansprechpartner', 'strasse', 'plz', 'ort', 'betreff', 'datum', 'anrede', 'gruss', 'name'].forEach(k => {
            x += '    <' + k + '>' + escapeXML(l[k]) + '</' + k + '>\n';
        });
        x += '    <paragraphs>\n';
        (l.paragraphs || []).forEach(p => {
            x += '      <paragraph><text>' + escapeXML(p.text) + '</text></paragraph>\n';
        });
        x += '    </paragraphs>\n';
        x += '  </letter>\n';

        x += '</resume>';
        return x;
    }

    function importXMLString(str) {
        const doc = new DOMParser().parseFromString(str, 'text/xml');
        if (doc.getElementsByTagName('parsererror').length) throw new Error('Keine g\u00fcltige XML-Datei');

        const g = (el, tag) => {
            const n = el.getElementsByTagName(tag)[0];
            return n ? n.textContent : '';
        };
        const root = doc.getElementsByTagName('resume')[0] || doc;

        state.personal = {
            vorname: g(root, 'vorname'), nachname: g(root, 'nachname'),
            strasse: g(root, 'strasse'), plz: g(root, 'plz'), ort: g(root, 'ort'),
            telefon: g(root, 'telefon'), email: g(root, 'email'),
            geburtsdatum: g(root, 'geburtsdatum'),
            image: (root.getElementsByTagName('image')[0] ? root.getElementsByTagName('image')[0].textContent : '').trim()
        };

        const readProjects = parent => Array.from(parent.getElementsByTagName('project')).map(p => ({
            id: uid(), title: g(p, 'title'), date: g(p, 'date'), desc: g(p, 'desc')
        }));

        state.experiences = Array.from(root.getElementsByTagName('experience')).map(ex => ({
            id: uid(),
            company: g(ex, 'company'), role: g(ex, 'role'),
            date: g(ex, 'date'), location: g(ex, 'location'),
            projects: readProjects(ex)
        }));

        state.educations = Array.from(root.getElementsByTagName('education')).map(ed => ({
            id: uid(),
            school: g(ed, 'school'), degree: g(ed, 'degree'),
            date: g(ed, 'date'), location: g(ed, 'location'), grade: g(ed, 'grade'),
            projects: readProjects(ed)
        }));

        state.personalProjects = Array.from(root.getElementsByTagName('personalProject')).map(p => ({
            id: uid(),
            title: g(p, 'title'), subtitle: g(p, 'subtitle'),
            date: g(p, 'date'), link: g(p, 'link'), desc: g(p, 'desc')
        }));

        state.skills = { languages: g(root, 'languages'), it: g(root, 'it'), tools: g(root, 'tools') };

        const letterEl = root.getElementsByTagName('letter')[0];
        if (letterEl) {
            state.letter = defaultState().letter;
            ['firma', 'ansprechpartner', 'strasse', 'plz', 'ort', 'betreff', 'datum', 'anrede', 'gruss', 'name'].forEach(k => {
                state.letter[k] = g(letterEl, k);
            });
            state.letter.paragraphs = Array.from(letterEl.getElementsByTagName('paragraph')).map(p => ({
                id: uid(), text: g(p, 'text')
            }));
        }

        collapsed.clear();
        setAccent(state.settings.accent);
        saveLocal();
        dataChanged();
    }

    function exportXML() {
        downloadFile(pdfName('Bewerbung').replace(/\.pdf$/, '.xml'), exportXMLString(), 'text/xml');
    }

    function importXMLFile(file) {
        if (!file) return;
        const reader = new FileReader();
        reader.onload = e => {
            try {
                importXMLString(e.target.result);
            } catch (err) {
                alert('Import fehlgeschlagen: ' + err.message);
            }
        };
        reader.readAsText(file);
    }

    function loadDemo() {
        state = defaultState();
        state.personal = {
            vorname: 'Max', nachname: 'Mustermann',
            strasse: 'Musterstra\u00dfe 12', plz: '10115', ort: 'Berlin',
            telefon: '+49 170 1234567', email: 'max.mustermann@example.de',
            geburtsdatum: '01.01.1995', image: ''
        };
        state.experiences = [
            {
                id: uid(), company: 'Tech Solutions GmbH', role: 'Frontend-Entwickler',
                date: '03/2022 \u2013 heute', location: 'Berlin',
                projects: [
                    { id: uid(), title: 'Relaunch der Kundenplattform', date: '2023', desc: 'Moderne Single-Page-Architektur, Ladezeit um 60% reduziert.' },
                    { id: uid(), title: 'Design-System \u201eAurora\u201c', date: '2022', desc: 'Wiederverwendbare Komponentenbibliothek f\u00fcr 4 Produkte.' }
                ]
            },
            {
                id: uid(), company: 'Digital Works AG', role: 'Werkstudent Webentwicklung',
                date: '09/2020 \u2013 02/2022', location: 'Potsdam',
                projects: [
                    { id: uid(), title: 'Shop-Migration', date: '2021', desc: 'Umzug des Onlineshops auf ein headless CMS.' }
                ]
            }
        ];
        state.educations = [
            {
                id: uid(), school: 'Hochschule f\u00fcr Technik und Wirtschaft', degree: 'B.Sc. Medieninformatik',
                date: '10/2017 \u2013 09/2021', location: 'Berlin', grade: 'Note 1,7',
                projects: [
                    { id: uid(), title: 'Bachelorarbeit: Barrierefreie Web-Apps', date: '2021', desc: 'Entwicklung und Evaluation eines WCAG-2.1-Audit-Tools.' }
                ]
            },
            {
                id: uid(), school: 'Albert-Einstein-Gymnasium', degree: 'Abitur',
                date: '2011 \u2013 2017', location: 'Berlin', grade: '',
                projects: []
            }
        ];
        state.personalProjects = [
            {
                id: uid(), title: 'OpenSource-Kalender \u201eZeitplaner\u201c', subtitle: 'JavaScript \u00b7 1,2k Stars auf GitHub',
                date: 'seit 2022', link: 'github.com/maxmustermann/zeitplaner',
                desc: 'Offlinef\u00e4higer Kalender mit Sync-Engine.' }
        ];
        state.skills = {
            languages: 'Deutsch (Muttersprache), Englisch (C1), Spanisch (A2)',
            it: 'JavaScript, TypeScript, HTML5, CSS3, React, Node.js',
            tools: 'Git, Figma, Docker, Jira'
        };
        state.letter = {
            firma: 'Innovative Software GmbH', ansprechpartner: 'Frau Anna Schmidt',
            strasse: 'Beispielallee 5', plz: '20095', ort: 'Hamburg',
            betreff: 'Bewerbung als Frontend-Entwickler(in)',
            datum: '', anrede: 'Sehr geehrte Frau Schmidt,',
            paragraphs: [
                { id: uid(), text: 'mit gro\u00dfem Interesse habe ich Ihre Stellenausschreibung f\u00fcr Frontend-Entwicklung gelesen. Die Kombination aus modernem Tech-Stack und nutzerzentriertem Design entspricht genau dem, was ich mir f\u00fcr meine n\u00e4chste berufliche Station w\u00fcnsche.' },
                { id: uid(), text: 'In den letzten drei Jahren habe ich bei der Tech Solutions GmbH ma\u00dfgeblich den Relaunch der Kundenplattform vorangetrieben und ein Design-System aufgebaut, das heute in vier Produkten eingesetzt wird. Dabei lege ich besonderen Wert auf sauberen Code, Performance und Barrierefreiheit.' },
                { id: uid(), text: 'Gerne \u00fcberzeuge ich Sie in einem pers\u00f6nlichen Gespr\u00e4ch von meiner Motivation und meinen F\u00e4higkeiten.' }
            ],
            gruss: 'Mit freundlichen Gr\u00fc\u00dfen', name: ''
        };
        setAccent(state.settings.accent);
        collapsed.clear();
        saveLocal();
        dataChanged();
    }

    function resetAll() {
        state = defaultState();
        setAccent(state.settings.accent);
        collapsed.clear();
        try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
        saveLocal();
        dataChanged();
    }

    function renderDashboard() {
        const grid = document.getElementById('dashGrid');
        if (!grid) return;
        const p = state.personal;
        const name = [p.vorname, p.nachname].filter(Boolean).join(' ');
        const expCount = state.experiences.length + state.educations.length;
        const parCount = state.letter.paragraphs.length;

        grid.innerHTML = '' +
            '<div class="dash-card">' +
                '<div class="dash-head"><h3>Lebenslauf</h3><span class="pill ' + (expCount ? 'ok' : 'warn') + '">' + (expCount ? expCount + ' Eintr\u00e4ge' : 'leer') + '</span></div>' +
                '<p>' + (name ? esc(name) : 'Noch keine Personalien eingetragen.') + '</p>' +
                '<div class="dash-actions"><a class="btn" href="lebenslauf.html">Bearbeiten</a><button class="btn" data-app-act="pdf-resume">PDF</button></div>' +
            '</div>' +
            '<div class="dash-card">' +
                '<div class="dash-head"><h3>Anschreiben</h3><span class="pill ' + (state.letter.betreff || state.letter.firma ? 'ok' : 'warn') + '">' + (parCount ? parCount + ' Abs\u00e4tze' : 'leer') + '</span></div>' +
                '<p>' + (state.letter.firma ? 'An ' + esc(state.letter.firma) : 'Noch kein Empf\u00e4nger festgelegt.') + '</p>' +
                '<div class="dash-actions"><a class="btn" href="anschreiben.html">Bearbeiten</a><button class="btn" data-app-act="pdf-letter">PDF</button></div>' +
            '</div>' +
            '<div class="dash-card">' +
                '<div class="dash-head"><h3>Komplette Bewerbung</h3><span class="pill ok">PDF</span></div>' +
                '<p>Anschreiben und Lebenslauf in einer PDF, Seite f\u00fcr Seite.</p>' +
                '<div class="dash-actions"><button class="btn primary" data-app-act="pdf-combined">Jetzt erzeugen</button></div>' +
            '</div>';

        grid.querySelectorAll('[data-app-act]').forEach(btn => {
            btn.addEventListener('click', () => {
                const act = btn.dataset.appAct;
                if (act === 'pdf-resume') exportResumePDF();
                else if (act === 'pdf-letter') exportLetterPDF();
                else if (act === 'pdf-combined') exportCombinedPDF();
            });
        });
    }

    function wireCommon() {
        const jsonExportBtn = document.getElementById('jsonExportBtn');
        const jsonImportBtn = document.getElementById('jsonImportBtn');
        const xmlExportBtn = document.getElementById('xmlExportBtn');
        const xmlImportBtn = document.getElementById('xmlImportBtn');
        const demoBtn = document.getElementById('demoBtn');
        const resetBtn = document.getElementById('resetBtn');
        const combinedBtn = document.getElementById('combinedBtn');

        if (jsonExportBtn) jsonExportBtn.addEventListener('click', exportJSON);
        if (xmlExportBtn) xmlExportBtn.addEventListener('click', exportXML);
        if (combinedBtn) combinedBtn.addEventListener('click', exportCombinedPDF);
        if (demoBtn) demoBtn.addEventListener('click', loadDemo);
        if (resetBtn) resetBtn.addEventListener('click', () => {
            if (confirm('Alle Daten l\u00f6schen und neu starten?')) resetAll();
        });

        const ensureInput = (id, handler) => {
            let input = document.getElementById(id);
            if (!input) {
                input = document.createElement('input');
                input.type = 'file';
                input.id = id;
                input.style.display = 'none';
                document.body.appendChild(input);
            }
            input.addEventListener('change', () => {
                handler(input.files[0]);
                input.value = '';
            });
            return input;
        };

        if (jsonImportBtn) {
            const input = ensureInput('jsonInput', importJSONFile);
            jsonImportBtn.addEventListener('click', () => input.click());
        }
        if (xmlImportBtn) {
            const input = ensureInput('xmlInput', importXMLFile);
            xmlImportBtn.addEventListener('click', () => input.click());
        }
    }

    (function init() {
        const saved = loadLocal();
        if (saved) state = saved;
        setAccent(state.settings.accent);
        wireCommon();
        renderDashboard();
        document.addEventListener('app:data-changed', () => {
            if (document.getElementById('dashGrid')) renderDashboard();
        });
    })();

    window.App = {
        get state() { return state; },
        uid: uid,
        esc: esc,
        escapeXML: escapeXML,
        setAccent: setAccent,
        setByPath: setByPath,
        field: field,
        area: area,
        gap: gap,
        todayDE: todayDE,
        collapsed: collapsed,
        scheduleSave: scheduleSave,
        saveLocal: saveLocal,
        dataChanged: dataChanged,
        renderPreview: renderPreview,
        buildResumeHTML: buildResumeHTML,
        buildLetterHTML: buildLetterHTML,
        exportResumePDF: exportResumePDF,
        exportLetterPDF: exportLetterPDF,
        exportCombinedPDF: exportCombinedPDF,
        exportJSON: exportJSON,
        importJSONFile: importJSONFile,
        loadFromJSON: loadFromJSON,
        exportXML: exportXML,
        exportXMLString: exportXMLString,
        importXMLFile: importXMLFile,
        importXMLString: importXMLString,
        loadDemo: loadDemo,
        resetAll: resetAll
    };
})();
