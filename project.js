// A local brief, not a lead database. Only the visitor opens or sends the email.
(() => {
  const $ = id => document.getElementById(id);
  const recipient = document.querySelector('.email').textContent.trim();
  const form = $('questions');
  const topics = {
    connect: {
      label: 'Copying data', subject: 'Connecting my tools',
      problem: 'I spend too much time copying information between tools.',
      goal: 'I’d like to enter the information once and have it reach the right places automatically.',
      hint: 'I copy each new order from my inbox into a spreadsheet.'
    },
    sales: {
      label: 'Manual reporting', subject: 'Simplifying reporting',
      problem: 'Putting reports together by hand takes too long.',
      goal: 'I’d like a report that updates automatically and highlights what changed.',
      hint: 'Every Monday I reconcile three spreadsheets to get one sales figure.'
    },
    leads: {
      label: 'Lead follow-up', subject: 'Following up on new leads',
      problem: 'It’s hard to keep track of who should follow up on new enquiries.',
      goal: 'I’d like each lead to go straight to the right person.',
      hint: 'Leads arrive through two forms and sometimes get called twice.'
    },
    desk: {
      label: 'Support requests', subject: 'Organising support requests',
      problem: 'It takes too long to sort incoming requests and get them to the right person.',
      goal: 'I’d like each request to have an owner and a clear next step that the person asking can see.',
      hint: 'People ask for help in chat and requests get buried.'
    },
    wiki: {
      label: 'Finding answers', subject: 'Finding reliable answers faster',
      problem: 'Finding the right answer in our internal documents takes too long.',
      goal: 'I’d like people to get an answer they can verify, with a link to the original source.',
      hint: 'New starters struggle to find the current returns policy.'
    },
    review: {
      label: 'Checking replies', subject: 'Reviewing customer replies',
      problem: 'Checking replies before they go to customers takes a lot of time.',
      goal: 'I’d like to flag mistakes and unsupported promises early, with a person making the final call.',
      hint: 'I check refund promises against the order record before sending.'
    },
    brief: {
      label: 'Meeting prep', subject: 'Preparing for meetings',
      problem: 'I spend too much time gathering updates before meetings.',
      goal: 'I’d like a short brief with sources, recent changes and decisions to make.',
      hint: 'Before each client call I search emails, notes and previous tasks.'
    },
    other: {
      label: 'Something else', subject: 'A project I’d like to discuss',
      problem: 'Here’s what I’d like help with:', goal: '',
      hint: 'What’s happening today, and what would you like to change?'
    }
  };
  for (const [key, topic] of Object.entries(topics)) {
    const label = document.createElement('label');
    label.innerHTML = `<input type="radio" name="topic" value="${key}" required><svg aria-hidden="true"><use href="#icon-${key}"/></svg>${topic.label}`;
    $('problems').append(label);
  }
  $('recipient').textContent = recipient;
  const industry = $('industry'), business = $('business'), detail = $('detail');
  const compose = $('compose'), status = $('mail-status'), copy = $('copy-draft');
  let draft = '';
  const emptyHint = detail.placeholder;
  function update() {
    const custom = industry.value === 'other';
    const sector = custom ? business.value.trim() : industry.value;
    const topic = topics[form.elements.topic.value];
    const notes = detail.value.trim();
    const name = $('sender').value.trim();
    const needsNotes = topic === topics.other;
    $('industry-detail').hidden = !custom;
    business.required = custom;
    business.disabled = !custom;
    business.setCustomValidity(custom && !sector ? 'Add a business or sector.' : '');
    $('optional').hidden = needsNotes;
    detail.required = needsNotes;
    detail.setCustomValidity(needsNotes && !notes ? 'Add a few words about the problem.' : '');
    detail.placeholder = topic ? (needsNotes ? '' : 'e.g. ') + topic.hint : emptyHint;

    const subject = topic?.subject || 'A project I’d like to discuss';
    const intro = custom ? `My business: ${sector}` : `I work in ${sector}.`;
    const message = $('mail-body');
    $('mail-subject').textContent = subject;
    message.replaceChildren();
    // The visible letter is the single source of truth for both mail and copy.
    function line(text, prompt) {
      const p = document.createElement('p');
      p.textContent = text || prompt;
      if (!text) p.className = 'draft-placeholder';
      message.append(p);
    }
    line('Hi Seán,');
    if (sector && topic && !custom) {
      line(`${intro} ${topic.problem}`);
    } else {
      line(sector && intro, '[Your business]');
      line(topic?.problem, '[What’s slowing you down]');
    }
    if (notes || needsNotes) line(notes, '[Your example]');
    const ask = 'How would you tackle this, and what would you need from me?';
    line(topic?.goal ? `${topic.goal} ${ask}` : ask);
    line(name ? `Thanks,\n${name}` : 'Thanks!');
    const body = Array.from(message.children, p => p.textContent).join('\n\n');

    const missing = !sector ? 'Choose your business to complete the draft.'
      : !topic ? 'Choose a problem to complete the draft.'
      : needsNotes && !notes ? 'Add an example to complete the draft.' : '';
    draft = missing ? '' : `Subject: ${subject}\n\n${body}`;
    copy.disabled = !draft;
    $('manual-copy').hidden = true;
    const url = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\n/g,'\r\n'))}`;
    // Avoid silently truncating long, percent-encoded drafts in mail handlers.
    const long = draft && url.length > 1900;
    compose.hidden = !!long;
    copy.classList.toggle('pill', !!long);
    if (draft && !long) {
      compose.href = url;
      compose.removeAttribute('aria-disabled');
    } else {
      compose.removeAttribute('href');
      compose.setAttribute('aria-disabled','true');
    }
    const hint = missing || (long ? 'This draft is long. Copy it into an email to the address above.' : 'Edit in your email app. Nothing is sent until you press Send.');
    if (status.textContent !== hint) status.textContent = hint;
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    $('letter').focus({preventScroll:true});
    $('letter').scrollIntoView({block:'start'});
  });
  // Carry the relevant topic, never sample data, out of a demo. Protect an
  // existing enquiry when the visitor returns to look at another example.
  let intentional = false;
  form.addEventListener('input', event => {
    if (event.target === detail && detail.value.trim() && !form.elements.topic.value) {
      form.elements.topic.value = 'other';
    }
    if (event.target.name === 'topic' || event.target === detail) intentional = true;
    update();
  });
  document.querySelector('.example-foot a').addEventListener('click',event => {
    const topic = event.currentTarget.dataset.topic;
    if (!intentional && topics[topic]) {
      form.elements.topic.value = topic;
      update();
    }
  });
  copy.addEventListener('click', async () => {
    const text = draft;
    try {
      await navigator.clipboard.writeText(text);
      if (draft === text) status.textContent = `Draft copied. Paste it into an email to ${recipient}.`;
    } catch {
      if (draft !== text) return;
      const field = $('manual-copy').querySelector('textarea');
      $('manual-copy').hidden = false;
      field.value = text;
      field.focus();
      field.select();
      status.textContent = 'Automatic copying is unavailable. Copy the selected text below.';
    }
  });
  compose.addEventListener('click', () => {
    if (compose.hasAttribute('href')) status.textContent = 'Press Send in your email app. If it didn’t open, use Copy draft instead.';
  });
  update();
  $('project').hidden = false;
  window.addEventListener('pageshow', update);
})();
