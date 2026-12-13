// Mwaqit — extra sections: Names of Allah, tasbih, Ramadan, qada tracker, light mode, widget data.
// Loaded after the main script; uses its globals (setTab, state, fmtTime, toMinutes, PRAYERS...).
(function(){
  'use strict';

  const store = {
    get(k, def){ try{ const v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; }catch(e){ return def; } },
    set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){ /* ignore */ } }
  };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const arNum = n => Number(n).toLocaleString('ar-EG', { useGrouping: false });
  const ICON = {
    names: '<path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 16.8l-6.2 4.5 2.4-7.4L2 9.4h7.6L12 2z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>',
    tasbih: '<circle cx="12" cy="5" r="2" stroke="currentColor" stroke-width="1.4"/><circle cx="6.5" cy="9" r="2" stroke="currentColor" stroke-width="1.4"/><circle cx="17.5" cy="9" r="2" stroke="currentColor" stroke-width="1.4"/><circle cx="8" cy="15" r="2" stroke="currentColor" stroke-width="1.4"/><circle cx="16" cy="15" r="2" stroke="currentColor" stroke-width="1.4"/><path d="M12 17v4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
    ramadan: '<path d="M15 3a8 8 0 1 0 6 13A7 7 0 0 1 15 3z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M7 21h6M10 17v4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
    qada: '<rect x="4" y="4" width="16" height="16" rx="3" stroke="currentColor" stroke-width="1.4"/><path d="M8 12h8M12 8v8" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>'
  };

  // ---------------------------------------------------------------- sections in the grid
  const bar = document.getElementById('tabsBar');
  const moreBtn = document.getElementById('tabMoreBtn');
  const NEW = [
    { name: 'tasbih', label: 'السبحة', extra: false },
    { name: 'ramadan', label: 'رمضان', extra: true },
    { name: 'qada', label: 'قضاء الصلوات', extra: true }
  ];
  // the "more" tile stays last among the visible ones; Tasbih joins the visible row
  NEW.forEach(t => {
    const b = document.createElement('button');
    b.className = 'tab-btn' + (t.extra ? ' extra' : '');
    b.id = 'tab_' + t.name;
    b.innerHTML = `<svg viewBox="0 0 24 24" fill="none">${ICON[t.name]}</svg>${t.label}`;
    bar.insertBefore(b, moreBtn);
    if(t.extra) b.addEventListener('click', () => bar.classList.remove('collapsed'));
    b.addEventListener('click', () => setTab(t.name));
  });
  // keep two full rows before "more": the Hijri calendar moves under "more"
  const cal = document.getElementById('tabCalendarBtn');
  cal.classList.add('extra');
  cal.addEventListener('click', () => bar.classList.remove('collapsed'));
  // Names of Allah already has a tile but no page
  document.getElementById('tabNamesBtn').addEventListener('click', () => setTab('names'));

  // ---------------------------------------------------------------- views
  const host = document.getElementById('viewZakat').parentNode;
  const VIEWS = {};
  ['names', 'tasbih', 'ramadan', 'qada'].forEach(name => {
    const v = document.createElement('div');
    v.id = 'view_' + name; v.style.display = 'none';
    host.insertBefore(v, document.getElementById('viewZakat').nextSibling);
    VIEWS[name] = v;
  });
  const TAB_IDS = { names: 'tabNamesBtn', tasbih: 'tab_tasbih', ramadan: 'tab_ramadan', qada: 'tab_qada' };

  const coreSetTab = setTab;
  // eslint-disable-next-line no-global-assign
  setTab = function(name){
    const mine = Object.prototype.hasOwnProperty.call(VIEWS, name);
    coreSetTab(mine ? '__none__' : name);
    Object.keys(VIEWS).forEach(k => {
      VIEWS[k].style.display = k === name ? '' : 'none';
      document.getElementById(TAB_IDS[k]).classList.toggle('active', k === name);
    });
    if(name === 'names') renderNames();
    if(name === 'tasbih') renderTasbih();
    if(name === 'ramadan') renderRamadan();
    if(name === 'qada') renderQada();
    if(mine) window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  window.setTab = setTab;

  // ---------------------------------------------------------------- 1. Names of Allah
  const NAMES = [
    ['الله','اسم الذات الإلهية الجامع لكل صفات الكمال'],
    ['الرحمن','ذو الرحمة الواسعة التي وسعت كل شيء'],
    ['الرحيم','الذي يرحم عباده المؤمنين'],
    ['الملك','المالك لكل شيء المتصرف فيه'],
    ['القدوس','المنزّه عن كل نقص وعيب'],
    ['السلام','السالم من كل نقص، ومنه السلامة'],
    ['المؤمن','المصدّق لرسله، الذي يؤمّن عباده'],
    ['المهيمن','الرقيب الحافظ لكل شيء'],
    ['العزيز','الغالب الذي لا يُغلب'],
    ['الجبار','الذي يجبر الكسر ويقهر الخلق'],
    ['المتكبر','المتعالي عن صفات الخلق'],
    ['الخالق','الموجد للأشياء من العدم'],
    ['البارئ','الذي خلق الخلق بريئًا من التفاوت'],
    ['المصور','الذي صوّر المخلوقات على هيئاتها'],
    ['الغفار','كثير المغفرة لذنوب عباده'],
    ['القهار','الغالب على كل شيء'],
    ['الوهاب','كثير العطاء بلا مقابل'],
    ['الرزاق','الذي يرزق جميع الخلق'],
    ['الفتاح','الذي يفتح أبواب الرحمة والرزق ويحكم بين عباده'],
    ['العليم','الذي أحاط علمه بكل شيء'],
    ['القابض','الذي يقبض الرزق والأرواح بحكمته'],
    ['الباسط','الذي يبسط الرزق لمن يشاء'],
    ['الخافض','الذي يخفض من يشاء بعدله'],
    ['الرافع','الذي يرفع من يشاء بفضله'],
    ['المعز','الذي يهب العزة لمن يشاء'],
    ['المذل','الذي يذل من يشاء بعدله'],
    ['السميع','الذي يسمع كل صوت'],
    ['البصير','الذي يرى كل شيء'],
    ['الحكم','الحاكم بين عباده بالعدل'],
    ['العدل','الذي لا يظلم أحدًا'],
    ['اللطيف','العالم بدقائق الأمور، الرفيق بعباده'],
    ['الخبير','العالم ببواطن الأشياء'],
    ['الحليم','الذي لا يعاجل بالعقوبة'],
    ['العظيم','ذو العظمة والجلال'],
    ['الغفور','الذي يستر الذنوب ويغفرها'],
    ['الشكور','الذي يثيب على القليل بالكثير'],
    ['العلي','العالي فوق خلقه بذاته وقدره'],
    ['الكبير','الأكبر من كل شيء'],
    ['الحفيظ','الحافظ لكل شيء'],
    ['المقيت','المتكفّل بأقوات الخلق'],
    ['الحسيب','الكافي، والمحاسب لعباده'],
    ['الجليل','ذو الجلال والعظمة'],
    ['الكريم','كثير الخير والعطاء'],
    ['الرقيب','المطّلع على كل شيء'],
    ['المجيب','الذي يجيب دعاء من دعاه'],
    ['الواسع','الواسع في علمه ورحمته وعطائه'],
    ['الحكيم','الذي يضع الأشياء في مواضعها'],
    ['الودود','المحب لعباده الصالحين، المحبوب منهم'],
    ['المجيد','الواسع الكرم والشرف'],
    ['الباعث','الذي يبعث الخلق بعد الموت'],
    ['الشهيد','الحاضر المطّلع على كل شيء'],
    ['الحق','الثابت الذي لا شك فيه'],
    ['الوكيل','المتكفّل بأمور عباده'],
    ['القوي','ذو القوة الكاملة'],
    ['المتين','شديد القوة'],
    ['الولي','الناصر المتولي أمور عباده'],
    ['الحميد','المحمود في كل أفعاله'],
    ['المحصي','الذي أحصى كل شيء عددًا'],
    ['المبدئ','الذي بدأ الخلق'],
    ['المعيد','الذي يعيد الخلق بعد فنائهم'],
    ['المحيي','الذي يهب الحياة'],
    ['المميت','الذي يقضي بالموت على من يشاء'],
    ['الحي','الدائم الحياة'],
    ['القيوم','القائم بنفسه، المقيم لغيره'],
    ['الواجد','الغني الذي لا يعوزه شيء'],
    ['الماجد','ذو المجد والشرف'],
    ['الواحد','المتفرد في ذاته وصفاته'],
    ['الصمد','الذي يُقصد في الحوائج'],
    ['القادر','الذي لا يعجزه شيء'],
    ['المقتدر','التام القدرة'],
    ['المقدم','الذي يقدّم من يشاء'],
    ['المؤخر','الذي يؤخّر من يشاء'],
    ['الأول','الذي ليس قبله شيء'],
    ['الآخر','الذي ليس بعده شيء'],
    ['الظاهر','الذي ليس فوقه شيء'],
    ['الباطن','الذي ليس دونه شيء'],
    ['الوالي','المالك المتصرف في الأمور'],
    ['المتعالي','المنزّه عن صفات النقص'],
    ['البر','كثير الإحسان إلى عباده'],
    ['التواب','الذي يقبل توبة عباده'],
    ['المنتقم','الذي يعاقب المجرمين بعدله'],
    ['العفو','الذي يمحو الذنوب'],
    ['الرؤوف','شديد الرحمة'],
    ['مالك الملك','المتصرف في ملكه كيف يشاء'],
    ['ذو الجلال والإكرام','صاحب العظمة والكرم'],
    ['المقسط','العادل في حكمه'],
    ['الجامع','الذي يجمع الخلائق ليوم القيامة'],
    ['الغني','المستغني عن كل ما سواه'],
    ['المغني','الذي يغني من يشاء من عباده'],
    ['المانع','الذي يمنع ما يشاء بحكمته'],
    ['الضار','الذي يقدّر الضر بحكمته'],
    ['النافع','الذي يقدّر النفع لمن يشاء'],
    ['النور','منوّر السماوات والأرض'],
    ['الهادي','الذي يهدي من يشاء'],
    ['البديع','الذي خلق الخلق على غير مثال سابق'],
    ['الباقي','الدائم الذي لا يفنى'],
    ['الوارث','الباقي بعد فناء الخلق'],
    ['الرشيد','الذي يرشد الخلق إلى مصالحهم'],
    ['الصبور','الذي لا يعاجل العصاة بالعقوبة']
  ];
  let namesBuilt = false;
  function renderNames(){
    if(namesBuilt) return; namesBuilt = true;
    const v = VIEWS.names;
    v.innerHTML = `
      <div class="mutun-header"><div class="mutun-title">أسماء الله الحسنى</div>
        <div class="mutun-sub">«إن لله تسعة وتسعين اسمًا، من أحصاها دخل الجنة» — متفق عليه</div></div>
      <label class="ft-search"><span class="ft-sr">ابحث عن اسم</span>
        <input class="zk-input" id="namesSearch" placeholder="ابحث عن اسم أو معنى…" autocomplete="off"></label>
      <div class="ft-names" id="namesGrid"></div>`;
    const grid = v.querySelector('#namesGrid');
    grid.innerHTML = NAMES.map(([n, m], i) =>
      `<div class="ft-name" data-q="${esc(n + ' ' + m)}"><span class="ft-name-num">${arNum(i + 1)}</span>
        <div class="ft-name-ar">${esc(n)}</div><div class="ft-name-mean">${esc(m)}</div></div>`).join('');
    v.querySelector('#namesSearch').addEventListener('input', e => {
      const q = e.target.value.trim();
      grid.querySelectorAll('.ft-name').forEach(el => { el.style.display = !q || el.dataset.q.includes(q) ? '' : 'none'; });
    });
  }

  // ---------------------------------------------------------------- 4. Tasbih
  const DHIKR = ['سبحان الله', 'الحمد لله', 'الله أكبر', 'لا إله إلا الله', 'أستغفر الله', 'اللهم صلِّ على محمد'];
  const TARGETS = [33, 99, 100, 0];
  let tb = store.get('tasbih', { dhikr: 0, target: 33, count: 0, totals: {} });
  function vibrate(ms){
    try{
      const H = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics;
      if(H && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()){
        if(ms > 100) H.vibrate({ duration: ms }); else H.impact({ style: 'LIGHT' });
        return;
      }
    }catch(e){ /* ignore */ }
    try{ navigator.vibrate && navigator.vibrate(ms); }catch(e){ /* ignore */ }
  }
  let tasbihBuilt = false;
  function renderTasbih(){
    const v = VIEWS.tasbih;
    if(!tasbihBuilt){
      tasbihBuilt = true;
      v.innerHTML = `
        <div class="mutun-header"><div class="mutun-title">السبحة الإلكترونية</div>
          <div class="mutun-sub">اضغط على الدائرة للتسبيح — يهتز الجوال عند إكمال العدد</div></div>
        <div class="ft-chips" id="tbDhikr" role="radiogroup" aria-label="الذكر"></div>
        <button class="ft-tasbih-btn" id="tbBtn" aria-label="سبّح">
          <span class="ft-tb-dhikr" id="tbLabel"></span>
          <span class="ft-tb-count" id="tbCount">٠</span>
          <span class="ft-tb-target" id="tbTarget"></span>
        </button>
        <div class="ft-row-btns">
          <div class="ft-chips ft-chips-sm" id="tbTargets" role="radiogroup" aria-label="العدد"></div>
          <button class="adhan-voice-btn" id="tbReset">تصفير</button>
        </div>
        <div class="night-card"><div class="night-title">مجموع تسبيحك</div><div id="tbTotals" class="ft-totals"></div></div>`;
      v.querySelector('#tbBtn').addEventListener('click', () => {
        tb.count++;
        const key = DHIKR[tb.dhikr];
        tb.totals[key] = (tb.totals[key] || 0) + 1;
        if(tb.target && tb.count % tb.target === 0) vibrate(400); else vibrate(15);
        store.set('tasbih', tb); paintTasbih();
      });
      v.querySelector('#tbReset').addEventListener('click', () => { tb.count = 0; store.set('tasbih', tb); paintTasbih(); });
    }
    paintTasbih();
  }
  function paintTasbih(){
    const v = VIEWS.tasbih;
    v.querySelector('#tbDhikr').innerHTML = DHIKR.map((d, i) =>
      `<button class="ft-chip${i === tb.dhikr ? ' on' : ''}" role="radio" aria-checked="${i === tb.dhikr}" data-i="${i}">${d}</button>`).join('');
    v.querySelectorAll('#tbDhikr .ft-chip').forEach(b => b.addEventListener('click', () => {
      tb.dhikr = Number(b.dataset.i); tb.count = 0; store.set('tasbih', tb); paintTasbih();
    }));
    v.querySelector('#tbTargets').innerHTML = TARGETS.map(t =>
      `<button class="ft-chip${t === tb.target ? ' on' : ''}" role="radio" aria-checked="${t === tb.target}" data-t="${t}">${t ? arNum(t) : 'مفتوح'}</button>`).join('');
    v.querySelectorAll('#tbTargets .ft-chip').forEach(b => b.addEventListener('click', () => {
      tb.target = Number(b.dataset.t); tb.count = 0; store.set('tasbih', tb); paintTasbih();
    }));
    v.querySelector('#tbLabel').textContent = DHIKR[tb.dhikr];
    v.querySelector('#tbCount').textContent = arNum(tb.target ? (tb.count % tb.target || (tb.count ? tb.target : 0)) : tb.count);
    v.querySelector('#tbTarget').textContent = tb.target
      ? `من ${arNum(tb.target)}` + (tb.count >= tb.target ? ` · الجولة ${arNum(Math.ceil(tb.count / tb.target))}` : '')
      : 'عدد مفتوح';
    const totals = DHIKR.filter(d => tb.totals[d]).map(d => `<div class="night-row"><span class="night-label">${d}</span><span class="night-time">${arNum(tb.totals[d])}</span></div>`);
    v.querySelector('#tbTotals').innerHTML = totals.join('') || '<div class="night-label" style="padding:8px 0">ما سبّحتش لسه — ابدأ من الدائرة فوق.</div>';
  }

  // ---------------------------------------------------------------- 6. Ramadan
  function coords(){
    if(state && state.coords) return state.coords;
    const last = store.get('lastCoords', null);
    return last && isFinite(last.lat) ? last : { lat: 32.8872, lon: 13.1913 };
  }
  function ramadanDays(){
    // find the Ramadan that is running now, or the next one (Umm al-Qura calendar on the phone)
    const P = MwaqitPrayTimes;
    const today = new Date(); today.setHours(12, 0, 0, 0);
    let start = null;
    const h0 = P.hijriOf(today);
    if(!h0) return null;
    if(h0.month === 9){
      start = new Date(today); start.setDate(start.getDate() - (h0.day - 1));
    }else{
      for(let i = 1; i < 390; i++){
        const d = new Date(today); d.setDate(d.getDate() + i);
        const h = P.hijriOf(d);
        if(h && h.month === 9 && h.day === 1){ start = d; break; }
      }
    }
    if(!start) return null;
    const c = coords(), days = [];
    for(let i = 0; i < 30; i++){
      const d = new Date(start); d.setDate(d.getDate() + i);
      const h = P.hijriOf(d);
      if(!h || h.month !== 9) break;
      days.push({ date: d, hijriDay: h.day, year: h.year, day: P.offlineDay(d, c.lat, c.lon) });
    }
    return days;
  }
  const WEEKDAYS = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
  let ramadanTimer = null;
  function renderRamadan(){
    const v = VIEWS.ramadan;
    const days = ramadanDays();
    if(!days || !days.length){ v.innerHTML = '<div class="status">ما قدرناش نحسبوا تاريخ رمضان على هذا الجهاز.</div>'; return; }
    const year = days[0].year;
    const todayKey = new Date().toDateString();
    const rows = days.map(x => {
      const t = x.day.timings, isToday = x.date.toDateString() === todayKey;
      return `<tr class="${isToday ? 'today' : ''}"><td>${arNum(x.hijriDay)}</td><td>${WEEKDAYS[x.date.getDay()]}<br><small>${x.date.getDate()}/${x.date.getMonth() + 1}</small></td>
        <td>${fmtTime(t.Imsak)}</td><td>${fmtTime(t.Fajr)}</td><td><b>${fmtTime(t.Maghrib)}</b></td></tr>`;
    }).join('');
    v.innerHTML = `
      <div class="mutun-header"><div class="mutun-title">رمضان ${arNum(year)}هـ</div>
        <div class="mutun-sub">إمساكية حسب موقعك — بداية الشهر تُعلن بعد رؤية الهلال</div></div>
      <div class="zk-result" id="ramCount"></div>
      <div class="ft-table-wrap"><table class="ft-table">
        <thead><tr><th>اليوم</th><th>التاريخ</th><th>الإمساك</th><th>الفجر</th><th>الإفطار</th></tr></thead>
        <tbody>${rows}</tbody></table></div>
      <p class="zk-note">الإمساك قبل الفجر بـ ١٠ دقائق. تقدر تفعّل تنبيه السحور من «تذكيرات إضافية» في صفحة المواقيت.</p>`;
    const paint = () => {
      const box = v.querySelector('#ramCount'); if(!box) return;
      const now = new Date();
      const today = days.find(x => x.date.toDateString() === now.toDateString());
      if(today){
        const [h, m] = today.day.timings.Maghrib.split(':').map(Number);
        const iftar = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m);
        const mins = Math.round((iftar - now) / 60000);
        box.innerHTML = mins > 0
          ? `<span style="color:#C9D6FF;font-size:14px">باقي على الإفطار</span><div class="zk-big">${fmtCountdown(mins).replace('بعد ', '')}</div><span class="zk-pill">المغرب ${fmtTime(today.day.timings.Maghrib)}</span>`
          : `<span style="color:#C9D6FF;font-size:14px">اليوم ${arNum(today.hijriDay)} رمضان</span><div class="zk-big">تقبّل الله صيامكم</div>`;
      }else{
        const first = days[0].date;
        const n = Math.ceil((new Date(first.getFullYear(), first.getMonth(), first.getDate()) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
        box.innerHTML = `<span style="color:#C9D6FF;font-size:14px">باقي على رمضان تقريبًا</span><div class="zk-big">${arNum(n)} يوم</div>
          <span class="zk-pill">يبدأ حوالي ${WEEKDAYS[first.getDay()]} ${first.getDate()}/${first.getMonth() + 1}/${first.getFullYear()}</span>`;
      }
    };
    paint();
    clearInterval(ramadanTimer);
    ramadanTimer = setInterval(() => { if(VIEWS.ramadan.style.display !== 'none') paint(); }, 30000);
  }

  // ---------------------------------------------------------------- 7. Qada tracker
  const QADA_KEYS = [['Fajr','الفجر'],['Dhuhr','الظهر'],['Asr','العصر'],['Maghrib','المغرب'],['Isha','العشاء']];
  let qada = store.get('qada', { Fajr: 0, Dhuhr: 0, Asr: 0, Maghrib: 0, Isha: 0, done: 0 });
  let qadaBuilt = false;
  function renderQada(){
    const v = VIEWS.qada;
    if(!qadaBuilt){
      qadaBuilt = true;
      v.innerHTML = `
        <div class="mutun-header"><div class="mutun-title">قضاء الصلوات الفائتة</div>
          <div class="mutun-sub">سجّل الصلوات اللي عليك، وانقص منها كل ما تقضي صلاة</div></div>
        <div class="zk-result"><span style="color:#C9D6FF;font-size:14px">الباقي عليك</span><div class="zk-big" id="qdTotal">٠</div>
          <span class="zk-pill" id="qdDone">قضيت ٠ صلاة</span></div>
        <div class="list" id="qdList" style="margin-bottom:14px"></div>
        <div class="night-card zk-card"><div class="night-title">إضافة أيام كاملة</div>
          <div class="zk-row"><label class="zk-field"><span>عدد الأيام (تنضاف ٥ صلوات لكل يوم)</span>
            <input class="zk-input" id="qdDays" inputmode="numeric" placeholder="مثلاً 30"></label>
            <div class="zk-field" style="justify-content:flex-end"><button class="adhan-voice-btn" id="qdAddDays" style="min-height:46px">إضافة</button></div></div></div>
        <p class="zk-note">نقص واحد (−) كل ما تقضي صلاة. الأرقام محفوظة على جوالك فقط.</p>`;
      v.querySelector('#qdAddDays').addEventListener('click', () => {
        const raw = v.querySelector('#qdDays').value.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
        const n = Math.max(0, Math.min(36500, parseInt(raw, 10) || 0));
        if(!n) return;
        QADA_KEYS.forEach(([k]) => qada[k] += n);
        v.querySelector('#qdDays').value = '';
        store.set('qada', qada); paintQada();
      });
    }
    paintQada();
  }
  function paintQada(){
    const v = VIEWS.qada;
    v.querySelector('#qdList').innerHTML = QADA_KEYS.map(([k, ar]) => `
      <div class="row"><div class="left"><div class="name name-ar">${ar}</div></div>
        <div class="ft-stepper">
          <button class="ft-step" data-k="${k}" data-d="-1" aria-label="قضيت صلاة ${ar}">−</button>
          <span class="ft-step-val">${arNum(qada[k])}</span>
          <button class="ft-step" data-k="${k}" data-d="1" aria-label="أضف صلاة ${ar}">+</button>
        </div></div>`).join('');
    v.querySelectorAll('.ft-step').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.k, d = Number(b.dataset.d);
      if(d < 0 && qada[k] > 0){ qada[k]--; qada.done = (qada.done || 0) + 1; }
      if(d > 0) qada[k]++;
      store.set('qada', qada); paintQada();
    }));
    const total = QADA_KEYS.reduce((a, [k]) => a + qada[k], 0);
    v.querySelector('#qdTotal').textContent = arNum(total) + ' صلاة';
    v.querySelector('#qdDone').textContent = 'قضيت ' + arNum(qada.done || 0) + ' صلاة';
  }

  // ---------------------------------------------------------------- 9. Light mode
  const themeBtn = document.getElementById('themeBtn');
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  function applyTheme(light){
    document.body.classList.toggle('light', light);
    if(metaTheme) metaTheme.setAttribute('content', light ? '#F6F4EE' : '#0E1730');
    themeBtn.innerHTML = light
      ? '<svg viewBox="0 0 24 24" fill="none" width="16" height="16" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="4" stroke="currentColor" stroke-width="1.6"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  }
  applyTheme(store.get('lightMode', false));
  themeBtn.addEventListener('click', () => {
    const light = !document.body.classList.contains('light');
    store.set('lightMode', light); applyTheme(light);
  });

  // ---------------------------------------------------------------- 8. Data for the home screen widget
  // The Android widget reads "widgetData" from the app's Preferences: the next 3 days of prayer times.
  window.updateWidgetData = async function(){
    const C = window.Capacitor;
    const Pref = C && C.Plugins && C.Plugins.Preferences;
    if(!Pref || !C.isNativePlatform || !C.isNativePlatform()) return;
    const c = coords(), items = [];
    for(let i = 0; i < 3; i++){
      const d = new Date(); d.setDate(d.getDate() + i);
      const timings = i === 0 && state.timings ? state.timings : MwaqitPrayTimes.offlineDay(d, c.lat, c.lon).timings;
      PRAYERS.filter(p => !p.excludeFromList).forEach(p => {
        const [h, m] = String(timings[p.key]).split(' ')[0].split(':').map(Number);
        items.push({ n: p.ar, t: new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m).getTime(), s: fmtTime(timings[p.key]) });
      });
    }
    try{ await Pref.set({ key: 'widgetData', value: JSON.stringify({ items, place: document.getElementById('locLabel').textContent }) }); }catch(e){ /* ignore */ }
  };
  if(state && state.timings) window.updateWidgetData();
})();
