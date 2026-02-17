let currentPage = 0;
let totalPages = 0;
let allNews = [];
let isAdminMode = false;
let currentAdminTab = 'pages';
let editingModInfo = null; // Stores {pIdx, rIdx, mIdx} when editing
let selectedModData = null; // Stores {pIdx, rIdx, mIdx, width} when moving
let currentLang = localStorage.getItem('newspaper_lang') || 'en';


const translations = {
    en: {
        pages: "Pages",
        add_news: "Add News",
        create_news: "CREATE NEW NEWS",
        select_page: "Select Page:",
        news_size: "News Size (Width):",
        news_title: "News Title:",
        image_url: "Image URL:",
        news_content: "News Content:",
        save_changes: "Save Changes",
        update_news: "UPDATE NEWS",
        add_news_btn: "ADD NEWS",
        close: "Close",
        title_placeholder: "Enter news title here...",
        content_placeholder: "Enter news details here...",
        delete_confirm: "Are you sure you want to delete this news?",
        page_prefix: "Page",
        general: "General",
        admin_preview: "Admin Preview",
        empty_slot: "EMPTY SLOT",
        news_added_success: "News added successfully!",
        news_updated_success: "News updated successfully!"
    },

};


function setLanguage(lang) {
    currentLang = lang;
    localStorage.setItem('newspaper_lang', lang);

    // Update Dropdown
    const langSelect = document.getElementById('lang-select');
    if (langSelect) langSelect.value = lang;

    // Update Elements with data-i18n
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (translations[lang][key]) el.innerText = translations[lang][key];
    });

    // Update Placeholders
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
        const key = el.getAttribute('data-i18n-placeholder');
        if (translations[lang][key]) el.placeholder = translations[lang][key];
    });

    // Re-render UI components that rely on text
    if (isAdminMode) {
        document.querySelectorAll('.tab-btn').forEach(btn => {
            const key = btn.getAttribute('data-i18n');
            if (key) btn.innerText = translations[lang][key];
        });
        openTab(currentAdminTab); // Refresh current tab text
        renderAdminPreview(); // Refresh preview text
    }
}

const slider = document.getElementById('newspaper-slider');
const wrapper = document.getElementById('newspaper-wrapper');
const adminPanel = document.getElementById('admin-panel');

const flipSound = new Audio('https://www.soundjay.com/misc/sounds/paper-flip-1.mp3');
flipSound.volume = 0.4;

function playSound(audio) {
    if (audio) { audio.currentTime = 0; audio.play().catch(err => { }); }
}

window.addEventListener('message', function (event) {
    let item = event.data;
    if (item.type === "ui") {
        if (item.status === true) {
            allNews = item.news || [];
            isAdminMode = item.isAdmin;
            setLanguage(currentLang); // Apply language on open
            renderNews();

            if (isAdminMode) {
                wrapper.classList.add("hidden");
                adminPanel.classList.remove('hidden');
                openTab('pages');
            } else {
                display(true);
            }
        } else {
            display(false);
        }
    } else if (item.type === "updateNews") {
        allNews = item.news;
        renderNews();
        if (isAdminMode) renderAdminPreview();
    }
});

function renderNews() {
    slider.innerHTML = '';
    totalPages = allNews.length;

    allNews.forEach((page, pIdx) => {
        const pageHtml = generatePageHtml(page, pIdx, false);
        const pageEl = document.createElement('div');
        pageEl.className = `paper-page ${page.pageType === 'cover' ? 'cover-page' : 'standard-page'}`;
        pageEl.innerHTML = pageHtml;
        slider.appendChild(pageEl);
    });

    slider.style.width = `${totalPages * 100}%`;
    updateLivePrices();
    initSwipeEvents(); // Initialize manual drag
}

