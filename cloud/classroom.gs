/**
 * Deploy this Apps Script project separately from the game's leaderboard.
 * Set the CLASSROOM_TEACHER_KEY script property before deploying.
 * All Drive files are created by the owner and retain default private sharing.
 *
 * 設定教師密碼：找不到「專案設定→指令碼屬性」時，把下面的密碼改掉，
 * 在編輯器上方選 classroomSetKey 按「執行」（第一次要授權），跑一次就設好了。
 */
function classroomSetKey() {
  PropertiesService.getScriptProperties()
    .setProperty('CLASSROOM_TEACHER_KEY', '換成你的密碼-至少16字元');
  Logger.log('CLASSROOM_TEACHER_KEY 已設定。');
}
function doPost(event) {
  var lock;
  try {
    var raw = event && event.postData && event.postData.contents;
    if (!raw || raw.length > 7000000) return classroomJson_({ok:false,error:'資料太大，請縮小題圖或筆跡後重試。'});
    var req = JSON.parse(raw), action = String(req.action || ''), data = req.data || {};
    var props = PropertiesService.getScriptProperties();
    var teacher = action.indexOf('teacher.') === 0;
    var secret = props.getProperty('CLASSROOM_TEACHER_KEY') || '';
    if (secret.length < 16) return classroomJson_({ok:false,error:'尚未設定班級教師密碼。'});
    if (teacher && !classroomEqual_(secret,req.token)) return classroomJson_({ok:false,error:'班級教師密碼不正確。'});
    lock = LockService.getScriptLock();
    if (!lock.tryLock(12000)) return classroomJson_({ok:false,error:'雲端忙碌，請稍後重試。'});
    var id = props.getProperty('CLASSROOM_FOLDER_ID');
    if (!id && action === 'teacher.verify') {
      id = DriveApp.createFolder('動物派對・班級雲端').getId();
      props.setProperty('CLASSROOM_FOLDER_ID',id);
    }
    if (!id) return classroomJson_({ok:false,error:'請老師先登入班級雲端。'});
    var folder = DriveApp.getFolderById(id);
    var db = classroomRead_(folder,'class-index.json') || { invites:{}, pupils:{}, submissions:{} };
    return classroomJson_(classroomAction_(action,data,req.token,folder,db));
  } catch (error) {
    return classroomJson_({ok:false,error:error.classroom || '班級雲端資料處理失敗，請稍後重試。'});
  } finally {
    if (lock && lock.hasLock()) lock.releaseLock();
  }
}

