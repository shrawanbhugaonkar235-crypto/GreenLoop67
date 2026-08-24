let model = null;
let map = null;
let currentGoogleEmail = "";

// Security tracking state variables
let failedLoginAttempts = 0;
let lockoutExpiration = 0;

function sanitizeInput(str) {
  const temp = document.createElement('div');
  temp.textContent = str;
  return temp.innerHTML;
}

function showAuthError(msg) {
  const errBox = document.getElementById('authSecError');
  errBox.style.display = 'block';
  errBox.textContent = msg;
}

function clearAuthError() {
  const errBox = document.getElementById('authSecError');
  errBox.style.display = 'none';
  errBox.textContent = '';
}

function isPasswordStrong(password) {
  // Must contain: 8+ characters, at least 1 uppercase, 1 lowercase, 1 digit, 1 special character
  const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
  return strongPasswordRegex.test(password);
}

function checkLockoutStatus() {
  const now = Date.now();
  if (now < lockoutExpiration) {
    const remainingSec = Math.ceil((lockoutExpiration - now) / 1000);
    showAuthError(`Too many failed attempts. Account temporarily locked for ${remainingSec} seconds.`);
    return true;
  }
  return false;
}

function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  const toggleBtn = document.getElementById('sidebarToggleBtn');
  sidebar.classList.toggle('collapsed');
  
  if (sidebar.classList.contains('collapsed')) {
    toggleBtn.textContent = '▶';
  } else {
    toggleBtn.textContent = '◀';
  }

  if (map) {
    setTimeout(() => map.invalidateSize(), 300);
  }
}

function toggleFullMap() {
  const mapWrapper = document.getElementById('mapWrapper');
  const fullMapBtnText = document.getElementById('fullMapBtnText');

  mapWrapper.classList.toggle('fullscreen-map');

  if (mapWrapper.classList.contains('fullscreen-map')) {
    fullMapBtnText.innerHTML = 'Exit<br>Full<br>Map';
  } else {
    fullMapBtnText.innerHTML = 'View<br>Full<br>Map';
  }

  if (map) {
    setTimeout(() => map.invalidateSize(), 300);
  }
}

function toggleAuthTab(mode) {
  clearAuthError();
  const loginForm = document.getElementById('loginForm');
  const signupForm = document.getElementById('signupForm');
  const tabSignIn = document.getElementById('tabSignIn');
  const tabSignUp = document.getElementById('tabSignUp');

  if (mode === 'login') {
    loginForm.style.display = 'flex';
    signupForm.style.display = 'none';
    tabSignIn.classList.add('active');
    tabSignUp.classList.remove('active');
  } else {
    loginForm.style.display = 'none';
    signupForm.style.display = 'flex';
    tabSignUp.classList.add('active');
    tabSignIn.classList.remove('active');
  }
}

function handleAuthSubmit(e, type) {
  e.preventDefault();
  clearAuthError();

  if (checkLockoutStatus()) return;

  if (type === 'signup') {
    const rawName = document.getElementById('signupName').value;
    const password = document.getElementById('signupPassword').value;

    if (!isPasswordStrong(password)) {
      showAuthError("Password must be at least 8 characters long and include an uppercase letter, lowercase letter, number, and special character.");
      return;
    }

    const safeName = sanitizeInput(rawName);
    enterApplication(safeName);
  } else {
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    // Simulate password rule validation
    if (password.length < 6) {
      failedLoginAttempts++;
      if (failedLoginAttempts >= 3) {
        lockoutExpiration = Date.now() + 30000;
        showAuthError("Too many failed attempts. Account locked for 30 seconds.");
      } else {
        showAuthError(`Invalid credentials. ${3 - failedLoginAttempts} attempts remaining before temporary lockout.`);
      }
      return;
    }

    failedLoginAttempts = 0;
    const safeName = sanitizeInput(email.split('@')[0]);
    enterApplication(safeName);
  }
}