function generatePageHtml(page, pIdx, isAdminView) {
    let headerHtml = page.pageType === 'cover' ? `
        <header class="page-header">
            <div class="header-line">${new Date().toLocaleDateString('en-US')} / LOS SANTOS <span class="serial">#${Math.floor(Math.random() * 9000000)}</span></div>
            <div class="header-main-box"><h1 class="main-logo">LOS SANTOS GAZETTE</h1></div>
        </header>
        <div class="index-bar">
            <div class="index-item">EUR/USD ...</div>
            <div class="index-item">GBP/USD ...</div>
            <div class="index-item">GOLD ...</div>
            <div class="index-item">WEATHER ☀️ 72°F</div>
        </div>
    ` : `
        <header class="page-header">
            <div class="header-line">${new Date().toLocaleDateString('en-US')} / LS <span class="right">VOL 51</span></div>
            <div class="index-bar" style="background:var(--red-accent)">${(page.pageName || 'NEWS').toUpperCase()}</div>
        </header>
    `;

    let contentHtml = `<div class="page-content ${isAdminView ? 'admin-editing-mode' : ''}">`;

    (page.rows || []).forEach((row, rIdx) => {
        contentHtml += `
            <div class="news-row ${row.layout || 'row-60-40'}" data-page="${pIdx}" data-row="${rIdx}">
        `;

        let layoutParts = (row.layout || 'row-60-40').split('-').slice(1).map(v => parseInt(v));

        // Implied Slot Logic: row-60 implies row-60-40 etc.
        if (layoutParts.length === 1 && layoutParts[0] < 100) {
            layoutParts.push(100 - layoutParts[0]);
        }

        layoutParts.forEach((modWidth, mIdx) => {
            const mod = (row.modules || [])[mIdx];


            const isWide = modWidth >= 60;
            const sectionClass = isWide ? 'section-wide' : 'section-narrow';
            const divider = mIdx > 0 ? 'vertical-divider' : '';

            let extraClasses = '';
            if (selectedModData) {
                if (selectedModData.pIdx === pIdx && selectedModData.rIdx === rIdx && selectedModData.mIdx === mIdx) {
                    extraClasses += ' is-selected';
                } else if (selectedModData.width === modWidth) {
                    extraClasses += ' valid-target';
                }
            }

            if (mod) {
                contentHtml += `
                    <div class="news-section ${sectionClass} ${divider} ${extraClasses}" 
                         ${isAdminView ? `onclick="handleModSelection(event, ${pIdx}, ${rIdx}, ${mIdx}, ${modWidth})"` : ''}>
                        ${isAdminView ? `
                            <button class="delete-mod-btn" onclick="event.stopPropagation(); deleteModule(${pIdx}, ${rIdx}, ${mIdx})" title="Haberi Sil">×</button>
                            <button class="edit-mod-btn" onclick="event.stopPropagation(); editModule(${pIdx}, ${rIdx}, ${mIdx})" title="Haberi Düzenle">✎</button>
                        ` : ''}
                        ${mod.image ? `<img src="${mod.image}" referrerpolicy="no-referrer" onerror="handleImageError(this, '${mod.image}')">` : ''}
                        <div class="news-text">
                            <h3 class="${isWide ? 'news-title-large' : 'news-title-small'}">${mod.title}</h3>
                            <p class="news-desc">${mod.content}</p>
                        </div>
                    </div>
                `;
            } else if (isAdminView) {
                // Empty Slot for Admin
                contentHtml += `
                    <div class="news-section empty-slot ${divider} ${extraClasses}" 
                         onclick="handleModSelection(event, ${pIdx}, ${rIdx}, ${mIdx}, ${modWidth})">
                        <div class="empty-placeholder">${translations[currentLang].empty_slot} (%${modWidth})</div>
                    </div>
                `;
            }

        });

        if (isAdminView) {
            contentHtml += `
                <div class="row-controls">
                    <button title="Yukarı Taşı" onclick="moveRow(${pIdx}, ${rIdx}, -1)">▲</button>
                    <button title="Aşağı Taşı" onclick="moveRow(${pIdx}, ${rIdx}, 1)">▼</button>
                </div>
            `;
        }

        contentHtml += `</div>`;
    });

    contentHtml += `</div>`;

    let footerHtml = page.pageType === 'cover' ? `
        <footer class="page-footer">
            <div class="footer-left"><strong>LS GAZETTE:</strong> <span>${translations[currentLang].admin_preview}</span></div>
            <div class="footer-right"><div class="price-tag">$150</div></div>
        </footer>
    ` : `<div class="close-instruction">${translations[currentLang].page_prefix} ${pIdx + 1}/${totalPages}</div>`;

    return headerHtml + contentHtml + footerHtml;
}

