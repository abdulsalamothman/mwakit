// Offline prayer times for Mwaqit.
// Same method the app asks the online API for (method=3, Muslim World League):
// Fajr at 18° below the horizon, Isha at 17°, Asr when a shadow equals its object (standard).
// Used when there is no internet, for the Ramadan timetable and for the home screen widget.
(function(global){
  const FAJR_ANGLE = 18, ISHA_ANGLE = 17;
  const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
  const fixHour = h => ((h % 24) + 24) % 24;
  const fixAngle = a => ((a % 360) + 360) % 360;

  function julian(y, m, d){
    if(m <= 2){ y -= 1; m += 12; }
    const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }
  function sunPosition(jd){
    const D = jd - 2451545.0;
    const g = fixAngle(357.529 + 0.98560028 * D);
    const q = fixAngle(280.459 + 0.98564736 * D);
    const L = fixAngle(q + 1.915 * Math.sin(rad(g)) + 0.020 * Math.sin(rad(2 * g)));
    const e = 23.439 - 0.00000036 * D;
    const RA = deg(Math.atan2(Math.cos(rad(e)) * Math.sin(rad(L)), Math.cos(rad(L)))) / 15;
    const eqt = q / 15 - fixHour(RA);
    const decl = deg(Math.asin(Math.sin(rad(e)) * Math.sin(rad(L))));
    return { decl, eqt };
  }

  // times in hours (local), for a date and position; tz in hours
  function computeHours(date, lat, lon, tz){
    const jd = julian(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lon / (15 * 24);
    const midDay = t => { const { eqt } = sunPosition(jd + t); return fixHour(12 - eqt); };
    const sunAngleTime = (angle, t, ccw) => {
      const { decl } = sunPosition(jd + t);
      const noon = midDay(t);
      const cosv = (-Math.sin(rad(angle)) - Math.sin(rad(decl)) * Math.sin(rad(lat))) /
                   (Math.cos(rad(decl)) * Math.cos(rad(lat)));
      const v = deg(Math.acos(Math.max(-1, Math.min(1, cosv)))) / 15;
      return noon + (ccw ? -v : v);
    };
    const asrTime = (factor, t) => {
      const { decl } = sunPosition(jd + t);
      const angle = -deg(Math.atan(1 / (factor + Math.tan(rad(Math.abs(lat - decl))))));
      return sunAngleTime(angle, t);
    };
    // two passes: first with rough guesses, then refined
    let t = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, sunset: 18, isha: 18 };
    for(let i = 0; i < 2; i++){
      const p = k => t[k] / 24;
      t = {
        fajr: sunAngleTime(FAJR_ANGLE, p('fajr'), true),
        sunrise: sunAngleTime(0.833, p('sunrise'), true),
        dhuhr: midDay(p('dhuhr')),
        asr: asrTime(1, p('asr')),
        sunset: sunAngleTime(0.833, p('sunset')),
        isha: sunAngleTime(ISHA_ANGLE, p('isha'))
      };
    }
    const adj = tz - lon / 15;
    Object.keys(t).forEach(k => t[k] += adj);
    t.maghrib = t.sunset;
    return t;
  }

  function hhmm(h){
    let m = Math.round(fixHour(h) * 60);
    if(m >= 1440) m -= 1440;
    return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  }

  const HIJRI_MONTHS_AR = ['محرم','صفر','ربيع الأول','ربيع الآخر','جمادى الأولى','جمادى الآخرة','رجب','شعبان','رمضان','شوال','ذو القعدة','ذو الحجة'];
  const GREG_MONTHS_EN = ['January','February','March','April','May','June','July','August','September','October','November','December'];

  function hijriOf(date){
    try{
      const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' })
        .formatToParts(date);
      const get = type => parseInt((parts.find(p => p.type === type) || {}).value, 10);
      const day = get('day'), month = get('month'), year = get('year');
      if(day && month && year) return { day, month, year };
    }catch(e){ /* ignore */ }
    return null;
  }

  // An object shaped like one day of the online API's answer
  function offlineDay(date, lat, lon){
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
    const tz = -d.getTimezoneOffset() / 60;
    const t = computeHours(d, lat, lon, tz);
    const h = hijriOf(d);
    const dd = String(d.getDate()).padStart(2, '0'), mm = String(d.getMonth() + 1).padStart(2, '0');
    return {
      offline: true,
      timings: {
        Imsak: hhmm(t.fajr - 10 / 60), Fajr: hhmm(t.fajr), Sunrise: hhmm(t.sunrise), Dhuhr: hhmm(t.dhuhr),
        Asr: hhmm(t.asr), Maghrib: hhmm(t.maghrib), Isha: hhmm(t.isha)
      },
      date: {
        gregorian: { date: `${dd}-${mm}-${d.getFullYear()}`, day: dd, month: { number: d.getMonth() + 1, en: GREG_MONTHS_EN[d.getMonth()] }, year: String(d.getFullYear()) },
        hijri: h ? { day: String(h.day), month: { number: h.month, ar: HIJRI_MONTHS_AR[h.month - 1] }, year: String(h.year) }
                 : { day: '', month: { number: 0, ar: '' }, year: '' }
      }
    };
  }

  function offlineMonth(year, month, lat, lon){
    const n = new Date(year, month, 0).getDate();
    const out = [];
    for(let d = 1; d <= n; d++) out.push(offlineDay(new Date(year, month - 1, d), lat, lon));
    return out;
  }

  global.MwaqitPrayTimes = { offlineDay, offlineMonth, hijriOf, HIJRI_MONTHS_AR, computeHours };
})(window);
