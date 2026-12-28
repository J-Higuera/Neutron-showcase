/* Miga's Sunday ticket. A practice bag lives only in the current page. */
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const ticket = $('#pickup-ticket');
  const next = $('#ticket-next');
  const picker = $('#bake-picker');
  const times = $('#time-picker');
  const review = $('#bag-review');
  const heading = $('#ticket-title');
  const hint = $('#ticket-hint');
  const windows = ['9:30–10:00 am', '10:00–10:30 am', '10:30–11:00 am'];
  const titles = ['Fill your bag.', 'Sunday morning.', 'Check your bag.', 'Demo complete.'];
  const actions = ['Choose time', 'Review bag', 'Finish demo', 'Back to Miga'];
  let step = 0, slot = '', sunday = '', opener;

  // Use calendar days (including across DST and New Year), in the visitor's local time.
  function refreshDate() {
    const now = new Date();
    const date = new Date(now);
    date.setHours(12, 0, 0, 0);
    date.setDate(now.getDate() + 7 - now.getDay());
    const cutoff = new Date(date);
    cutoff.setDate(date.getDate() - 2);
    if (now >= cutoff) date.setDate(date.getDate() + 7);
    const iso = [date.getFullYear(), date.getMonth()+1, date.getDate()].map(n => String(n).padStart(2, '0')).join('-');
    if (iso === sunday) return false;
    const rolled = Boolean(sunday);
    sunday = iso;
    all('[data-sunday]').forEach(el => {
      el.dateTime = iso;
      el.textContent = date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    });
    if (rolled) {
      resetBag();
      if (ticket.open) {
        display(0);
        hint.textContent = 'A new Sunday list is up. Please choose again.';
      }
    }
    return rolled;
  }

  // Menu markup is the single source of names, stock, limits and whole-dollar prices.
  const bakes = all('[data-bake]').map(article => {
    const {bake, stock, limit} = article.dataset;
    const name = article.querySelector('h3').textContent;
    const price = Number(article.querySelector('strong').textContent.slice(1));
    const cap = Math.min(Number(stock), Number(limit));
    const availability = cap ? `${stock} available · limit ${cap}` : 'Sold out';
    const note = document.createElement('small');
    note.textContent = availability;
    article.firstElementChild.append(note);
    const row = document.createElement('div');
    row.className = 'ticket-row';
    row.dataset.item = bake;
    row.innerHTML = `<div><h3>${name}</h3><p>$${price} <span>${cap ? '· ' + availability : ''}</span></p></div>`;
    if (!cap) {
      article.classList.add('sold');
      row.classList.add('sold');
      row.insertAdjacentHTML('beforeend', '<strong>Sold out</strong>');
    } else {
      row.insertAdjacentHTML('beforeend', `<div class="stepper" role="group" aria-label="${name} quantity">
        <button type="button" data-minus aria-label="Remove one ${name}">−</button>
        <span class="qty">0</span>
        <button type="button" data-plus aria-label="Add one ${name}">+</button></div>`);
      row.querySelector('[data-minus]').onclick = () => adjust(item, -1);
      row.querySelector('[data-plus]').onclick = () => adjust(item, 1);
    }
    picker.append(row);
    const item = {name, price, cap, qty: 0, row};
    return item;
  });

  windows.forEach((time, index) => {
    const id = `window-${index}`;
    times.insertAdjacentHTML('beforeend', `<label for="${id}"><input id="${id}" type="radio" name="pickup-time" value="${time}">${time}</label>`);
  });
  times.addEventListener('change', event => {
    slot = event.target.value;
    update();
  });

  function adjust(item, delta) {
    if (step !== 0) return;
    item.qty = Math.max(0, Math.min(item.cap, item.qty + delta));
    update();
  }

  function update() {
    let count = 0, total = 0;
    bakes.forEach(({row, cap, price, qty}) => {
      if (!cap) return;
      count += qty;
      total += qty * price;
      row.querySelector('.qty').textContent = qty;
      row.querySelector('[data-minus]').disabled = !qty;
      row.querySelector('[data-plus]').disabled = qty >= cap;
      row.classList.toggle('filled', qty > 0);
    });
    $('#bag-total').innerHTML = `<span>${count} ${count === 1 ? 'item' : 'items'} · Total</span><strong>$${total}</strong>`;
    $('.header-cta').textContent = count && step !== 3 ? `Your bag (${count})` : 'Pickup demo';
    next.disabled = count === 0 || (step >= 1 && !slot);
    hint.textContent = !count ? 'Add a bake to get started.' : '';
  }

  function display(page) {
    step = page;
    ticket.dataset.step = step;
    all('.ticket-art img').forEach((el, i) => el.classList.toggle('selected', i === step));
    $('#stage').textContent = step === 3 ? 'Complete' : `0${step+1} of 03`;
    heading.textContent = titles[step];
    picker.hidden = step !== 0;
    times.hidden = step !== 1;
    review.hidden = step < 2;
    if (step >= 2) {
      $('#bag-lines').innerHTML = bakes.filter(item => item.qty).map(({qty,name,price}) =>
        `<li><span>${name} <small>${qty} × $${price}</small></span><b>$${qty * price}</b></li>`).join('');
      $('#bag-time').textContent = slot;
      $('#finish-note').hidden = step !== 3;
    }
    all('[data-edit]').forEach(btn => btn.hidden = step !== 2);
    next.textContent = actions[step];
    update();
    const body = $('.ticket-body');
    ticket.scrollTop = 0;
    body.scrollTop = 0;
    if (ticket.open) {
      heading.focus({preventScroll:true});
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        body.animate([{opacity:0.45,transform:'translateY(8px)'},{opacity:1,transform:'none'}], {duration:380,easing:'ease-out'});
      }
    }
  }

  function resetBag() {
    bakes.forEach(item => item.qty = 0);
    all('[name="pickup-time"]').forEach(radio => radio.checked = false);
    slot = '';
    step = 0;
    update();
  }

  times.insertAdjacentHTML('beforeend', '<button type="button" data-edit="0">Back to bakes</button>');
  all('[data-edit]').forEach(btn => btn.onclick = () => display(Number(btn.dataset.edit)));
  all('[data-pickup]').forEach(btn => btn.addEventListener('click', () => {
    opener = btn;
    refreshDate();
    display(step);
    ticket.showModal();
    heading.focus({preventScroll:true});
  }));
  next.onclick = () => {
    if (refreshDate() || next.disabled) return;
    if (step === 3) ticket.close();
    else display(step+1);
  };
  $('#ticket-close').onclick = () => ticket.close();
  ticket.addEventListener('close', () => {
    if (step === 3) resetBag();
    opener?.focus({preventScroll:true});
  });
  refreshDate();
  window.addEventListener('load', () => requestAnimationFrame(() => {
    document.documentElement.classList.add('miga-ready');
  }), {once: true});
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshDate(); });
  setInterval(refreshDate, 60000);
})();