// Robust Image Error Handler (Multi-stage fallback for Region blocks)
window.handleImageError = function (imgEl, originalUrl) {
    if (!imgEl || !originalUrl) return;

    // Trial 1: First failure, try wsrv.nl proxy
    if (!imgEl.dataset.retryCount) {
        imgEl.dataset.retryCount = "1";
        imgEl.removeAttribute('referrerpolicy');
        const encodedUrl = encodeURIComponent(originalUrl);
        imgEl.src = `https://wsrv.nl/?url=${encodedUrl}`;
    }
    // Trial 2: First proxy failed, try DuckDuckGo proxy
    else if (imgEl.dataset.retryCount === "1") {
        imgEl.dataset.retryCount = "2";
        const encodedUrl = encodeURIComponent(originalUrl);
        imgEl.src = `https://proxy.duckduckgo.com/iu/?u=${encodedUrl}`;
    }
    // Trial 3: All proxies failed, show placeholder
    else {
        imgEl.onerror = null; // Sonsuz döngüyü kır
        imgEl.src = 'https://upload.wikimedia.org/wikipedia/commons/1/14/No_Image_Available.jpg';
    }
}

// Custom Admin Alert System
function showAdminError(msg) {
    const errorEl = document.getElementById('admin-error-msg');
    if (!errorEl) return;

    errorEl.textContent = msg;
    errorEl.classList.add('show');

    // Auto hide after 5 seconds
    setTimeout(() => {
        errorEl.classList.remove('show');
    }, 5000);
}

function showAdminSuccess(msg) {
    const errorEl = document.getElementById('admin-error-msg');
    if (!errorEl) return;

    errorEl.textContent = msg;
    errorEl.style.color = "#4caf50"; // Green for success
    errorEl.classList.add('show');

    setTimeout(() => {
        errorEl.classList.remove('show');
        errorEl.style.color = ""; // Reset
    }, 3000);
}


// Custom Admin Confirmation System
function showConfirm(msg, onConfirm) {
    const modal = document.getElementById('confirm-modal');
    const msgEl = document.getElementById('confirm-msg');
    const yesBtn = document.getElementById('confirm-yes');
    const noBtn = document.getElementById('confirm-no');

    if (!modal || !msgEl || !yesBtn || !noBtn) return;

    msgEl.textContent = msg;
    modal.classList.add('show');

    // Remove old listeners to prevent stacking
    const newYes = yesBtn.cloneNode(true);
    const newNo = noBtn.cloneNode(true);
    yesBtn.parentNode.replaceChild(newYes, yesBtn);
    noBtn.parentNode.replaceChild(newNo, noBtn);

    newYes.onclick = () => {
        modal.classList.remove('show');
        if (onConfirm) onConfirm();
    };

    newNo.onclick = () => {
        modal.classList.remove('show');
    };
}

// Selection Technique Logic
window.handleModSelection = function (event, pIdx, rIdx, mIdx, width) {
    if (!isAdminMode) return;

    // If not selected anything yet, select this
    if (!selectedModData) {
        selectedModData = { pIdx, rIdx, mIdx, width };
        renderAdminPreview();
        return;
    }

    // If already selected, check if this is a valid move
    if (selectedModData.pIdx === pIdx && selectedModData.rIdx === rIdx && selectedModData.mIdx === mIdx) {
        // Deselect if same clicked
        selectedModData = null;
        renderAdminPreview();
        return;
    }

    // Check size compatibility
    if (selectedModData.width === width) {
        const fromP = selectedModData.pIdx;
        const fromR = selectedModData.rIdx;
        const fromM = selectedModData.mIdx;

        // Ensure rows exist
        if (!allNews[pIdx].rows[rIdx].modules) allNews[pIdx].rows[rIdx].modules = [];

        const sourceData = JSON.parse(JSON.stringify(allNews[fromP].rows[fromR].modules[fromM]));
        const targetExist = !!allNews[pIdx].rows[rIdx].modules[mIdx];

        if (targetExist) {
            // Swap
            const targetData = JSON.parse(JSON.stringify(allNews[pIdx].rows[rIdx].modules[mIdx]));
            allNews[pIdx].rows[rIdx].modules[mIdx] = sourceData;
            allNews[fromP].rows[fromR].modules[fromM] = targetData;
        } else {
            // Move to Empty Slot
            if (!allNews[pIdx].rows[rIdx].modules) allNews[pIdx].rows[rIdx].modules = [];
            allNews[pIdx].rows[rIdx].modules[mIdx] = sourceData;

            // Update layout name if it was a single-slot layout (e.g. row-60 -> row-60-40)
            const rowObj = allNews[pIdx].rows[rIdx];
            const currentParts = (rowObj.layout || 'row-100').split('-'); // Default to row-100 if layout is undefined
            if (currentParts.length === 2 && parseInt(currentParts[1]) < 100) { // Check if it's a single-slot layout like 'row-60'
                // Was row-X, now should be row-X-Y
                const X = parseInt(currentParts[1]);
                const Y = 100 - X;
                rowObj.layout = `row-${X}-${Y}`;
            }

            // Remove from source
            allNews[fromP].rows[fromR].modules.splice(fromM, 1);

            // If source row is now empty, remove it or revert layout
            const sourceRow = allNews[fromP].rows[fromR];
            if (sourceRow.modules.filter(m => m).length === 0) {
                allNews[fromP].rows.splice(fromR, 1);
            } else {
                // If source row had 2 modules and now has 1, revert layout (e.g. row-60-40 -> row-60)
                const sParts = (sourceRow.layout || 'row-100').split('-'); // Default to row-100
                if (sParts.length === 3) { // If it was a two-slot layout
                    // After splice, the remaining module is at index 0.
                    // We need to find its original width.
                    // If fromM was 0, the remaining module was originally at index 1.
                    // If fromM was 1, the remaining module was originally at index 0.
                    const remainingOriginalWidth = (fromM === 0) ? parseInt(sParts[2]) : parseInt(sParts[1]);
                    sourceRow.layout = `row-${remainingOriginalWidth}`;
                }
            }
        }

        // Clear selection and refresh
        selectedModData = null;
        renderAdminPreview();
        renderNews();
        saveToDatabase();

    } else {
        // Different size, just switch selection to the new one
        selectedModData = { pIdx, rIdx, mIdx, width };
        renderAdminPreview();
    }
}



