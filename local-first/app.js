(() => {
  'use strict';

  const CONFIG = {
    localvault: {
      name: 'LocalVault',
      description: 'A private ledger for income, spending and recurring bills.',
      fields: [
        ['title', 'Description', 'text', { required: true, maxlength: 90 }],
        ['amount', 'Amount (₹)', 'number', { required: true, min: 0, step: '0.01' }],
        ['category', 'Category', 'select', { options: 'Food,Home,Transport,Health,Salary,Shopping,Other' }],
        ['kind', 'Type', 'select', { options: 'Expense,Income,Bill' }],
        ['date', 'Date', 'date', { required: true }]
      ],
      samples: [
        { title: 'Monthly salary', amount: 42000, category: 'Salary', kind: 'Income', date: '2026-12-01' },
        { title: 'Internet bill', amount: 899, category: 'Home', kind: 'Bill', date: '2026-12-05' }
      ]
    },
    hirelens: {
      name: 'HireLens',
      description: 'A focused job pipeline with role-fit signals and follow-up tracking.',
      fields: [
        ['company', 'Company', 'text', { required: true, maxlength: 90 }],
        ['role', 'Role', 'text', { required: true, maxlength: 90 }],
        ['status', 'Stage', 'select', { options: 'Saved,Applied,Assessment,Interview,Offer,Rejected' }],
        ['skills', 'Your skills', 'text', { maxlength: 500 }],
        ['date', 'Follow-up date', 'date'],
        ['url', 'Job URL', 'url', { maxlength: 500 }],
        ['notes', 'Notes', 'textarea', { maxlength: 1200 }]
      ],
      samples: [{ company: 'Northstar Labs', role: 'Frontend Intern', status: 'Applied', skills: 'JavaScript, React, CSS', date: '2026-12-20', url: '' }]
    },
    studyos: {
      name: 'StudyOS',
      description: 'Notes, active recall and focused study sessions in one quiet workspace.',
      fields: [
        ['title', 'Title', 'text', { required: true, maxlength: 100 }],
        ['kind', 'Type', 'select', { options: 'Note,Flashcard,Task' }],
        ['subject', 'Subject', 'text', { maxlength: 80 }],
        ['content', 'Prompt / notes', 'textarea', { maxlength: 4000 }],
        ['answer', 'Answer (flashcards)', 'textarea', { maxlength: 2000 }],
        ['date', 'Due / review date', 'date']
      ],
      samples: [{ title: 'Arrays', kind: 'Flashcard', subject: 'Data structures', content: 'What is the time complexity of accessing an array element by index?', answer: 'O(1) — direct indexed access.', date: '2026-12-18' }]
    },
    shoplocal: {
      name: 'ShopLocal',
      description: 'A lightweight neighbourhood catalogue with stock-aware order lists.',
      fields: [
        ['product', 'Product', 'text', { required: true, maxlength: 90 }],
        ['price', 'Price (₹)', 'number', { required: true, min: 0, step: '0.01' }],
        ['category', 'Category', 'select', { options: 'Food,Clothing,Home,Books,Electronics,Other' }],
        ['stock', 'Available stock', 'number', { required: true, min: 0, step: '1' }],
        ['description', 'Description', 'textarea', { maxlength: 500 }]
      ],
      samples: [{ product: 'Handmade notebook', price: 180, category: 'Books', stock: 12, description: 'Recycled paper, hand-bound.' }]
    },
    healthdesk: {
      name: 'HealthDesk',
      description: 'A private log for hydration, sleep and movement. Not a medical record.',
      fields: [
        ['activity', 'Activity', 'text', { required: true, maxlength: 90 }],
        ['value', 'Amount', 'number', { required: true, min: 0, step: '0.1' }],
        ['category', 'Type', 'select', { options: 'Water (ml),Sleep (hours),Workout (minutes)' }],
        ['date', 'Date', 'date', { required: true }],
        ['notes', 'Notes', 'textarea', { maxlength: 500 }]
      ],
      samples: [{ activity: 'Morning walk', value: 25, category: 'Workout (minutes)', date: '2026-12-14', notes: 'Easy pace.' }]
    },
    eventport: {
      name: 'EventPort',
      description: 'Plan small gatherings, manage RSVPs and export calendar invitations.',
      fields: [
        ['title', 'Event name', 'text', { required: true, maxlength: 100 }],
        ['date', 'Date and time', 'datetime-local', { required: true }],
        ['category', 'Category', 'select', { options: 'Meetup,Workshop,Talk,Community,Other' }],
        ['venue', 'Venue', 'text', { maxlength: 120 }],
        ['capacity', 'Capacity', 'number', { min: 1, step: '1' }],
        ['description', 'Details', 'textarea', { maxlength: 1200 }]
      ],
      samples: [{ title: 'Community design meetup', date: '2026-12-20T18:00', category: 'Meetup', venue: 'Pune', capacity: 30 }]
    },
    codecanvas: {
      name: 'CodeCanvas',
      description: 'A browser-based playground for small HTML, CSS and JavaScript experiments.',
      fields: [
        ['name', 'Snippet name', 'text', { required: true, maxlength: 90 }],
        ['language', 'Language', 'select', { options: 'HTML,CSS,JavaScript' }],
        ['code', 'Code', 'textarea', { required: true, maxlength: 20000 }],
        ['notes', 'Notes', 'textarea', { maxlength: 1000 }]
      ],
      samples: [{ name: 'Editorial card', language: 'HTML', code: '<article class="card"><span>FIELD NOTE / 001</span><h1>Make it useful.</h1><p>Small experiments, carefully made.</p></article>', notes: 'Starter snippet.' }]
    }
  };

  const appId = document.body.dataset.app;
  const config = CONFIG[appId];
  if (!config) return;

  const $ = (selector) => document.querySelector(selector);
  const storageKey = 'sm-' + appId + '-v2';
  const panelLabels = {
    localvault: ['New transaction', 'Your ledger'], hirelens: ['Add an opportunity', 'Application pipeline'],
    studyos: ['Create a study card', 'Your study library'], shoplocal: ['Add a catalogue item', 'Product catalogue'],
    healthdesk: ['Log a routine', 'Your activity log'], eventport: ['Create an event', 'Event calendar'],
    codecanvas: ['Save a snippet', 'Snippet library']
  };
  document.querySelector('.grid .panel h2').textContent = panelLabels[appId][0];
  document.querySelectorAll('.grid .panel h2')[1].textContent = panelLabels[appId][1];
  const themeKey = 'sm-theme';
  const today = new Date().toISOString().slice(0, 10);
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const makeId = () => (window.crypto && crypto.randomUUID)
    ? crypto.randomUUID()
    : 'record-' + Date.now() + '-' + Math.random().toString(36).slice(2);
  const element = (tag, className, text) => {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (text !== undefined) item.textContent = text;
    return item;
  };
  const escapeIcs = (value) => String(value || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, '\\$&');
  const safeText = (value) => String(value == null ? '' : value);

  let records;
  try {
    const current = localStorage.getItem(storageKey);
    const legacy = current === null ? localStorage.getItem('sm-' + appId + '-v1') : null;
    const saved = JSON.parse(current || legacy || 'null');
    records = Array.isArray(saved) ? saved.filter((item) => item && typeof item === 'object' && !Array.isArray(item)).map((item) => ({ ...item, id: item.id || makeId() })) : clone(config.samples).map((item) => ({ ...item, id: makeId() }));
  } catch {
    records = clone(config.samples).map((item) => ({ ...item, id: makeId() }));
  }
  let editingId = null;
  let basket = new Map();
  let timerHandle = null;
  let timerSeconds = 25 * 60;
  let timerMode = 'focus';
  let flashcardIndex = 0;
  let showAnswer = false;

  $('#brand').textContent = config.name;
  $('#headline').textContent = config.name;
  $('#intro').textContent = config.description;
  $('#theme').textContent = '◐ Theme';

  const form = $('#form');
  const submit = element('button', 'primary', 'Save record');
  submit.type = 'submit';
  config.fields.forEach(([name, label, type, options = {}]) => {
    const wrapper = element('label', '', label);
    let input;
    if (type === 'select') {
      input = element('select');
      (options.options || '').split(',').forEach((value) => {
        const option = element('option', '', value);
        option.value = value;
        input.append(option);
      });
    } else if (type === 'textarea') {
      input = element('textarea');
      input.rows = 3;
    } else {
      input = element('input');
      input.type = type;
    }
    input.name = name;
    Object.entries(options).forEach(([key, value]) => {
      if (key !== 'options' && key in input) input[key] = value;
    });
    wrapper.append(input);
    form.append(wrapper);
  });
  form.append(submit);

  const status = element('p', 'meta');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  $('#special-note').append(status);

  function notify(message) {
    status.textContent = message;
  }

  function persist() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(records));
      return true;
    } catch (error) {
      notify('Could not save: browser storage may be full or disabled. Export a backup before continuing.');
      return false;
    }
  }

  function download(content, filename, mime) {
    const url = URL.createObjectURL(new Blob([content], { type: mime }));
    const anchor = element('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function csvCell(value) {
    return '"' + safeText(value).replace(/"/g, '""') + '"';
  }

  function exportCsv() {
    const keys = [...new Set(records.flatMap((record) => Object.keys(record)))].filter((key) => key !== 'id');
    const rows = [keys, ...records.map((record) => keys.map((key) => safeText(record[key])))];
    download(rows.map((row) => row.map(csvCell).join(',')).join('\r\n'), appId + '-records.csv', 'text/csv;charset=utf-8');
    notify('CSV backup prepared.');
  }

  function exportJson() {
    download(JSON.stringify({ app: appId, version: 2, exportedAt: new Date().toISOString(), records }, null, 2), appId + '-backup.json', 'application/json');
    notify('JSON backup prepared.');
  }

  function validateImport(value) {
    if (Array.isArray(value)) return value;
    if (value && value.app === appId && Array.isArray(value.records)) return value.records;
    throw new Error('This backup does not contain a valid record list for ' + config.name + '.');
  }

  function makeStats() {
    const month = today.slice(0, 7);
    if (appId === 'localvault') {
      const income = records.filter((x) => x.kind === 'Income' && String(x.date || '').startsWith(month)).reduce((sum, x) => sum + Number(x.amount || 0), 0);
      const outflow = records.filter((x) => x.kind !== 'Income' && String(x.date || '').startsWith(month)).reduce((sum, x) => sum + Number(x.amount || 0), 0);
      return [['Income this month', '₹' + income.toLocaleString('en-IN')], ['Outflow this month', '₹' + outflow.toLocaleString('en-IN')], ['Net position', '₹' + (income - outflow).toLocaleString('en-IN')]];
    }
    if (appId === 'hirelens') {
      return [['Applications', records.length], ['In progress', records.filter((x) => ['Applied', 'Assessment', 'Interview'].includes(x.status)).length], ['Offers', records.filter((x) => x.status === 'Offer').length]];
    }
    if (appId === 'studyos') {
      return [['Study records', records.length], ['Flashcards', records.filter((x) => x.kind === 'Flashcard').length], ['Tasks', records.filter((x) => x.kind === 'Task').length]];
    }
    if (appId === 'shoplocal') {
      return [['Products', records.length], ['Low stock', records.filter((x) => Number(x.stock) <= 3).length], ['Basket items', [...basket.values()].reduce((sum, x) => sum + x.quantity, 0)]];
    }
    if (appId === 'healthdesk') {
      const water = records.filter((x) => x.category === 'Water (ml)' && x.date === today).reduce((sum, x) => sum + Number(x.value || 0), 0);
      const sleep = records.filter((x) => x.category === 'Sleep (hours)' && x.date === today).reduce((sum, x) => sum + Number(x.value || 0), 0);
      const movement = records.filter((x) => x.category === 'Workout (minutes)' && x.date === today).reduce((sum, x) => sum + Number(x.value || 0), 0);
      return [['Water today', water.toLocaleString('en-IN') + ' ml'], ['Sleep logged', sleep + ' h'], ['Movement', movement + ' min']];
    }
    if (appId === 'eventport') {
      return [['Events', records.length], ['Upcoming', records.filter((x) => String(x.date || '') >= new Date().toISOString().slice(0, 16)).length], ['Going', records.filter((x) => x.rsvp).length]];
    }
    return [['Snippets', records.length], ['HTML', records.filter((x) => x.language === 'HTML').length], ['JavaScript', records.filter((x) => x.language === 'JavaScript').length]];
  }

  function drawStats() {
    const root = $('#stats');
    root.replaceChildren();
    makeStats().forEach(([label, value]) => {
      const card = element('div', 'stat');
      card.append(element('small', '', label), element('b', '', safeText(value)));
      root.append(card);
    });
  }

  function primaryText(record) {
    return record.title || record.role || record.product || record.name || record.activity || record.company || 'Untitled record';
  }

  function matches(record, query, category) {
    const text = Object.values(record).join(' ').toLowerCase();
    const categoryMatch = !category || ['category', 'kind', 'status', 'language', 'subject'].some((key) => record[key] === category);
    return text.includes(query) && categoryMatch;
  }

  function draw() {
    persist();
    drawStats();
    if ($('#special').renderBasket) $('#special').renderBasket();
    if ($('#special').refreshPanel) $('#special').refreshPanel();
    const list = $('#items');
    list.replaceChildren();
    const query = $('#search').value.trim().toLowerCase();
    const selectedCategory = $('#filter').value;
    const sorted = records.filter((record) => matches(record, query, selectedCategory));
    sorted.sort((a, b) => {
      if ($('#sort').value === 'name') return primaryText(a).localeCompare(primaryText(b));
      if ($('#sort').value === 'amount') return Number(b.amount || b.price || b.value || 0) - Number(a.amount || a.price || a.value || 0);
      return String(b.date || '').localeCompare(String(a.date || '')) || String(b.id).localeCompare(String(a.id));
    });
    if (!sorted.length) {
      list.append(element('div', 'empty', records.length ? 'No matching records. Clear the search or category filter.' : 'Your workspace is clear. Add a record to get started.'));
      return;
    }
    sorted.forEach((record, index) => {
      const card = element('article', 'item');
      card.style.animationDelay = Math.min(index * 35, 280) + 'ms';
      card.append(element('h3', '', primaryText(record)));
      const detail = Object.entries(record)
        .filter(([key, value]) => key !== 'id' && key !== 'answer' && key !== 'code' && value !== '' && value != null)
        .map(([key, value]) => key + ': ' + safeText(value))
        .join(' · ');
      card.append(element('div', 'meta', detail));
      const actions = element('div', 'item-actions');
      const edit = element('button', '', 'Edit');
      edit.type = 'button';
      edit.addEventListener('click', () => {
        editingId = record.id;
        config.fields.forEach(([key]) => { if (form.elements[key]) form.elements[key].value = record[key] || ''; });
        submit.textContent = 'Update record';
        form.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      const remove = element('button', 'danger', 'Delete');
      remove.type = 'button';
      remove.addEventListener('click', () => {
        if (!confirm('Delete "' + primaryText(record) + '"?')) return;
        records = records.filter((item) => item.id !== record.id);
        if (appId === 'shoplocal') basket.delete(record.id);
        draw();
        notify('Record deleted.');
      });
      actions.append(edit, remove);

      if (appId === 'studyos' && record.kind === 'Flashcard') {
        const review = element('button', '', 'Practice card');
        review.type = 'button';
        review.addEventListener('click', () => {
          const answer = card.querySelector('.answer');
          if (answer) answer.remove();
          else card.append(element('p', 'notice answer', record.answer || 'Add an answer to this flashcard.'));
        });
        actions.append(review);
      }
      if (appId === 'shoplocal') {
        const add = element('button', '', 'Add to basket');
        add.type = 'button';
        add.disabled = Number(record.stock) <= 0;
        add.addEventListener('click', () => {
          const current = basket.get(record.id) || { record, quantity: 0 };
          if (current.quantity >= Number(record.stock || 0)) return notify('Basket cannot exceed available stock.');
          current.quantity += 1;
          basket.set(record.id, current);
          draw();
          notify('Added to basket.');
        });
        actions.append(add);
      }
      if (appId === 'eventport') {
        const rsvp = element('button', '', record.rsvp ? 'Going ✓' : 'RSVP');
        rsvp.type = 'button';
        rsvp.addEventListener('click', () => { record.rsvp = !record.rsvp; draw(); });
        const calendar = element('button', '', 'Add to calendar');
        calendar.type = 'button';
        calendar.addEventListener('click', () => exportCalendar(record));
        actions.append(rsvp, calendar);
      }
      if (appId === 'codecanvas') {
        const load = element('button', '', 'Open in editor');
        load.type = 'button';
        load.addEventListener('click', () => {
          const editor = $('#special');
          const code = editor.querySelector('[name="playground-code"]');
          if (code) { code.value = record.code || ''; editor.updateCodePreview(); editor.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
        });
        actions.append(load);
      }
      card.append(actions);
      list.append(card);
    });
  }

  function exportCalendar(record) {
    const date = new Date(record.date || Date.now());
    if (Number.isNaN(date.getTime())) return notify('Add a valid date before exporting this event.');
    const start = date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const end = new Date(date.getTime() + 60 * 60 * 1000).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Shubham Meghani//EventPort//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', 'UID:' + record.id + '@eventport.local', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z'), 'DTSTART:' + start, 'DTEND:' + end, 'SUMMARY:' + escapeIcs(record.title), 'LOCATION:' + escapeIcs(record.venue), 'DESCRIPTION:' + escapeIcs(record.description), 'END:VEVENT', 'END:VCALENDAR'];
    download(lines.join('\r\n'), 'eventport-invitation.ics', 'text/calendar;charset=utf-8');
    notify('Calendar invitation downloaded.');
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const values = Object.fromEntries(new FormData(form));
    const existing = records.find((record) => record.id === editingId);
    const next = { ...(existing || {}), ...values, id: editingId || makeId() };
    records = editingId ? records.map((record) => record.id === editingId ? next : record) : [next, ...records];
    editingId = null;
    form.reset();
    submit.textContent = 'Save record';
    draw();
    notify('Saved to this browser.');
  });

  $('#search').addEventListener('input', draw);
  $('#sort').addEventListener('change', draw);
  $('#export').addEventListener('click', exportJson);
  $('#clear').addEventListener('click', () => {
    if (!confirm('Clear every saved record from this browser? Export a backup first if you need one.')) return;
    records = [];
    draw();
    notify('Workspace cleared.');
  });
  $('#reset').addEventListener('click', () => {
    if (!confirm('Restore the original sample records? Your current records will be replaced.')) return;
    records = clone(config.samples).map((record) => ({ ...record, id: makeId() }));
    draw();
    notify('Sample workspace restored.');
  });
  $('#import').addEventListener('change', async (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    try {
      if (file.size > 2_000_000) throw new Error('Backup is larger than 2 MB.');
      const parsed = JSON.parse(await file.text());
      const imported = validateImport(parsed);
      if (imported.length > 5000) throw new Error('This backup contains too many records.');
      records = imported.map((record) => {
        if (!record || typeof record !== 'object' || Array.isArray(record)) throw new Error('Every record must be an object.');
        return { ...record, id: typeof record.id === 'string' && record.id ? record.id : makeId() };
      });
      draw();
      notify('Imported ' + records.length + ' records.');
    } catch (error) {
      notify('Import failed: ' + error.message);
    } finally {
      event.target.value = '';
    }
  });
  $('#theme').addEventListener('click', () => {
    document.body.classList.toggle('dark');
    localStorage.setItem(themeKey, document.body.classList.contains('dark') ? 'dark' : 'light');
  });
  if (localStorage.getItem(themeKey) === 'dark') document.body.classList.add('dark');

  const toolbar = $('#search').parentElement;
  const categoryFilter = element('select');
  categoryFilter.id = 'filter';
  categoryFilter.setAttribute('aria-label', 'Filter records by category');
  const allOption = element('option', '', 'All types');
  allOption.value = '';
  categoryFilter.append(allOption);
  ['category', 'kind', 'status', 'language', 'subject'].forEach((key) => {
    const values = [...new Set(records.map((record) => record[key]).filter(Boolean))];
    values.forEach((value) => {
      if ([...categoryFilter.options].some((option) => option.value === value)) return;
      const option = element('option', '', value);
      option.value = value;
      categoryFilter.append(option);
    });
  });
  toolbar.append(categoryFilter);
  categoryFilter.addEventListener('change', draw);

  const exportCsvButton = element('button', '', 'Export CSV');
  exportCsvButton.type = 'button';
  exportCsvButton.addEventListener('click', exportCsv);
  $('#export').parentElement.append(exportCsvButton);

  function mountSpecialFeature() {
    const root = $('#special');
    if (appId === 'localvault') {
      root.append(element('h2', '', 'Monthly pulse'));
      const budget = element('input');
      budget.type = 'number';
      budget.min = '0';
      budget.placeholder = 'Set a monthly spending target (₹)';
      budget.setAttribute('aria-label', 'Monthly spending target in rupees');
      budget.value = localStorage.getItem(storageKey + '-budget') || '';
      const progress = element('div', 'notice', 'Set a target to compare it with this month’s outflow.');
      const update = () => {
        const target = Number(budget.value);
        if (target > 0) {
          localStorage.setItem(storageKey + '-budget', String(target));
          const spent = records.filter((record) => record.kind !== 'Income' && String(record.date || '').startsWith(today.slice(0, 7))).reduce((sum, record) => sum + Number(record.amount || 0), 0);
          const percent = Math.round(spent / target * 100);
          progress.textContent = '₹' + spent.toLocaleString('en-IN') + ' of ₹' + target.toLocaleString('en-IN') + ' · ' + percent + '% used' + (percent > 100 ? ' · over target' : '');
        }
      };
      budget.addEventListener('change', update);
      root.append(budget, progress);
      root.refreshPanel = update;
      update();
    }

    if (appId === 'hirelens') {
      root.append(element('h2', '', 'Role-fit analysis'));
      const skills = element('input');
      skills.placeholder = 'Your skills, comma separated';
      skills.setAttribute('aria-label', 'Your skills');
      const description = element('textarea');
      description.placeholder = 'Paste the job description here…';
      description.setAttribute('aria-label', 'Job description');
      const analyze = element('button', 'primary', 'Analyse role fit');
      const result = element('div', 'notice', 'Compare your skills with the requirements in a job description.');
      analyze.type = 'button';
      analyze.addEventListener('click', () => {
        const terms = skills.value.split(',').map((term) => term.trim()).filter((term) => term.length > 1);
        const text = description.value.toLowerCase();
        if (!terms.length || !text) return result.textContent = 'Enter your skills and paste a job description first.';
        const found = terms.filter((term) => text.includes(term.toLowerCase()));
        const missing = terms.filter((term) => !text.includes(term.toLowerCase()));
        const score = Math.round(found.length / terms.length * 100);
        result.textContent = score + '% of your listed skills appear in the description. Matches: ' + (found.join(', ') || 'none') + '. Not found: ' + (missing.join(', ') || 'none') + '. This is keyword overlap, not an automated hiring score.';
      });
      root.append(skills, description, analyze, result);
    }

    if (appId === 'studyos') {
      root.append(element('h2', '', 'Focus room'));
      const display = element('div', 'stat', '25:00');
      const mode = element('div', 'meta', 'FOCUS SESSION');
      const start = element('button', 'primary', 'Start');
      const pause = element('button', '', 'Pause');
      const reset = element('button', '', 'Reset');
      const shortBreak = element('button', '', '5 min break');
      const tick = () => {
        timerSeconds = Math.max(0, timerSeconds - 1);
        display.textContent = String(Math.floor(timerSeconds / 60)).padStart(2, '0') + ':' + String(timerSeconds % 60).padStart(2, '0');
        if (!timerSeconds) {
          clearInterval(timerHandle);
          timerHandle = null;
          mode.textContent = timerMode === 'focus' ? 'SESSION COMPLETE — TAKE A BREATHER' : 'BREAK COMPLETE — BACK TO IT';
          if ('Notification' in window && Notification.permission === 'granted') new Notification('StudyOS', { body: mode.textContent });
        }
      };
      start.addEventListener('click', () => {
        if (timerHandle || !timerSeconds) return;
        if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
        timerHandle = setInterval(tick, 1000);
      });
      pause.addEventListener('click', () => { clearInterval(timerHandle); timerHandle = null; });
      const resetTimer = (minutes, nextMode) => {
        clearInterval(timerHandle);
        timerHandle = null;
        timerSeconds = minutes * 60;
        timerMode = nextMode;
        display.textContent = String(minutes).padStart(2, '0') + ':00';
        mode.textContent = nextMode === 'focus' ? 'FOCUS SESSION' : 'SHORT BREAK';
      };
      reset.addEventListener('click', () => resetTimer(25, 'focus'));
      shortBreak.addEventListener('click', () => resetTimer(5, 'break'));
      root.append(mode, display, start, pause, reset, shortBreak);
    }

    if (appId === 'shoplocal') {
      root.append(element('h2', '', 'Order basket'));
      const basketList = element('div', 'notice', 'Your basket is empty.');
      const share = element('button', 'primary', 'Prepare WhatsApp order');
      share.type = 'button';
      const renderBasket = () => {
        if (!basket.size) return basketList.textContent = 'Your basket is empty.';
        const entries = [...basket.values()];
        const total = entries.reduce((sum, item) => sum + Number(item.record.price || 0) * item.quantity, 0);
        basketList.textContent = entries.map((item) => item.record.product + ' × ' + item.quantity + ' — ₹' + (Number(item.record.price || 0) * item.quantity).toLocaleString('en-IN')).join(' · ') + ' · Total ₹' + total.toLocaleString('en-IN');
      };
      share.addEventListener('click', () => {
        if (!basket.size) return notify('Add at least one product to the basket.');
        const lines = [...basket.values()].map((item) => item.record.product + ' x ' + item.quantity + ' — ₹' + (Number(item.record.price || 0) * item.quantity));
        const total = [...basket.values()].reduce((sum, item) => sum + Number(item.record.price || 0) * item.quantity, 0);
        const message = ['Order enquiry', ...lines, 'Total: ₹' + total, '', 'Please confirm availability.'].join('\n');
        window.open('https://wa.me/?text=' + encodeURIComponent(message), '_blank', 'noopener,noreferrer');
      });
      root.append(basketList, share);
      root.dataset.renderBasket = 'true';
      root.renderBasket = renderBasket;
    }

    if (appId === 'healthdesk') {
      root.append(element('h2', '', 'Today’s routine'));
      const targets = [
        ['Water (ml)', 2000, 'Water target (ml)'],
        ['Sleep (hours)', 8, 'Sleep target (hours)'],
        ['Workout (minutes)', 30, 'Movement target (minutes)']
      ];
      const renderTargets = () => {
        root.querySelectorAll('.routine-progress').forEach((item) => item.remove());
        targets.forEach(([kind, target]) => {
          const total = records.filter((record) => record.category === kind && record.date === today).reduce((sum, record) => sum + Number(record.value || 0), 0);
          const line = element('div', 'notice routine-progress', kind.replace(' (', ' · ').replace(')', '') + ': ' + total + ' / ' + target + (kind === 'Water (ml)' ? ' ml' : kind === 'Sleep (hours)' ? ' h' : ' min'));
          const track = element('div', 'routine-progress');
          track.style.cssText = 'height:7px;margin:-8px 0 12px;background:var(--paper-2);border-radius:9px;overflow:hidden';
          const fill = element('div');
          fill.style.cssText = 'height:100%;width:' + Math.min(100, total / target * 100) + '%;background:var(--accent);border-radius:9px;transition:width .4s';
          track.append(fill);
          root.append(line, track);
        });
      };
      root.refreshPanel = renderTargets;
      renderTargets();
      root.append(element('p', 'meta', 'Targets are editable examples, not medical recommendations.'));
    }

    if (appId === 'eventport') {
      root.append(element('h2', '', 'Upcoming schedule'));
      const schedule = element('div', 'notice');
      const renderSchedule = () => {
        const upcoming = records.filter((record) => String(record.date || '') >= new Date().toISOString().slice(0, 16)).sort((a, b) => String(a.date).localeCompare(String(b.date)));
        schedule.textContent = upcoming.length ? upcoming.map((record) => new Date(record.date).toLocaleString() + ' · ' + record.title).join('  /  ') : 'No upcoming events. Add a date to your next gathering.';
      };
      root.append(schedule);
      root.refreshPanel = renderSchedule;
      renderSchedule();
    }

    if (appId === 'codecanvas') {
      root.append(element('h2', '', 'Live code workbench'));
      const toolbar = element('div', 'toolbar');
      const template = element('select');
      template.setAttribute('aria-label', 'Choose a starter template');
      [['Blank card', '<article class="card"><span>FIELD NOTE / 001</span><h1>Make it useful.</h1><p>Small experiments, carefully made.</p></article>'], ['Button interaction', '<main><h1>Try the button</h1><button id="hello">Click me</button><p id="message">Waiting for input.</p></main>'], ['Responsive layout', '<main class="layout"><article>01 / One</article><article>02 / Two</article><article>03 / Three</article></main>']].forEach(([name, value]) => {
        const option = element('option', '', name);
        option.value = value;
        template.append(option);
      });
      const run = element('button', 'primary', 'Run preview');
      const copy = element('button', '', 'Copy code');
      const code = element('textarea');
      code.name = 'playground-code';
      code.rows = 9;
      code.value = template.value;
      code.setAttribute('aria-label', 'HTML playground editor');
      const css = element('textarea');
      css.rows = 5;
      css.placeholder = 'CSS styles…';
      css.setAttribute('aria-label', 'CSS playground editor');
      const script = element('textarea');
      script.rows = 5;
      script.placeholder = 'JavaScript (runs only in the sandbox)…';
      script.setAttribute('aria-label', 'JavaScript playground editor');
      const frame = element('iframe', 'preview');
      frame.title = 'Isolated HTML preview';
      frame.setAttribute('sandbox', 'allow-scripts');
      frame.setAttribute('referrerpolicy', 'no-referrer');
      const consoleOutput = element('div', 'notice', 'Preview output appears here.');
      const runCode = () => {
        const encoded = btoa(unescape(encodeURIComponent(script.value)));
        const bridge = '<script>try{const source=decodeURIComponent(escape(atob("' + encoded + '")));new Function(source)()}catch(error){document.body.insertAdjacentHTML("beforeend","<pre>"+String(error.message).replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]))+"</pre>") }<\/script>';
        frame.srcdoc = code.value + '<style>' + css.value + '</style>' + bridge;
        consoleOutput.textContent = 'Preview refreshed in an isolated, opaque-origin iframe.';
      };
      template.addEventListener('change', () => { code.value = template.value; runCode(); });
      run.addEventListener('click', runCode);
      copy.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(code.value + '\n\n/* CSS */\n' + css.value + '\n\n/* JavaScript */\n' + script.value); notify('HTML, CSS and JavaScript copied.'); }
        catch { notify('Clipboard permission unavailable in this browser.'); }
      });
      toolbar.append(template, run, copy);
      root.append(toolbar, code, css, script, frame, consoleOutput);
      root.updateCodePreview = runCode;
      runCode();
    }
  }

  mountSpecialFeature();
  draw();
  window.addEventListener('pagehide', () => clearInterval(timerHandle));
})();