/* ConextID App with splash screen */
'use strict';
(function () {
  const appEl = document.getElementById('view');
  const progressEl = document.getElementById('progress');

  const ACCEPTED_DOC_TYPES = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ];
  const MAX_DOCS_PER_SECTION = 8;

  const initialState = () => ({
    version: 1,
    createdAt: new Date().toISOString(),
    subscriberType: null,
    entity: {
      residency: null,
      w8beneE: {},
      aml: {
        entityLegalName: '', entityType: '', jurisdiction: '', regNumber: '', formationDate: '', principalActivity: '',
        controlPerson: { name: '', title: '', dob: '', address: '' },
        owners: []
      },
      documents: [],
      signature: { name: '', date: '' }
    },
    individual: {
      isUSPerson: null,
      nonUSCertification: {},
      w8bene: {},
      accredited: { isAccredited: null, selections: [], documents: [], signature: { name: '', date: '' } },
      aml: {
        fullName: '', dob: '', pob: '', nationality: '', occupation: '', employer: '',
        govID: { type: '', number: '', issuer: '', expiry: '' },
        sourceOfFunds: [], otherSource: ''
      },
      w9: {},
      signature: { name: '', date: '' }
    },
    finalAttachments: { idDocs: [], proofOfAddress: [] },
    consent: { agree: false },
    lastStepKey: 'splash'
  });

  let state = loadState() || initialState();
  function saveState() { try { localStorage.setItem('conextid_state', JSON.stringify(state)); } catch (_) {} }
  function loadState() { try { return JSON.parse(localStorage.getItem('conextid_state') || 'null'); } catch (_) { return null; } }
  function resetState() { state = initialState(); saveState(); }

  function setProgress(pct) {
    if (!progressEl.querySelector('.bar')) { const bar = document.createElement('div'); bar.className = 'bar'; progressEl.appendChild(bar); }
    progressEl.querySelector('.bar').style.width = `${Math.max(0, Math.min(100, pct))}%`;
  }

  function h(tag, attrs = {}, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'class') el.className = v; else if (k === 'for') el.htmlFor = v; else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v); else if (v !== false && v != null) el.setAttribute(k, v);
    }
    for (const c of children.flat()) { if (c == null) continue; if (c instanceof Node) el.appendChild(c); else el.appendChild(document.createTextNode(String(c))); }
    return el;
  }

  function header(title, desc) { return [h('h1', {}, title), desc ? h('p', { class: 'section-desc' }, desc) : null]; }
  function buttons(btns) { const wrap = h('div', { class: 'buttons' }); for (const b of btns) { wrap.appendChild(h('button', { type: 'button', class: b.variant || '', onClick: b.onClick, disabled: !!b.disabled }, b.label)); } return wrap; }

  function fileInput({ id, label, helper, multiple = true, accept, acceptedTypes, onChange, maxFiles = MAX_DOCS_PER_SECTION }) {
    const types = acceptedTypes && acceptedTypes.length ? acceptedTypes : ACCEPTED_DOC_TYPES;
    const input = h('input', { type: 'file', id, multiple: multiple ? true : false, accept: accept || types.join(',') });
    const list = h('ul', { class: 'list', id: id + '-list' });
    input.addEventListener('change', () => {
      const files = Array.from(input.files || []);
      if (files.length > maxFiles) { input.value = ''; list.innerHTML = ''; alert(`Please select up to ${maxFiles} files.`); return; }
      if (files.some(f => !types.includes(f.type))) { input.value = ''; list.innerHTML = ''; alert('Selected file type is not allowed for this field.'); return; }
      list.innerHTML = '';
      files.forEach(f => list.appendChild(h('li', {}, `${f.name} (${Math.round(f.size/1024)} KB)`)));
      onChange && onChange(files);
    });
    return h('div', { class: 'field' }, h('label', { for: id }, label), input, helper ? h('div', { class: 'helper' }, helper) : null, list);
  }

  function textField({ id, label, type = 'text', value = '', placeholder = '', required = false, helper = '' }) {
    const input = h('input', { id, type, value, placeholder });
    return h('div', { class: 'field' }, h('label', { for: id }, label + (required ? ' *' : '')), input, helper ? h('div', { class: 'helper' }, helper) : null);
  }
  function selectField({ id, label, options, value = '' }) { const sel = h('select', { id }); sel.appendChild(h('option', { value: '' }, 'Please select')); for (const opt of options) sel.appendChild(h('option', { value: opt.value }, opt.label)); sel.value = value; return h('div', { class: 'field' }, h('label', { for: id }, label), sel); }

  function renderSplash() {
    setProgress(0);
    appEl.innerHTML = '';
    appEl.append(
      h('div', { class: 'splash-bg' },
        h('div', { class: 'splash-tile' },
          h('h1', {}, 'Start AML & KYC Screening'),
          h('p', { class: 'section-desc' }, 'Complete this form for compliance and identity verification.'),
          h('div', { class: 'splash-actions' },
            h('button', { type: 'button', onClick: () => { state.lastStepKey = 'start'; saveState(); route(); } }, 'Begin')
          )
        )
      )
    );
  }

  function renderStart() {
    setProgress(5);
    appEl.innerHTML = '';
    const err = h('p', { class: 'error', id: 'startErr', style: 'display:none;' }, 'complete all sections before continuing');
    appEl.append(
      ...header('Welcome to ConextID', 'Please start by choosing your subscriber type.'),
      h('form', {},
        selectField({ id: 'subscriberType', label: 'Are you an entity subscriber or individual subscriber?', options: [
          { value: 'entity', label: 'Entity subscriber' },
          { value: 'individual', label: 'Individual subscriber' }
        ], value: state.subscriberType || '' }),
        err,
        buttons([
          { label: 'Continue', onClick: () => {
            const v = appEl.querySelector('#subscriberType').value;
            if (!v) { err.style.display = ''; return; }
            state.subscriberType = v; state.lastStepKey = v === 'entity' ? 'entity.residency' : 'individual.usPerson'; saveState(); route();
          }}
        ])
      )
    );
  }

  // ... rest of the flows identical to earlier (entity, individual, AML, docs, signature, final attachments, summary) ...
  // Due to space, we reuse the previously implemented functions by copying from prior version.
  // BEGIN copied flows
  function renderEntityResidency() {
    setProgress(12);
    appEl.innerHTML = '';
    const err = h('p', { class: 'error', style: 'display:none;' }, 'complete all sections before continuing');
    appEl.append(
      ...header('Entity subscriber', 'Is the entity a U.S. or foreign entity/organization?'),
      h('form', {},
        selectField({ id: 'residency', label: 'Entity residency', options: [
          { value: 'us', label: 'U.S. entity/organization' },
          { value: 'foreign', label: 'Foreign entity/organization (W-8BEN-E required)' }
        ], value: state.entity.residency || '' }),
        err,
        buttons([
          { label: 'Back', variant: 'secondary', onClick: () => { state.lastStepKey = 'start'; saveState(); route(); }},
          { label: 'Continue', onClick: () => {
            const v = appEl.querySelector('#residency').value;
            if (!v) { err.style.display = ''; return; }
            state.entity.residency = v; state.lastStepKey = v === 'foreign' ? 'entity.w8beneE' : 'entity.aml'; saveState(); route();
          }}
        ])
      )
    );
  }
  function renderEntityW8BENE() {
    setProgress(20);
    const d = state.entity.w8beneE;
    appEl.innerHTML = '';
    const err = h('p', { class: 'error', style: 'display:none;' }, 'complete all sections before continuing');
    appEl.append(
      ...header('Form W-8BEN-E (summary info)', 'Provide essential details for foreign entities.'),
      h('form', {},
        textField({ id: 'name', label: 'Entity legal name', value: d.name || '', required: true }),
        textField({ id: 'country', label: 'Country of incorporation', value: d.country || '', required: true }),
        textField({ id: 'chapter3', label: 'Chapter 3 status (e.g., Corporation)', value: d.chapter3 || '' }),
        textField({ id: 'chapter4', label: 'Chapter 4 (FATCA) status', value: d.chapter4 || '' }),
        textField({ id: 'giin', label: 'GIIN (if applicable)', value: d.giin || '' }),
        textField({ id: 'ftin', label: 'Foreign TIN', value: d.ftin || '' }),
        textField({ id: 'address', label: 'Permanent residence address', value: d.address || '' }),
        textField({ id: 'sigName', label: 'Authorized signatory full name', value: d.sigName || '', required: true }),
        textField({ id: 'sigDate', label: 'Signature date', type: 'date', value: d.sigDate || new Date().toISOString().slice(0,10) }),
        err,
        buttons([
          { label: 'Back', variant: 'secondary', onClick: () => { state.lastStepKey = 'entity.residency'; saveState(); route(); }},
          { label: 'Continue', onClick: () => {
            const inputs = Array.from(appEl.querySelectorAll('form input'));
            const missing = inputs.some(i => !i.value?.trim());
            if (missing) { err.style.display = ''; return; }
            const get = id => appEl.querySelector('#' + id)?.value?.trim();
            state.entity.w8beneE = { name: get('name'), country: get('country'), chapter3: get('chapter3'), chapter4: get('chapter4'), giin: get('giin'), ftin: get('ftin'), address: get('address'), sigName: get('sigName'), sigDate: get('sigDate') };
            state.lastStepKey = 'entity.aml'; saveState(); route();
          }}
        ])
      )
    );
  }
  function renderEntityAML() {
    setProgress(40);
    const e = state.entity.aml;
    appEl.innerHTML = '';

    // Ensure at least one owner slot
    let owners = Array.isArray(e.owners) && e.owners.length ? e.owners.slice() : [{ name: '', dob: '', address: '', percent: '' }];
    const errorEl = h('p', { class: 'error', id: 'ownersError', style: 'display:none;' }, 'Please complete all beneficial owner fields before proceeding.');
    const ownersWrap = h('div', { id: 'ownersWrap' });

    function drawOwners() {
      ownersWrap.innerHTML = '';
      owners.forEach((o, i) => {
        const block = h('div', { class: 'card' },
          h('h3', {}, `Beneficial Owner ${i + 1}`),
          textField({ id: `oName_${i}`, label: 'Name', value: o.name || '' }),
          textField({ id: `oDob_${i}`, label: 'Date of birth', type: 'date', value: o.dob || '' }),
          textField({ id: `oAddress_${i}`, label: 'Address', value: o.address || '' }),
          textField({ id: `oPercent_${i}`, label: 'Ownership percentage', type: 'number', value: o.percent || '' }),
          buttons([
            { label: 'Remove', variant: 'ghost', onClick: () => { if (owners.length > 1) { owners.splice(i, 1); drawOwners(); } } }
          ])
        );
        ownersWrap.appendChild(block);
      });
    }

    appEl.append(
      ...header('Entity AML Information', 'Provide the entity details and beneficial owners (25%+).'),
      h('form', {},
        textField({ id: 'entityLegalName', label: 'Entity legal name', value: e.entityLegalName }),
        textField({ id: 'entityType', label: 'Entity type', value: e.entityType }),
        textField({ id: 'jurisdiction', label: 'Jurisdiction of organization', value: e.jurisdiction }),
        textField({ id: 'regNumber', label: 'Registration number', value: e.regNumber }),
        textField({ id: 'formationDate', label: 'Date of formation', type: 'date', value: e.formationDate }),
        textField({ id: 'principalActivity', label: 'Principal business activity', value: e.principalActivity }),
        h('h3', {}, 'Control Person'),
        textField({ id: 'cpName', label: 'Name', value: e.controlPerson.name }),
        textField({ id: 'cpTitle', label: 'Title', value: e.controlPerson.title }),
        textField({ id: 'cpDob', label: 'Date of birth', type: 'date', value: e.controlPerson.dob }),
        textField({ id: 'cpAddress', label: 'Address', value: e.controlPerson.address }),
        h('h3', {}, 'Beneficial Owners (25% or more)'),
        errorEl,
        ownersWrap,
        buttons([{ label: '+ Add owner', variant: 'ghost', onClick: () => { if (owners.length < 4) { owners.push({ name: '', dob: '', address: '', percent: '' }); drawOwners(); } else { alert('Maximum of 4 beneficial owners.'); } } }]),
        buttons([
          { label: 'Back', variant: 'secondary', onClick: () => { state.lastStepKey = state.entity.residency === 'foreign' ? 'entity.w8beneE' : 'entity.residency'; saveState(); route(); }},
          { label: 'Continue', onClick: () => {
            const get = id => appEl.querySelector('#' + id)?.value?.trim();
            const newOwners = owners.map((o, i) => ({
              name: get(`oName_${i}`),
              dob: get(`oDob_${i}`),
              address: get(`oAddress_${i}`),
              percent: get(`oPercent_${i}`)
            }));
            const invalid = newOwners.length === 0 || newOwners.some(ow => !ow.name || !ow.dob || !ow.address || !ow.percent);
            if (invalid) { errorEl.style.display = ''; return; }
            state.entity.aml = {
              entityLegalName: get('entityLegalName'), entityType: get('entityType'), jurisdiction: get('jurisdiction'), regNumber: get('regNumber'), formationDate: get('formationDate'), principalActivity: get('principalActivity'),
              controlPerson: { name: get('cpName'), title: get('cpTitle'), dob: get('cpDob'), address: get('cpAddress') }, owners: newOwners
            };
            saveState(); state.lastStepKey = 'entity.docs'; route();
          } }
        ])
      )
    );

    drawOwners();
  }
  function renderEntityOwnerAdd() {
    setProgress(48);
    appEl.innerHTML = '';
    appEl.append(
      ...header('Add Beneficial Owner', 'Provide owner details.'),
      h('form', {},
        textField({ id: 'oName', label: 'Name', value: '' }),
        textField({ id: 'oDob', label: 'Date of birth', type: 'date', value: '' }),
        textField({ id: 'oAddress', label: 'Address', value: '' }),
        textField({ id: 'oPercent', label: 'Ownership percentage', type: 'number', value: '' }),
        buttons([
          { label: 'Cancel', variant: 'secondary', onClick: () => { state.lastStepKey = 'entity.aml'; saveState(); route(); }},
          { label: 'Save owner', onClick: () => {
            const get = id => appEl.querySelector('#' + id)?.value?.trim();
            const owner = { name: get('oName'), dob: get('oDob'), address: get('oAddress'), percent: get('oPercent') };
            if (!owner.name) { alert('Owner name is required.'); return; }
            state.entity.aml.owners.push(owner); saveState(); state.lastStepKey = 'entity.aml'; route();
          }}
        ])
      )
    );
  }
  function renderEntityDocs() {
    setProgress(56);
    appEl.innerHTML = '';
    const existing = state.entity.documents || [];
    let selected = [];
    const err = h('p', { class: 'error', style: 'display:none;' }, 'complete all sections before continuing');
    appEl.append(
      ...header('Entity Documents', 'Upload up to 8 documents (PDF or DOCX). Verification may take 1–2 days.'),
      h('ul', { class: 'list' }, h('li', {}, 'Articles of incorporation/organization'), h('li', {}, 'Operating agreement'), h('li', {}, 'Certificate of good standing'), h('li', {}, 'Board resolution or authorization for entity investment')),
      fileInput({ id: 'entityDocs', label: 'Upload documents (max 8)', helper: 'Accepted: PDF, DOC, DOCX', multiple: true, onChange: files => { selected = files; }, maxFiles: MAX_DOCS_PER_SECTION }),
      err,
      buttons([
        { label: 'Back', variant: 'secondary', onClick: () => { state.lastStepKey = 'entity.aml'; saveState(); route(); }},
        { label: 'Continue', onClick: () => {
          const finalList = selected.length ? Array.from(selected) : existing;
          if (!finalList.length) { err.textContent = 'Form cannot proceed without at least one required upload.'; err.style.display = ''; return; }
          state.entity.documents = finalList; saveState(); state.lastStepKey = 'entity.signature'; route();
        } }
      ])
    );
  }
  function renderEntitySignature() {
    setProgress(64);
    const sig = state.entity.signature || { name: '', date: '' };
    appEl.innerHTML = '';
    const err = h('p', { class: 'error', style: 'display:none;' }, 'complete all sections before continuing');
    appEl.append(
      ...header('Certification & Electronic Signature', 'I certify that the information provided is true, accurate, and complete.'),
      h('form', {},
        textField({ id: 'sigName', label: 'Signer full name', value: sig.name, required: true }),
        textField({ id: 'sigDate', label: 'Date', type: 'date', value: sig.date || new Date().toISOString().slice(0,10) }),
        err,
        buttons([
          { label: 'Back', variant: 'secondary', onClick: () => { state.lastStepKey = 'entity.docs'; saveState(); route(); }},
          { label: 'Continue', onClick: () => {
            const get = id => appEl.querySelector('#' + id)?.value?.trim();
            const name = get('sigName'); const date = get('sigDate');
            if (!name || !date) { err.style.display = ''; return; }
            state.entity.signature = { name, date }; saveState(); state.lastStepKey = 'final.attachments'; route();
          } }
        ])
      )
    );
  }
  function renderIndividualUSPerson() {
    setProgress(20);
    appEl.innerHTML = '';
    const err = h('p', { class: 'error', style: 'display:none;' }, 'complete all sections before continuing');
    appEl.append(
      ...header('Individual subscriber', 'Are you a U.S. person?'),
      h('form', {},
        selectField({ id: 'isUS', label: 'U.S. person status', options: [ { value: 'yes', label: 'Yes, I am a U.S. person' }, { value: 'no', label: 'No, I am not a U.S. person (Regulation S applies)' } ], value: state.individual.isUSPerson != null ? (state.individual.isUSPerson ? 'yes' : 'no') : '' }),
        err,
        buttons([
          { label: 'Back', variant: 'secondary', onClick: () => { state.lastStepKey = 'start'; saveState(); route(); }},
          { label: 'Continue', onClick: () => { const v = appEl.querySelector('#isUS').value; if (!v) { err.style.display = ''; return; } state.individual.isUSPerson = v === 'yes'; state.lastStepKey = state.individual.isUSPerson ? 'individual.accredited' : 'individual.regS'; saveState(); route(); } }
        ])
      )
    );
  }
  function renderIndividualRegS() {
    setProgress(32);
    const d = state.individual.nonUSCertification || {};
    appEl.innerHTML = '';
    const err = h('p', { class: 'error', style: 'display:none;' }, 'complete all sections before continuing');
    appEl.append(
      ...header('NON-US PERSON CERTIFICATION (Regulation S)', 'Complete the certification below.'),
      h('form', {},
        textField({ id: 'resCountry', label: 'Current country of residence', value: d.resCountry || '' }),
        textField({ id: 'citizenship', label: 'Country(ies) of citizenship', value: d.citizenship || '' }),
        textField({ id: 'physicalLoc', label: 'Physical location at time of subscription', value: d.physicalLoc || '' }),
        textField({ id: 'passportNum', label: 'Passport number', value: d.passportNum || '' }),
        textField({ id: 'passportIssuer', label: 'Passport issuing country', value: d.passportIssuer || '' }),
        textField({ id: 'sigName', label: 'Signature name', value: d.sigName || '' }),
        textField({ id: 'sigDate', label: 'Date', type: 'date', value: d.sigDate || new Date().toISOString().slice(0,10) }),
        err,
        buttons([
          { label: 'Back', variant: 'secondary', onClick: () => { state.lastStepKey = 'individual.usPerson'; saveState(); route(); }},
          { label: 'Continue', onClick: () => { const inputs = Array.from(appEl.querySelectorAll('form input')); const missing = inputs.some(i => !i.value?.trim()); if (missing) { err.style.display = ''; return; } const get = id => appEl.querySelector('#' + id)?.value?.trim(); state.individual.nonUSCertification = { resCountry: get('resCountry'), citizenship: get('citizenship'), physicalLoc: get('physicalLoc'), passportNum: get('passportNum'), passportIssuer: get('passportIssuer'), sigName: get('sigName'), sigDate: get('sigDate') }; saveState(); state.lastStepKey = 'individual.w8bene'; route(); } }
        ])
      )
    );
  }
  function renderIndividualW8BENE() {
    setProgress(40);
    const d = state.individual.w8bene || {};
    appEl.innerHTML = '';
    const err = h('p', { class: 'error', style: 'display:none;' }, 'complete all sections before continuing');
    appEl.append(
      ...header('Form W-8BEN (summary info)', 'Provide essential details for non-U.S. individuals.'),
      h('form', {},
        textField({ id: 'name', label: 'Full name', value: d.name || '' }),
        textField({ id: 'citizenship', label: 'Country of citizenship', value: d.citizenship || '' }),
        textField({ id: 'ftin', label: 'Foreign TIN', value: d.ftin || '' }),
        textField({ id: 'dob', label: 'Date of birth', type: 'date', value: d.dob || '' }),
        textField({ id: 'address', label: 'Permanent residence address', value: d.address || '' }),
        textField({ id: 'sigName', label: 'Signature name', value: d.sigName || '' }),
        textField({ id: 'sigDate', label: 'Date', type: 'date', value: d.sigDate || new Date().toISOString().slice(0,10) }),
        err,
        buttons([
          { label: 'Back', variant: 'secondary', onClick: () => { state.lastStepKey = 'individual.regS'; saveState(); route(); }},
          { label: 'Continue', onClick: () => { const inputs = Array.from(appEl.querySelectorAll('form input')); const missing = inputs.some(i => !i.value?.trim()); if (missing) { err.style.display = ''; return; } const get = id => appEl.querySelector('#' + id)?.value?.trim(); state.individual.w8bene = { name: get('name'), citizenship: get('citizenship'), ftin: get('ftin'), dob: get('dob'), address: get('address'), sigName: get('sigName'), sigDate: get('sigDate') }; saveState(); state.lastStepKey = 'individual.aml'; route(); } }
        ])
      )
    );
  }
  function renderIndividualAccredited() {
    setProgress(28);
    appEl.innerHTML = '';
    const err = h('p', { class: 'error', style: 'display:none;' }, 'complete all sections before continuing');
    appEl.append(
      ...header('Accredited investor status', 'Are you an accredited investor?'),
      h('form', {},
        selectField({ id: 'isAcc', label: 'Accredited investor', options: [ { value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' } ], value: state.individual.accredited.isAccredited != null ? (state.individual.accredited.isAccredited ? 'yes' : 'no') : '' }),
        err,
        buttons([
          { label: 'Back', variant: 'secondary', onClick: () => { state.lastStepKey = 'individual.usPerson'; saveState(); route(); }},
          { label: 'Continue', onClick: () => { const v = appEl.querySelector('#isAcc').value; if (!v) { err.style.display = ''; return; } state.individual.accredited.isAccredited = v === 'yes'; state.lastStepKey = v === 'yes' ? 'individual.acc.questions' : 'individual.aml'; saveState(); route(); } }
        ])
      )
    );
  }
  function renderIndividualAccreditedQuestions() {
    setProgress(36);
    const acc = state.individual.accredited; let selections = new Set(acc.selections || []); let uploads = [];
    appEl.innerHTML = '';
    const err = h('p', { class: 'error', style: 'display:none;' }, 'Form cannot proceed without at least one required upload.');
    appEl.append(
      ...header('ACCREDITED INVESTOR VERIFICATION', 'Select the certification(s) that apply and upload supporting documents (max 8).'),
      h('form', {},
        h('div', { class: 'field' }, h('label', {}, 'Certifications')),
        ...[
          { v: 'income', l: 'Income Certification: $200k individual or $300k joint in each of the two most recent years; expect same this year.' },
          { v: 'networth', l: 'Net Worth Certification: Net worth over $1,000,000 excluding primary residence.' },
          { v: 'entity_assets', l: 'Entity Certification: Entity total assets over $5,000,000.' },
          { v: 'professional', l: 'Professional Certification: Series 7, 65, or 82, or other qualifying credential.' },
          { v: 'entity_owned', l: 'Entity owned solely by accredited investors.' }
        ].map(opt => h('label', { class: 'field' }, h('input', { type: 'checkbox', checked: selections.has(opt.v), onChange: (e) => { e.target.checked ? selections.add(opt.v) : selections.delete(opt.v); } }), ' ', opt.l)),
        fileInput({ id: 'accDocs', label: 'Upload supporting documents (max 8)', helper: 'Accepted: PDF, DOC, DOCX', onChange: files => { uploads = files; } }),
        textField({ id: 'sigName', label: 'Signature name', value: acc.signature?.name || '' }),
        textField({ id: 'sigDate', label: 'Date', type: 'date', value: acc.signature?.date || new Date().toISOString().slice(0,10) }),
        err,
        buttons([
          { label: 'Back', variant: 'secondary', onClick: () => { state.lastStepKey = 'individual.accredited'; saveState(); route(); }},
          { label: 'Continue', onClick: () => {
            const finalUploads = uploads.length ? Array.from(uploads) : (state.individual.accredited.documents || []);
            if (!finalUploads.length) { err.style.display = ''; return; }
            state.individual.accredited.selections = Array.from(selections);
            const get = id => appEl.querySelector('#' + id)?.value?.trim();
            const sigName = get('sigName'); const sigDate = get('sigDate');
            if (!sigName || !sigDate) { err.textContent = 'complete all sections before continuing'; err.style.display = ''; return; }
            state.individual.accredited.documents = finalUploads;
            state.individual.accredited.signature = { name: sigName, date: sigDate };
            saveState(); state.lastStepKey = 'individual.aml'; route();
          } }
        ])
      )
    );
  }
  function renderIndividualAML() {
    setProgress(52);
    const i = state.individual.aml; appEl.innerHTML = '';
    const err = h('p', { class: 'error', style: 'display:none;' }, 'complete all sections before continuing');
    appEl.append(
      ...header('Individual AML Information', 'Provide personal details for AML screening.'),
      h('form', {},
        textField({ id: 'fullName', label: 'Full legal name', value: i.fullName }),
        textField({ id: 'dob', label: 'Date of birth', type: 'date', value: i.dob }),
        textField({ id: 'pob', label: 'Place of birth', value: i.pob }),
        textField({ id: 'nationality', label: 'Nationality', value: i.nationality }),
        textField({ id: 'occupation', label: 'Occupation', value: i.occupation }),
        textField({ id: 'employer', label: 'Employer', value: i.employer }),
        h('h3', {}, 'Government-Issued ID'),
        textField({ id: 'idType', label: "Type (passport, driver's license, etc.)", value: i.govID.type }),
        textField({ id: 'idNumber', label: 'ID number', value: i.govID.number }),
        textField({ id: 'idIssuer', label: 'Issuing country/state', value: i.govID.issuer }),
        textField({ id: 'idExpiry', label: 'Expiration date', type: 'date', value: i.govID.expiry }),
        h('h3', {}, 'Source of funds for investment'),
        h('div', { class: 'field' }, ...[['Salary/Wages','salary'], ['Business Income','business'], ['Investment Income','investment'], ['Inheritance','inheritance'], ['Savings','savings'], ['Other','other']].map(([label, key]) => h('label', {}, h('input', { type: 'checkbox', checked: (i.sourceOfFunds||[]).includes(key), onChange: (e) => toggleArray(state.individual.aml.sourceOfFunds, key, e.target.checked) }), ' ', label))),
        textField({ id: 'otherSource', label: 'If Other, specify', value: i.otherSource || '' }),
        err,
        buttons([
          { label: 'Back', variant: 'secondary', onClick: () => { if (state.subscriberType === 'individual') { if (state.individual.isUSPerson) { state.lastStepKey = state.individual.accredited.isAccredited ? 'individual.acc.questions' : 'individual.accredited'; } else { state.lastStepKey = 'individual.w8bene'; } } saveState(); route(); }},
          { label: 'Continue', onClick: () => { const get = id => appEl.querySelector('#' + id)?.value?.trim(); const updated = { fullName: get('fullName'), dob: get('dob'), pob: get('pob'), nationality: get('nationality'), occupation: get('occupation'), employer: get('employer'), govID: { type: get('idType'), number: get('idNumber'), issuer: get('idIssuer'), expiry: get('idExpiry') }, sourceOfFunds: state.individual.aml.sourceOfFunds || [], otherSource: get('otherSource') }; const missingInputs = Object.values({ a: updated.fullName, b: updated.dob, c: updated.pob, d: updated.nationality, e: updated.occupation, f: updated.employer, g: updated.govID.type, h: updated.govID.number, i: updated.govID.issuer, j: updated.govID.expiry }).some(v => !v); const fundsOk = (updated.sourceOfFunds||[]).length > 0 && (!updated.sourceOfFunds.includes('other') || !!updated.otherSource); if (missingInputs || !fundsOk) { err.style.display = ''; return; } state.individual.aml = updated; saveState(); state.lastStepKey = state.individual.isUSPerson ? 'individual.w9' : 'individual.signature'; route(); } }
        ])
      )
    );
  }
  function toggleArray(arr, val, on) { const i = arr.indexOf(val); if (on) { if (i === -1) arr.push(val); } else { if (i !== -1) arr.splice(i,1); } }
  function renderIndividualW9() {
    setProgress(60);
    const d = state.individual.w9 || {}; appEl.innerHTML = '';
    const err = h('p', { class: 'error', style: 'display:none;' }, 'complete all sections before continuing');
    appEl.append(
      ...header('IRS Form W-9 (summary info)', 'Provide required taxpayer information.'),
      h('form', {},
        textField({ id: 'name', label: 'Name (as shown on tax return)', value: d.name || '' }),
        textField({ id: 'tin', label: 'SSN or EIN', value: d.tin || '' }),
        textField({ id: 'address', label: 'Address', value: d.address || '' }),
        textField({ id: 'sigName', label: 'Signature name', value: d.sigName || '' }),
        textField({ id: 'sigDate', label: 'Date', type: 'date', value: d.sigDate || new Date().toISOString().slice(0,10) }),
        err,
        buttons([
          { label: 'Back', variant: 'secondary', onClick: () => { state.lastStepKey = 'individual.aml'; saveState(); route(); }},
          { label: 'Continue', onClick: () => { const inputs = Array.from(appEl.querySelectorAll('form input')); const missing = inputs.some(i => !i.value?.trim()); if (missing) { err.style.display = ''; return; } const get = id => appEl.querySelector('#' + id)?.value?.trim(); state.individual.w9 = { name: get('name'), tin: get('tin'), address: get('address'), sigName: get('sigName'), sigDate: get('sigDate') }; saveState(); state.lastStepKey = 'individual.signature'; route(); } }
        ])
      )
    );
  }
  function renderIndividualSignature() {
    setProgress(68);
    const sig = state.individual.signature || { name: '', date: '' }; appEl.innerHTML = '';
    const err = h('p', { class: 'error', style: 'display:none;' }, 'complete all sections before continuing');
    appEl.append(
      ...header('Certification & Electronic Signature', 'I certify that the information provided is true, accurate, and complete.'),
      h('form', {},
        textField({ id: 'sigName', label: 'Signer full name', value: sig.name, required: true }),
        textField({ id: 'sigDate', label: 'Date', type: 'date', value: sig.date || new Date().toISOString().slice(0,10) }),
        err,
        buttons([
          { label: 'Back', variant: 'secondary', onClick: () => { state.lastStepKey = state.individual.isUSPerson ? 'individual.w9' : 'individual.aml'; saveState(); route(); }},
          { label: 'Continue', onClick: () => { const get = id => appEl.querySelector('#' + id)?.value?.trim(); const name = get('sigName'); const date = get('sigDate'); if (!name || !date) { err.style.display = ''; return; } state.individual.signature = { name, date }; saveState(); state.lastStepKey = 'final.attachments'; route(); } }
        ])
      )
    );
  }
  function renderFinalAttachments() {
    setProgress(84);
    let idDocs = []; let poa = [];
    const existing = state.finalAttachments || { idDocs: [], proofOfAddress: [] };
    appEl.innerHTML = '';
    const err = h('p', { class: 'error', style: 'display:none;' }, 'Form cannot proceed without at least one required upload.');
    appEl.append(
      ...header('Final attachments for all subscribers', 'Upload a government-issued photo ID and recent proof of address (dated within 90 days).'),
      h('form', {},
        fileInput({ id: 'idDocs', label: 'Government-issued photo identification', helper: "Accepted: JPG, PNG, PDF", onChange: files => idDocs = files, maxFiles: 2, acceptedTypes: ['image/jpeg','image/png','application/pdf'] }),
        fileInput({ id: 'poaDocs', label: 'Proof of address (within 90 days)', helper: 'Accepted: PDF, DOC, DOCX', onChange: files => poa = files, maxFiles: 2 }),
        err,
        buttons([
          { label: 'Back', variant: 'secondary', onClick: () => { if (state.subscriberType === 'entity') state.lastStepKey = 'entity.signature'; else state.lastStepKey = 'individual.signature'; saveState(); route(); }},
          { label: 'Finish', onClick: () => {
            const finalId = idDocs.length ? Array.from(idDocs) : (existing.idDocs || []);
            const finalPoa = poa.length ? Array.from(poa) : (existing.proofOfAddress || []);
            if (!finalId.length || !finalPoa.length) { err.style.display = ''; return; }
            state.finalAttachments = { idDocs: finalId, proofOfAddress: finalPoa }; saveState(); state.lastStepKey = 'summary'; route();
          } }
        ])
      )
    );
  }
  function serializeStateForExport(s) { const pruneFiles = arr => (arr || []).map(f => (f && f.name) ? { name: f.name, size: f.size, type: f.type } : f); return { version: s.version, createdAt: s.createdAt, subscriberType: s.subscriberType, entity: { residency: s.entity.residency, w8beneE: s.entity.w8beneE, aml: s.entity.aml, documents: pruneFiles(s.entity.documents), signature: s.entity.signature }, individual: { isUSPerson: s.individual.isUSPerson, nonUSCertification: s.individual.nonUSCertification, w8bene: s.individual.w8bene, accredited: { isAccredited: s.individual.accredited.isAccredited, selections: s.individual.accredited.selections, documents: pruneFiles(s.individual.accredited.documents), signature: s.individual.accredited.signature }, aml: s.individual.aml, w9: s.individual.w9, signature: s.individual.signature }, finalAttachments: { idDocs: pruneFiles(s.finalAttachments.idDocs), proofOfAddress: pruneFiles(s.finalAttachments.proofOfAddress) } }; }
  function download(filename, text) { const blob = new Blob([text], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = h('a', { href: url, download: filename }); document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url); }
  function escapeHtml(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function pruneEmpty(value) {
    if (value == null) return undefined;
    if (typeof value === 'string') { const t = value.trim(); return t ? t : undefined; }
    if (Array.isArray(value)) {
      const arr = value.map(pruneEmpty).filter(v => v !== undefined);
      return arr.length ? arr : undefined;
    }
    if (typeof value === 'object') {
      const out = {};
      for (const [k, v] of Object.entries(value)) {
        const pv = pruneEmpty(v);
        if (pv !== undefined) out[k] = pv;
      }
      return Object.keys(out).length ? out : undefined;
    }
    // numbers/booleans kept as-is
    return value;
  }
  async function printStateAsPDF() {
    let text;
    try { text = sessionStorage.getItem('conextid_summary_text') || ''; } catch (_) { text = window.__conextid_summary_text || ''; }
    if (!text) { text = summaryPlainText(pruneEmpty(serializeStateForExport(state)) || {}); }
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>ConextID Report</title><style>body{font-family:Arial, sans-serif; padding:24px;} h1{margin:0 0 12px;} pre{white-space:pre-wrap; word-wrap:break-word; background:#f8fafc; border:1px solid #e2e8f0; padding:12px; border-radius:8px;}</style></head><body><h1>ConextID — Submission</h1><pre>${escapeHtml(text)}</pre></body></html>`;
    const w = window.open('', '_blank'); if (!w) { alert('Popup blocked. Please allow popups to save PDF.'); return; }
    w.document.write(html);
    w.document.close(); w.focus(); w.print();
  }
  function camelToLabel(s) { return String(s).replace(/_/g,' ').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/\s+/g,' ').replace(/^\w/, c => c.toUpperCase()); }
  function createRow(label, value) { return h('div', { class: 'field' }, h('strong', {}, camelToLabel(label)), ' ', String(value)); }
  function objectToNodes(obj) {
    const nodes = [];
    for (const [k, v] of Object.entries(obj || {})) {
      if (v === undefined || v === null) continue;
      if (typeof v === 'boolean') { if (v) nodes.push(createRow(k, 'Yes')); continue; }
      if (typeof v === 'string' || typeof v === 'number') { if (String(v).trim()) nodes.push(createRow(k, v)); continue; }
      if (Array.isArray(v)) {
        if (!v.length) continue;
        // Files or objects
        if (v[0] && typeof v[0] === 'object') {
          v.forEach((item, i) => {
            if (!item) return;
            if (item.name) { nodes.push(createRow(k, item.name)); }
            else {
              nodes.push(h('h3', {}, `${camelToLabel(k)} ${i + 1}`));
              nodes.push(...objectToNodes(item));
            }
          });
        } else {
          nodes.push(createRow(k, v.filter(x => x != null).join(' ')));
        }
        continue;
      }
      if (typeof v === 'object') {
        const child = objectToNodes(v);
        if (child.length) { nodes.push(h('h3', {}, camelToLabel(k))); nodes.push(...child); }
      }
    }
    return nodes;
  }
  function summaryPlainText(data) {
    const lines = [];
    if (data.subscriberType) { lines.push('Subscriber'); lines.push('Type ' + data.subscriberType); }
    const pushObj = (title, obj) => {
      if (!obj) return;
      const sec = pruneEmpty(obj);
      if (!sec) return;
      lines.push(title);
      const walk = (o, prefix=[]) => {
        for (const [k,v] of Object.entries(o)) {
          if (v == null) continue;
          if (typeof v === 'object' && !Array.isArray(v)) { walk(v, prefix.concat([camelToLabel(k)])); }
          else if (Array.isArray(v)) {
            if (!v.length) continue;
            v.forEach((item, i) => {
              if (item && typeof item === 'object') walk(item, prefix.concat([camelToLabel(k) + ' ' + (i+1)]));
              else lines.push(prefix.concat([camelToLabel(k)]).join(' ') + ' ' + String(item));
            });
          } else {
            lines.push(prefix.concat([camelToLabel(k)]).join(' ') + ' ' + String(v));
          }
        }
      };
      walk(sec);
    };
    pushObj('Entity', data.entity);
    pushObj('Individual', data.individual);
    pushObj('Final Attachments', data.finalAttachments);
    return lines.join('\n');
  }
  async function submitToServerReturn() {
    const endpoints = ['/api/submit', '/.netlify/functions/submit'];
    let lastErr;
    for (const url of endpoints) {
      try {
        const res = await fetch(url, { method: 'POST', body: window.ConextID.toFormData() });
        if (!res.ok) { lastErr = new Error('HTTP ' + res.status + ' at ' + url); continue; }
        const data = await res.json();
        if (!data.ok) { lastErr = new Error('Submission failed at ' + url); continue; }
        return data;
      } catch (e) { lastErr = e; }
    }
    throw lastErr || new Error('Submission failed');
  }
  async function submitAndSave(mode, statusEl) {
    const btns = appEl.querySelectorAll('button'); btns.forEach(b => b.disabled = true);
    statusEl.textContent = ''; statusEl.style.display = 'none'; statusEl.className = 'success';
    try {
      const submitPromise = submitToServerReturn();
      let savePromise;
      if (mode === 'pdf') {
        savePromise = (async () => { await printStateAsPDF(); })();
      } else {
        let text;
        try { text = sessionStorage.getItem('conextid_summary_text') || ''; } catch (_) { text = window.__conextid_summary_text || ''; }
        if (!text) text = summaryPlainText(pruneEmpty(serializeStateForExport(state)) || {});
        savePromise = (async () => { download('conextid_summary.txt', text); })();
      }
      const [submitRes] = await Promise.allSettled([submitPromise, savePromise]);
      if (submitRes.status === 'fulfilled') {
        statusEl.textContent = 'form submitted'; statusEl.className = 'success'; statusEl.style.display = '';
      } else {
        statusEl.textContent = 'submission error'; statusEl.className = 'error'; statusEl.style.display = '';
      }
    } catch (e) {
      statusEl.textContent = 'submission error'; statusEl.className = 'error'; statusEl.style.display = '';
    } finally {
      btns.forEach(b => b.disabled = false);
    }
  }
  function renderSummary() {
    setProgress(100);
    appEl.innerHTML = '';
    const data = pruneEmpty(serializeStateForExport(state)) || {};
    // Cache a plain-text snapshot of the displayed summary (temporary cache)
    const snapshotText = summaryPlainText(data);
    try { sessionStorage.setItem('conextid_summary_text', snapshotText); } catch (_) { window.__conextid_summary_text = snapshotText; }
    const nodes = [];
    if (data.subscriberType) { nodes.push(h('h2', {}, 'Subscriber'), createRow('Type', data.subscriberType)); }
    if (data.entity) { nodes.push(h('h2', {}, 'Entity')); nodes.push(...objectToNodes(data.entity)); }
    if (data.individual) { nodes.push(h('h2', {}, 'Individual')); nodes.push(...objectToNodes(data.individual)); }
    if (data.finalAttachments) { nodes.push(h('h2', {}, 'Final Attachments')); nodes.push(...objectToNodes(data.finalAttachments)); }
    if (!nodes.length) nodes.push(h('p', {}, 'No data entered.'));
    const statusEl = h('p', { class: 'success', style: 'display:none;' }, '');
    appEl.append(
      ...header('Summary', 'Review filled sections and data.'),
      statusEl,
      h('div', { class: 'card' }, ...nodes),
      buttons([
        { label: 'Submit report', onClick: () => submitAndSave('text', statusEl) },
        { label: 'Save local PDF and submit', onClick: () => submitAndSave('pdf', statusEl) },
        { label: 'Return to start', variant: 'secondary', onClick: () => { localStorage.removeItem('conextid_state'); resetState(); state.lastStepKey = 'splash'; route(true); } }
      ])
    );
  }

  function route() { switch (state.lastStepKey) { case 'splash': return renderSplash(); case 'start': return renderStart(); case 'entity.residency': return renderEntityResidency(); case 'entity.w8beneE': return renderEntityW8BENE(); case 'entity.aml': return renderEntityAML(); case 'entity.owner.add': return renderEntityOwnerAdd(); case 'entity.docs': return renderEntityDocs(); case 'entity.signature': return renderEntitySignature(); case 'individual.usPerson': return renderIndividualUSPerson(); case 'individual.regS': return renderIndividualRegS(); case 'individual.w8bene': return renderIndividualW8BENE(); case 'individual.accredited': return renderIndividualAccredited(); case 'individual.acc.questions': return renderIndividualAccreditedQuestions(); case 'individual.aml': return renderIndividualAML(); case 'individual.w9': return renderIndividualW9(); case 'individual.signature': return renderIndividualSignature(); case 'final.attachments': return renderFinalAttachments(); case 'summary': return renderSummary(); default: state.lastStepKey = 'splash'; saveState(); return renderSplash(); } }

  setProgress(0); route(true);
  window.ConextID = { getState: () => state, clear: () => { localStorage.removeItem('conextid_state'); resetState(); route(true); }, toFormData: () => { const fd = new FormData(); fd.append('payload', JSON.stringify(serializeStateForExport(state))); (state.entity.documents || []).forEach((f, i) => f && fd.append(`entity_documents_${i}`, f)); (state.individual.accredited.documents || []).forEach((f, i) => f && fd.append(`accredited_documents_${i}`, f)); (state.finalAttachments.idDocs || []).forEach((f, i) => f && fd.append(`final_id_${i}`, f)); (state.finalAttachments.proofOfAddress || []).forEach((f, i) => f && fd.append(`final_poa_${i}`, f)); return fd; } };
})();