// URL Formatter Helper
function formatImageUrl(url) {
    if (!url) return "";

    // 1. Remove Query Parameters to prevent tracking/cache issues (unless critical)
    try {
        const urlObj = new URL(url);
        // We only strip search params if it's NOT a Google Drive view link (which needs them)
        if (!urlObj.hostname.includes('drive.google.com')) {
            // urlObj.search = ''; 
        }
    } catch (e) { }

    // 2. Google Drive: View -> Direct
    if (url.includes('drive.google.com') && url.includes('/view')) {
        const match = url.match(/\/d\/(.+?)\//);
        if (match && match[1]) {
            return `https://drive.google.com/uc?export=view&id=${match[1]}`;
        }
    }

    // 3. Imgur: Page -> Direct Image
    // e.g. https://imgur.com/zfGUGLU -> https://i.imgur.com/zfGUGLU.jpeg
    if (url.includes('imgur.com') && !url.includes('i.imgur.com')) {
        // If it looks like a file extension is already there, let it be (e.g. i.imgur.com/xyz.png)
        // If it's a gallery or album, we can't easily guess.
        if (!url.includes('/a/') && !url.includes('/gallery/')) {
            const parts = url.split('/');
            let id = parts[parts.length - 1];
            // clean ID
            id = id.split('?')[0].split('#')[0];

            // If ID has valid length (Imgur IDs are usually 5-7 chars)
            if (id && id.length > 3) {
                // Force upgrade to i.imgur.com and add .jpeg if missing
                if (!id.match(/\.(jpeg|jpg|gif|png|webp)$/i)) {
                    // The user link was https://imgur.com/ID -> make it https://i.imgur.com/ID.jpeg
                    return `https://i.imgur.com/${id}.jpeg`;
                }
                // If extension exists but domain is generic imgur.com, upgrade to i.imgur.com
                return `https://i.imgur.com/${id}`;
            }
        }
    }

    return url;
}

window.deleteModule = function (pIdx, rIdx, mIdx) {
    showConfirm(translations[currentLang].delete_confirm, () => {
        allNews[pIdx].rows[rIdx].modules.splice(mIdx, 1);

        // If row is empty, remove the row
        if (allNews[pIdx].rows[rIdx].modules.length === 0) {
            allNews[pIdx].rows.splice(rIdx, 1);
        }

        renderAdminPreview();
        renderNews();
        saveToDatabase();
    });
}


window.editModule = function (pIdx, rIdx, mIdx) {
    const mod = allNews[pIdx].rows[rIdx].modules[mIdx];
    editingModInfo = { pIdx, rIdx, mIdx };

    // Fill the form
    document.getElementById('news-title').value = mod.title;
    document.getElementById('news-content').value = mod.content;
    document.getElementById('news-image').value = mod.image || "";

    // Disable size selection during edit to prevent layout break
    const sizeSelect = document.getElementById('news-size-select');
    if (sizeSelect) {
        sizeSelect.value = "100"; // Default or keep current? Ideally keep current but simpler to just disable
        sizeSelect.disabled = true;
    }

    // Switch to add-news tab
    openTab('add-news');
}

window.moveRow = function (pIdx, rIdx, direction) {
    const currentRows = allNews[pIdx].rows;
    const newIdx = rIdx + direction;

    if (newIdx >= 0 && newIdx < currentRows.length) {
        // Move within the same page
        const row = currentRows.splice(rIdx, 1)[0];
        currentRows.splice(newIdx, 0, row);
    } else if (direction === -1 && pIdx > 0) {
        // Move to the end of the PREVIOUS page
        const row = currentRows.splice(rIdx, 1)[0];
        if (!allNews[pIdx - 1].rows) allNews[pIdx - 1].rows = [];
        allNews[pIdx - 1].rows.push(row);
    } else if (direction === 1 && pIdx < allNews.length - 1) {
        // Move to the start of the NEXT page
        const row = currentRows.splice(rIdx, 1)[0];
        if (!allNews[pIdx + 1].rows) allNews[pIdx + 1].rows = [];
        allNews[pIdx + 1].rows.unshift(row);
    }

    renderAdminPreview();
    renderNews();
    saveToDatabase();
}

// Admin Tab Logic
window.openTab = function (tabName) {
    currentAdminTab = tabName;
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.add('hidden'));
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));

    const targetTab = document.getElementById(`${tabName}-tab`);
    if (targetTab) targetTab.classList.remove('hidden');

    const buttons = document.querySelectorAll('.tab-btn');
    buttons.forEach(btn => {
        if (btn.getAttribute('onclick') && btn.getAttribute('onclick').includes(tabName)) {
            btn.classList.add('active');
        }
    });

    // Update Global Button Text
    const globalBtn = document.getElementById('global-action-btn');
    if (globalBtn) {
        if (tabName === 'add-news') {
            globalBtn.innerText = editingModInfo ? translations[currentLang].update_news : translations[currentLang].add_news_btn;
            globalBtn.classList.add('add-mode');
        } else {
            globalBtn.innerText = translations[currentLang].save_changes;
            globalBtn.classList.remove('add-mode');
            editingModInfo = null; // Clear edit status when leaving
        }
    }

    if (tabName === 'pages') renderAdminPreview();

    if (tabName === 'add-news') {
        const select = document.getElementById('news-page-select');
        if (select) {
            select.innerHTML = allNews.map((p, i) => `<option value="${i}">${translations[currentLang].page_prefix} ${i + 1}: ${p.pageName || translations[currentLang].general}</option>`).join('');
        }

        const sizeSelect = document.getElementById('news-size-select');
        if (sizeSelect && !editingModInfo) {
            sizeSelect.disabled = false;
        }
    }
}