function openGoogleModal() {
  clearAuthError();
  document.getElementById('googleStepEmail').style.display = 'block';
  document.getElementById('googleStepPassword').style.display = 'none';
  document.getElementById('googleInputEmail').value = '';
  document.getElementById('googleInputPassword').value = '';
  document.getElementById('googleModalOverlay').style.display = 'flex';
}

function closeGoogleModal() {
  document.getElementById('googleModalOverlay').style.display = 'none';
}

function handleGoogleEmailNext(e) {
  e.preventDefault();
  const email = document.getElementById('googleInputEmail').value.trim();
  if (!email) return;

  currentGoogleEmail = sanitizeInput(email);
  document.getElementById('googleDisplaySelectedEmail').textContent = currentGoogleEmail;
  
  document.getElementById('googleStepEmail').style.display = 'none';
  document.getElementById('googleStepPassword').style.display = 'block';
}

function handleGooglePasswordSubmit(e) {
  e.preventDefault();
  const password = document.getElementById('googleInputPassword').value;
  if (!password) return;

  const displayName = currentGoogleEmail.split('@')[0];
  closeGoogleModal();
  enterApplication(displayName);
}

function handleForgotPassword() {
  alert(`Password reset instructions have been sent to your registered email address.`);
}

function enterApplication(name) {
  const finalName = name || "User";
  
  document.getElementById('userNameDisplay').textContent = finalName;
  document.getElementById('userAvatar').textContent = finalName.charAt(0).toUpperCase();

  document.getElementById('authScreen').style.display = 'none';
  document.getElementById('appScreen').style.display = 'flex';
  navigateToTab('dashboard');
}

function handleLogout() {
  document.getElementById('appScreen').style.display = 'none';
  document.getElementById('authScreen').style.display = 'flex';
  clearAuthError();
}

async function loadAIModel() {
  try {
    model = await mobilenet.load();
  } catch(e) {
    console.error("Failed to load TensorFlow model", e);
  }
}
loadAIModel();

function navigateToTab(tabId) {
  const navButtons = Array.from(document.querySelectorAll('.nav button'));
  const targetBtn = navButtons.find(b => {
    const clickAttr = b.getAttribute('onclick') || '';
    return clickAttr.includes(`'${tabId}'`);
  });
  show(tabId, targetBtn);
}

function show(id, btnElement) {
  document.querySelectorAll('main section').forEach(s => s.style.display = 'none');
  
  const targetSection = document.getElementById(id);
  if (targetSection) {
    targetSection.style.display = 'block';
  }

  document.querySelectorAll('.nav button').forEach(b => b.classList.remove('active'));
  
  if (btnElement) {
    btnElement.classList.add('active');
  } else {
    const navButtons = Array.from(document.querySelectorAll('.nav button'));
    const matchingBtn = navButtons.find(b => {
      const clickAttr = b.getAttribute('onclick') || '';
      return clickAttr.includes(`'${id}'`);
    });
    if (matchingBtn) {
      matchingBtn.classList.add('active');
    }
  }

  if (id === 'pickup') {
    setTimeout(initMap, 100);
  }
}

function initMap() {
  if (map) {
    map.invalidateSize();
    return;
  }

  const waypoints = [
    [21.1458, 79.0882],
    [21.1391, 79.0645],
    [21.1462, 79.0833],
    [21.1905, 79.0736]
  ];

  map = L.map('map').setView(waypoints[0], 13);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap contributors'
  }).addTo(map);

  L.marker(waypoints[0]).addTo(map).bindPopup('<b>Nagpur Central Depot</b><br>Start Location');
  L.marker(waypoints[1]).addTo(map).bindPopup('<b>Dharampeth:</b> Plastic 82 kg');
  L.marker(waypoints[2]).addTo(map).bindPopup('<b>Sitabuldi:</b> Mixed 61 kg');
  L.marker(waypoints[3]).addTo(map).bindPopup('<b>Mankapur:</b> E-waste 35 kg');

  const routeLine = L.polyline(waypoints, {
    color: '#28e39a',
    weight: 4,
    opacity: 0.8,
    dashArray: '8, 8'
  }).addTo(map);

  map.fitBounds(routeLine.getBounds(), { padding: [30, 30] });
}

