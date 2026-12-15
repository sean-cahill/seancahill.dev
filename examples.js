// Each example is a local simulation: fictional sources, editable decisions,
// and a concrete output. The two handoffs pass data only within this tab.
(() => {
  const viewer = document.querySelector('#example');
  if (!viewer.showModal) return;
  const $ = selector => viewer.querySelector(selector);
  const links = [...document.querySelectorAll('.port')];
  const nameOf = id => links.find(link => link.dataset.example === id).textContent.trim();
  const icon = name => `<svg aria-hidden="true"><use href="#icon-${name}"/></svg>`;
  const arrow = '<svg aria-hidden="true"><use href="#arrow"/></svg>';
  const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const currency = new Intl.NumberFormat('en-IE', {style:'currency', currency:'EUR', maximumFractionDigits:0});
  const euro = x => currency.format(x);
  const delta = x => (x > 0 ? '+' : '') + euro(x);
  const caption = document.querySelector('.hub figcaption');
  const prompt = caption.textContent;
  function preview() {
    const link = links.find(item=>item.matches(':focus-visible')) || links.find(item=>item.matches(':hover'));
    caption.textContent = link?.dataset.preview || prompt;
  }
  links.forEach(link=>{
    for (const type of ['pointerenter','pointerleave','focus','blur']) link.addEventListener(type,preview);
  });
  const handoff = {};
  let active, step, state, screen, returnHash = '';

  // Only authored templates go into HTML. Free-form questions and drafts are
  // escaped at the boundary and are never parsed as markup or persisted.
  const label = text => `<p class="mono caption">${text}</p>`;
  const note = text => `<p class="insight">${text}</p>`;
  const sheet = (source, title, meta, body) => `<div class="app-head">${icon(source)}<span>${title}</span><small>${meta}</small></div><div class="app-main">${body}</div>`;
  const rows = entries => `<dl>${entries.map(([key,value]) => `<div><dt>${key}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
  const feed = entries => `<ul class="feed">${entries.map(([who,meta,body]) => `<li><span class="avatar" aria-hidden="true">${who.slice(0,1)}</span><div><div class="byline">${who}<small>${meta}</small></div><p>${body}</p></div></li>`).join('')}</ul>`;
  const select = (key,title,list,custom=false) => `<label class="field">${title}<select data-field="${key}">${custom?`<option value="-1" disabled ${state[key]===-1?'selected':''}>Custom question</option>`:''}${list.map((v,i) => `<option value="${i}" ${state[key]===i?'selected':''}>${v}</option>`).join('')}</select></label>`;
  const check = (key,title) => `<label class="check"><input type="checkbox" data-field="${key}" ${state[key]?'checked':''}>${title}</label>`;
  const choices = (key,list) => `<div class="choices">${list.map((v,i) => `<button data-pick="${key}" data-index="${i}" aria-pressed="${state[key]===i}">${v}</button>`).join('')}</div>`;
  const slider = (key,title,min,max,step,fmt=String) => `<label class="slide">${title}<output>${fmt(state[key])}</output><input type="range" min="${min}" max="${max}" step="${step}" data-field="${key}" value="${state[key]}"></label>`;
  const editor = (key,title,lines) => `<label class="editor">${title}<textarea data-field="${key}" rows="${lines}" maxlength="450" spellcheck="false">${escape(state[key])}</textarea></label>`;
  const download = (file,body) => ({file,body});

  // Daily brief: the latest delivery or usage record changes the agenda.
  function brief(s,n) {
    const launch = s.meeting === 0;
    const sales = s.meeting === 2;
    const times = ['09:00','11:30','14:00'];
    const meetings = ['Launch review','Renewal call','Revenue review'];
    const start = times[s.meeting];
    const meeting = meetings[s.meeting];
    const seats = Math.ceil(s.usage / 10) * 10;
    const ahead = s.delivery === 1;
    const data = sales ? handoff.sales : launch ? {
      sources: [['Calendar','08:00','Friday at 10:00 · Public launch'],['Mira · Testing','08:04','I need one full working day after delivery to test the release.'],['Supplier','08:17',ahead ? 'Confirmed for Wednesday this week, before noon.' : 'The shipment has slipped to next Monday morning.']],
      title: ahead ? 'Keep Friday’s launch.' : 'Friday is no longer possible.',
      finding: ahead ? 'Wednesday delivery leaves Thursday for testing. The launch can stay in the calendar.' : 'Delivery is now after launch. With Tuesday reserved for testing, Wednesday is the first safe launch date.',
      decision: ahead ? 'Confirm the Thursday test slot.' : 'Move the launch to next Wednesday.',
      owner: 'Mira', task: ahead ? 'Confirm test coverage by noon.' : 'Book Tuesday for testing and notify the launch team.'
    } : {
      sources: [['Proposal','Yesterday','80 seats at €20 per seat, per month.'],['Usage report','07:00',`${s.usage} active users. Plans are sold in blocks of ten.`],['Customer','08:12','Can you bring a cheaper option to the call? No new hires planned.']],
      title: seats === 80 ? 'Keep the current plan.' : `Bring a ${seats}-seat option.`,
      finding: seats===80 ? `With ${s.usage} active users, the next plan down would leave ${s.usage-70} without access. Keep all 80 seats at €1,600 a month.` : `${s.usage} people used the product this month. The smallest plan that covers everyone costs ${euro(seats*20)} a month, ${euro((80-seats)*20)} less than the current quote.`,
      decision: `Check the ${seats}-seat plan against expected hiring.`, owner: 'Sam', task: 'Confirm the headcount before updating the proposal.'
    };
    const agenda = `${start} · ${meeting}`;
    const options = meetings.slice(0,handoff.sales ? 3 : 2).map((m,i)=>`${times[i]} · ${m}`);
    if (!n) return {
      title:'Walk in prepared.', desc:'Choose a meeting. See what arrived since the invite was sent, then turn the updates into a decision.',
      inputs: choices('meeting',options) + (sales ? label('Imported from Sales insights') : launch ? select('delivery','Latest delivery',['Next Monday','This Wednesday']) : slider('usage','Active seats',20,80,1)),
      output: sheet('brief','Connected sources',start,`<h4>${meeting}</h4>${feed(data.sources)}`), action:'Build my brief'
    };
    if (n===1) return {
      title:'What needs a decision?', desc:'The AI Agent compares the sources. Decide what to bring to the meeting and who should follow up.',
      inputs: choices('defer',[data.decision,'Hold the decision for more evidence.']) + select('owner','Follow-up owner',[data.owner,'Me']),
      output: sheet('brief',agenda,'Brief',`<h4>${data.title}</h4><p>${data.finding}</p>${note('Suggested action · '+data.task)}<details><summary>Inspect the sources</summary>${feed(data.sources)}</details>`), action:'Prepare meeting notes'
    };
    const owner = s.owner ? 'Me' : data.owner;
    const decision = s.defer ? 'Hold the decision until the open question is resolved.' : data.decision;
    const task = s.defer ? 'Verify the latest figures or dates with the source owner before committing.' : data.task;
    return {
      title:'Ready for the room.', desc:'A decision, the evidence behind it and one person responsible for the next step. Take the notes with you.',
      inputs: check('sources','Include source excerpts in the file'),
      output: sheet('brief','Meeting notes',start,`<h4>${meeting}</h4>${label('Decision')}<p>${decision}</p>${note(data.finding)}${rows([['Owner',owner],['Follow-up',task]])}`),
      action:'Download notes', file:download('meeting-notes.txt',`${agenda}\n\n${decision}\n${data.finding}\n\n${owner}: ${task}`+(s.sources?'\n\nSources\n'+data.sources.map(r=>r.join(' · ')).join('\n'):''))
    };
  }

  // Service desk: clarify the missing field, preview the queue and return a
  // reference to the originating thread. This never grants or sends anything.
  function desk(s,n) {
    const cases = [
      {name:'Report access',who:'Iris',message:'Can I get into the finance report for tomorrow’s review?',ask:'What level of access do you need?',field:'Permission',options:['View only','Edit the report'],team:'Data team',id:'DATA-42',answer:'Access stays unchanged until the report owner approves it.'},
      {name:'Broken display',who:'Jo',message:'The second screen at my desk is flickering again. Could someone replace it?',ask:'Which desk should IT visit?',field:'Location',options:['Berlin · Desk 14','Dublin · Desk 08'],team:'IT support',id:'IT-73',answer:'The local IT team has the desk number and can arrange a replacement.'}
    ];
    if (handoff.question) cases.push({name:'Policy gap',who:'Alex',message:escape(handoff.question),ask:'Who needs the clarification?',field:'Audience',options:['My team','Everyone'],team:'Knowledge team',id:'DOC-28',answer:'A policy owner needs to confirm the answer before it goes in the handbook.'});
    const c = cases[s.request];
    const detail = c.options[s.detail];
    const queue = s.request===1 ? detail.split(' · ')[0]+' IT' : c.team;
    const priority = s.urgent ? 'High' : 'Normal';
    const thread = [[c.who,'10:32',c.message],['AI Agent','10:32',c.ask],[c.who,'10:33',detail]];
    if (!n) return {
      title:'Turn a chat into a ticket.', desc:'Choose a request. The AI Agent spots the missing detail and asks for it in the thread. Answer as the requester.',
      inputs:select('request','Request',cases.map(r=>r.name))+choices('detail',c.options),
      output:sheet('review','Team chat','Support',feed(thread)),action:'Prepare ticket'
    };
    if (n===1) return {
      title:'Check the handoff.',desc:'The integration has filled the ticket from the conversation. Adjust priority or flag a second person to review it.',
      inputs:check('urgent','Blocking today’s work')+check('lead','Include my team lead'),
      output:sheet('desk','Service desk','Preview',`<h4>${c.name}</h4><p>${c.message}</p>${rows([['Queue',queue],[c.field,detail],['Priority',priority],['Notify',s.lead?'Requester + lead':'Requester']])}`),action:'Simulate handoff'
    };
    return {
      title:'Back in the same thread.',desc:'The requester gets a reference and a next step. The ticket and the reply below are simulated.',
      inputs:choices('view',['View the reply','View the queue']),
      output:s.view ? sheet('desk',queue,'In review',`<h4>${c.id} · ${c.name}</h4>${rows([['From',c.who],[c.field,detail],['Priority',priority],['Watchers',s.lead?'Requester + lead':'Requester']])}${note(c.answer)}`) : sheet('review','Team chat','Support',feed([thread[0],['AI Agent','10:33',`${c.id} is with ${queue}. ${c.answer}`]])+note(`${priority} priority · ${s.lead?'Team lead included':'Requester notified'}`)),
      action:'Download ticket',file:download('sample-ticket.txt',[c.id,c.name,c.who,s.request===2?handoff.question:c.message,c.field+': '+detail,queue,priority,s.lead?'Notify requester and team lead':'Notify requester',c.answer].join('\n'))
    };
  }

  // Signed values share a zero baseline and a fixed scale across scenarios.
  function bridge(entries) {
    return `<div class="bridge">${entries.map(([title,value]) => {
      const width = Math.abs(value)/24000*49;
      const x = value < 0 ? 50-width : 50;
      return `<div><p>${title}<span>${delta(value)}</span></p><svg viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="4"/><rect class="amount" x="${x}" width="${width}" height="4"/><path d="M50 0v4"/></svg></div>`;
    }).join('')}</div>`;
  }
  function sales(s,n) {
    const orders = 126000, prior = 120000, previousRefunds = 6000;
    const refunds = s.refunds, net = orders - refunds, before = prior - previousRefunds;
    const change = net - before;
    const movement = change===0 ? 'stayed flat' : `${change>0?'rose':'fell'} by ${euro(Math.abs(change))}`;
    const finding = `Orders grew by €6,000. After ${euro(refunds)} in refunds, net revenue ${movement}.`;
    const title = change<0 ? 'Sales up. Revenue down.' : change===0 ? 'The gains cancel out.' : 'Revenue is growing.';
    const table = `<table><caption>Monthly reconciliation</caption><thead><tr><th>Measure</th><th>May</th><th>June</th></tr></thead><tbody>${[['Orders',prior,orders],['Refunds',previousRefunds,refunds],['Net',before,net]].map(([k,a,b])=>`<tr><th>${k}</th><td>${euro(a)}</td><td>${euro(b)}</td></tr>`).join('')}</tbody></table>`;
    if (n===0) return {
      title:'Which report is right?',desc:'Sales reports €6,000 in growth. Does Finance agree? Switch reports to see what each team counts.',
      inputs:choices('finance',['Sales · Before refunds','Finance · After refunds']),
      output:sheet('sales',s.finance?'Net revenue':'Gross orders','June vs May', `<h4 class="big-number">${delta(s.finance?change:orders-prior)}</h4>${['May','June'].map((m,i)=>{
        const value = (s.finance?[before,net]:[prior,orders])[i];
        return `<div class="bar"><p>${m}<span>${euro(value)}</span></p><svg viewBox="0 0 140 8" preserveAspectRatio="none" aria-hidden="true"><rect width="140" height="8"/><rect class="amount" width="${value/1000}" height="8"/></svg></div>`;
      }).join('')}${note(s.finance?'Finance deducts refunds from the value of orders.':'Sales counts the full value of orders before refunds.')}`),action:'Reconcile reports'
    };
    if (n===1) return {
      title:'Find the tipping point.',desc:'Change June’s refunds. At €12,000, the extra refunds exactly offset the growth in orders. Try going higher.',
      inputs:slider('refunds','June refunds',0,30000,1000,euro),
      output:sheet('sales','Monthly change','June vs May',`<h4>${title}</h4>${bridge([['Extra orders',orders-prior],['Refund impact',previousRefunds-refunds],['Net change',change]])}<details><summary>Check the figures</summary>${table}</details>`), action:'Write the update'
    };
    const ask = change<=0?'Check which orders were refunded before increasing the sales forecast.':'Check whether the increase in net revenue will hold next month.';
    const update = { title, finding, owner:'Alex', decision:ask, task:'Check refunds by product before the next forecast.',sources:[['Sales report','June',`${euro(orders)} in orders, up from ${euro(prior)}.`],['Refund ledger','June',`${euro(refunds)} refunded, versus ${euro(previousRefunds)} in May.`],['Finance report','June',`${euro(net)} net, versus ${euro(before)} in May.`]] };
    return {
      title:'Bring it to the meeting.', desc:'Turn the analysis into a decision for the team. Pass your figures straight into the 14:00 revenue review.',
      output:sheet('brief','Revenue review','14:00',`<h4>${title}</h4><p>${finding}</p>${table}${note(ask)}`),action:'Add to daily brief',to:'brief',handoff:update,
      file:download('revenue-review.txt',[finding,ask,...update.sources.map(r=>r.join(' · '))].join('\n'))
    };
  }

  // Each contact is checked against existing accounts AND the current batch.
  const batch = [
    ['North Studio','West','north',true], ['Copper Lane','East','copper',true],
    ['Oak House','East','oak',false], ['Studio North','West','north',true],
    ['Elm Works','West','elm',true], ['East Quay','East','quay',true]
  ];
  function routeBatch(s) {
    const owners = new Map([['copper','Nina']]);
    return batch.map(([name,region,key,phone]) => {
      if (owners.has(key)) return {name,region,owner:owners.get(key),status:'Match',why:`${key}.example matches ${key==='copper'?'an existing account':'North Studio'}. Add a note for ${owners.get(key)} instead of creating a duplicate.`};
      if (!phone && !s.fixed) return {name,region,owner:'Review',status:'Hold',why:'Phone number missing. Keep it out of the calling queue.'};
      const owner = region==='East'?'Lee':s.away?'Mira':'Alex';
      owners.set(key,owner);
      return {name,region,owner,status:'New',why:`${region} territory. ${s.away && region==='West'?'Mira covers for Alex today.':owner+' owns this region.'}`};
    });
  }
  function leads(s,n) {
    const routed = routeBatch(s);
    const count = status => routed.filter(r=>r.status===status).length;
    const summary = `${count('New')} new · ${count('Match')} matched · ${count('Hold')} held`;
    const selected = routed[s.row];
    const queue = `<table class="leads-table"><caption class="sr">Sample inbound leads</caption><thead><tr><th>Company</th><th>${n?'Result':'Region'}</th><th>${n?'Owner':'Phone'}</th></tr></thead><tbody>${routed.map((r,i)=>`<tr${n && i===s.row?' class="selected"':''}><td>${n===1?`<button type="button" data-row="${i}" aria-pressed="${i===s.row}">${r.name}</button>`:r.name}</td><td>${n?r.status:r.region}</td><td>${n?r.owner:batch[i][3]||s.fixed?'Valid':'Missing'}</td></tr>`).join('')}</tbody></table>`;
    if (!n) return {
      title:'Six leads just landed.',desc:'A form sends a batch of leads to the CRM. Set the cover rule and see who gets a call, who already has an owner and who needs a check.',
      inputs:check('away','Alex is away. Mira covers West.')+check('fixed','Add a verified number for Oak House'),
      output:sheet('leads','Form submissions','6 records',queue+note('Check for matching domains first, then route valid leads by territory.')),action:'Route the batch'
    };
    if (n===1) return {
      title:'Two duplicates caught.',desc:'Select a company to see why it landed here. One is already in the CRM. Another submitted the form under two names.',
      inputs:check('away','Alex is away. Mira covers West.')+check('fixed','Verified Oak House’s number'),
      output:sheet('leads','Routing',summary,queue+note(`${selected.name} · ${selected.why}`)),action:'Build rep queues'
    };
    const people = [...new Set(routed.map(r=>r.owner))];
    const messages = people.map(person=>{
      const names = status=>routed.filter(r=>r.owner===person && r.status===status).map(r=>r.name).join(', ');
      return [person,person==='Review'?'No alert':'Private alert',[['New','Call'],['Match','Add a note for'],['Hold','Check']].filter(([k])=>names(k)).map(([k,v])=>`${v}: ${names(k)}.`).join(' ')];
    });
    return {
      title:'One update per owner.',desc:'The integration groups the work so each rep gets one message. Download the actual routing decisions from your run.',
      output:sheet('review','Team chat','Preview',label(summary)+feed(messages)),action:'Download CSV',
      file:download('lead-routing.csv',['Company,Region,Owner,Result,Reason',...routed.map(r=>[r.name,r.region,r.owner,r.status,r.why].map(x=>`"${x}"`).join(','))].join('\r\n'))
    };
  }

  const library = [
    {topic:'Travel policy',ref:'§4.2',keywords:['taxi','cab','train','delay'],intent:/\b(taxi|cab)\b/i,quote:'If a train delay means missing the last connection, a taxi home is covered up to €45. Submit the receipt and the delay notice.',reply:'A taxi home is covered up to €45 if a train delay meant you missed the last connection. Attach the taxi receipt and delay notice.'},
    {topic:'Sales handbook',ref:'§2.1',keywords:['account','owner','handover','transfer'],intent:/\b(handover|transfer|change)\b.*\b(accounts?|owners?|ownership)\b|\baccount\b.*\b(transfer|handover|owner|ownership)\b/i,quote:'An account changes owner only after both team leads approve the handover form. Include the current and proposed owners.',reply:'Fill in the handover form with both owners’ names. Both team leads need to approve the transfer before the account changes hands.'},
    {topic:'Home office',ref:'§1.3',keywords:['home','office','chair','allowance'],intent:/\bchairs?\b/i,quote:'Permanent employees can claim up to €150 for a home office chair. Submit an itemised receipt.',reply:'Permanent employees can claim up to €150 for a home office chair with an itemised receipt.'}
  ];
  const questions = ['My train was delayed. Can I claim a taxi?', 'How do I transfer an account?', 'Can contractors claim a home office chair?'];
  function wiki(s,n) {
    const query = s.question.trim();
    const words = query.toLowerCase().match(/[a-z]+/g) || [];
    const matches = library.map(doc=>({doc,score:doc.keywords.filter(k=>words.includes(k)).length})).filter(r=>r.score).sort((a,b)=>b.score-a.score);
    const doc = matches[0]?.doc;
    const supported = doc && doc.intent.test(query);
    const reason = !doc ? 'No policy matched this question.'
      : matches.length>1 ? 'The question crosses more than one policy.'
      : /\b(contractors?|freelancers?|interns?|temporary|temps?)\b/i.test(query) ? 'The source does not confirm eligibility for this group.'
      : !supported ? 'The wording matches, but the passage doesn’t cover this request.' : '';
    const uncertain = !!reason;
    const sender = ['Alex','09:41',escape(query)];
    if (n===0) return {
      title:'Ask the team wiki.',desc:'Try a question or edit one. This demo searches three sample policies by keyword. See what happens when the evidence runs out.',
      inputs:select('preset','Example',['Travel expenses','Account transfer','Contractor allowance'],true)+editor('question','Your question',2),
      output:sheet('wiki','Knowledge base','3 sources',`<h4>Search results</h4>${library.map(d=>`<div class="document">${icon('wiki')} ${d.topic}<small>${matches.some(m=>m.doc===d)?'Match':'No match'}</small></div>`).join('')}${note('Only approved passages can be used in a reply.')}`),action:'Check the sources',disabled: !query
    };
    if (n===1) return {
      title:uncertain?'There’s a gap.':'Read the fine print.',desc:uncertain?`${reason} Prepare a question for the policy owner instead of guessing.`:'Compare the question with the approved passage. You can insist on a human review even when there’s a match.',
      inputs: uncertain?'':check('escalate','Ask a policy owner to confirm'),
      output:sheet('wiki','Evidence check',uncertain?'Needs review':'Source found',feed([sender])+matches.map(({doc:d})=>`${label(d.topic+' · '+d.ref)}<blockquote>“${d.quote}”</blockquote>`).join('')+note(uncertain?reason:'The reply will include a reference to the passage.')),
      action:uncertain||s.escalate?'Prepare handoff':'Prepare cited answer'
    };
    const escalate = uncertain || s.escalate;
    const text = escalate?`Please confirm: ${query}\n${uncertain?reason:'A second opinion was requested.'}`:`${doc.reply}\nSource: ${doc.topic} · ${doc.ref}`;
    return {
      title:escalate?'Give the gap an owner.':'An answer you can check.',desc:escalate?'Carry this exact question into the service desk. You can follow the request from the original conversation to a ticket.':'The answer arrives in the original thread, with the policy attached so the team can check it themselves.',
      output:sheet('review','Team chat','Draft',feed([sender,['AI Agent','09:42',escalate?'I need a policy owner to confirm this before I can give you an answer.':doc.reply]])+note(escalate?'Next stop · Knowledge team':`Source · ${doc.topic} ${doc.ref}`)),
      action:escalate?'Open in service desk':'Download reply',to:escalate?'desk':null,handoff:query,file:download(escalate?'policy-question.txt':'wiki-answer.txt',text)
    };
  }

  const checks = [
    {type:'Refund',original:'Your refund will reach your account by Friday.',record:'Refund requested. Transfer still pending.',rule:'No unconfirmed date',pattern:/\b(?:today|tomorrow|tonight|next week|\w+day|\d+\s*(?:business )?days?|guaranteed|already paid|has been paid)\b/i,
     fixed:'I’ve checked your refund request. The transfer is still pending, so I can’t confirm the payment date yet. You’ll get an email once it goes through.',reason:'The record confirms a request, not a payment date.'},
    {type:'Cancellation',original:'Your subscription has been cancelled. You won’t be charged again.',record:'Plan active. Cancellation requested.',rule:'No false confirmation',pattern:/\b(cancelled|canceled|no further|won[’']t be charged|no more|has ended|closed)\b/i,
     fixed:'I can see your request to cancel. Your plan is still active. I’ll ask the account team to check the status before your next renewal.',reason:'A request to cancel does not prove that the plan has ended.'}
  ];
  function review(s,n) {
    const c = checks[s.issue];
    const tests = text => [[c.rule,!c.pattern.test(text)],['Mentions current status', (s.issue ? /still active|remains active|plan is active/i : /pending|processing|in progress/i).test(text)],['Includes a next step', /email|ask|update|notify|follow up|contact/i.test(text)]];
    const results = tests(s.draft);
    const flagged = s.draft.match(c.pattern)?.[0];
    const passed = results.filter(r=>r[1]).length;
    if (!n) return {
      title:'Catch the risky promise.',desc:'Compare a draft with the account record. The AI Agent should flag what it can’t verify before a customer reads it.',
      inputs:choices('issue',checks.map(r=>r.type)),
      output:sheet('review','Quality review','Unsent',`${label('Draft reply')}<blockquote class="quote">“${c.original}”</blockquote>${label('Account record')}${note(c.record)}`), action:'Audit the reply'
    };
    if (n===1) return {
      title:'Put the rewrite to the test.',desc:`Try adding “${s.issue?'cancelled':'Friday'}” to the reply. Watch which check fails. This demo uses sample wording rules, not a live model.`,
      inputs:editor('draft','Suggested reply',5)+'<button data-action="restore" class="text-action">Restore suggestion</button>',
      output:sheet('review','Draft checks',`${passed} / 3 passed`,`<del>${c.original}</del><p>${c.reason}</p><div class="audit">${results.map(([k,ok])=>`<div>${k}<span>${ok?'Pass':'Check'}</span></div>`).join('')}</div>${note(passed===3?'All sample checks passed. A person still reviews the reply.':flagged?`Flagged “${escape(flagged)}”. ${c.reason}`:'Unresolved checks go to a reviewer with the draft.')}`),
      action:passed===3?'Prepare for approval':'Flag for review', disabled:!s.draft.trim()
    };
    const status = passed===3?'Ready for approval':'Needs revision';
    const log = results.map(([k,ok])=>`${k}: ${ok?'Pass':'Check'}`).join('\n');
    return {
      title:'Keep the test case.',desc:'A missed promise becomes a repeatable check. Take the original, revision and results together. Nothing goes to a customer.',
      inputs:choices('mode',['Review the draft','Inspect the test case']),
      output:sheet('review','Review queue',status,s.mode?`${label('Input')}<p>${c.original}</p>${note(c.record)}${rows([['Original',`${tests(c.original).filter(r=>r[1]).length} / 3 passed`],['Revision',`${passed} / 3 passed`]])}${note(c.reason)}`:`${label('Revised reply')}<blockquote>“${escape(s.draft)}”</blockquote>${note(c.record)}${label('Next step · Human review')}`),
      action:'Download review',file:download('reply-review.txt',[status,c.record,`Original: ${c.original}`,`Revision: ${s.draft}`,log].join('\n\n'))
    };
  }

  const flows = {
    brief: {steps:['Sources','Decision','Notes'],render:brief,init:{meeting:0,delivery:0,usage:48,owner:0,defer:0,sources:true}},
    desk: {steps:['Chat','Ticket','Reply'],render:desk,init:{request:0,detail:0,urgent:false,lead:false,view:0}},
    sales: {steps:['Reports','Reconcile','Brief'],render:sales,init:{finance:0,refunds:18000}},
    leads: {steps:['Intake','Routing','Queues'],render:leads,init:{fixed:false,away:false,row:3}},
    wiki: {steps:['Search','Evidence','Response'],render:wiki,init:{preset:2,question:questions[2],escalate:false}},
    review: {steps:['Draft','Checks','Review'],render:review,init:{issue:0,draft:checks[0].fixed,mode:0}}
  };

  function paint(move = false) {
    const flow = flows[active];
    screen = flow.render(state,step);
    $('#headline').textContent = screen.title;
    $('#context').textContent = screen.desc;
    $('#inputs').innerHTML = screen.inputs || '';
    $('#steps').innerHTML = flow.steps.map((text,i) => `<li ${i===step?'aria-current="step"':''} class="${i<=step?'reached':''}"><span>0${i+1}</span>${text}</li>`).join('');
    $('#back').hidden = step===0;
    $('#advance').innerHTML = screen.action+arrow;
    $('#advance').disabled = !!screen.disabled;
    $('#save').hidden = !(screen.to && screen.file);
    $('#result').innerHTML = screen.output;
    $('#stage').classList.toggle('enter',move);
    if (move) {
      $('#steps [aria-current]').classList.add('progress');
      $('#headline').focus({preventScroll:true});
      viewer.scrollTop = 0;
    }
  }

  function change(key,value) {
    state[key]=value;
    if (key==='issue') state.draft=checks[value].fixed;
    if (key==='preset') state.question=questions[value];
    if (key==='question') state.preset=questions.indexOf(value);
    if (key==='question' || key==='preset') state.escalate=false;
    if (key==='request') state.detail=0;
    if (['delivery','usage','meeting'].includes(key)) state.defer=0;
  }
  $('#inputs').addEventListener('input', event => {
    const el=event.target;
    if (!el.dataset.field) return;
    const value = el.type==='checkbox' ? el.checked : el.tagName==='TEXTAREA' ? el.value : Number(el.value);
    change(el.dataset.field,value);
    // Keep the original control in place while typing or dragging a slider.
    if (el.dataset.field==='preset') $('#inputs textarea').value=state.question;
    if (el.dataset.field==='question') $('#inputs select').value=state.preset;
    if (el.type==='range') {
      const formatted = active==='sales' ? euro(value) : `${value}`;
      el.previousElementSibling.value=formatted;
      el.setAttribute('aria-valuetext',formatted);
    }
    const expanded = $('#result details[open]');
    screen=flows[active].render(state,step);
    // Switching requests also changes the possible answers to the follow-up.
    if (el.dataset.field==='request') {
      const template = document.createElement('template');
      template.innerHTML=screen.inputs;
      $('#inputs .choices').replaceWith(template.content.querySelector('.choices'));
    }
    $('#result').innerHTML=screen.output;
    if (expanded && $('#result details')) $('#result details').open=true;
    $('#advance').innerHTML=screen.action+arrow;
    $('#advance').disabled=!!screen.disabled;
    $('#stage').classList.remove('enter');
  });
  $('#inputs').addEventListener('click',event=>{
    const button=event.target.closest('button');
    if (!button) return;
    const {pick,index}=button.dataset;
    if (pick) change(pick,Number(index));
    else if (button.dataset.action==='restore') state.draft=checks[state.issue].fixed;
    paint();
    $(pick?`[data-pick="${pick}"][data-index="${index}"]`:'[data-action="restore"]').focus({preventScroll:true});
  });

  $('#result').addEventListener('click',event=>{
    const button=event.target.closest('tr')?.querySelector('[data-row]');
    if (!button) return;
    state.row=Number(button.dataset.row);
    screen=flows[active].render(state,step);
    $('#stage').classList.remove('enter');
    $('#result').innerHTML=screen.output;
    $(`[data-row="${state.row}"]`).focus({preventScroll:true});
  });

  function save() {
    const {file,body}=screen.file;
    const csv = file.endsWith('.csv');
    const blob = new Blob([csv?'':'Interactive example · Fictional data\n\n',body],{type:csv?'text/csv;charset=utf-8':'text/plain;charset=utf-8'});
    const anchor = document.createElement('a');
    anchor.href=URL.createObjectURL(blob);
    anchor.download=file;
    anchor.click();
    setTimeout(()=>URL.revokeObjectURL(anchor.href),30000);
  }
  function load(id,initial={}) {
    active=id;
    step=0;
    state={...flows[id].init,...initial};
    const index=links.findIndex(link=>link.dataset.example===id);
    const following=links[(index+1)%links.length].dataset.example;
    $('#example-title').innerHTML=icon(id)+nameOf(id);
    $('.example-foot a').dataset.topic=id;
    $('#next').dataset.target=following;
    $('#next').innerHTML=`Next: ${nameOf(following)} ${arrow}`;
    if (!viewer.open) viewer.showModal();
    paint(true);
  }
  function jump(id,initial) {
    history.replaceState(null,'',`#example-${id}`);
    load(id,initial);
  }
  $('#advance').addEventListener('click',()=>{
    if (step<2) { step++; paint(true); }
    else if (screen.to==='brief') {
      handoff.sales=screen.handoff;
      jump('brief',{meeting:2});
    } else if (screen.to==='desk') {
      handoff.question=screen.handoff;
      jump('desk',{request:2});
    } else save();
  });
  $('#save').addEventListener('click',save);
  $('#back').addEventListener('click',()=>{ if (step) { step--; paint(true); } });
  $('#reset').addEventListener('click',()=>load(active));
  $('#next').addEventListener('click',()=>jump($('#next').dataset.target));
  $('#dismiss').addEventListener('click',()=>viewer.close());
  $('.example-foot a').addEventListener('click',()=>viewer.close());
  viewer.addEventListener('close',()=>{
    if (!viewer.open && location.hash===`#example-${active}`) history.replaceState(null,'',returnHash || location.pathname+location.search);
  });
  function sync() {
    const target=links.find(link=>link.hash===location.hash);
    if (target) load(target.dataset.example);
    else {
      returnHash=location.hash;
      if (viewer.open) viewer.close();
    }
  }
  window.addEventListener('hashchange',sync);
  document.documentElement.classList.add('examples');
  sync();
})();