window.handleGlobalAction = function () {
    if (currentAdminTab === 'add-news') {
        addNewNews();
    } else {
        saveToDatabase();
        closeUI();
    }
}

function renderAdminPreview() {
    const list = document.getElementById('pages-list');
    list.innerHTML = '';

    allNews.forEach((page, pIdx) => {
        const previewDiv = document.createElement('div');
        previewDiv.className = 'admin-page-preview';
        previewDiv.innerHTML = `<h2 style="text-align:center; margin-bottom:10px; font-family:'Oswald'">${translations[currentLang].page_prefix.toUpperCase()} ${pIdx + 1}: ${page.pageName}</h2>`;
        previewDiv.innerHTML += generatePageHtml(page, pIdx, true);
        list.appendChild(previewDiv);
    });

    setupDragAndDrop();
}

function setupDragAndDrop() {
    const sections = document.querySelectorAll('.news-section[draggable="true"]');
    sections.forEach(sec => {
        sec.addEventListener('dragstart', handleDragStart);
        sec.addEventListener('dragend', handleDragEnd);
        sec.addEventListener('dragover', handleDragOver);
        sec.addEventListener('dragleave', handleDragLeave);
        sec.addEventListener('drop', handleDrop);
    });

    const rows = document.querySelectorAll('.news-row');
    rows.forEach(row => {
        row.addEventListener('dragover', handleDragOver);
        row.addEventListener('dragleave', handleDragLeave);
        row.addEventListener('drop', handleDrop);
    });
}