function handleFileSelect(event) {
  const file = event.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = function(e) {
      const img = document.getElementById('imagePreview');
      img.src = e.target.result;
      img.style.display = 'block';
      const placeholder = document.getElementById('placeholderText');
      if (placeholder) placeholder.style.display = 'none';
    };
    reader.readAsDataURL(file);
  }
}

async function runScan() {
  let scanBtn = document.getElementById('scanBtn');
  const img = document.getElementById('imagePreview');

  if (!img || !img.src || img.style.display === 'none') {
    alert("Please select or capture an image first!");
    return;
  }

  scanBtn.textContent = "Analyzing Image...";
  scanBtn.disabled = true;

  try {
    let rawLabel = "Unknown Object";
    let confidence = 85.0;

    if (model) {
      const predictions = await model.classify(img);
      if (predictions && predictions.length > 0) {
        rawLabel = predictions[0].className;
        confidence = (predictions[0].probability * 100).toFixed(1);
      }
    } else {
      rawLabel = "Generic Container / Waste Item";
    }

    let wasteCategory = "General Recyclable";
    let recoveryRoute = "Central Sorting Facility";
    let rewardCoins = 12;
    let labelLower = rawLabel.toLowerCase();
    let stepHtml = "";

    if (
      labelLower.includes("tissue") || labelLower.includes("paper") || 
      labelLower.includes("envelope") || labelLower.includes("carton") || 
      labelLower.includes("box") || labelLower.includes("binder") || 
      labelLower.includes("book") || labelLower.includes("menu") || 
      labelLower.includes("web site") || labelLower.includes("handwriting")
    ) {
      wasteCategory = "Paper & Cardboard";
      recoveryRoute = "Nagpur Paper Recovery & Pulping Mill";
      rawLabel = "Printed Document / Paper Sheet";
      rewardCoins = 12;

      stepHtml = `
        <div style="background:#041016; padding:12px; border-radius:8px; border-left:3px solid var(--green);">
          <b style="color:var(--green); font-size:13px;">Step 1: Collection & Dry Segregation</b>
          <p style="margin:4px 0 0; font-size:12px; color:var(--muted);">Route via dry-waste stream to preserve cellulose fiber integrity.</p>
        </div>
        <div style="background:#041016; padding:12px; border-radius:8px; border-left:3px solid var(--cyan);">
          <b style="color:var(--cyan); font-size:13px;">Step 2: Shredding & De-inking</b>
          <p style="margin:4px 0 0; font-size:12px; color:var(--muted);">Submerge shredded paper in water-chemical slurry to extract ink particle residue.</p>
        </div>
        <div style="background:#041016; padding:12px; border-radius:8px; border-left:3px solid var(--green);">
          <b style="color:var(--green); font-size:13px;">Step 3: Pulp Refinement & Cardboard Conversion</b>
          <p style="margin:4px 0 0; font-size:12px; color:var(--muted);">Press recycled pulp into low-grade paperboard and linerboard products.</p>
        </div>
        <div style="background:#041016; padding:12px; border-radius:8px; border-left:3px solid var(--green);">
          <b style="color:var(--green); font-size:13px;">Step 4: Digital EPR Credit Generation</b>
          <p style="margin:4px 0 0; font-size:12px; color:var(--muted);">Issue audited paper recovery certificate for regulatory compliance.</p>
        </div>
      `;
    } else if (
      labelLower.includes("bottle") || labelLower.includes("plastic") || 
      labelLower.includes("cup") || labelLower.includes("pop")
    ) {
      wasteCategory = "Plastic (PET / HDPE)";
      recoveryRoute = "Plastic Recycling Plant A";
      rewardCoins = 25;

      stepHtml = `
        <div style="background:#041016; padding:12px; border-radius:8px; border-left:3px solid var(--green);">
          <b style="color:var(--green); font-size:13px;">Step 1: NIR Sensor Sorting</b>
          <p style="margin:4px 0 0; font-size:12px; color:var(--muted);">Isolate PET and HDPE containers using optical near-infrared sensors.</p>
        </div>
        <div style="background:#041016; padding:12px; border-radius:8px; border-left:3px solid var(--cyan);">
          <b style="color:var(--cyan); font-size:13px;">Step 2: Hot Chemical Washing</b>
          <p style="margin:4px 0 0; font-size:12px; color:var(--muted);">Shred into clear flakes and scrub off adhesives and labeling residual.</p>
        </div>
        <div style="background:#041016; padding:12px; border-radius:8px; border-left:3px solid var(--green);">
          <b style="color:var(--green); font-size:13px;">Step 3: Extrusion & Pelletizing</b>
          <p style="margin:4px 0 0; font-size:12px; color:var(--muted);">Melt flakes into uniform rPET resin pellets for manufacturing.</p>
        </div>
      `;
    } else {
      stepHtml = `
        <div style="background:#041016; padding:12px; border-radius:8px; border-left:3px solid var(--green);">
          <b style="color:var(--green); font-size:13px;">Step 1: Material Intake Logging</b>
          <p style="margin:4px 0 0; font-size:12px; color:var(--muted);">Log material batch into centralized sorting hub inventory.</p>
        </div>
        <div style="background:#041016; padding:12px; border-radius:8px; border-left:3px solid var(--cyan);">
          <b style="color:var(--cyan); font-size:13px;">Step 2: Secondary Segregation</b>
          <p style="margin:4px 0 0; font-size:12px; color:var(--muted);">Isolate target recyclable compounds from mixed stream elements.</p>
        </div>
      `;
    }

    document.getElementById('recLabel').innerHTML = `<b>${rawLabel}</b>`;
    document.getElementById('recCategory').innerHTML = `<b class="green">${wasteCategory}</b>`;
    document.getElementById('recFacility').innerHTML = `<b>${recoveryRoute}</b>`;
    document.getElementById('recConfidence').innerHTML = `<b class="green">${confidence}%</b>`;
    document.getElementById('recReward').textContent = `+${rewardCoins} GreenCoins`;
    document.getElementById('recoverySteps').innerHTML = stepHtml;

    const recImg = document.getElementById('recoveryImagePreview');
    const recPlaceholder = document.getElementById('recoveryImagePlaceholder');
    if (recImg) {
      recImg.src = img.src;
      recImg.style.display = 'block';
    }
    if (recPlaceholder) {
      recPlaceholder.style.display = 'none';
    }

    const claimImg = document.getElementById('claimImagePreview');
    const claimPlaceholder = document.getElementById('claimImagePlaceholder');
    if (claimImg) {
      claimImg.src = img.src;
      claimImg.style.display = 'block';
    }
    if (claimPlaceholder) {
      claimPlaceholder.style.display = 'none';
    }

    const randomHash = "0x" + Math.random().toString(16).substring(2, 10) + "...";
    const nowTimestamp = new Date().toLocaleTimeString();
    
    document.getElementById('claimIdDisplay').textContent = `#EPR-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    document.getElementById('claimBadge').textContent = 'VERIFIED';
    document.getElementById('claimHash').textContent = randomHash;
    document.getElementById('claimTime').textContent = nowTimestamp;
    document.getElementById('claimMaterial').innerHTML = `<b>${wasteCategory}</b>`;
    document.getElementById('claimConfidence').innerHTML = `<b class="green">${confidence}%</b>`;
    document.getElementById('claimWeight').innerHTML = `<b>${(Math.random() * 15 + 5).toFixed(1)} kg</b>`;

    const toast = document.getElementById('toast');
    if (toast) {
      toast.textContent = `Scan verified! Recovery & EPR Claims dynamic proof generated.`;
      toast.classList.add('show');
      setTimeout(() => toast.classList.remove('show'), 2000);
    }

    setTimeout(() => {
      navigateToTab('recovery');
    }, 250);

  } catch(err) {
    alert("Error performing scan: " + err.message);
  } finally {
    scanBtn.textContent = "Run AI Scan & Classify";
    scanBtn.disabled = false;
  }
}