function classroomJson_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}
function classroomEqual_(secret,value) {
  var token = String(value || '');
  if (token.length !== secret.length) return false;
  var diff = 0;
  for (var n = 0; n < secret.length; n++) diff |= secret.charCodeAt(n) ^ token.charCodeAt(n);
  return diff === 0;
}
function classroomHash_(s) {
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,s,Utilities.Charset.UTF_8)).replace(/=+$/,'');
}
function classroomRead_(folder,name) {
  var files = folder.getFilesByName(name);
  return files.hasNext() ? JSON.parse(files.next().getBlob().getDataAsString('UTF-8')) : null;
}
function classroomWrite_(folder,name,value) {
  var files = folder.getFilesByName(name), text = JSON.stringify(value);
  if (files.hasNext()) files.next().setContent(text);
  else folder.createFile(name,text,MimeType.PLAIN_TEXT);
}
function classroomFail_(message) { throw { classroom:message }; }
function classroomText_(s,n) { return typeof s === 'string' ? s.slice(0,n) : ''; }
function classroomImage_(s) {
  if (typeof s !== 'string' || s.length > 2200000) return '';
  if (/^data:image\/(webp|png|jpeg|gif);base64,[A-Za-z0-9+/=]+$/.test(s)) return s;
  return /^(?:assets|data)\/(?:[\w-]+\/)*[\w.-]+\.(webp|png|jpe?g|gif)$/.test(s) && !s.includes('..') ? s : '';
}
function classroomExam_(paper) {
  if (!paper || !Array.isArray(paper.items) || paper.items.length < 1 || paper.items.length > 150) classroomFail_('檢測卷題數無法辨識。');
  var exam = { id:classroomText_(paper.id,100), title:classroomText_(paper.title,150), unit:classroomText_(paper.unit,40), vid:classroomText_(paper.vid,80), items:[] };
  exam.original = Array.isArray(paper.original) ? paper.original.slice(0,4).filter(s =>
    typeof s === 'string' && /^data\/(?:[\w-]+\/)*[\w.-]+\.pdf$/.test(s) && !s.includes('..')) : [];
  if (!exam.id || !exam.title) classroomFail_('檢測卷缺少名稱或代號。');
  exam.items = paper.items.map(function(q) {
    var points = Number(q.points);
    if (!Number.isFinite(points) || points < 0 || points > 150) classroomFail_('試卷配分無法辨識。');
    var type = ['choice','multi','num','text','manual','money'].indexOf(q.type) < 0 ? 'manual' : q.type;
    var it = { no:classroomText_(q.no,40), text:classroomText_(q.text,8000), answer:classroomText_(q.answer,1200),
      points:points, type:type, hand:q.hand === true, img:classroomImage_(q.img), imgAlt:classroomText_(q.imgAlt,150),
      tip:classroomText_(q.tip,600), responseLabel:classroomText_(q.responseLabel,400), paper:!!q.paper,
      options:(Array.isArray(q.options) ? q.options : []).slice(0,100).map(function(o) { return {k:classroomText_(o.k,300),t:classroomText_(o.t,1200)}; }) };
    if (q.draw) {
      it.draw = classroomImage_(q.draw) || q.draw === true;
      it.drawMode = ['pen','color','circle','link'].includes(q.drawMode) ? q.drawMode : 'pen';
      it.drawLabel = classroomText_(q.drawLabel,200);
      it.circlePen = q.circlePen === true;
      if (Array.isArray(q.fillZones)) it.fillZones = q.fillZones.slice(0,40).filter(function(z) {
        return Array.isArray(z) && z.length === 4 && z.every(function(v) { return Number.isFinite(v) && v >= 0 && v <= 1; });
      });
    }
    if (type === 'money') {
      var m = q.money || {};
      var numbers = function(v) { return Array.isArray(v) ? v.slice(0,100).map(Number).filter(n => Number.isSafeInteger(n) && n > 0) : []; };
      it.money = {mode:m.mode === 'place' ? 'place' : 'circle',target:Number(m.target) || 0,pieces:numbers(m.pieces),denoms:numbers(m.denoms)};
    }
    if (q.math) it.math = q.math === 'fraction' ? 'fraction' : true;
    return it;
  });
  return exam;
}
function classroomRound_(data,exam) {
  if (!Array.isArray(data.answers) || data.answers.length !== exam.items.length) classroomFail_('答案與原考卷題數不符。');
  var answers = data.answers.map(function(a) {
    if (a == null) return null;
    if (typeof a === 'string') return classroomText_(a,8000);
    if (Array.isArray(a)) return a.slice(0,100).map(v => classroomText_(v,300));
    var snap = typeof a.snap === 'string' && a.snap.startsWith('data:') ? classroomImage_(a.snap) : '';
    var coord = (n,max) => Number.isFinite(n) && n >= 0 && n <= max;
    var pen = (Array.isArray(a.pen) ? a.pen : []).slice(0,160).map(function(stroke) {
      if (Array.isArray(stroke) && typeof stroke[0] === 'number') return stroke.slice(0,1600).filter(v => coord(v,1000));
      var pair = p => Array.isArray(p) && p.length === 2 && p.every(v => coord(v,1));
      if (Array.isArray(stroke)) return stroke.slice(0,700).filter(pair);
      return {kind:['pen','circle','link','color'].includes(stroke?.kind) ? stroke.kind : 'pen',
        points:Array.isArray(stroke?.points) ? stroke.points.slice(0,700).filter(pair) : []};
    }).filter(s => Array.isArray(s) ? s.length : s.points.length);
    var sel = Array.isArray(a.sel) ? a.sel.slice(0,100).filter(n => Number.isSafeInteger(n) && n >= 0 && n < 100) : [];
    var cnt = {};
    Object.entries(a.cnt || {}).slice(0,25).forEach(([d,count]) => { if (/^\d{1,5}$/.test(d) && Number.isInteger(count) && count > 0 && count <= 500) cnt[d] = count; });
    return { pen:pen, snap:snap, sel:sel,cnt:cnt };
  });
  var work = exam.items.map(function(item,n) {
    var source = data.work?.[n];
    if (!source || !source.boards) return null;
    var boards = {};
    ['add','sub','mul','div'].forEach(function(op) {
      var b = source.boards[op];
      if (!b || !Array.isArray(b.cells)) return;
      boards[op] = { divisor:classroomText_(b.divisor,14).replace(/[^\d.]/g,''),
        cells:b.cells.slice(0,15).map(r => Array.isArray(r) ? r.slice(0,14).map(v => classroomText_(v,1).replace(/[^0-9.−-]/g,'')) : []) };
    });
    return {op:['add','sub','mul','div'].includes(source.op) ? source.op : 'add',boards:boards};
  });
  var reported = exam.items.map(function(q,i) {
    var point = data.points?.[i];
    return Number.isFinite(point) && point >= 0 && point <= q.points ? point : null;
  });
  return {request:data.id, answers:answers, work:work, reported:reported, time:Date.now()};
}
function classroomAction_(action,d,token,folder,db) {
  var save = () => classroomWrite_(folder,'class-index.json',db);
  var now = Date.now();
  if (action === 'teacher.verify') return {ok:true};
  if (action === 'teacher.invite') {
    Object.keys(db.invites).forEach(function(k) { if (db.invites[k].expires < now) delete db.invites[k]; });
    var code = Utilities.getUuid().replace(/-/g,'').slice(0,12).toUpperCase();
    db.invites[classroomHash_(code)] = { expires:now + 7 * 86400000 };
    save(); return {ok:true,code:code};
  }
  if (action === 'join') {
    var invite = db.invites[classroomHash_(String(d.code || '').trim().toUpperCase())];
    if (!invite || invite.expires <= now || !/^[0-9a-f-]{72}$/i.test(d.student || '')) classroomFail_('邀請碼無效或已過期。');
    var key = classroomHash_(d.student);
    if (invite.pupil === key) return {ok:true};
    if (invite.pupil) classroomFail_('這組邀請碼已使用。');
    if (Object.keys(db.pupils).length >= 80) classroomFail_('班級人數已達上限。');
    var name = classroomText_(d.name,80).trim();
    if (!name) classroomFail_('請先在遊戲建立學生名稱。');
    db.pupils[key] = {name:name,cls:classroomText_(d.cls,40),events:[]};
    invite.pupil = key;
    save(); return {ok:true};
  }
  var teacher = action.startsWith('teacher.'), pupilKey = teacher ? '' : classroomHash_(String(token || ''));
  var pupil = db.pupils[pupilKey];
  if (!teacher && !pupil) classroomFail_('請先加入班級。');
  if (action === 'activity') {
    if (!Array.isArray(d.events)) classroomFail_('練習紀錄格式錯誤。');
    var seen = new Set(pupil.events.map(e => e.id));
    for (var event of d.events.slice(-20)) {
      if (!/^[a-f0-9-]{36}$/i.test(event.id || '') || seen.has(event.id) || !['working','correct','incorrect'].includes(event.status)) continue;
      seen.add(event.id);
      pupil.events.push({ id:event.id,time:Math.min(now,Number(event.time) || now),
        unit:classroomText_(event.unit,120),question:classroomText_(event.question,400),response:classroomText_(event.response,400),
        position:Math.max(0,Math.min(200,Number(event.position) || 0)),
        total:Math.max(0,Math.min(200,Number(event.total) || 0)),status:event.status });
    }
    pupil.events = pupil.events.sort((a,b) => a.time - b.time).slice(-20);
    save(); return {ok:true};
  }
  if (action === 'teacher.activity') return {ok:true,pupils:Object.values(db.pupils).sort((a,b)=>
    (b.events[b.events.length - 1]?.time || 0)-(a.events[a.events.length - 1]?.time || 0))};
  if (action === 'teacher.pupils') {
    var subCount = {};
    Object.values(db.submissions).forEach(function(s) { if (s.owner) subCount[s.owner] = (subCount[s.owner] || 0) + 1; });
    return {ok:true,pupils:Object.keys(db.pupils).map(function(key) {
      var p = db.pupils[key];
      return {key:key,name:p.name,cls:p.cls,events:(p.events || []).length,submissions:subCount[key] || 0};
    }).sort((a,b) => String(a.cls || '').localeCompare(String(b.cls || ''),'zh-Hant') || String(a.name).localeCompare(String(b.name),'zh-Hant'))};
  }
  if (action === 'teacher.pupil.delete') {
    var keys = (Array.isArray(d.keys) ? d.keys : []).filter(k => typeof k === 'string' && /^[A-Za-z0-9_-]{43}$/.test(k));
    if (!keys.length) classroomFail_('請選擇要刪除的學生。');
    var removed = [];
    keys.forEach(function(key) {
      if (!db.pupils[key]) return;
      removed.push(db.pupils[key].name);
      delete db.pupils[key];
      Object.keys(db.invites).forEach(function(h) { if (db.invites[h].pupil === key) delete db.invites[h].pupil; });
      Object.keys(db.submissions).forEach(function(sid) {
        if (db.submissions[sid].owner !== key) return;
        delete db.submissions[sid];
        var fs = folder.getFilesByName('work-' + sid + '.json');
        while (fs.hasNext()) fs.next().setTrashed(true);
      });
    });
    save(); return {ok:true,removed:removed};
  }
  if (action === 'teacher.pupil.rename') {
    var key = String(d.key || '');
    if (!/^[A-Za-z0-9_-]{43}$/.test(key) || !db.pupils[key]) classroomFail_('找不到這位學生。');
    var nm = classroomText_(d.name,80).trim();
    if (!nm) classroomFail_('請填學生名稱。');
    db.pupils[key].name = nm;
    Object.keys(db.submissions).forEach(function(sid) {
      if (db.submissions[sid].owner !== key) return;
      db.submissions[sid].name = nm;
      var doc = classroomRead_(folder,'work-' + sid + '.json');
      if (doc) { doc.name = nm; classroomWrite_(folder,'work-' + sid + '.json',doc); }
    });
    save(); return {ok:true};
  }
  var summarize = function(entry) {
    var latest = entry.rounds?.[entry.rounds.length - 1]?.reported;
    return {id:entry.id,title:entry.title,name:entry.name,cls:entry.cls,status:entry.status,score:entry.score,time:entry.time,
      previewScore:latest?.some(n => n != null) ? Math.round(100 * latest.reduce((acc,n) => acc + (n || 0),0)) / 100 : entry.previewScore ?? null,
      total:entry.exam?.items.reduce((acc,it) => acc + it.points,0) ?? entry.total };
  };
  if (action === 'teacher.list' || action === 'student.list') return {ok:true,submissions:Object.values(db.submissions)
    .filter(s => teacher || s.owner === pupilKey).sort((a,b) => b.time - a.time).slice(0,200).map(summarize)};
  if (action === 'submission') {
    if (!/^R[0-9a-z]{8,30}$/.test(d.id || '')) classroomFail_('作答識別碼無法辨識。');
    var correction = d.fix && typeof d.fix.id === 'string';
    var recordId = correction ? d.fix.id : classroomHash_(pupilKey + ':' + d.id);
    if (!/^[A-Za-z0-9_-]{43}$/.test(recordId)) classroomFail_('作答識別碼無法辨識。');
    var meta = db.submissions[recordId];
    var record = classroomRead_(folder,'work-' + recordId + '.json');
    if ((meta && meta.owner !== pupilKey) || (record && record.owner !== pupilKey)) classroomFail_('找不到你的作答。');
    if (record && record.rounds.some(r => r.request === d.id)) {
      db.submissions[recordId] = {...summarize(record),owner:pupilKey};
      save(); return {ok:true,id:recordId};
    }
    if (correction && (!record || record.status !== 'returned' || record.rounds.length !== d.fix.revision)) {
      return {ok:false,conflict:true,error:'老師已更新這份考卷，請重新開啟最新的訂正。'};
    }
    if (record && record.rounds.length >= 18) classroomFail_('這份考卷已達訂正次數上限。');
    if (!record) {
      var exam = classroomExam_(d.exam);
      record = {id:recordId,owner:pupilKey,name:pupil.name,cls:classroomText_(d.cls,40) || pupil.cls,
        exam:exam,title:exam.title,score:null, rounds:[],reviews:[]};
    }
    var round = classroomRound_(d,record.exam);
    if (correction) {
      var prior = record.rounds[record.rounds.length - 1], marked = record.reviews[record.reviews.length - 1];
      record.exam.items.forEach((q,i) => {
        if (marked.pts[i] === q.points) {
          round.answers[i] = prior.answers[i];
          round.work[i] = prior.work[i];
          round.reported[i] = marked.pts[i];
        }
      });
    }
    record.rounds.push(round);
    record.status = correction ? 'resubmitted' : 'submitted'; record.time = now;
    if (correction) record.score = null;
    classroomWrite_(folder,'work-' + recordId + '.json',record);
    db.submissions[recordId] = {...summarize(record),owner:pupilKey};
    save(); return {ok:true,id:recordId};
  }
  if (!/^[A-Za-z0-9_-]{43}$/.test(d.id || '')) classroomFail_('找不到這份考卷。');
  var header = db.submissions[d.id];
  if (!header || (!teacher && header.owner !== pupilKey)) classroomFail_('找不到這份考卷。');
  var doc = classroomRead_(folder,'work-' + d.id + '.json');
  if (!doc) classroomFail_('考卷暫時無法讀取。');
  if (action === 'teacher.record' || action === 'student.record') {
    delete doc.owner;
    if (!teacher && doc.status !== 'done') doc.exam.items = doc.exam.items.map(q => ({...q,answer:''}));
    return {ok:true,record:doc};
  }
  if (action === 'teacher.review') {
    if (doc.rounds.length !== d.revision || !['submitted','resubmitted','returned','done'].includes(doc.status)) classroomFail_('學生已更新作答，請重新開啟。');
    if (!['done','returned'].includes(d.disposition) || !Array.isArray(d.review?.pts) || d.review.pts.length !== doc.exam.items.length) classroomFail_('請逐題確認分數。');
    var pts = doc.exam.items.map(function(it,i) {
      var value = d.review.pts[i];
      if (!Number.isFinite(value) || value < 0 || value > it.points) classroomFail_('請逐題確認分數。');
      return value;
    });
    if (d.disposition === 'returned' && !pts.some((p,i) => p < doc.exam.items[i].points)) classroomFail_('請至少指定一題需要訂正。');
    doc.score = Math.round(100 * pts.reduce((a,v) => a + v,0)) / 100;
    var review = {pts:pts,comments:pts.map((p,i) => classroomText_(d.review.comments?.[i],1500)),tcomment:classroomText_(d.review.tcomment,2000),score:doc.score, revision:d.revision};
    if (doc.reviews[doc.reviews.length - 1]?.revision === d.revision) doc.reviews[doc.reviews.length - 1] = review;
    else doc.reviews.push(review);
    doc.status = d.disposition; doc.time = now;
    classroomWrite_(folder,'work-' + d.id + '.json',doc);
    db.submissions[d.id] = {...summarize(doc),owner:doc.owner};
    save(); return {ok:true};
  }
  classroomFail_('班級服務還不支援這個操作。');
}