// =========================================================
//                  DRAG & DROP LOGIC
// =========================================================

let draggedModule = null;
let fromPageIdx = null;
let fromRowIdx = null;
let fromModIdx = null;
let dragGhost = null;

// prevent default behavior for dragover/drop everywhere to fix "forbidden" cursor
window.addEventListener('dragover', function (e) { e.preventDefault(); }, false);
window.addEventListener('drop', function (e) { e.preventDefault(); }, false);

function setupDragAndDrop() {
    // We only need to attach dragstart/end to the draggable items.
    // simpler to re-query them every time.
    const sections = document.querySelectorAll('.news-section[draggable="true"]');
    sections.forEach(sec => {
        sec.removeEventListener('dragstart', handleDragStart);
        sec.removeEventListener('dragend', handleDragEnd);
        sec.addEventListener('dragstart', handleDragStart);
        sec.addEventListener('dragend', handleDragEnd);
    });

    // We can attach drop/dragover to the container to handle bubbling correctly
    const container = document.getElementById('pages-list');
    if (container) {
        container.removeEventListener('dragover', handleDragOver);
        container.removeEventListener('drop', handleDrop);
        container.addEventListener('dragover', handleDragOver);
        container.addEventListener('drop', handleDrop);
    }
}

function handleDragStart(e) {
    draggedModule = e.currentTarget;
    fromPageIdx = parseInt(draggedModule.dataset.page);
    fromRowIdx = parseInt(draggedModule.dataset.row);
    fromModIdx = parseInt(draggedModule.dataset.mod);

    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', 'module');

    // --- CUSTOM GHOST IMAGE LOGIC ---
    // 1. Create a clone
    const rect = draggedModule.getBoundingClientRect();
    dragGhost = draggedModule.cloneNode(true);

    // 2. Style it (Opaque & On Top)
    dragGhost.style.position = "absolute";
    dragGhost.style.top = "-9999px";
    dragGhost.style.left = "-9999px";
    dragGhost.style.width = rect.width + "px";
    dragGhost.style.height = rect.height + "px";
    dragGhost.style.opacity = "1";
    dragGhost.style.zIndex = "999999";
    dragGhost.style.pointerEvents = "none";
    dragGhost.style.transform = "scale(1)";
    dragGhost.style.background = "#fff"; // ensure solidity

    document.body.appendChild(dragGhost);

    // 3. Set as Drag Image
    if (e.dataTransfer.setDragImage) {
        e.dataTransfer.setDragImage(dragGhost, rect.width / 2, rect.height / 2);
    }

    // 4. Fade the Original (delayed so it doesn't affect the snapshot)
    setTimeout(() => {
        if (draggedModule) draggedModule.classList.add('dragging');
        // Remove ghost from DOM immediately after snapshot usually
        // But let's keep it safe, remove in dragEnd can be safer if browser behavior varies
        if (dragGhost && dragGhost.parentNode) dragGhost.parentNode.removeChild(dragGhost);
        dragGhost = null;
    }, 0);
}

function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';

    const targetSection = e.target.closest('.news-section');

    // Clean up highlights
    document.querySelectorAll('.news-section.drag-over').forEach(el => {
        if (el !== targetSection) el.classList.remove('drag-over');
    });

    if (targetSection && targetSection !== draggedModule) {
        targetSection.classList.add('drag-over');
    }
}

function handleDrop(e) {
    e.stopPropagation();
    e.preventDefault();

    // Clean up
    if (draggedModule) draggedModule.classList.remove('dragging');
    document.querySelectorAll('.news-section.drag-over').forEach(el => el.classList.remove('drag-over'));

    // Identify Target
    const targetSection = e.target.closest('.news-section');

    if (draggedModule && targetSection && targetSection !== draggedModule) {
        const toP = parseInt(targetSection.dataset.page);
        const toR = parseInt(targetSection.dataset.row);
        const toM = parseInt(targetSection.dataset.mod);

        // Sanity Check
        if (isNaN(toP) || isNaN(toR) || isNaN(toM)) return;

        // Perform Swap (Data Only)
        // Deep copy to break references
        const sourceData = JSON.parse(JSON.stringify(allNews[fromPageIdx].rows[fromRowIdx].modules[fromModIdx]));
        const targetData = JSON.parse(JSON.stringify(allNews[toP].rows[toR].modules[toM]));

        // Swap
        allNews[toP].rows[toR].modules[toM] = sourceData;
        allNews[fromPageIdx].rows[fromRowIdx].modules[fromModIdx] = targetData;

        // Re-Render
        renderAdminPreview();
        renderNews(); // update live view
        saveToDatabase();
    }

    // Reset Globals
    draggedModule = null;
    fromPageIdx = null;
    fromRowIdx = null;
    fromModIdx = null;
}

