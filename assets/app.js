/* Sports on TV — runtime. Reads the same live daily fixtures the mobile app
   uses, converts each kickoff to the visitor's own time zone, shows the channel
   for their country, and lets them set a real calendar reminder (no backend). */
(function () {
  "use strict";
  var DATA_URL = "https://raw.githubusercontent.com/seslitespih/mac-hatirlatici/main/assets/matches-daily.json";
  var LANG = (document.documentElement.lang || "en").slice(0, 2);

  // Desteklenen pazarlar (curated veri bu ülkeler için var)
  var COUNTRIES = ["TR","US","GB","DE","ES","FR","IT","PT","BR","AR","MX","CO","CL","UY","PY","GT","CA","SA","DZ","IQ","JO","EG","OM","NL","CZ","HR","NO","JP","KR","AE","AT","AU","BE","CH","CI","EC","GH","GR","LY","MA","ML","NG","NZ","PE","QA","SN","TN","ZA"];
  var LANG_COUNTRY = { tr:"TR", en:"GB", de:"DE", es:"ES", fr:"FR", it:"IT", pt:"PT", ar:"SA" };
  // ABD/Kanada/Brezilya/Meksika birden çok saat dilimine yayılır. Ziyaretçinin
  // cihazı o ülkenin dilimlerinden birindeyse ONU kullanırız (Kaliforniyalı
  // Pasifik saatini görür), değilse aşağıdaki varsayılana düşeriz.
  var COUNTRY_ZONES = {
    US:["America/New_York","America/Detroit","America/Chicago","America/Denver","America/Phoenix",
        "America/Los_Angeles","America/Anchorage","Pacific/Honolulu","America/Boise",
        "America/Indiana/Indianapolis","America/Kentucky/Louisville"],
    CA:["America/Toronto","America/Winnipeg","America/Edmonton","America/Vancouver",
        "America/Halifax","America/St_Johns","America/Regina"],
    BR:["America/Sao_Paulo","America/Manaus","America/Fortaleza","America/Recife",
        "America/Bahia","America/Belem","America/Cuiaba","America/Porto_Velho"],
    MX:["America/Mexico_City","America/Tijuana","America/Monterrey","America/Chihuahua",
        "America/Hermosillo","America/Cancun","America/Mazatlan"],
    AU:["Australia/Sydney","Australia/Melbourne","Australia/Brisbane",
        "Australia/Perth","Australia/Adelaide","Australia/Hobart","Australia/Darwin"]
  };
  function tzFor(cc){
    var varsayilan = COUNTRY_TZ[cc];
    var liste = COUNTRY_ZONES[cc];
    if (!liste) return varsayilan;
    try {
      var cihaz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (cihaz && liste.indexOf(cihaz) >= 0) return cihaz;
    } catch (e) {}
    return varsayilan;
  }

  // Saatler seçilen ÜLKENİN saat diliminde gösterilir — cihazınkinde değil.
  // Ülke değiştirince yalnız kanal değil saat de değişmeli.
  var COUNTRY_TZ = {
    TR:"Europe/Istanbul", US:"America/New_York", GB:"Europe/London", DE:"Europe/Berlin",
    ES:"Europe/Madrid", FR:"Europe/Paris", IT:"Europe/Rome", PT:"Europe/Lisbon",
    BR:"America/Sao_Paulo", AR:"America/Argentina/Buenos_Aires", MX:"America/Mexico_City",
    CO:"America/Bogota", CL:"America/Santiago", UY:"America/Montevideo", PY:"America/Asuncion",
    GT:"America/Guatemala", CA:"America/Toronto", SA:"Asia/Riyadh", DZ:"Africa/Algiers",
    // Gerçek indirme gelen Arap pazarları — Irak, Ürdün, Mısır, Umman
    IQ:"Asia/Baghdad", JO:"Asia/Amman", EG:"Africa/Cairo", OM:"Asia/Muscat",
    NL:"Europe/Amsterdam", CZ:"Europe/Prague", HR:"Europe/Zagreb", NO:"Europe/Oslo",
    JP:"Asia/Tokyo", KR:"Asia/Seoul",
    // Uygulamadaki 49 ulkeyle hizalandi (20 Agu 2026) — site 30 ulkede kalmisti
    AE:"Asia/Dubai", AT:"Europe/Vienna", AU:"Australia/Sydney", BE:"Europe/Brussels",
    CH:"Europe/Zurich", CI:"Africa/Abidjan", EC:"America/Guayaquil", GH:"Africa/Accra",
    GR:"Europe/Athens", LY:"Africa/Tripoli", MA:"Africa/Casablanca", ML:"Africa/Bamako",
    NG:"Africa/Lagos", NZ:"Pacific/Auckland", PE:"America/Lima", QA:"Asia/Qatar",
    SN:"Africa/Dakar", TN:"Africa/Tunis", ZA:"Africa/Johannesburg"
  };
  var SPORT_COLOR = { football:"#12a15f", basketball:"#e08a1e", volleyball:"#2f6bd6", motorsport:"#d23b4e" };

  var RT = {
    en:{live:"Live",none:"No broadcast listed",loading:"Loading today's matches…",err:"Couldn't load matches. Please try again.",empty:"No matches scheduled today. Check back soon.",all:"All",football:"Football",basketball:"Basketball",volleyball:"Volleyball",motorsport:"Motorsport",tz:"Your time zone",country:"Channels for",vs:"vs",retry:"Retry",updated:"Updated",remind:"Remind me",gcal:"Google Calendar",ics:"Apple / Outlook (.ics)"},
    tr:{live:"Canlı",none:"Yayın bilgisi yok",loading:"Bugünün maçları yükleniyor…",err:"Maçlar yüklenemedi. Lütfen tekrar deneyin.",empty:"Bugün planlanmış maç yok. Yakında tekrar bak.",all:"Tümü",football:"Futbol",basketball:"Basketbol",volleyball:"Voleybol",motorsport:"Motor Sporları",tz:"Saat diliminiz",country:"Kanallar",vs:"-",retry:"Tekrar dene",updated:"Güncellendi",remind:"Hatırlat",gcal:"Google Takvim",ics:"Apple / Outlook (.ics)"},
    de:{live:"Live",none:"Kein Sender gelistet",loading:"Heutige Spiele werden geladen…",err:"Spiele konnten nicht geladen werden. Bitte erneut versuchen.",empty:"Heute keine Spiele geplant. Schau bald wieder vorbei.",all:"Alle",football:"Fußball",basketball:"Basketball",volleyball:"Volleyball",motorsport:"Motorsport",tz:"Deine Zeitzone",country:"Sender für",vs:"–",retry:"Erneut",updated:"Aktualisiert",remind:"Erinnern",gcal:"Google Kalender",ics:"Apple / Outlook (.ics)"},
    es:{live:"En vivo",none:"Sin emisión confirmada",loading:"Cargando los partidos de hoy…",err:"No se pudieron cargar los partidos. Inténtalo de nuevo.",empty:"No hay partidos hoy. Vuelve pronto.",all:"Todos",football:"Fútbol",basketball:"Baloncesto",volleyball:"Voleibol",motorsport:"Motor",tz:"Tu zona horaria",country:"Canales para",vs:"vs",retry:"Reintentar",updated:"Actualizado",remind:"Recordar",gcal:"Google Calendar",ics:"Apple / Outlook (.ics)"},
    fr:{live:"En direct",none:"Aucune diffusion indiquée",loading:"Chargement des matchs du jour…",err:"Impossible de charger les matchs. Réessayez.",empty:"Aucun match aujourd'hui. Revenez bientôt.",all:"Tous",football:"Football",basketball:"Basket",volleyball:"Volley",motorsport:"Sport auto",tz:"Votre fuseau horaire",country:"Chaînes pour",vs:"vs",retry:"Réessayer",updated:"Mis à jour",remind:"Me rappeler",gcal:"Google Agenda",ics:"Apple / Outlook (.ics)"},
    it:{live:"Diretta",none:"Nessuna diretta indicata",loading:"Caricamento delle partite di oggi…",err:"Impossibile caricare le partite. Riprova.",empty:"Nessuna partita oggi. Torna presto.",all:"Tutti",football:"Calcio",basketball:"Basket",volleyball:"Pallavolo",motorsport:"Motori",tz:"Il tuo fuso orario",country:"Canali per",vs:"vs",retry:"Riprova",updated:"Aggiornato",remind:"Ricordami",gcal:"Google Calendar",ics:"Apple / Outlook (.ics)"},
    pt:{live:"Ao vivo",none:"Sem transmissão indicada",loading:"Carregando os jogos de hoje…",err:"Não foi possível carregar os jogos. Tente novamente.",empty:"Nenhum jogo hoje. Volte em breve.",all:"Todos",football:"Futebol",basketball:"Basquete",volleyball:"Vôlei",motorsport:"Automobilismo",tz:"Seu fuso horário",country:"Canais para",vs:"vs",retry:"Tentar de novo",updated:"Atualizado",remind:"Lembrar",gcal:"Google Agenda",ics:"Apple / Outlook (.ics)"},
    ar:{live:"مباشر",none:"لا يوجد بث مؤكد",loading:"جارٍ تحميل مباريات اليوم…",err:"تعذّر تحميل المباريات. حاول مرة أخرى.",empty:"لا توجد مباريات اليوم. عد قريبًا.",all:"الكل",football:"كرة القدم",basketball:"كرة السلة",volleyball:"الكرة الطائرة",motorsport:"رياضة السيارات",tz:"منطقتك الزمنية",country:"القنوات في",vs:"-",retry:"أعد المحاولة",updated:"تم التحديث",remind:"ذكّرني",gcal:"تقويم Google",ics:"Apple / Outlook (.ics)"}
  };
  var t = RT[LANG] || RT.en;
  // Arama kutusu metinleri. {q} = aranan, {n} = sonuç sayısı.
  var QT = {
    en:{res:"Results for “{q}”: {n}",none:"No match found for “{q}” today.",hint:"We search today's and tonight's fixtures.",all:"Show all of today's matches",clear:"Clear search"},
    tr:{res:"“{q}” için {n} maç",none:"“{q}” için bugün maç bulunamadı.",hint:"Bugün ve bu gece oynanacak maçlarda arandı.",all:"Bugünkü tüm maçları göster",clear:"Aramayı temizle"},
    de:{res:"Treffer für „{q}“: {n}",none:"Heute kein Spiel für „{q}“ gefunden.",hint:"Gesucht wird in den Spielen von heute und heute Nacht.",all:"Alle Spiele von heute zeigen",clear:"Suche löschen"},
    es:{res:"Resultados para «{q}»: {n}",none:"Hoy no hay partidos para «{q}».",hint:"Buscamos en los partidos de hoy y de esta noche.",all:"Ver todos los partidos de hoy",clear:"Borrar búsqueda"},
    fr:{res:"Résultats pour « {q} » : {n}",none:"Aucun match trouvé aujourd'hui pour « {q} ».",hint:"Recherche parmi les matchs d'aujourd'hui et de ce soir.",all:"Voir tous les matchs du jour",clear:"Effacer la recherche"},
    it:{res:"Risultati per «{q}»: {n}",none:"Nessuna partita trovata oggi per «{q}».",hint:"Cerchiamo tra le partite di oggi e di stanotte.",all:"Mostra tutte le partite di oggi",clear:"Cancella ricerca"},
    pt:{res:"Resultados para “{q}”: {n}",none:"Nenhum jogo encontrado hoje para “{q}”.",hint:"Buscamos nos jogos de hoje e desta noite.",all:"Ver todos os jogos de hoje",clear:"Limpar busca"},
    ar:{res:"نتائج «{q}»: {n}",none:"لا توجد مباراة اليوم لـ«{q}».",hint:"نبحث في مباريات اليوم والليلة.",all:"عرض كل مباريات اليوم",clear:"مسح البحث"}
  };
  var qt = QT[LANG] || QT.en;
  // Favori takım metinleri. {n} = takım adı.
  var FT = {
    en:{mine:"My teams",all:"All matches",noplay:"Your teams aren't playing today.",app:"Get the app to be notified on match day:",add:"Add to my teams",del:"Remove from my teams",added:"{n} added to your teams",removed:"{n} removed from your teams",sug:"Add to your teams, they'll show at the top on match day:"},
    tr:{mine:"Takımlarım",all:"Tüm maçlar",noplay:"Takımların bugün oynamıyor.",app:"Maç günü haber almak için uygulamayı indir:",add:"Takımlarıma ekle",del:"Takımlarımdan çıkar",added:"{n} takımlarına eklendi",removed:"{n} takımlarından çıkarıldı",sug:"Takımlarına ekle, oynadığı gün en üstte görünsün:"},
    de:{mine:"Meine Teams",all:"Alle Spiele",noplay:"Deine Teams spielen heute nicht.",app:"Hol dir die App für eine Erinnerung am Spieltag:",add:"Zu meinen Teams",del:"Aus meinen Teams entfernen",added:"{n} zu deinen Teams hinzugefügt",removed:"{n} aus deinen Teams entfernt",sug:"Zu deinen Teams hinzufügen – am Spieltag stehen sie oben:"},
    es:{mine:"Mis equipos",all:"Todos los partidos",noplay:"Tus equipos no juegan hoy.",app:"Descarga la app para recibir un aviso el día del partido:",add:"Añadir a mis equipos",del:"Quitar de mis equipos",added:"{n} añadido a tus equipos",removed:"{n} quitado de tus equipos",sug:"Añádelo a tus equipos y aparecerá arriba el día del partido:"},
    fr:{mine:"Mes équipes",all:"Tous les matchs",noplay:"Vos équipes ne jouent pas aujourd'hui.",app:"Téléchargez l'appli pour être prévenu le jour du match :",add:"Ajouter à mes équipes",del:"Retirer de mes équipes",added:"{n} ajouté à vos équipes",removed:"{n} retiré de vos équipes",sug:"Ajoutez-la à vos équipes, elle apparaîtra en haut le jour du match :"},
    it:{mine:"Le mie squadre",all:"Tutte le partite",noplay:"Le tue squadre oggi non giocano.",app:"Scarica l'app per un avviso il giorno della partita:",add:"Aggiungi alle mie squadre",del:"Rimuovi dalle mie squadre",added:"{n} aggiunta alle tue squadre",removed:"{n} rimossa dalle tue squadre",sug:"Aggiungila alle tue squadre, il giorno della partita sarà in cima:"},
    pt:{mine:"Meus times",all:"Todos os jogos",noplay:"Seus times não jogam hoje.",app:"Baixe o app para ser avisado no dia do jogo:",add:"Adicionar aos meus times",del:"Remover dos meus times",added:"{n} adicionado aos seus times",removed:"{n} removido dos seus times",sug:"Adicione aos seus times, no dia do jogo ele aparece no topo:"},
    ar:{mine:"فرقي",all:"كل المباريات",noplay:"فرقك لا تلعب اليوم.",app:"نزّل التطبيق لتصلك تنبيهات يوم المباراة:",add:"أضف إلى فرقي",del:"أزل من فرقي",added:"تمت إضافة {n} إلى فرقك",removed:"تمت إزالة {n} من فرقك",sug:"أضفه إلى فرقك ليظهر في الأعلى يوم المباراة:"}
  };
  var ft = FT[LANG] || FT.en;

  // Remember an explicit language choice so the root page stops auto-redirecting.
  window.sotSetLang = function (sel) {
    try {
      var opt = sel.options[sel.selectedIndex];
      localStorage.setItem("sot_lang", opt.getAttribute("data-lang") || "en");
    } catch (e) {}
    location.href = sel.value;
  };

  var IC = {
    tv:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="7" width="19" height="13" rx="2.2"/><path d="M8 3.5l4 3.5 4-3.5"/></svg>',
    clock:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3.2 1.9"/></svg>',
    bell:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9.5a6 6 0 0 1 12 0c0 4.5 1.8 5.5 2 6H4c.2-.5 2-1.5 2-6z"/><path d="M10.2 20a2 2 0 0 0 3.6 0"/></svg>',
    search:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
    star:'<svg class="star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/></svg>'
  };

  function flag(cc){ return cc.replace(/./g, function(c){ return String.fromCodePoint(127397 + c.charCodeAt(0)); }); }
  function regionName(cc){ try { return new Intl.DisplayNames([LANG], { type:"region" }).of(cc) || cc; } catch(e){ return cc; } }
  function $(s, r){ return (r||document).querySelector(s); }
  function esc(s){ return String(s==null?"":s).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }

  // Spor sayfaları (/tr/futbol/ gibi) filtreyi window.__SPORT__ ile önceden
  // seçtirir; ana sayfada bu değer null olduğu için "all" kalır.
  var state = { matches:[], view:[], filter:(window.__SPORT__ || "all"), comp:(window.__COMP__ || null), country:null, tz:null, q:"", loaded:false };

  function detectCountry(){
    // 1) Açık seçim. 2) Tarayıcı bölgesi (yalnız desteklenen pazarlar → en-US=US,
    //    pt-BR=BR; desteklenmeyen ör. it-CH elenir). 3) Sayfa dilinin ülkesi.
    var saved = localStorage.getItem("sot_country");
    if (saved && COUNTRIES.indexOf(saved) >= 0) return saved;
    try {
      var loc = (Intl.DateTimeFormat().resolvedOptions().locale || navigator.language || "");
      var mm = loc.toUpperCase().match(/[-_]([A-Z]{2})\b/);
      if (mm && COUNTRIES.indexOf(mm[1]) >= 0) return mm[1];
    } catch (e) {}
    return LANG_COUNTRY[LANG] || "GB";
  }

  function buildCountrySelect(){
    var sel = $("#countrySel"); if (!sel) return;
    var list = COUNTRIES.map(function(cc){ return { cc:cc, name:regionName(cc) }; })
      .sort(function(a,b){ return a.name.localeCompare(b.name, LANG); });
    sel.innerHTML = list.map(function(o){
      return '<option value="'+o.cc+'"'+(o.cc===state.country?" selected":"")+'>'+flag(o.cc)+" "+o.name+"</option>";
    }).join("");
    sel.addEventListener("change", function(){
      state.country = sel.value; localStorage.setItem("sot_country", sel.value);
      buildFormatters();   // saat de ülkeye göre değişsin
      state.tz = tzFor(state.country) || state.tz;
      var tzEl = $("#tzchip"); if (tzEl) tzEl.innerHTML = IC.clock + '<span>' + state.tz + '</span>';
      updateCountryLabel(); render();
    });
    updateCountryLabel();
  }
  function updateCountryLabel(){
    var lbl = $("#countryLbl"); if (lbl) lbl.textContent = t.country + " " + regionName(state.country);
  }

  function fetchData(){
    var url = DATA_URL + "?t=" + Math.floor(Date.now() / 300000);
    return fetch(url, { cache:"no-store" }).then(function(r){
      if (!r.ok) throw new Error("http " + r.status); return r.json();
    });
  }
  function pick(names, fallback){
    if (names && typeof names === "object"){ if (names[LANG]) return names[LANG]; if (names.en) return names.en; }
    return fallback;
  }
  function statusOf(m){
    var k = new Date(m.kickoffUtc).getTime(), now = Date.now();
    if (m.status === "finished") return "finished";
    if (m.status === "live") return "live";
    if (now >= k && now < k + 130*60000) return "live";
    if (now >= k + 130*60000) return "finished";
    return "scheduled";
  }

  // 24-hour clock everywhere (19:00, no AM/PM) — matches TR/EU convention.
  // Seçilen ülkenin saat dilimine göre kurulur; ülke değişince yeniden kurulur.
  var fmtTime, fmtDay;
  function buildFormatters(){
    var tz = tzFor(state.country) || undefined;
    var o = { hour:"2-digit", minute:"2-digit", hourCycle:"h23" };
    var d = { weekday:"short" };
    if (tz){ o.timeZone = tz; d.timeZone = tz; }
    fmtTime = new Intl.DateTimeFormat(LANG, o);
    fmtDay  = new Intl.DateTimeFormat(LANG, d);
  }
  buildFormatters();

  function names(m){ return { home:pick(m.homeNames, m.home), away:pick(m.awayNames, m.away) }; }

  // Yalnızca ziyaretçinin ülkesinin kanalını gösterir (dil→ülke; TR sayfası → Türkiye).
  // sec: kartın bulunduğu bölüm ("f" Takımlarım, "r" ana liste). Yıldıza
  // basınca sayfa kaymasın diye aynı kartı yeniden çizimden sonra bulmakta kullanılır.
  function matchCard(m, idx, sec){
    var d = new Date(m.kickoffUtc), n = names(m);
    var comp = esc(pick(m.competition, m.competitionId || ""));
    var color = SPORT_COLOR[m.sport] || "#8892a6";
    var st = statusOf(m);
    var chans = (m.broadcasts && m.broadcasts[state.country]) || null;
    var left = '<div class="time"><div class="hm">'+fmtTime.format(d)+'</div><div class="day">'+fmtDay.format(d)+'</div></div>';
    var sp = m.sport || "football";
    var teams = '<span class="tm">'+esc(n.home)+starBtn(teamKey(m.home), sp, n.home)+'</span><span class="vs">'+t.vs+'</span>'
      + '<span class="tm">'+esc(n.away)+starBtn(teamKey(m.away), sp, n.away)+'</span>';
    var chanHtml = chans && chans.length
      ? '<span class="chan"><span class="cic">'+IC.tv+'</span>'+esc(chans.join(" · "))+'</span>'
      : '<span class="chan none">'+t.none+'</span>';
    var liveTag = st === "live" ? '<span class="live"><span class="dot"></span>'+t.live+'</span>' : '';
    var remind = st === "finished" ? '' :
      '<div class="remind"><button class="rbtn" data-idx="'+idx+'" type="button">'+IC.bell+'<span>'+t.remind+'</span></button>'
      + '<div class="rmenu" hidden><a class="ritem gcal" target="_blank" rel="noopener">'+t.gcal+'</a>'
      + '<a class="ritem ics">'+t.ics+'</a></div></div>';
    return '<article class="card" data-key="'+esc((m.id || idx) + '|' + (sec || 'r'))+'">'+left
      + '<div class="mid"><div class="teams">'+teams+'</div>'
      + '<div class="comp"><span class="sdot" style="background:'+color+'"></span>'+comp+'</div></div>'
      + '<div class="right">'+liveTag+chanHtml+remind+'</div></article>';
  }

  // ── calendar reminder (no backend) ───────────────────────
  function icsStamp(d){ return new Date(d).toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,""); }
  function icsEsc(s){ return String(s).replace(/([,;\\])/g,"\\$1").replace(/\n/g," "); }
  function eventOf(m){
    var n = names(m);
    var title = n.home + " " + t.vs + " " + n.away;
    var chans = (m.broadcasts && m.broadcasts[state.country]) || [];
    var comp = pick(m.competition, m.competitionId || "");
    var desc = comp + (chans.length ? " — " + chans.join(", ") : "") + " · Sports on TV";
    var start = new Date(m.kickoffUtc), end = new Date(start.getTime() + 2*3600000);
    return { title:title, desc:desc, start:start, end:end, uid:(m.id||title)+"@sportsontv" };
  }
  function icsBlobUrl(m){
    var e = eventOf(m);
    var body = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Sports on TV//EN","CALSCALE:GREGORIAN",
      "BEGIN:VEVENT","UID:"+e.uid,"DTSTAMP:"+icsStamp(new Date()),"DTSTART:"+icsStamp(e.start),
      "DTEND:"+icsStamp(e.end),"SUMMARY:"+icsEsc(e.title),"DESCRIPTION:"+icsEsc(e.desc),
      "BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:"+icsEsc(e.title),"TRIGGER:-PT15M","END:VALARM",
      "END:VEVENT","END:VCALENDAR"].join("\r\n");
    return "data:text/calendar;charset=utf-8," + encodeURIComponent(body);
  }
  function gcalUrl(m){
    var e = eventOf(m);
    return "https://calendar.google.com/calendar/render?action=TEMPLATE"
      + "&text=" + encodeURIComponent(e.title)
      + "&dates=" + icsStamp(e.start) + "/" + icsStamp(e.end)
      + "&details=" + encodeURIComponent(e.desc);
  }

  function wireReminders(){
    var box = $("#matchlist");
    box.querySelectorAll(".remind").forEach(function(wrap){
      var btn = wrap.querySelector(".rbtn"), menu = wrap.querySelector(".rmenu");
      var m = state.view[+btn.getAttribute("data-idx")];
      wrap.querySelector(".gcal").href = gcalUrl(m);
      var ics = wrap.querySelector(".ics");
      ics.href = icsBlobUrl(m);
      ics.setAttribute("download", (m.id||"match") + ".ics");
      btn.addEventListener("click", function(ev){
        ev.stopPropagation();
        var open = !menu.hasAttribute("hidden");
        closeMenus();
        if (open) return;
        menu.removeAttribute("hidden");
      });
    });
  }
  function closeMenus(){ document.querySelectorAll(".rmenu").forEach(function(mn){ mn.setAttribute("hidden",""); }); }
  document.addEventListener("click", closeMenus);

  // Bir tarihin ZIYARETCININ diliminde hangi gune dustugu ("YYYY-MM-DD").
  function localDay(d, tz){
    try {
      return new Intl.DateTimeFormat("en-CA", {
        timeZone: tz, year:"numeric", month:"2-digit", day:"2-digit"
      }).format(d);
    } catch (e) {
      return d.toISOString().slice(0, 10);
    }
  }
  // Ziyaretcinin dilimindeki saat (0-23).
  function localHour(d, tz){
    try {
      return parseInt(new Intl.DateTimeFormat("en-GB", {
        timeZone: tz, hour:"2-digit", hour12:false
      }).format(d), 10);
    } catch (e) { return d.getUTCHours(); }
  }

  // ── Maç arama (Ara 2026) ─────────────────────────────────
  // "fene" yazan Fenerbahçe maçını görsün. Arama ülke/gün/spor süzgecine
  // takılmaz: akıştaki oynanmamış TÜM maçlara bakar (takım adı her dilde,
  // lig adı, spor adı, seçili ülkenin kanalı). Harf duyarsız: fene = FENE,
  // fenerbahce = Fenerbahçe, besiktas = Beşiktaş.
  var ALIAS = { fb:"fenerbahce", gs:"galatasaray", cimbom:"galatasaray", bjk:"besiktas",
                ts:"trabzonspor", psg:"paris saint germain", barca:"barcelona", bvb:"dortmund" };
  var HARF = { "ı":"i", "ß":"ss", "ø":"o", "æ":"ae", "œ":"oe", "ł":"l", "đ":"d", "þ":"th", "ة":"ه", "ى":"ي" };
  function norm(s){
    s = String(s == null ? "" : s).toLowerCase();
    try { s = s.normalize("NFD"); } catch (e) {}
    return s.replace(/[̀-ًͯ-ٰٟ]/g, "")      // aksan + Arapça hareke
      .replace(/[ıßøæœłđþةى]/g, function(c){ return HARF[c]; })
      .replace(/[^0-9a-zͰ-ϿЀ-ӿ؀-ۿ]+/g, " ")
      .trim();
  }
  function vals(o){ var a = []; if (o && typeof o === "object") for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) a.push(o[k]); return a; }
  function hay(m){
    if (m._h == null){
      m._ht = " " + norm([m.home, m.away].concat(vals(m.homeNames), vals(m.awayNames)).join(" ")) + " ";
      m._h = m._ht + norm(vals(m.competition).concat([m.competitionId || "", t[m.sport] || ""]).join(" ")) + " ";
    }
    return m._h;
  }
  // 3+ harf: adın herhangi bir yerinde ("bahçe" da bulur). 1-2 harf: yalnız
  // kelime başı — yoksa "as" yazınca yarım liste dolardı.
  function hit(h, tok){
    var a = ALIAS[tok];
    if (a && h.indexOf(" " + a) >= 0) return true;
    return tok.length >= 3 ? h.indexOf(tok) >= 0 : h.indexOf(" " + tok) >= 0;
  }
  function search(q){
    var toks = norm(q).split(" ").filter(Boolean), out = [];
    state.matches.forEach(function(m){
      if (statusOf(m) === "finished") return;
      var h = hay(m) + norm(((m.broadcasts && m.broadcasts[state.country]) || []).join(" ")) + " ";
      for (var i = 0; i < toks.length; i++) if (!hit(h, toks[i])) return;
      // Takım adında geçenler önce, lig/kanal eşleşmeleri sonra
      var takim = toks.every(function(tk){ return hit(m._ht, tk); });
      out.push({ m:m, s:(takim ? 0 : 1) });
    });
    out.sort(function(a, b){ return a.s - b.s || new Date(a.m.kickoffUtc) - new Date(b.m.kickoffUtc); });
    return out.map(function(o){ return o.m; });
  }
  function fill(s, q, n){
    return s.replace("{q}", function(){ return q; }).replace("{n}", function(){ return String(n); });
  }
  function renderSearch(box){
    var list = search(state.q), qs = esc(state.q.trim()), sug = suggestHtml(state.q);
    state.view = list;
    if (!list.length){
      box.innerHTML = sug + '<div class="state">' + IC.search + '<p>' + fill(qt.none, qs) + '</p>'
        + '<p class="qhint">' + qt.hint + '</p>'
        + '<button class="tab" type="button" id="qall">' + esc(qt.all) + '</button></div>';
      $("#qall").addEventListener("click", function(){ setQuery(""); });
      return;
    }
    box.innerHTML = sug + '<p class="qinfo">' + fill(qt.res, qs, list.length) + '</p>'
      + list.map(function(m, i){ return matchCard(m, i, "r"); }).join("");
    wireReminders();
  }

  var qTimer, gaTimer, gaSent = "";
  function setQuery(v){
    var inp = $("#search-q");
    if (inp && inp.value !== v) inp.value = v;
    state.q = norm(v) ? v : "";
    var cl = $("#qclear"); if (cl) cl.hidden = !v;
    // Adres çubuğu ?q=fene — paylaşılabilsin, geri/yenile aramayı korusun.
    try {
      var u = new URL(location.href);
      if (state.q) u.searchParams.set("q", state.q.trim()); else u.searchParams.delete("q");
      history.replaceState(history.state, "", u.pathname + u.search + u.hash);
    } catch (e) {}
    if (state.loaded) render();
    // Ne aranıyor? GA4 "search" olayı; yazarken her harfte değil, durunca bir kez.
    clearTimeout(gaTimer);
    var term = norm(state.q);
    if (term.length >= 2) gaTimer = setTimeout(function(){
      if (term === gaSent || typeof window.gtag !== "function") return;
      gaSent = term;
      try { window.gtag("event", "search", { search_term: term, results: state.view.length }); } catch (e) {}
    }, 1500);
  }
  function wireSearch(){
    var inp = $("#search-q"); if (!inp) return;
    var cl = $("#qclear");
    if (cl){
      cl.setAttribute("aria-label", qt.clear); cl.title = qt.clear;
      cl.addEventListener("click", function(){ setQuery(""); inp.focus(); });
    }
    inp.addEventListener("input", function(){
      clearTimeout(qTimer);
      qTimer = setTimeout(function(){ setQuery(inp.value); }, 120);
    });
    inp.addEventListener("keydown", function(e){
      if (e.key === "Escape") { clearTimeout(qTimer); setQuery(""); }
      // Telefonda "Ara"ya basınca klavye kapansın, sonuçlar görünsün.
      if (e.key === "Enter") { e.preventDefault(); clearTimeout(qTimer); setQuery(inp.value); inp.blur(); }
    });
    try { var q0 = new URL(location.href).searchParams.get("q"); if (q0) setQuery(q0); } catch (e) {}
  }

  // ── Favori takımlar (Ara 2026) ───────────────────────────
  // Uygulamadaki "Takımlar" sekmesinin site karşılığı. Üyelik yok: seçimler bu
  // tarayıcıda (localStorage "sot_favs") durur. Takım kimliği uygulamayla aynı
  // kuralla bulunur (dailyMatchService.takimKimligi): ad sadeleştirilir, sonra
  // uygulamanın takım listesindeki (assets/teams.json) kimliğe ya da takma ada
  // çevrilir. Eşleşmede dal da tutmalı: futbolda Fenerbahçe seçen, basketbol
  // maçını "Fenerbahçe" diye yazılmış görse bile listesine almasın.
  var TEAMS = [], TEAM = Object.create(null), TAKMA = Object.create(null), teamsP = null;
  var favs = (function(){
    try {
      var a = JSON.parse(localStorage.getItem("sot_favs") || "[]");
      return Array.isArray(a) ? a.filter(function(f){ return f && typeof f.k === "string" && f.k && typeof f.s === "string"; }) : [];
    } catch (e) { return []; }
  })();
  function saveFavs(){ try { localStorage.setItem("sot_favs", JSON.stringify(favs)); } catch (e) {} }
  // Uygulamadaki norm(): yalnız a-z0-9, en çok 22 harf
  function compact(s){ var n = norm(s), c = n.replace(/[^a-z0-9]/g, ""); return (c || n.replace(/ /g, "")).slice(0, 22); }
  function teamKey(ad){ var n = compact(ad); return TEAM[n] ? n : (TAKMA[n] || n); }
  function indexTeams(list){
    if (!Array.isArray(list)) return;
    TEAMS = list; TEAM = Object.create(null); TAKMA = Object.create(null);
    list.forEach(function(tm){ TEAM[tm.i] = tm; });
    list.forEach(function(tm){
      [].concat(tm.a || [], [tm.n], vals(tm.l)).forEach(function(a){
        var n = compact(a);
        if (n.length >= 3 && !(n in TAKMA)) TAKMA[n] = tm.i;
      });
    });
  }
  function loadTeams(){
    if (!teamsP) teamsP = fetch("/assets/teams.json").then(function(r){ return r.ok ? r.json() : []; })
      .then(indexTeams).catch(function(){});
    return teamsP;
  }
  function favIdx(k, s){ for (var i = 0; i < favs.length; i++) if (favs[i].k === k && favs[i].s === s) return i; return -1; }
  function isFavMatch(m){
    var s = m.sport || "football";
    return favIdx(teamKey(m.home), s) >= 0 || favIdx(teamKey(m.away), s) >= 0;
  }
  function favName(f){ var tm = TEAM[f.k]; return tm ? ((tm.l && tm.l[LANG]) || tm.n) : f.n; }
  function favAttrs(k, s, ad, on){
    return ' data-fav="1" data-k="' + esc(k) + '" data-s="' + esc(s) + '" data-n="' + esc(ad) + '" aria-pressed="' + on + '"'
      + ' aria-label="' + esc(ad + ": " + (on ? ft.del : ft.add)) + '" title="' + esc(on ? ft.del : ft.add) + '"';
  }
  function starBtn(k, s, ad){ return '<button type="button" class="fav"' + favAttrs(k, s, ad, favIdx(k, s) >= 0) + '>' + IC.star + '</button>'; }
  function sportTag(s){ return s !== "football" ? ' <small>' + esc(t[s] || s) + '</small>' : ''; }

  function toggleFav(k, s, n){
    var i = favIdx(k, s), ad;
    if (i >= 0) { ad = favName(favs[i]); favs.splice(i, 1); toast(fill(ft.removed, "", ad)); }
    else { favs.push({ k:k, s:s, n:n }); ad = favName(favs[favs.length - 1]); toast(fill(ft.added, "", ad)); }
    saveFavs();
    // Hangi takımlar seçiliyor? GA4'te fav_add / fav_remove
    try { if (typeof window.gtag === "function") window.gtag("event", i >= 0 ? "fav_remove" : "fav_add", { team: k, sport: s }); } catch (e) {}
  }
  function storeLinks(){
    var a = document.querySelectorAll(".cta a.store");
    if (a.length < 2) return "";
    return ' <a href="' + esc(a[0].href) + '" rel="nofollow">App Store</a> · <a href="' + esc(a[1].href) + '" rel="nofollow">Google Play</a>';
  }
  function favBar(oynuyor){
    var chips = favs.map(function(f){
      var ad = favName(f);
      return '<button type="button" class="chip on"' + favAttrs(f.k, f.s, ad, true) + '>' + esc(ad) + sportTag(f.s)
        + '<span class="x" aria-hidden="true">&times;</span></button>';
    }).join("");
    // Takımlar bugün oynamıyorsa: uygulama maç günü haber verir — sitenin asıl amacı
    var not = oynuyor ? "" : '<p class="fnote">' + esc(ft.noplay) + " " + esc(ft.app) + storeLinks() + '</p>';
    return '<div class="favbar"><h2 class="fbh">' + IC.star + '<span>' + esc(ft.mine) + '</span></h2>'
      + '<div class="chips">' + chips + '</div>' + not + '</div>';
  }
  // Aramada takım önerisi: bugün oynamayan takım da buradan eklenir ("fene" → Fenerbahçe)
  function teamSuggest(q){
    var toks = norm(q).split(" ").filter(Boolean);
    if (!TEAMS.length || !toks.length) return [];
    if (toks.join("").length < 3 && !toks.some(function(tk){ return ALIAS[tk]; })) return [];
    var out = [];
    TEAMS.forEach(function(tm){
      if (tm._h == null) tm._h = " " + norm([tm.n].concat(vals(tm.l), tm.a || []).join(" ")) + " ";
      for (var i = 0; i < toks.length; i++) if (!hit(tm._h, toks[i])) return;
      out.push({ tm:tm, s:(ALIAS[toks[0]] || tm._h.indexOf(" " + toks[0]) >= 0 ? 0 : 1) });
    });
    out.sort(function(a, b){ return a.s - b.s || a.tm.n.localeCompare(b.tm.n); });
    return out.slice(0, 6).map(function(o){ return o.tm; });
  }
  function suggestHtml(q){
    var list = teamSuggest(q);
    if (!list.length) return "";
    var chips = list.map(function(tm){
      var s = tm.s || "football", ad = (tm.l && tm.l[LANG]) || tm.n, on = favIdx(tm.i, s) >= 0;
      return '<button type="button" class="chip' + (on ? ' on' : '') + '"' + favAttrs(tm.i, s, ad, on) + '>' + IC.star + esc(ad) + sportTag(s) + '</button>';
    }).join("");
    return '<div class="favbar sug"><p class="fnote">' + esc(ft.sug) + '</p><div class="chips">' + chips + '</div></div>';
  }

  var toastT;
  function toast(msg){
    var el = document.getElementById("sot-toast");
    if (!el) {
      el = document.createElement("div"); el.id = "sot-toast"; el.className = "toast";
      el.setAttribute("role", "status"); document.body.appendChild(el);
    }
    el.textContent = msg; el.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(function(){ el.hidden = true; }, 2200);
  }
  function wireFavs(){
    var box = $("#matchlist"); if (!box) return;
    box.addEventListener("click", function(e){
      var b = e.target && e.target.closest ? e.target.closest("[data-fav]") : null;
      if (!b || !box.contains(b)) return;
      e.preventDefault(); e.stopPropagation();
      var k = b.getAttribute("data-k"), s = b.getAttribute("data-s");
      // Yeniden çizimde "Takımlarım" bölümü büyüyüp küçülür; tıklanan kart
      // ekranda aynı yerde kalsın, odak da aynı yıldıza dönsün.
      var card = b.closest(".card"), key = card && card.getAttribute("data-key");
      var top = card ? card.getBoundingClientRect().top : 0;
      toggleFav(k, s, b.getAttribute("data-n"));
      render();
      if (!key) return;
      var cards = box.querySelectorAll(".card");
      for (var i = 0; i < cards.length; i++) {
        if (cards[i].getAttribute("data-key") !== key) continue;
        // "instant": html'de scroll-behavior:smooth var; yumuşak kayma telafiyi geciktirip kartı oynatıyordu
        window.scrollBy({ top: cards[i].getBoundingClientRect().top - top, left: 0, behavior: "instant" });
        var st = cards[i].querySelectorAll("[data-fav]");
        for (var j = 0; j < st.length; j++)
          if (st[j].getAttribute("data-k") === k && st[j].getAttribute("data-s") === s) { st[j].focus({ preventScroll:true }); break; }
        break;
      }
    });
  }

  function render(){
    var box = $("#matchlist"); if (!box) return;
    var main = document.querySelector("main");
    if (main) main.classList.toggle("searching", !!state.q);
    if (state.q) return renderSearch(box);
    var list = state.matches.slice();

    // Ülke filtresi: maç yalnızca seçilen ülkede yayınlanıyorsa gösterilir.
    // Yayıncısı yoksa yalnız dünya çapında ilgi gören turnuvalar (tier "global")
    // kalır — aksi hâlde Türk ziyaretçi ABD'nin USL maçlarıyla dolu liste görüyordu.
    list = list.filter(function(m){
      var ch = (m.broadcasts && m.broadcasts[state.country]) || [];
      return ch.length > 0 || m.tier === "global";
    });

    // Biten maçlar listeden düşer; kimse dünkü sonucu aramıyor.
    list = list.filter(function(m){ return statusOf(m) !== "finished"; });

    // Gün filtresi: kaynak dosya BUGÜN + YARIN maçlarını birlikte taşır (uygulama
    // 48 saatlik pencere gösteriyor). Site ise "bugün" sitesi — yarının programını
    // göstermemeli. Tek istisna: gece yarısını aşan maçlar (Arjantin/Brezilya 00:30
    // gibi) takvimde yarına düşse de izleyici için BU GECEdir, onları tutuyoruz.
    (function(){
      var tz = tzFor(state.country) || state.tz || undefined;
      var now = new Date();
      var bugun = localDay(now, tz);
      list = list.filter(function(m){
        var d = new Date(m.kickoffUtc);
        var gun = localDay(d, tz);
        if (gun === bugun) return true;
        return gun > bugun && localHour(d, tz) < 6;   // bu gecenin geç maçları
      });
    })();

    if (state.filter !== "all") list = list.filter(function(m){ return m.sport === state.filter; });
    // Turnuva sayfaları (/es/laliga/ gibi) yalnız o turnuvanın maçlarını gösterir.
    if (state.comp) list = list.filter(function(m){ return m.competitionId === state.comp; });
    list.sort(function(a,b){ return new Date(a.kickoffUtc)-new Date(b.kickoffUtc); });
    var bos = window.__EMPTY__ || ('<div class="state">'+IC.clock+'<p>'+t.empty+'</p></div>');
    if (!favs.length){
      state.view = list;
      box.innerHTML = list.length ? list.map(function(m, i){ return matchCard(m, i, "r"); }).join("") : bos;
      wireReminders();
      return;
    }
    // Takımlarım: ülke ve gün süzgecine takılmaz (Türkiye'de yayını olmayan
    // takımını da görsün), yalnız spor sekmesine uyar. Maç ana listede de kalır.
    var oynayan = state.matches.filter(function(m){ return statusOf(m) !== "finished" && isFavMatch(m); });
    var fl = oynayan.filter(function(m){ return state.filter === "all" || m.sport === state.filter; })
      .sort(function(a,b){ return new Date(a.kickoffUtc)-new Date(b.kickoffUtc); });
    state.view = fl.concat(list);
    var html = favBar(oynayan.length > 0) + fl.map(function(m, i){ return matchCard(m, i, "f"); }).join("");
    if (list.length) {
      if (fl.length) html += '<h2 class="lh">' + esc(ft.all) + '</h2>';
      html += list.map(function(m, j){ return matchCard(m, fl.length + j, "r"); }).join("");
    } else if (!fl.length) html += bos;
    box.innerHTML = html;
    wireReminders();
  }

  function buildFilters(){
    var wrap = $("#filters"); if (!wrap) return;
    var tabs = [["all",t.all],["football",t.football],["basketball",t.basketball],["volleyball",t.volleyball],["motorsport",t.motorsport]];
    wrap.innerHTML = tabs.map(function(o){
      return '<button class="tab" data-f="'+o[0]+'" aria-pressed="'+(o[0]===state.filter)+'">'+esc(o[1])+"</button>";
    }).join("");
    wrap.querySelectorAll(".tab").forEach(function(b){
      b.addEventListener("click", function(){
        state.filter = b.getAttribute("data-f");
        wrap.querySelectorAll(".tab").forEach(function(x){ x.setAttribute("aria-pressed", x===b); });
        // Spor sekmesine basan aramadan çıkmak istiyor
        if (state.q) setQuery(""); else render();
      });
    });
  }

  function injectJsonLd(){
    // ?q= ile açılan sayfada view arama sonucudur, sayfanın maç listesi değil
    if (!state.view.length || state.q) return;
    try {
      // Yalnız sayfada gösterilen maçlar — turnuva sayfasına alakasız etkinlik basılmasın.
      var items = state.view.slice(0, 30).map(function(m){
        var n = names(m);
        var o = { "@type":"SportsEvent", "name": n.home + " " + t.vs + " " + n.away,
          "startDate": m.kickoffUtc, "eventStatus":"https://schema.org/EventScheduled",
          "sport": m.sport,
          "competitor":[{"@type":"SportsTeam","name":n.home},{"@type":"SportsTeam","name":n.away}] };
        var chans = m.broadcasts && m.broadcasts[state.country];
        if (chans && chans.length) o.publisher = chans.map(function(c){ return {"@type":"Organization","name":c}; });
        return o;
      });
      var s = document.createElement("script"); s.type="application/ld+json"; s.id="ld-events";
      s.textContent = JSON.stringify({ "@context":"https://schema.org", "@graph": items });
      document.head.appendChild(s);
    } catch(e){}
  }
  function showUpdated(payload){
    var el = $("#updated"); if (!el || !(payload.generated_at || payload.date)) return;
    try {
      var d = new Date(payload.generated_at || payload.date);
      el.textContent = t.updated + ": " + new Intl.DateTimeFormat(LANG,{dateStyle:"medium"}).format(d);
    } catch(e){}
  }

  function boot(){
    state.country = detectCountry();
    buildFormatters();   // ülke belli olduktan SONRA kur, yoksa cihaz saati kalır
    state.tz = tzFor(state.country) || Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    var tzEl = $("#tzchip"); if (tzEl) tzEl.innerHTML = IC.clock + '<span>' + (state.tz || t.tz) + '</span>';
    buildCountrySelect();
    buildFilters();
    var box = $("#matchlist");
    if (box) box.innerHTML = '<div class="state"><div class="spinner"></div><p>'+t.loading+'</p></div>';
    loadTeams();   // maç akışıyla paralel; ikisi de gelince çizilir
    fetchData().then(function(payload){
      return loadTeams().then(function(){ return payload; });
    }).then(function(payload){
      state.matches = Array.isArray(payload.matches) ? payload.matches : [];
      state.loaded = true;
      render(); showUpdated(payload); injectJsonLd();
    }).catch(function(){
      if (box) box.innerHTML = '<div class="state">'+IC.tv+'<p>'+t.err+'</p>'
        +'<button class="tab" id="retry" style="margin-top:12px">'+t.retry+'</button></div>';
      var r = $("#retry"); if (r) r.addEventListener("click", boot);
    });
  }

  function initTheme(){
    var btn = $("#themeBtn"); if (!btn) return;
    var saved = localStorage.getItem("sot_theme");
    if (saved) document.documentElement.setAttribute("data-theme", saved);
    btn.addEventListener("click", function(){
      var cur = document.documentElement.getAttribute("data-theme");
      var next = cur === "dark" ? "light" : (cur === "light" ? "dark" : (matchMedia("(prefers-color-scheme: dark)").matches ? "light" : "dark"));
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem("sot_theme", next);
    });
  }

  if (document.readyState !== "loading") { initTheme(); wireSearch(); wireFavs(); boot(); }
  else document.addEventListener("DOMContentLoaded", function(){ initTheme(); wireSearch(); wireFavs(); boot(); });
})();
