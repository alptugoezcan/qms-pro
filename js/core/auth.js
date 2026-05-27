// QMS Pro — Login helpers, local auth lockout and hashing utilities.

async function loginApp(withDemo) {
  clearLoginError();
  const emailEl = document.getElementById('login-email');
  const passEl = document.getElementById('login-password');
  const email = normalizeEmail(emailEl?.value || '');
  const password = String(passEl?.value || '');

  const failState = getAuthFailState();
  if(failState.lockedUntil && Date.now() < failState.lockedUntil) {
    const sec = Math.ceil((failState.lockedUntil - Date.now()) / 1000);
    setLoginError(`Çok fazla hatalı deneme yapıldı. ${sec} saniye sonra tekrar deneyin.`);
    return;
  }

  if(!email || !password) {
    setLoginError('E-posta ve şifre zorunludur.');
    return;
  }

  setLoginLoading(true);
  try {
    const user = findUserByEmail(email);
    const inputHash = await sha256(password);
    if(!user || inputHash !== user.passwordHash) {
      registerLoginFail();
      setLoginError('E-posta veya şifre hatalı. Hesabınızı kontrol edin ya da yeni hesap oluşturun.');
      return;
    }

    clearAuthFailState();
    const session = createSessionForUser(user);
    session.passwordChangeRequired = Boolean(user.mustChangePassword);
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    loadState(session.email);
    if(withDemo) loadDemoData(false);
    showApp(session, true);
    if(user.mustChangePassword) {
      openForcedPasswordChangeModal();
      showToast('İlk giriş güvenliği için şifrenizi değiştirmeniz gerekiyor.');
    } else {
      showToast(withDemo ? 'Giriş başarılı. Demo veriler bu hesaba yüklendi.' : 'Giriş başarılı. Kişisel paneliniz açıldı.');
    }
  } finally {
    setLoginLoading(false);
  }
}


function logoutApp() {
  localStorage.removeItem(SESSION_KEY);
  resetState(false);
  if(typeof loadAISettings === 'function') loadAISettings();
  refreshAppUI();
  showLogin();
}

function getAuthFailState() {
  try { return JSON.parse(localStorage.getItem(AUTH_FAIL_KEY) || '{"count":0,"lockedUntil":0}'); }
  catch(e) { return { count: 0, lockedUntil: 0 }; }
}

function clearAuthFailState() {
  localStorage.removeItem(AUTH_FAIL_KEY);
}

function registerLoginFail() {
  const state = getAuthFailState();
  state.count = (Number(state.count) || 0) + 1;
  if(state.count >= MAX_LOGIN_ATTEMPTS) {
    state.lockedUntil = Date.now() + LOGIN_LOCK_MS;
    state.count = 0;
  }
  localStorage.setItem(AUTH_FAIL_KEY, JSON.stringify(state));
}

function setLoginError(message) {
  const el = document.getElementById('login-error');
  if(el) {
    el.textContent = message;
    el.style.display = 'block';
  } else {
    alert(message);
  }
}

function clearLoginError() {
  const el = document.getElementById('login-error');
  if(el) {
    el.textContent = '';
    el.style.display = 'none';
  }
}

function setLoginLoading(isLoading) {
  ['login-btn','login-demo-btn','register-btn'].forEach(id => {
    const btn = document.getElementById(id);
    if(btn) btn.disabled = isLoading;
  });
}

function userRequiresPasswordChange(email = currentUserEmail()) {
  try {
    const user = findUserByEmail(email);
    return Boolean(user && !user.systemUser && user.mustChangePassword);
  } catch(e) { return false; }
}

function openForcedPasswordChangeModal() {
  const session = getSession();
  if(!session || !userRequiresPasswordChange(session.email)) return;
  const modal = document.getElementById('forced-password-modal');
  const userLabel = document.getElementById('forced-password-user');
  if(userLabel) userLabel.textContent = session.email || '';
  ['forced-current-password','forced-new-password','forced-new-password2'].forEach(id => {
    const el = document.getElementById(id);
    if(el) el.value = '';
  });
  const err = document.getElementById('forced-password-error');
  if(err) { err.textContent = ''; err.style.display = 'none'; }
  if(modal) modal.classList.add('open');
}

function setForcedPasswordError(message) {
  const el = document.getElementById('forced-password-error');
  if(el) {
    el.textContent = message;
    el.style.display = 'block';
  } else {
    alert(message);
  }
}