function handleDragEnd(e) {
    if (draggedModule) draggedModule.classList.remove('dragging');
    document.querySelectorAll('.news-section.drag-over').forEach(el => el.classList.remove('drag-over'));

    if (dragGhost && dragGhost.parentNode) {
        dragGhost.parentNode.removeChild(dragGhost);
    }
    dragGhost = null;
    draggedModule = null;
}

window.addNewNews = function () {
    const title = document.getElementById('news-title').value.trim();
    const content = document.getElementById('news-content').value.trim();
    let img = document.getElementById('news-image').value.trim();
    const size = parseInt(document.getElementById('news-size-select').value);

    // Zorunlu alan kontrolü (Başlık, İçerik, Resim)
    if (!title || !content || !img) {
        showAdminError("Please fill in the News Title, Content, and Image URL completely!");
        return;
    }


    // Link Formatlama (Google Drive, Imgur vb.)
    img = formatImageUrl(img);

    if (editingModInfo) {
        const { pIdx, rIdx, mIdx } = editingModInfo;
        const existingMod = allNews[pIdx].rows[rIdx].modules[mIdx];

        allNews[pIdx].rows[rIdx].modules[mIdx] = {
            ...existingMod,
            title: title,
            content: content,
            image: img,
            created_at: Date.now() // Son düzenleme tarihini güncelle
        };

        editingModInfo = null;
        renderAdminPreview();
        renderNews();
        saveToDatabase();
        openTab('pages');
        showAdminSuccess(translations[currentLang].news_updated_success);
        return;
    }


    if (!allNews[0]) {
        allNews.push({ pageName: "Headline", pageType: "cover", rows: [] });
    }

    const firstRow = allNews[0].rows[0];
    let addedToExisting = false;

    // Smart Fit Logic: Try to add to the existing top row if there's space
    if (firstRow && firstRow.modules.length === 1 && firstRow.layout !== 'row-100') {
        const parts = firstRow.layout.split('-');
        const firstModWidth = parseInt(parts[1]);

        if (firstModWidth + size <= 100) {
            firstRow.modules.push({ title: title, content: content, image: img, created_at: Date.now() });
            // Update layout string to represent both modules (e.g., row-30-70)
            firstRow.layout = `row-${firstModWidth}-${size}`;
            addedToExisting = true;
        }
    }

    if (!addedToExisting) {
        // Create a new row at the top
        const newRow = {
            layout: size === 100 ? "row-100" : `row-${size}`,
            modules: [{ title: title, content: content, image: img, created_at: Date.now() }]
        };
        allNews[0].rows.unshift(newRow);
    }

    // 3. "Reflow" Logic: Shifting overflow news to next pages
    for (let i = 0; i < allNews.length; i++) {
        const currentPageRows = allNews[i].rows || [];

        if (currentPageRows.length > 4) {
            // Take the last news (the 5th one)
            const overflowRow = currentPageRows.pop();

            // If there's no next page, create it
            if (!allNews[i + 1]) {
                allNews.push({
                    pageName: `Sayfa ${allNews.length + 1}`,
                    pageType: "standard",
                    rows: []
                });
            }

            // Add the overflow to the START of the next page
            if (!allNews[i + 1].rows) allNews[i + 1].rows = [];
            allNews[i + 1].rows.unshift(overflowRow);
        }
    }

    // 4. Reset and Refresh
    document.getElementById('add-news-form').reset();
    renderAdminPreview();
    renderNews();
    openTab('pages');
    showAdminSuccess(translations[currentLang].news_added_success);

    // Focus on the first page

    setTimeout(() => {
        const pagesList = document.getElementById('pages-list');
        if (pagesList.children[0]) {
            pagesList.children[0].scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        }
    }, 100);

    // Auto save whenever news is added/edited
    saveToDatabase();
}

