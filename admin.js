// Admin Dashboard Functions

function loadAdminDashboard() {
    loadAdminStats();
    loadAnalytics();
    loadAdminAds();
    loadAdminUsers();
    loadAdminCategories();
    loadAdminCountries();
    loadAdminPaymentMethods();
    loadAdminVerifications();
    loadAdminWallets();
    loadSettings();
}

function loadAdminStats() {
    const ads = getAds();
    const users = getUsers();
    
    const totalAds = ads.length;
    const totalUsers = users.filter(u => u.role !== 'admin').length;
    const pendingAds = ads.filter(a => a.status === 'pending').length;
    const activeAds = ads.filter(a => a.status === 'active').length;
    
    document.getElementById('totalAds').textContent = totalAds;
    document.getElementById('totalUsers').textContent = totalUsers;
    document.getElementById('pendingAds').textContent = pendingAds;
    document.getElementById('activeAds').textContent = activeAds;
}

function showAdminTab(tabName, clickedElement) {
    // Hide all tabs
    document.querySelectorAll('.admin-tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Remove active class from all buttons
    document.querySelectorAll('.admin-tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Show selected tab
    document.getElementById(tabName + 'Tab').classList.add('active');
    
    // Add active class to clicked button
    if (clickedElement) {
        clickedElement.classList.add('active');
    } else if (event && event.target) {
        event.target.classList.add('active');
    }
    
    // Load data for the tab
    if (tabName === 'analytics') {
        loadAnalytics();
    } else if (tabName === 'ads') {
        loadAdminAds();
    } else if (tabName === 'users') {
        loadAdminUsers();
    } else if (tabName === 'categories') {
        loadAdminCategories();
    } else if (tabName === 'countries') {
        loadAdminCountries();
    } else if (tabName === 'payments') {
        loadAdminPaymentMethods();
    } else if (tabName === 'verifications') {
        loadAdminVerifications();
    } else if (tabName === 'wallets') {
        loadAdminWallets();
    } else if (tabName === 'promotions') {
        loadAdminPromotions();
    }
}

// =========================
// Wallets Management
// =========================
function loadAdminWallets(){
    const listEl = document.getElementById('adminWalletsList');
    if (!listEl) return;
    let users = getUsers().filter(u=>u.role !== 'admin');
    const q = (document.getElementById('searchWalletUsers')||{}).value || '';
    if (q){
        const term = q.toLowerCase();
        users = users.filter(u =>
            (u.name||'').toLowerCase().includes(term) ||
            (u.email||'').toLowerCase().includes(term) ||
            (u.phone||'').toLowerCase().includes(term)
        );
    }
    if (users.length===0){
        listEl.innerHTML = '<div class="admin-item"><p>لا يوجد مستخدمون</p></div>';
        return;
    }
    listEl.innerHTML = users.map(u=>{
        const bal = (typeof getWalletBalance==='function') ? getWalletBalance(u.id) : (u.walletBalance||0);
        return `
        <div class="admin-item">
            <div class="admin-item-info" style="flex:1;">
                <div class="admin-item-title">${u.name} ${u.verified ? '<span class="status-badge status-active">موثّق</span>' : ''}</div>
                <div class="admin-item-meta">الهاتف: ${u.phone||'—'} | البريد: ${u.email} | الرصيد: <strong>${Number(bal).toLocaleString()}</strong> د.أ</div>
            </div>
            <div class="admin-item-actions">
                <input type="number" id="creditAmt_${u.id}" placeholder="المبلغ" style="width:120px;">
                <button class="btn-small btn-approve" onclick="adminCreditWallet('${u.id}')">شحن</button>
            </div>
        </div>`;
    }).join('');
}
function adminCreditWallet(userId){
    const inp = document.getElementById('creditAmt_'+userId);
    const def = document.getElementById('defaultCreditAmount');
    const val = inp && inp.value ? parseFloat(inp.value) : (def && def.value ? parseFloat(def.value) : 0);
    if (!val || val<=0){ showNotification('أدخل مبلغاً صالحاً', 'error'); return; }
    const ok = creditWallet(userId, val, 'Admin credit');
    if (ok){
        showNotification('تم شحن المحفظة', 'success');
        loadAdminWallets();
    } else {
        showNotification('فشل الشحن', 'error');
    }
}

// =========================
// Verifications Management
// =========================
function loadAdminVerifications(){
    const listEl = document.getElementById('adminVerificationsList');
    if (!listEl) return;
    const statusFilter = (document.getElementById('filterVerificationsStatus')||{}).value || 'all';
    let items = getVerificationRequests();
    if (statusFilter !== 'all') items = items.filter(x=>x.status===statusFilter);
    if (items.length === 0){
        listEl.innerHTML = '<div class="admin-item"><p>لا توجد طلبات</p></div>';
        return;
    }
    listEl.innerHTML = items.map(req=>{
        const user = (getUsers().find(u=>u.id===req.userId) || {name:req.userName||'—'});
        const statusBadge = `<span class="status-badge status-${req.status}">${req.status==='pending'?'قيد المراجعة': req.status==='approved'?'مقبول':'مرفوض'}</span>`;
        return `
        <div class="admin-item">
            <div class="admin-item-info" style="flex:1;">
                <div class="admin-item-title">${user.name} • ${req.planTitle} ${statusBadge}</div>
                <div class="admin-item-meta">المبلغ: ${req.amount} د.أ | الهاتف: ${req.userPhone || '—'} | المرجع: ${req.paymentRef || '—'} | التاريخ: ${new Date(req.createdAt).toLocaleString('ar')}</div>
            </div>
            <div class="admin-item-actions">
                ${req.status==='pending' ? `
                    <button class="btn-small btn-approve" onclick="approveVerification('${req.id}')">موافقة</button>
                    <button class="btn-small btn-reject" onclick="rejectVerification('${req.id}')">رفض</button>
                `: ''}
            </div>
        </div>`;
    }).join('');
}
function approveVerification(reqId){
    if (!confirm('تأكيد الموافقة على توثيق هذا المستخدم؟')) return;
    const list = getVerificationRequests();
    const idx = list.findIndex(r=>r.id===reqId);
    if (idx===-1) return;
    list[idx].status = 'approved';
    list[idx].approvedAt = new Date().toISOString();
    // set user verified and expiry by plan
    const users = getUsers();
    const uidx = users.findIndex(u=>u.id===list[idx].userId);
    if (uidx!==-1){
        users[uidx].verified = true;
        users[uidx].verificationPending = false;
        const days = list[idx].planKey==='basic' ? 30 : list[idx].planKey==='plus' ? 90 : 365;
        users[uidx].verificationExpiresAt = new Date(Date.now()+days*24*60*60*1000).toISOString();
        saveUsers(users);
        // notify user
        try { pushNotification(users[uidx].id, 'تمت الموافقة على توثيق حسابك ✔️'); } catch(e){}
    }
    saveVerificationRequests(list);
    loadAdminVerifications();
    showNotification('تمت الموافقة على التوثيق', 'success');
}
function rejectVerification(reqId){
    if (!confirm('تأكيد رفض هذا الطلب؟')) return;
    const list = getVerificationRequests();
    const idx = list.findIndex(r=>r.id===reqId);
    if (idx===-1) return;
    list[idx].status = 'rejected';
    list[idx].rejectedAt = new Date().toISOString();
    // mark user pending=false
    const users = getUsers();
    const uidx = users.findIndex(u=>u.id===list[idx].userId);
    if (uidx!==-1){
        users[uidx].verificationPending = false;
        saveUsers(users);
        try { pushNotification(users[uidx].id, 'نأسف، تم رفض طلب توثيق حسابك'); } catch(e){}
    }
    saveVerificationRequests(list);
    loadAdminVerifications();
    showNotification('تم رفض طلب التوثيق', 'success');
}

function loadAdminAds(filterStatus = 'all', filterCategory = 'all', searchTerm = '') {
    const ads = getAds();
    let filteredAds = [...ads];
    
    if (filterStatus !== 'all') {
        filteredAds = filteredAds.filter(ad => ad.status === filterStatus);
    }
    
    if (filterCategory !== 'all') {
        filteredAds = filteredAds.filter(ad => ad.category === filterCategory);
    }
    
    if (searchTerm) {
        const term = searchTerm.toLowerCase();
        filteredAds = filteredAds.filter(ad => 
            ad.title.toLowerCase().includes(term) ||
            ad.description.toLowerCase().includes(term) ||
            ad.userName.toLowerCase().includes(term)
        );
    }
    
    // Sort by newest first
    filteredAds.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    const adsList = document.getElementById('adminAdsList');
    if (!adsList) return;
    
    if (filteredAds.length === 0) {
        adsList.innerHTML = '<div class="admin-item"><p>لا توجد إعلانات</p></div>';
        return;
    }
    
    adsList.innerHTML = filteredAds.map(ad => {
        const statusBadge = `
            <span class="status-badge status-${ad.status}">
                ${ad.status === 'active' ? 'نشط' : ad.status === 'pending' ? 'قيد المراجعة' : 'مرفوض'}
            </span>
        `;
        
        const imageThumb = ad.images && ad.images.length > 0 
            ? `<img src="${ad.images[0]}" alt="${ad.title}" class="admin-ad-thumb">`
            : '<div class="admin-ad-thumb-placeholder">📦</div>';
        
        return `
            <div class="admin-item">
                <div class="admin-item-image">
                    ${imageThumb}
                </div>
                <div class="admin-item-info">
                    <div class="admin-item-title">${ad.title}</div>
                    <div class="admin-item-meta">
                        الفئة: ${getCategoryName(ad.category)} | السعر: ${ad.price.toLocaleString()} دينار | 
                        الموقع: ${ad.location} | المستخدم: ${ad.userName} | 
                        التاريخ: ${new Date(ad.createdAt).toLocaleDateString('ar')}
                        ${statusBadge}
                    </div>
                    ${ad.description ? `<div class="admin-item-description">${ad.description.substring(0, 100)}${ad.description.length > 100 ? '...' : ''}</div>` : ''}
                </div>
                <div class="admin-item-actions">
                    <button class="btn-small btn-view" onclick="viewAdFromAdmin('${ad.id}')">عرض</button>
                    <button class="btn-small btn-edit" onclick="editAd('${ad.id}')">تعديل</button>
                    ${ad.status === 'pending' ? `
                        <button class="btn-small btn-approve" onclick="approveAd('${ad.id}')">موافقة</button>
                        <button class="btn-small btn-reject" onclick="rejectAd('${ad.id}')">رفض</button>
                    ` : ''}
                    ${ad.status === 'active' ? `
                        <button class="btn-small btn-reject" onclick="rejectAd('${ad.id}')">رفض</button>
                    ` : ''}
                    ${ad.status === 'rejected' ? `
                        <button class="btn-small btn-approve" onclick="approveAd('${ad.id}')">موافقة</button>
                    ` : ''}
                    <button class="btn-small btn-delete" onclick="deleteAd('${ad.id}')">حذف</button>
                </div>
            </div>
        `;
    }).join('');
}

function viewAdFromAdmin(adId) {
    window.open(`ad-details.html?id=${adId}`, '_blank');
}

function showNotification(message, type = 'success') {
    // Remove existing notification
    const existing = document.querySelector('.notification');
    if (existing) existing.remove();
    
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.classList.add('show');
    }, 10);
    
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

function searchAdsAdmin() {
    const searchTerm = document.getElementById('searchAdsAdmin').value;
    const filterStatus = document.getElementById('filterAdsStatus').value;
    const filterCategory = document.getElementById('filterAdsCategory').value;
    loadAdminAds(filterStatus, filterCategory, searchTerm);
}

function filterAdsAdmin() {
    searchAdsAdmin();
}

// Function to notify all open pages about updates
function notifySiteUpdate(updateType = 'ads') {
    // Store update timestamp in localStorage to trigger storage event
    const updateData = {
        type: updateType,
        timestamp: Date.now(),
        action: 'update'
    };
    localStorage.setItem('site_update_notification', JSON.stringify(updateData));
    
    // Store last update time for periodic checks
    localStorage.setItem('last_ads_update', Date.now().toString());
    
    // Remove it after a short delay so it can trigger again
    setTimeout(() => {
        localStorage.removeItem('site_update_notification');
    }, 100);
    
    // Also use custom event for same-window communication
    window.dispatchEvent(new CustomEvent('siteUpdated', { detail: updateType }));
    
    // Also notify all open windows (if using BroadcastChannel)
    if (typeof BroadcastChannel !== 'undefined') {
        const channel = new BroadcastChannel('site_updates');
        channel.postMessage(updateData);
    }
}

function approveAd(adId) {
    if (!confirm('هل أنت متأكد من الموافقة على هذا الإعلان؟')) return;
    
    const ads = getAds();
    const adIndex = ads.findIndex(a => a.id === adId);
    if (adIndex !== -1) {
        ads[adIndex].status = 'active';
        saveAds(ads);
        try { pushNotification(ads[adIndex].userId, 'تمت الموافقة على إعلانك ونشره.', { type: 'ad', targetId: ads[adIndex].id }); } catch(e){}
        loadAdminAds();
        loadAdminStats();
        showNotification('تمت الموافقة على الإعلان بنجاح', 'success');
        notifySiteUpdate('ads'); // Notify site to update
    }
}

function rejectAd(adId) {
    if (!confirm('هل أنت متأكد من رفض هذا الإعلان؟')) return;
    
    const ads = getAds();
    const adIndex = ads.findIndex(a => a.id === adId);
    if (adIndex !== -1) {
        ads[adIndex].status = 'rejected';
        saveAds(ads);
        try { pushNotification(ads[adIndex].userId, 'نأسف، تم رفض إعلانك. يمكنك تعديله وإعادة الإرسال.', { type: 'ad', targetId: ads[adIndex].id }); } catch(e){}
        loadAdminAds();
        loadAdminStats();
        showNotification('تم رفض الإعلان', 'success');
        notifySiteUpdate('ads'); // Notify site to update
    }
}

function deleteAd(adId) {
    if (!confirm('هل أنت متأكد من حذف هذا الإعلان؟ لا يمكن التراجع عن هذه العملية.')) return;
    
    const ads = getAds();
    const ad = ads.find(a => a.id === adId);
    const filteredAds = ads.filter(a => a.id !== adId);
    saveAds(filteredAds);
    loadAdminAds();
    loadAdminStats();
    showNotification('تم حذف الإعلان بنجاح', 'success');
    notifySiteUpdate('ads'); // Notify site to update
    if (ad) { try { pushNotification(ad.userId, 'تم حذف إعلانك من قبل الإدارة.', { type: 'ad', targetId: ad.id }); } catch(e){} }
}

function editAd(adId) {
    const ads = getAds();
    const ad = ads.find(a => a.id === adId);
    if (!ad) return;
    
    document.getElementById('editAdId').value = ad.id;
    document.getElementById('editAdTitle').value = ad.title;
    document.getElementById('editAdPrice').value = ad.price;
    document.getElementById('editAdLocation').value = ad.location;
    document.getElementById('editAdDescription').value = ad.description;
    document.getElementById('editAdStatus').value = ad.status;
    
    // Load categories
    const categories = getCategories();
    const categorySelect = document.getElementById('editAdCategory');
    categorySelect.innerHTML = categories.map(cat => 
        `<option value="${cat.id}" ${cat.id === ad.category ? 'selected' : ''}>${cat.nameAr}</option>`
    ).join('');
    
    document.getElementById('editAdModal').style.display = 'block';
}

function handleEditAd(event) {
    event.preventDefault();
    const adId = document.getElementById('editAdId').value;
    const ads = getAds();
    const adIndex = ads.findIndex(a => a.id === adId);
    
    if (adIndex !== -1) {
        ads[adIndex].title = document.getElementById('editAdTitle').value;
        ads[adIndex].category = document.getElementById('editAdCategory').value;
        ads[adIndex].price = parseFloat(document.getElementById('editAdPrice').value);
        ads[adIndex].location = document.getElementById('editAdLocation').value;
        ads[adIndex].description = document.getElementById('editAdDescription').value;
        ads[adIndex].status = document.getElementById('editAdStatus').value;
        ads[adIndex].updatedAt = new Date().toISOString();
        
        saveAds(ads);
        closeModal('editAdModal');
        loadAdminAds();
        loadAdminStats();
        showNotification('تم تحديث الإعلان بنجاح', 'success');
        notifySiteUpdate('ads'); // Notify site to update
    }
}

function loadAdminUsers(searchTerm = '', filterStatus = 'all') {
    const users = getUsers();
    let filteredUsers = users.filter(u => u.role !== 'admin');
    
    if (searchTerm) {
        const term = searchTerm.toLowerCase();
        filteredUsers = filteredUsers.filter(u => 
            u.name.toLowerCase().includes(term) ||
            u.email.toLowerCase().includes(term) ||
            u.phone.includes(term)
        );
    }
    
    if (filterStatus !== 'all') {
        filteredUsers = filteredUsers.filter(u => {
            if (filterStatus === 'active') {
                return !u.suspended;
            } else if (filterStatus === 'suspended') {
                return u.suspended === true;
            }
            return true;
        });
    }
    
    // Sort by newest first
    filteredUsers.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    const usersList = document.getElementById('adminUsersList');
    if (!usersList) return;
    
    if (filteredUsers.length === 0) {
        usersList.innerHTML = '<div class="admin-item"><p>لا يوجد مستخدمون</p></div>';
        return;
    }
    
    usersList.innerHTML = filteredUsers.map(user => {
        const statusBadge = user.suspended 
            ? '<span class="status-badge status-rejected">معطل</span>'
            : '<span class="status-badge status-active">نشط</span>';
        
        // Count user ads
        const ads = getAds();
        const userAdsCount = ads.filter(a => a.userId === user.id).length;
        
        return `
            <div class="admin-item">
                <div class="admin-item-info">
                    <div class="admin-item-title">${user.name} ${statusBadge}</div>
                    <div class="admin-item-meta">
                        البريد: ${user.email} | الهاتف: ${user.phone} | 
                        عدد الإعلانات: ${userAdsCount} | 
                        تاريخ التسجيل: ${new Date(user.createdAt).toLocaleDateString('ar')}
                    </div>
                </div>
                <div class="admin-item-actions">
                    ${user.suspended 
                        ? `<button class="btn-small btn-approve" onclick="activateUser('${user.id}')">تفعيل</button>`
                        : `<button class="btn-small btn-reject" onclick="suspendUser('${user.id}')">تعطيل</button>`
                    }
                    <button class="btn-small btn-delete" onclick="deleteUser('${user.id}')">حذف</button>
                </div>
            </div>
        `;
    }).join('');
}

// Promotions Management
function getPromotions(){
    // Prefer the unified implementation from script.js if available
    if (typeof window.getPromotions === 'function' && window.getPromotions !== getPromotions) {
        return window.getPromotions();
    }
    const promotions = localStorage.getItem(STORAGE_KEYS.PROMOTIONS);
    const parsed = promotions ? JSON.parse(promotions) : [];
    if (typeof getStoredData === 'function' && window.dbInstance) {
        getStoredData(STORAGE_KEYS.PROMOTIONS).then(data => {
            if (data && Array.isArray(data) && data.length > 0) {
                localStorage.setItem(STORAGE_KEYS.PROMOTIONS, JSON.stringify(data));
            }
        }).catch(()=>{});
    }
    return parsed;
}

function savePromotions(promotions){
    // Prefer the unified implementation from script.js if available
    if (typeof window.savePromotions === 'function' && window.savePromotions !== savePromotions) {
        window.savePromotions(promotions);
        return;
    }
    localStorage.setItem(STORAGE_KEYS.PROMOTIONS, JSON.stringify(promotions));
    if (typeof setStoredData === 'function') {
        setStoredData(STORAGE_KEYS.PROMOTIONS, promotions).catch(()=>{});
    }
}

function loadAdminPromotions(){
    const list = document.getElementById('adminPromotionsList');
    if(!list) return;
    const promotions = getPromotions();
    if(promotions.length === 0){
        list.innerHTML = '<div class="admin-item"><p>لا توجد طلبات</p></div>';
        return;
    }
    // newest first
    promotions.sort((a,b)=> new Date(b.createdAt) - new Date(a.createdAt));
    list.innerHTML = promotions.map(req => {
        const ad = getAds().find(a=>a.id===req.adId);
        return `
            <div class="admin-item">
                <div class="admin-item-info">
                    <div class="admin-item-title">إعلان: ${ad ? ad.title : req.adId} <span class="status-badge status-${req.status==='pending'?'pending':req.status}">${req.status==='pending'?'قيد المراجعة': req.status==='approved'?'مؤكد':'مرفوض'}</span></div>
                    <div class="admin-item-meta">
                        الخطة: ${req.plan} | المدة: ${req.days} يوم | السعر: ${req.price} د.ع | المعلن: ${req.name} | الهاتف: ${req.phone} | التاريخ: ${new Date(req.createdAt).toLocaleDateString('ar')}
                    </div>
                </div>
                <div class="admin-item-actions">
                    ${req.status==='pending' ? `
                        <button class="btn-small btn-approve" onclick="approvePromotion('${req.id}')">تأكيد</button>
                        <button class="btn-small btn-reject" onclick="rejectPromotion('${req.id}')">رفض</button>
                    `: ''}
                </div>
            </div>
        `;
    }).join('');
}

function approvePromotion(promoId){
    const promotions = getPromotions();
    const idx = promotions.findIndex(p=>p.id===promoId);
    if(idx===-1) return;
    promotions[idx].status = 'approved';
    savePromotions(promotions);

    // Boost ad
    const ads = getAds();
    const adIdx = ads.findIndex(a=>a.id===promotions[idx].adId);
    if(adIdx!==-1){
        const days = parseInt(promotions[idx].days) || 3;
        const until = new Date();
        until.setDate(until.getDate()+days);
        ads[adIdx].promotedPlan = promotions[idx].plan;
        ads[adIdx].promotedUntil = until.toISOString();
        saveAds(ads);
        try { pushNotification(ads[adIdx].userId, 'تم تأكيد ترويج إعلانك.', { type: 'ad', targetId: ads[adIdx].id }); } catch(e){}
    }

    loadAdminPromotions();
    showNotification('تم تأكيد الترويج', 'success');
    notifySiteUpdate('ads');
}

function rejectPromotion(promoId){
    const promotions = getPromotions();
    const idx = promotions.findIndex(p=>p.id===promoId);
    if(idx===-1) return;
    promotions[idx].status = 'rejected';
    savePromotions(promotions);
    loadAdminPromotions();
    showNotification('تم رفض طلب الترويج', 'success');
    const ad = getAds().find(a=>a.id===promotions[idx].adId);
    if (ad){ try { pushNotification(ad.userId, 'تم رفض طلب ترويج إعلانك.', { type: 'ad', targetId: ad.id }); } catch(e){} }
}

function filterUsersAdmin() {
    const searchTerm = document.getElementById('searchUsersAdmin').value;
    const filterStatus = document.getElementById('filterUsersStatus').value;
    loadAdminUsers(searchTerm, filterStatus);
}

function suspendUser(userId) {
    if (!confirm('هل أنت متأكد من تعطيل هذا المستخدم؟')) return;
    
    const users = getUsers();
    const userIndex = users.findIndex(u => u.id === userId);
    if (userIndex !== -1) {
        users[userIndex].suspended = true;
        users[userIndex].suspendedAt = new Date().toISOString();
        saveUsers(users);
        loadAdminUsers();
        showNotification('تم تعطيل المستخدم بنجاح', 'success');
        notifySiteUpdate('users');
        try { pushNotification(userId, 'تم تعطيل حسابك. يرجى التواصل مع الدعم للمساعدة.'); } catch(e){}
    }
}

function activateUser(userId) {
    if (!confirm('هل أنت متأكد من تفعيل هذا المستخدم؟')) return;
    
    const users = getUsers();
    const userIndex = users.findIndex(u => u.id === userId);
    if (userIndex !== -1) {
        users[userIndex].suspended = false;
        delete users[userIndex].suspendedAt;
        saveUsers(users);
        loadAdminUsers();
        showNotification('تم تفعيل المستخدم بنجاح', 'success');
        notifySiteUpdate('users');
        try { pushNotification(userId, 'تم تفعيل حسابك ويمكنك المتابعة.'); } catch(e){}
    }
}

function searchUsersAdmin() {
    const searchTerm = document.getElementById('searchUsersAdmin').value;
    const filterStatus = document.getElementById('filterUsersStatus').value;
    loadAdminUsers(searchTerm, filterStatus);
}

function deleteUser(userId) {
    if (!confirm('هل أنت متأكد من حذف هذا المستخدم؟ سيتم حذف جميع إعلاناته أيضاً.')) return;
    
    const users = getUsers();
    const filteredUsers = users.filter(u => u.id !== userId);
    saveUsers(filteredUsers);
    
    // Delete user's ads
    const ads = getAds();
    const filteredAds = ads.filter(a => a.userId !== userId);
    saveAds(filteredAds);
    
    loadAdminUsers();
    loadAdminStats();
    showNotification('تم حذف المستخدم وإعلاناته بنجاح', 'success');
    notifySiteUpdate('ads'); // Notify site to update
}

function loadAdminCategories() {
    const categories = getCategories();
    const categoriesList = document.getElementById('adminCategoriesList');
    if (!categoriesList) return;
    
    if (categories.length === 0) {
        categoriesList.innerHTML = '<div class="admin-item"><p>لا توجد فئات</p></div>';
        return;
    }
    
    let html = '';
    const mainCategories = categories.filter(c => c.isMain === true);
    
    mainCategories.forEach(cat => {
        const isImage = cat.icon && (cat.icon.startsWith('data:image') || cat.icon.startsWith('http'));
        const iconHtml = isImage ? `<img class=\"category-icon-large-img\" src=\"${cat.icon}\" alt=\"${cat.nameAr}\">` : `<span class=\"category-icon-large\">${cat.icon || '📦'}</span>`;
        html += `
            <div class="admin-item category-main-item">
                <div class="admin-item-info">
                    <div class="admin-item-title">
                        ${iconHtml}
                        ${cat.nameAr}
                        ${cat.subcategories && cat.subcategories.length > 0 ? `<span class="subcategory-count">(${cat.subcategories.length} أقسام فرعية)</span>` : ''}
                    </div>
                    <div class="admin-item-meta">الكود: ${cat.nameEn} | المعرف: ${cat.id}</div>
                    ${cat.subcategories && cat.subcategories.length > 0 ? `
                        <div class="subcategories-list">
                            ${cat.subcategories.map(subCat => `
                                <div class="subcategory-item">
                                    <span>└─ ${subCat.nameAr}</span>
                                    <span class="subcategory-code">${subCat.nameEn}</span>
                                    <button class="btn-small btn-delete" onclick="deleteSubcategory('${cat.id}', '${subCat.id}')">حذف</button>
                                </div>
                            `).join('')}
                        </div>
                    ` : ''}
                </div>
                <div class="admin-item-actions">
                    <button class="btn-small btn-edit" onclick="showEditCategoryModal('${cat.id}')">تعديل</button>
                    <button class="btn-small btn-approve" onclick="showAddSubcategoryModal('${cat.id}')">إضافة قسم فرعي</button>
                    <button class="btn-small btn-delete" onclick="deleteCategory('${cat.id}')">حذف</button>
                </div>
            </div>
        `;
    });
    
    categoriesList.innerHTML = html;
}

function deleteSubcategory(mainCategoryId, subcategoryId) {
    if (!confirm('هل أنت متأكد من حذف هذا القسم الفرعي؟')) return;
    
    const categories = getCategories();
    const mainCategory = categories.find(c => c.id === mainCategoryId);
    
    if (mainCategory && mainCategory.subcategories) {
        mainCategory.subcategories = mainCategory.subcategories.filter(sc => sc.id !== subcategoryId);
        
        // Update ads that use this subcategory
        const ads = getAds();
        ads.forEach(ad => {
            if (ad.category === subcategoryId) {
                ad.category = mainCategoryId; // Fallback to main category
            }
        });
        saveAds(ads);
        
        saveCategories(categories);
        loadAdminCategories();
        showNotification('تم حذف القسم الفرعي بنجاح', 'success');
        notifySiteUpdate('categories');
    }
}

function showAddCategoryModal() {
    document.getElementById('addCategoryModal').style.display = 'block';
    const fileInp = document.getElementById('categoryIconFile');
    const preview = document.getElementById('categoryIconPreview');
    if (fileInp) fileInp.value = '';
    if (preview) { preview.src = ''; preview.style.display = 'none'; }
}

function showEditCategoryModal(categoryId) {
    const categories = getCategories();
    const category = categories.find(c => c.id === categoryId);
    
    if (!category) return;
    
    document.getElementById('categoryNameAr').value = category.nameAr;
    document.getElementById('categoryNameEn').value = category.nameEn;
    // If icon is an image (data URL or http), don't prefill emoji field
    const isImageIcon = category.icon && (category.icon.startsWith('data:image') || category.icon.startsWith('http'));
    document.getElementById('categoryIcon').value = isImageIcon ? '' : (category.icon || '');
    const fileInp = document.getElementById('categoryIconFile');
    if (fileInp) fileInp.value = '';
    const preview = document.getElementById('categoryIconPreview');
    if (preview){
        if (isImageIcon){
            preview.src = category.icon;
            preview.style.display = 'inline-block';
        } else {
            preview.src = '';
            preview.style.display = 'none';
        }
    }
    document.getElementById('editCategoryId').value = categoryId;
    
    // Change form action
    const form = document.getElementById('addCategoryForm');
    form.onsubmit = handleEditCategory;
    
    // Change modal title
    const modal = document.getElementById('addCategoryModal');
    modal.querySelector('h3').textContent = 'تعديل الفئة';
    modal.querySelector('button[type="submit"]').textContent = 'حفظ التغييرات';
    
    document.getElementById('addCategoryModal').style.display = 'block';
}

function handleEditCategory(event) {
    event.preventDefault();
    const categoryId = document.getElementById('editCategoryId').value;
    const nameAr = document.getElementById('categoryNameAr').value;
    const nameEn = document.getElementById('categoryNameEn').value;
    const emojiIcon = document.getElementById('categoryIcon').value;
    const fileInput = document.getElementById('categoryIconFile');
    
    const categories = getCategories();
    const categoryIndex = categories.findIndex(c => c.id === categoryId);
    
    if (categoryIndex === -1) {
        showNotification('الفئة غير موجودة', 'error');
        return;
    }
    
    const applyAndSave = (iconValue) => {
        categories[categoryIndex].nameAr = nameAr;
        categories[categoryIndex].nameEn = nameEn;
        if (iconValue) {
            categories[categoryIndex].icon = iconValue;
        } else if (emojiIcon) {
            categories[categoryIndex].icon = emojiIcon;
        }
        saveCategories(categories);
        closeModal('addCategoryModal');
        loadAdminCategories();
        // Reset form to Add mode
        const form = document.getElementById('addCategoryForm');
        form.onsubmit = handleAddCategory;
        const modal = document.getElementById('addCategoryModal');
        modal.querySelector('h3').textContent = 'إضافة فئة جديدة';
        modal.querySelector('button[type="submit"]').textContent = 'إضافة الفئة';
        form.reset();
        const preview = document.getElementById('categoryIconPreview');
        if (preview){ preview.src=''; preview.style.display='none'; }
        showNotification('تم تحديث الفئة بنجاح', 'success');
        updateCategoryFilters();
        notifySiteUpdate('categories');
    };

    // If a file is selected, read it as Data URL, else use emoji
    const file = fileInput && fileInput.files && fileInput.files[0];
    if (file && file.type && file.type.startsWith('image/')){
        const reader = new FileReader();
        reader.onload = (e) => applyAndSave(e.target.result);
        reader.readAsDataURL(file);
        return;
    }
    applyAndSave(emojiIcon || '📦');
}

function handleAddCategory(event) {
    event.preventDefault();
    const nameAr = document.getElementById('categoryNameAr').value;
    const nameEn = document.getElementById('categoryNameEn').value;
    const emojiIcon = document.getElementById('categoryIcon').value;
    const fileInput = document.getElementById('categoryIconFile');
    
    const categories = getCategories();
    const categoryExists = categories.find(c => c.id === nameEn || c.nameEn === nameEn);
    
    if (categoryExists) {
        showNotification('هذه الفئة موجودة بالفعل', 'error');
        return;
    }
    
    const finalize = (iconValue) => {
        const newCategory = {
            id: nameEn,
            nameAr: nameAr,
            nameEn: nameEn,
            icon: iconValue || '📦',
            isMain: true,
            subcategories: []
        };
        categories.push(newCategory);
        saveCategories(categories);
        closeModal('addCategoryModal');
        loadAdminCategories();
        document.getElementById('addCategoryForm').reset();
        const preview = document.getElementById('categoryIconPreview');
        if (preview){ preview.src=''; preview.style.display='none'; }
        showNotification('تم إضافة الفئة بنجاح', 'success');
        updateCategoryFilters();
        notifySiteUpdate('categories');
    };

    const file = fileInput && fileInput.files && fileInput.files[0];
    if (file && file.type && file.type.startsWith('image/')){
        const reader = new FileReader();
        reader.onload = (e) => finalize(e.target.result);
        reader.readAsDataURL(file);
        return;
    }
    finalize(emojiIcon);
}

function showAddSubcategoryModal(mainCategoryId) {
    document.getElementById('subcategoryMainCategoryId').value = mainCategoryId;
    document.getElementById('addSubcategoryModal').style.display = 'block';
}

function handleAddSubcategory(event) {
    event.preventDefault();
    const mainCategoryId = document.getElementById('subcategoryMainCategoryId').value;
    const nameAr = document.getElementById('subcategoryNameAr').value;
    const nameEn = document.getElementById('subcategoryNameEn').value;
    
    const categories = getCategories();
    const mainCategory = categories.find(c => c.id === mainCategoryId);
    
    if (!mainCategory) {
        showNotification('القسم الرئيسي غير موجود', 'error');
        return;
    }
    
    // Check if subcategory already exists
    if (mainCategory.subcategories) {
        const exists = mainCategory.subcategories.find(sc => sc.id === `${mainCategoryId}-${nameEn}` || sc.nameEn === nameEn);
        if (exists) {
            showNotification('هذا القسم الفرعي موجود بالفعل', 'error');
            return;
        }
    } else {
        mainCategory.subcategories = [];
    }
    
    const newSubcategory = {
        id: `${mainCategoryId}-${nameEn}`,
        nameAr: nameAr,
        nameEn: nameEn
    };
    
    mainCategory.subcategories.push(newSubcategory);
    saveCategories(categories);
    
    closeModal('addSubcategoryModal');
    loadAdminCategories();
    document.getElementById('addSubcategoryForm').reset();
    showNotification('تم إضافة القسم الفرعي بنجاح', 'success');
    
    // Update category filters
    updateCategoryFilters();
    notifySiteUpdate('categories');
}

function deleteCategory(categoryId) {
    if (!confirm('هل أنت متأكد من حذف هذه الفئة؟ سيتم حذف جميع الإعلانات المرتبطة بها أيضاً.')) return;
    
    const categories = getCategories();
    const filteredCategories = categories.filter(c => c.id !== categoryId);
    saveCategories(filteredCategories);
    
    // Also update ads that use this category
    const ads = getAds();
    ads.forEach(ad => {
        if (ad.category === categoryId) {
            ad.category = 'other'; // Set to default category
        }
    });
    saveAds(ads);
    
    loadAdminCategories();
    showNotification('تم حذف الفئة بنجاح', 'success');
    updateCategoryFilters();
    notifySiteUpdate('categories'); // Notify site to update
}

function updateCategoryFilters() {
    // This function updates category dropdowns across the site
    // It will be called after category changes
    const categories = getCategories();
    const mainCategories = categories.filter(c => c.isMain === true);
    
    // Update admin filter
    const adminFilter = document.getElementById('filterAdsCategory');
    if (adminFilter) {
        const currentValue = adminFilter.value;
        let optionsHtml = '<option value="all">جميع الفئات</option>';
        
        mainCategories.forEach(cat => {
            optionsHtml += `<option value="${cat.id}">${cat.icon || ''} ${cat.nameAr}</option>`;
            if (cat.subcategories) {
                cat.subcategories.forEach(subCat => {
                    optionsHtml += `<option value="${subCat.id}">  └─ ${subCat.nameAr}</option>`;
                });
            }
        });
        
        adminFilter.innerHTML = optionsHtml;
        adminFilter.value = currentValue;
    }
    
    // Note: In a real application, you'd update all category dropdowns across all pages
}

function generateReport() {
    const dateFrom = document.getElementById('reportDateFrom').value;
    const dateTo = document.getElementById('reportDateTo').value;
    const ads = getAds();
    const users = getUsers();
    
    let filteredAds = [...ads];
    
    if (dateFrom) {
        filteredAds = filteredAds.filter(ad => new Date(ad.createdAt) >= new Date(dateFrom));
    }
    
    if (dateTo) {
        filteredAds = filteredAds.filter(ad => new Date(ad.createdAt) <= new Date(dateTo + 'T23:59:59'));
    }
    
    const totalAds = filteredAds.length;
    const activeAds = filteredAds.filter(a => a.status === 'active').length;
    const pendingAds = filteredAds.filter(a => a.status === 'pending').length;
    const rejectedAds = filteredAds.filter(a => a.status === 'rejected').length;
    
    // Category breakdown
    const categoryBreakdown = {};
    filteredAds.forEach(ad => {
        categoryBreakdown[ad.category] = (categoryBreakdown[ad.category] || 0) + 1;
    });
    
    const reportResults = document.getElementById('reportResults');
    reportResults.innerHTML = `
        <h3>نتائج التقرير</h3>
        <div class="admin-stats" style="margin-top: 1rem;">
            <div class="stat-card">
                <h3>${totalAds}</h3>
                <p>إجمالي الإعلانات</p>
            </div>
            <div class="stat-card">
                <h3>${activeAds}</h3>
                <p>إعلانات نشطة</p>
            </div>
            <div class="stat-card">
                <h3>${pendingAds}</h3>
                <p>قيد المراجعة</p>
            </div>
            <div class="stat-card">
                <h3>${rejectedAds}</h3>
                <p>مرفوضة</p>
            </div>
        </div>
        <h4 style="margin-top: 2rem;">التوزيع حسب الفئات:</h4>
        <div style="margin-top: 1rem;">
            ${Object.entries(categoryBreakdown).map(([cat, count]) => `
                <p><strong>${getCategoryName(cat)}:</strong> ${count} إعلان</p>
            `).join('')}
        </div>
    `;
}

function loadSettings() {
    const settings = getSettings();
    const siteNameInput = document.getElementById('siteName');
    const supportEmailInput = document.getElementById('supportEmail');
    const supportPhoneInput = document.getElementById('supportPhone');
    const requireApprovalInput = document.getElementById('requireApproval');
    const allowRegistrationInput = document.getElementById('allowRegistration');
    
    if (siteNameInput) siteNameInput.value = settings.siteName || 'السوق المفتوح';
    if (supportEmailInput) supportEmailInput.value = settings.supportEmail || 'support@example.com';
    if (supportPhoneInput) supportPhoneInput.value = settings.supportPhone || '1234567890';
    if (requireApprovalInput) requireApprovalInput.checked = settings.requireApproval !== false;
    if (allowRegistrationInput) allowRegistrationInput.checked = settings.allowRegistration !== false;
    
    // Load additional settings if they exist
    const siteColorInput = document.getElementById('siteColor');
    const siteTextColorInput = document.getElementById('siteTextColor');
    const siteLogoInput = document.getElementById('siteLogo');
    const badgeUrlInput = document.getElementById('badgeUrl');
    const bannerUrlInput = document.getElementById('bannerUrl');
    const siteDescriptionInput = document.getElementById('siteDescription');
    const siteBgVideoUrlInput = document.getElementById('siteBgVideoUrl');
    const adsPerPageInput = document.getElementById('adsPerPage');
    const enableMessagesInput = document.getElementById('enableMessages');
    const enableNotificationsInput = document.getElementById('enableNotifications');
    const enableSavedAdsInput = document.getElementById('enableSavedAds');
    const enableFavoritesInput = document.getElementById('enableFavorites');
    
    if (siteColorInput) siteColorInput.value = settings.siteColor || '#ff6b35';
    if (siteTextColorInput) siteTextColorInput.value = settings.siteTextColor || '#222222';
    if (siteLogoInput) siteLogoInput.value = settings.siteLogo || '';
    if (badgeUrlInput) badgeUrlInput.value = settings.badgeUrl || '';
    if (bannerUrlInput) bannerUrlInput.value = settings.bannerUrl || '';
    if (siteDescriptionInput) siteDescriptionInput.value = settings.siteDescription || '';
    if (siteBgVideoUrlInput) siteBgVideoUrlInput.value = settings.siteBackgroundVideo || '';
    if (adsPerPageInput) adsPerPageInput.value = settings.adsPerPage || 12;
    if (enableMessagesInput) enableMessagesInput.checked = settings.enableMessages !== false;
    if (enableNotificationsInput) enableNotificationsInput.checked = settings.enableNotifications !== false;
    if (enableSavedAdsInput) enableSavedAdsInput.checked = settings.enableSavedAds !== false;
    if (enableFavoritesInput) enableFavoritesInput.checked = settings.enableFavorites !== false;

    // Banner slider admin controls
    const sliderList = document.getElementById('sliderList');
    const sliderFiles = document.getElementById('sliderFiles');
    if (sliderList) {
        renderAdminSliderList(settings.bannerSlider || []);
    }
    if (sliderFiles) {
        sliderFiles.onchange = handleSliderFilesChange;
    }
}

// ===== Banner Slider (Admin UI helpers) =====
function renderAdminSliderList(items) {
    const list = document.getElementById('sliderList');
    if (!list) return;
    if (!Array.isArray(items)) items = [];
    if (items.length === 0) {
        list.innerHTML = '<div class="admin-item"><p>لا توجد صور في السلايدر</p></div>';
        list.dataset.items = JSON.stringify([]);
        return;
    }
    list.innerHTML = items.map((it, idx) => {
        const type = it.type || (typeof it.src === 'string' && /^data:video\//i.test(it.src) ? 'video' : 'image');
        const thumb = type === 'video'
            ? `<video class=\"admin-ad-thumb\" src=\"${it.src}\" muted playsinline></video>`
            : `<img class=\"admin-ad-thumb\" src=\"${it.src}\" alt=\"slide ${idx+1}\">`;
        const title = type === 'video' ? `فيديو #${idx+1}` : `صورة #${idx+1}`;
        return `
        <div class="admin-item">
            <div class="admin-item-image">${thumb}</div>
            <div class="admin-item-info">
                <div class="admin-item-title">${title}</div>
                <div class="admin-item-meta">${(it.src||'').slice(0,80)}</div>
            </div>
            <div class="admin-item-actions">
                <button class="btn-small" onclick="moveSliderItem(${idx}, -1)">↑</button>
                <button class="btn-small" onclick="moveSliderItem(${idx}, 1)">↓</button>
                <button class="btn-small btn-delete" onclick="removeSliderItem(${idx})">حذف</button>
            </div>
        </div>`;
    }).join('');
    list.dataset.items = JSON.stringify(items);
}

function currentAdminSliderItems() {
    const list = document.getElementById('sliderList');
    if (!list) return [];
    try { return JSON.parse(list.dataset.items || '[]') || []; } catch(e){ return []; }
}

function setAdminSliderItems(items) { renderAdminSliderList(items); }

function handleSliderFilesChange(e){
    const files = Array.from((e.target && e.target.files) || []);
    if (files.length === 0) return;
    Promise.all(files.map(file => new Promise(res => {
        const r = new FileReader();
        r.onload = ev => res({ src: ev.target.result, type: file.type && file.type.startsWith('video/') ? 'video' : 'image' });
        r.onerror = () => res(null);
        r.readAsDataURL(file);
    }))).then(results => {
        const items = currentAdminSliderItems();
        results.filter(Boolean).forEach(r => items.push({ src: r.src, type: r.type }));
        setAdminSliderItems(items);
        e.target.value = '';
    });
}

function addSliderUrl(){
    const inp = document.getElementById('sliderUrlInput');
    if (!inp || !inp.value) return;
    const url = inp.value.trim();
    const isImage = /^https?:.*\.(png|jpe?g|gif|webp)$/i.test(url) || /^data:image\//i.test(url);
    const isVideo = /^https?:.*\.(mp4|webm|ogg)$/i.test(url) || /^data:video\//i.test(url);
    if (!isImage && !isVideo) { alert('الرجاء إدخال رابط صورة/فيديو صالح'); return; }
    const items = currentAdminSliderItems();
    items.push({ src: url, type: isVideo ? 'video' : 'image' });
    setAdminSliderItems(items);
    inp.value = '';
}

function removeSliderItem(index){
    const items = currentAdminSliderItems();
    items.splice(index, 1);
    setAdminSliderItems(items);
}

function moveSliderItem(index, delta){
    const items = currentAdminSliderItems();
    const newIndex = index + delta;
    if (newIndex < 0 || newIndex >= items.length) return;
    const [it] = items.splice(index, 1);
    items.splice(newIndex, 0, it);
    setAdminSliderItems(items);
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
        
        // Reset add category form if closing that modal
        if (modalId === 'addCategoryModal') {
            const form = document.getElementById('addCategoryForm');
            if (form) {
                form.onsubmit = handleAddCategory;
                form.reset();
                const modalTitle = modal.querySelector('h3');
                const submitBtn = modal.querySelector('button[type="submit"]');
                if (modalTitle) modalTitle.textContent = 'إضافة فئة جديدة';
                if (submitBtn) submitBtn.textContent = 'إضافة الفئة';
                document.getElementById('editCategoryId').value = '';
            }
        }
        
        // Reset add country form if closing that modal
        if (modalId === 'addCountryModal') {
            const form = document.getElementById('addCountryForm');
            if (form) {
                form.onsubmit = handleAddCountry;
                form.reset();
                const modalTitle = modal.querySelector('h3');
                const submitBtn = modal.querySelector('button[type="submit"]');
                if (modalTitle) modalTitle.textContent = 'إضافة دولة جديدة';
                if (submitBtn) submitBtn.textContent = 'إضافة الدولة';
                document.getElementById('editCountryId').value = '';
            }
        }
        
        // Reset add payment method form if closing that modal
        if (modalId === 'addPaymentMethodModal') {
            const form = document.getElementById('addPaymentMethodForm');
            if (form) {
                form.onsubmit = handleAddPaymentMethod;
                form.reset();
                const modalTitle = modal.querySelector('h3');
                const submitBtn = modal.querySelector('button[type="submit"]');
                if (modalTitle) modalTitle.textContent = 'إضافة طريقة دفع جديدة';
                if (submitBtn) submitBtn.textContent = 'إضافة طريقة الدفع';
                document.getElementById('editPaymentMethodId').value = '';
            }
        }
    }
}

// =========================
// Countries Management
// =========================
function loadAdminCountries() {
    const countries = getCountries();
    const countriesList = document.getElementById('adminCountriesList');
    if (!countriesList) return;
    
    if (countries.length === 0) {
        countriesList.innerHTML = '<div class="admin-item"><p>لا توجد دول</p></div>';
        return;
    }
    
    countriesList.innerHTML = countries.map(country => {
        const statusBadge = country.enabled !== false
            ? '<span class="status-badge status-active">مفعّلة</span>'
            : '<span class="status-badge status-rejected">معطّلة</span>';
        
        return `
            <div class="admin-item">
                <div class="admin-item-info">
                    <div class="admin-item-title">${country.nameAr} (${country.nameEn}) ${statusBadge}</div>
                    <div class="admin-item-meta">
                        رمز الدولة: ${country.id} | العملة: ${country.currency} (${country.currencyCode})
                    </div>
                </div>
                <div class="admin-item-actions">
                    <button class="btn-small btn-edit" onclick="showEditCountryModal('${country.id}')">تعديل</button>
                    <button class="btn-small ${country.enabled !== false ? 'btn-reject' : 'btn-approve'}" 
                        onclick="toggleCountryStatus('${country.id}')">
                        ${country.enabled !== false ? 'تعطيل' : 'تفعيل'}
                    </button>
                    <button class="btn-small btn-delete" onclick="deleteCountry('${country.id}')">حذف</button>
                </div>
            </div>
        `;
    }).join('');
}

function showAddCountryModal() {
    document.getElementById('addCountryModal').style.display = 'block';
    document.getElementById('addCountryForm').reset();
    document.getElementById('editCountryId').value = '';
    const modal = document.getElementById('addCountryModal');
    modal.querySelector('h3').textContent = 'إضافة دولة جديدة';
    modal.querySelector('button[type="submit"]').textContent = 'إضافة الدولة';
    const form = document.getElementById('addCountryForm');
    form.onsubmit = handleAddCountry;
}

function showEditCountryModal(countryId) {
    const countries = getCountries();
    const country = countries.find(c => c.id === countryId);
    
    if (!country) return;
    
    document.getElementById('editCountryId').value = country.id;
    document.getElementById('countryNameAr').value = country.nameAr;
    document.getElementById('countryNameEn').value = country.nameEn;
    document.getElementById('countryCode').value = country.id;
    document.getElementById('countryCurrency').value = country.currency;
    document.getElementById('countryCurrencyCode').value = country.currencyCode;
    document.getElementById('countryEnabled').checked = country.enabled !== false;
    
    const modal = document.getElementById('addCountryModal');
    modal.querySelector('h3').textContent = 'تعديل الدولة';
    modal.querySelector('button[type="submit"]').textContent = 'حفظ التغييرات';
    const form = document.getElementById('addCountryForm');
    form.onsubmit = handleEditCountry;
    
    document.getElementById('addCountryModal').style.display = 'block';
}

function handleAddCountry(event) {
    event.preventDefault();
    const nameAr = document.getElementById('countryNameAr').value;
    const nameEn = document.getElementById('countryNameEn').value;
    const code = document.getElementById('countryCode').value.toLowerCase().trim();
    const currency = document.getElementById('countryCurrency').value;
    const currencyCode = document.getElementById('countryCurrencyCode').value.toUpperCase().trim();
    const enabled = document.getElementById('countryEnabled').checked;
    
    const countries = getCountries();
    const countryExists = countries.find(c => c.id === code);
    
    if (countryExists) {
        showNotification('هذه الدولة موجودة بالفعل', 'error');
        return;
    }
    
    const newCountry = {
        id: code,
        nameAr: nameAr,
        nameEn: nameEn,
        currency: currency,
        currencyCode: currencyCode,
        enabled: enabled
    };
    
    countries.push(newCountry);
    saveCountries(countries);
    closeModal('addCountryModal');
    loadAdminCountries();
    showNotification('تم إضافة الدولة بنجاح', 'success');
}

function handleEditCountry(event) {
    event.preventDefault();
    const countryId = document.getElementById('editCountryId').value;
    const nameAr = document.getElementById('countryNameAr').value;
    const nameEn = document.getElementById('countryNameEn').value;
    const code = document.getElementById('countryCode').value.toLowerCase().trim();
    const currency = document.getElementById('countryCurrency').value;
    const currencyCode = document.getElementById('countryCurrencyCode').value.toUpperCase().trim();
    const enabled = document.getElementById('countryEnabled').checked;
    
    const countries = getCountries();
    const countryIndex = countries.findIndex(c => c.id === countryId);
    
    if (countryIndex === -1) {
        showNotification('الدولة غير موجودة', 'error');
        return;
    }
    
    // Check if code changed and new code already exists
    if (code !== countryId) {
        const codeExists = countries.find(c => c.id === code && c.id !== countryId);
        if (codeExists) {
            showNotification('رمز الدولة هذا مستخدم بالفعل', 'error');
            return;
        }
    }
    
    countries[countryIndex].id = code;
    countries[countryIndex].nameAr = nameAr;
    countries[countryIndex].nameEn = nameEn;
    countries[countryIndex].currency = currency;
    countries[countryIndex].currencyCode = currencyCode;
    countries[countryIndex].enabled = enabled;
    
    saveCountries(countries);
    closeModal('addCountryModal');
    loadAdminCountries();
    showNotification('تم تحديث الدولة بنجاح', 'success');
}

function toggleCountryStatus(countryId) {
    const countries = getCountries();
    const countryIndex = countries.findIndex(c => c.id === countryId);
    
    if (countryIndex === -1) return;
    
    countries[countryIndex].enabled = !(countries[countryIndex].enabled !== false);
    saveCountries(countries);
    loadAdminCountries();
    showNotification(`تم ${countries[countryIndex].enabled ? 'تفعيل' : 'تعطيل'} الدولة بنجاح`, 'success');
}

function deleteCountry(countryId) {
    if (!confirm('هل أنت متأكد من حذف هذه الدولة؟')) return;
    
    const countries = getCountries();
    const filteredCountries = countries.filter(c => c.id !== countryId);
    saveCountries(filteredCountries);
    
    loadAdminCountries();
    showNotification('تم حذف الدولة بنجاح', 'success');
}

// =========================
// Payment Methods Management
// =========================
function loadAdminPaymentMethods() {
    const methods = getPaymentMethods();
    const methodsList = document.getElementById('adminPaymentMethodsList');
    if (!methodsList) return;
    
    if (methods.length === 0) {
        methodsList.innerHTML = '<div class="admin-item"><p>لا توجد طرق دفع</p></div>';
        return;
    }
    
    methodsList.innerHTML = methods.map(method => {
        const statusBadge = method.enabled
            ? '<span class="status-badge status-active">مفعّلة</span>'
            : '<span class="status-badge status-rejected">معطّلة</span>';
        
        const typeBadge = method.type === 'card'
            ? '<span class="status-badge" style="background:#4CAF50;">بطاقة</span>'
            : '<span class="status-badge" style="background:#2196F3;">بوابة دفع</span>';
        
        return `
            <div class="admin-item">
                <div class="admin-item-info">
                    <div class="admin-item-title">
                        ${method.icon || '💳'} ${method.nameAr} (${method.nameEn}) ${statusBadge} ${typeBadge}
                    </div>
                    <div class="admin-item-meta">
                        رمز: ${method.id} | ${method.account ? `الحساب: ${method.account}` : 'لا يوجد حساب'}
                    </div>
                </div>
                <div class="admin-item-actions">
                    <button class="btn-small btn-edit" onclick="showEditPaymentMethodModal('${method.id}')">تعديل</button>
                    <button class="btn-small ${method.enabled ? 'btn-reject' : 'btn-approve'}" 
                        onclick="togglePaymentMethodStatus('${method.id}')">
                        ${method.enabled ? 'تعطيل' : 'تفعيل'}
                    </button>
                    <button class="btn-small btn-delete" onclick="deletePaymentMethod('${method.id}')">حذف</button>
                </div>
            </div>
        `;
    }).join('');
}

function showAddPaymentMethodModal() {
    document.getElementById('addPaymentMethodModal').style.display = 'block';
    document.getElementById('addPaymentMethodForm').reset();
    document.getElementById('editPaymentMethodId').value = '';
    const modal = document.getElementById('addPaymentMethodModal');
    modal.querySelector('h3').textContent = 'إضافة طريقة دفع جديدة';
    modal.querySelector('button[type="submit"]').textContent = 'إضافة طريقة الدفع';
    const form = document.getElementById('addPaymentMethodForm');
    form.onsubmit = handleAddPaymentMethod;
}

function showEditPaymentMethodModal(methodId) {
    const methods = getPaymentMethods();
    const method = methods.find(m => m.id === methodId);
    
    if (!method) return;
    
    document.getElementById('editPaymentMethodId').value = method.id;
    document.getElementById('paymentMethodNameAr').value = method.nameAr;
    document.getElementById('paymentMethodNameEn').value = method.nameEn;
    document.getElementById('paymentMethodCode').value = method.id;
    document.getElementById('paymentMethodType').value = method.type;
    document.getElementById('paymentMethodIcon').value = method.icon || '';
    document.getElementById('paymentMethodAccount').value = method.account || '';
    document.getElementById('paymentMethodEnabled').checked = method.enabled !== false;
    document.getElementById('paymentMethodShowInPromotion').checked = method.showInPromotion !== false;
    document.getElementById('paymentMethodShowInVerification').checked = method.showInVerification !== false;
    
    const modal = document.getElementById('addPaymentMethodModal');
    modal.querySelector('h3').textContent = 'تعديل طريقة الدفع';
    modal.querySelector('button[type="submit"]').textContent = 'حفظ التغييرات';
    const form = document.getElementById('addPaymentMethodForm');
    form.onsubmit = handleEditPaymentMethod;
    
    document.getElementById('addPaymentMethodModal').style.display = 'block';
}

function handleAddPaymentMethod(event) {
    event.preventDefault();
    const nameAr = document.getElementById('paymentMethodNameAr').value;
    const nameEn = document.getElementById('paymentMethodNameEn').value;
    const code = document.getElementById('paymentMethodCode').value.toLowerCase().trim();
    const type = document.getElementById('paymentMethodType').value;
    const icon = document.getElementById('paymentMethodIcon').value;
    const account = document.getElementById('paymentMethodAccount').value.trim();
    const enabled = document.getElementById('paymentMethodEnabled').checked;
    const showInPromotion = document.getElementById('paymentMethodShowInPromotion').checked;
    const showInVerification = document.getElementById('paymentMethodShowInVerification').checked;
    
    const methods = getPaymentMethods();
    const methodExists = methods.find(m => m.id === code);
    
    if (methodExists) {
        showNotification('طريقة الدفع هذه موجودة بالفعل', 'error');
        return;
    }
    
    const newMethod = {
        id: code,
        nameAr: nameAr,
        nameEn: nameEn,
        type: type,
        icon: icon || '💳',
        account: account,
        enabled: enabled,
        showInPromotion: showInPromotion,
        showInVerification: showInVerification
    };
    
    methods.push(newMethod);
    savePaymentMethods(methods);
    closeModal('addPaymentMethodModal');
    loadAdminPaymentMethods();
    showNotification('تم إضافة طريقة الدفع بنجاح', 'success');
}

function handleEditPaymentMethod(event) {
    event.preventDefault();
    const methodId = document.getElementById('editPaymentMethodId').value;
    const nameAr = document.getElementById('paymentMethodNameAr').value;
    const nameEn = document.getElementById('paymentMethodNameEn').value;
    const code = document.getElementById('paymentMethodCode').value.toLowerCase().trim();
    const type = document.getElementById('paymentMethodType').value;
    const icon = document.getElementById('paymentMethodIcon').value;
    const account = document.getElementById('paymentMethodAccount').value.trim();
    const enabled = document.getElementById('paymentMethodEnabled').checked;
    const showInPromotion = document.getElementById('paymentMethodShowInPromotion').checked;
    const showInVerification = document.getElementById('paymentMethodShowInVerification').checked;
    
    const methods = getPaymentMethods();
    const methodIndex = methods.findIndex(m => m.id === methodId);
    
    if (methodIndex === -1) {
        showNotification('طريقة الدفع غير موجودة', 'error');
        return;
    }
    
    // Check if code changed and new code already exists
    if (code !== methodId) {
        const codeExists = methods.find(m => m.id === code && m.id !== methodId);
        if (codeExists) {
            showNotification('رمز طريقة الدفع هذا مستخدم بالفعل', 'error');
            return;
        }
    }
    
    methods[methodIndex].id = code;
    methods[methodIndex].nameAr = nameAr;
    methods[methodIndex].nameEn = nameEn;
    methods[methodIndex].type = type;
    methods[methodIndex].icon = icon || '💳';
    methods[methodIndex].account = account;
    methods[methodIndex].enabled = enabled;
    methods[methodIndex].showInPromotion = showInPromotion;
    methods[methodIndex].showInVerification = showInVerification;
    
    savePaymentMethods(methods);
    closeModal('addPaymentMethodModal');
    loadAdminPaymentMethods();
    showNotification('تم تحديث طريقة الدفع بنجاح', 'success');
}

function togglePaymentMethodStatus(methodId) {
    const methods = getPaymentMethods();
    const methodIndex = methods.findIndex(m => m.id === methodId);
    
    if (methodIndex === -1) return;
    
    methods[methodIndex].enabled = !methods[methodIndex].enabled;
    savePaymentMethods(methods);
    loadAdminPaymentMethods();
    showNotification(`تم ${methods[methodIndex].enabled ? 'تفعيل' : 'تعطيل'} طريقة الدفع بنجاح`, 'success');
}

function deletePaymentMethod(methodId) {
    if (!confirm('هل أنت متأكد من حذف طريقة الدفع هذه؟')) return;
    
    const methods = getPaymentMethods();
    const filteredMethods = methods.filter(m => m.id !== methodId);
    savePaymentMethods(filteredMethods);
    
    loadAdminPaymentMethods();
    showNotification('تم حذف طريقة الدفع بنجاح', 'success');
}

// Close modal when clicking outside
window.onclick = function(event) {
    const modals = document.querySelectorAll('.modal');
    modals.forEach(modal => {
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    });
}