async function completeForcedPasswordChange() {
  const session = getSession();
  if(!session) { logoutApp(); return; }
  const currentPassword = String(document.getElementById('forced-current-password')?.value || '');
  const newPassword = String(document.getElementById('forced-new-password')?.value || '');
  const newPassword2 = String(document.getElementById('forced-new-password2')?.value || '');
  const cleanEmail = normalizeEmail(session.email);
  if(!currentPassword || !newPassword || !newPassword2) { setForcedPasswordError('Mevcut geçici şifre, yeni şifre ve tekrar alanı zorunludur.'); return; }
  if(newPassword.length < 8) { setForcedPasswordError('Yeni şifre en az 8 karakter olmalıdır.'); return; }
  if(newPassword !== newPassword2) { setForcedPasswordError('Yeni şifre tekrarı aynı değil.'); return; }
  if(newPassword === currentPassword) { setForcedPasswordError('Yeni şifre geçici şifre ile aynı olamaz.'); return; }

  const users = getRegisteredUsers();
  const idx = users.findIndex(u => normalizeEmail(u.email) === cleanEmail);
  if(idx < 0) { setForcedPasswordError('Kayıtlı kullanıcı bulunamadı.'); return; }
  const currentHash = await sha256(currentPassword);
  if(currentHash !== users[idx].passwordHash) { setForcedPasswordError('Mevcut geçici şifre hatalı.'); return; }
  users[idx].passwordHash = await sha256(newPassword);
  users[idx].mustChangePassword = false;
  users[idx].passwordChangedAt = new Date().toISOString();
  users[idx].updatedAt = new Date().toISOString();
  users[idx].updatedBy = cleanEmail;
  saveRegisteredUsers(users);

  session.passwordChangeRequired = false;
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  const modal = document.getElementById('forced-password-modal');
  if(modal) modal.classList.remove('open');
  showToast('Şifreniz değiştirildi. Güvenli giriş tamamlandı.');
  openRoleLandingPanel(session);
}

function makeSessionToken() {
  if(window.crypto?.randomUUID) return window.crypto.randomUUID();
  return 'sess-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
}

async function sha256(text) {
  if(window.crypto?.subtle) {
    const data = new TextEncoder().encode(text);
    const digest = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  return sha256Fallback(text);
}

function sha256Fallback(ascii) {
  function rightRotate(value, amount) { return (value >>> amount) | (value << (32 - amount)); }
  const mathPow = Math.pow, maxWord = mathPow(2, 32);
  let result = '', words = [], asciiBitLength = ascii.length * 8;
  const hashBase = sha256Fallback.h = sha256Fallback.h || [];
  const k = sha256Fallback.k = sha256Fallback.k || [];
  let primeCounter = k.length, candidate = 2;
  function isPrime(n) {
    for(let i = 2, sqrt = Math.sqrt(n); i <= sqrt; i++) if(n % i === 0) return false;
    return true;
  }
  while(primeCounter < 64) {
    if(isPrime(candidate)) {
      if(primeCounter < 8) hashBase[primeCounter] = (mathPow(candidate, .5) * maxWord) | 0;
      k[primeCounter] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
      primeCounter++;
    }
    candidate++;
  }
  const hash = hashBase.slice(0);
  ascii += '\x80';
  while(ascii.length % 64 - 56) ascii += '\x00';
  for(let i = 0; i < ascii.length; i++) {
    const j = ascii.charCodeAt(i);
    words[i >> 2] |= j << ((3 - i) % 4) * 8;
  }
  words[words.length] = ((asciiBitLength / maxWord) | 0);
  words[words.length] = (asciiBitLength);
  for(let j = 0; j < words.length;) {
    const w = words.slice(j, j += 16);
    const oldHash = hash.slice(0);
    for(let i = 0; i < 64; i++) {
      const w15 = w[i - 15], w2 = w[i - 2];
      const a = hash[0], e = hash[4];
      const temp1 = hash[7]
        + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25))
        + ((e & hash[5]) ^ ((~e) & hash[6]))
        + k[i]
        + (w[i] = (i < 16) ? w[i] : (w[i - 16]
          + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3))
          + w[i - 7]
          + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) | 0);
      const temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22))
        + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash[7] = hash[6]; hash[6] = hash[5]; hash[5] = hash[4];
      hash[4] = (hash[3] + temp1) | 0;
      hash[3] = hash[2]; hash[2] = hash[1]; hash[1] = hash[0];
      hash[0] = (temp1 + temp2) | 0;
    }
    for(let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
  }
  for(let i = 0; i < 8; i++) {
    for(let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += ((b < 16) ? 0 : '') + b.toString(16);
    }
  }
  return result;
}