function display(bool) {
    if (bool) {
        wrapper.classList.remove("hidden");
        adminPanel.classList.add("hidden"); // Ensure admin is hidden
    } else {
        wrapper.classList.add("hidden");
        adminPanel.classList.add("hidden"); // Hide everything on close
    }
    currentPage = 0;
    setPositionByIndex();
}

function setPositionByIndex() {
    slider.style.transform = `translateX(${currentPage * -700}px)`;
}

window.saveToDatabase = function () {
    fetch(`https://${GetParentResourceName()}/saveNews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ news: allNews })
    });
}

window.closeAdmin = function () {
    adminPanel.classList.add("hidden");
}

function closeUI() {
    selectedModData = null; // Reset selection on close
    fetch(`https://${GetParentResourceName()}/close`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) });
}


document.onkeyup = (e) => {
    if (e.which == 27) {
        const confirmModal = document.getElementById('confirm-modal');
        if (confirmModal && confirmModal.classList.contains('show')) {
            confirmModal.classList.remove('show');
        } else {
            closeUI();
        }
    }
};


async function updateLivePrices() {
    try {
        const res = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
        const data = await res.json();
        const items = document.querySelectorAll('.index-item');
        if (items.length >= 3) {
            items[0].innerHTML = `EUR $${(1 / data.rates.EUR).toFixed(2)}`;
            items[1].innerHTML = `GBP $${(1 / data.rates.GBP).toFixed(2)}`;
            items[2].innerHTML = `GOLD $2,150.00`;
        }
    } catch (e) { }
}
updateLivePrices();
setInterval(updateLivePrices, 60000);

// Paper Swipe/Drag Logic
let isDraggingPaper = false;
let startPos = 0;
let currentTranslate = 0;
let prevTranslate = 0;
let animationID;

function initSwipeEvents() {
    const paper = document.getElementById('newspaper-wrapper');
    const sliderEl = document.getElementById('newspaper-slider');

    // Mouse Events
    paper.addEventListener('mousedown', touchStart);
    paper.addEventListener('mouseup', touchEnd);
    paper.addEventListener('mouseleave', touchEnd);
    paper.addEventListener('mousemove', touchMove);

    // Touch Events
    paper.addEventListener('touchstart', touchStart);
    paper.addEventListener('touchend', touchEnd);
    paper.addEventListener('touchmove', touchMove);

    function touchStart(event) {
        // Only prevent default on mouse to allow scrolling on touch if needed, 
        // but for a fullscreen app, preventing default is usually safer to avoid pull-to-refresh etc.
        if (event.type === 'mousedown') event.preventDefault();

        isDraggingPaper = true;
        startPos = getPositionX(event);

        // Start from the current unified page position
        prevTranslate = currentPage * -700;
        currentTranslate = prevTranslate;

        // Disable transition for direct 1:1 movement
        sliderEl.style.transition = 'none';
        sliderEl.classList.add('grabbing');

        animationID = requestAnimationFrame(animation);
    }

    function touchEnd() {
        if (!isDraggingPaper) return;
        isDraggingPaper = false;
        cancelAnimationFrame(animationID);
        sliderEl.classList.remove('grabbing');

        // Restore transition for snap effect
        sliderEl.style.transition = 'transform 0.6s cubic-bezier(0.23, 1, 0.32, 1)';

        const movedBy = currentTranslate - prevTranslate;

        // Threshold to change page
        if (movedBy < -100 && currentPage < totalPages - 1) currentPage += 1;
        if (movedBy > 100 && currentPage > 0) currentPage -= 1;

        setPositionByIndex();
        playSound(flipSound);
    }

    function touchMove(event) {
        if (isDraggingPaper) {
            const currentPosition = getPositionX(event);
            currentTranslate = prevTranslate + currentPosition - startPos;
        }
    }

    function getPositionX(event) {
        return event.type.includes('mouse') ? event.pageX : event.touches[0].clientX;
    }

    function animation() {
        if (isDraggingPaper) {
            sliderEl.style.transform = `translateX(${currentTranslate}px)`;
            requestAnimationFrame(animation);
        }
    }
}

// Override setPositionByIndex to handle the smooth snap & update state
function setPositionByIndex() {
    // 700px is the width of one page
    currentTranslate = currentPage * -700;
    prevTranslate = currentTranslate;
    const sliderEl = document.getElementById('newspaper-slider');
    if (sliderEl) sliderEl.style.transform = `translateX(${currentTranslate}px)`;
}
