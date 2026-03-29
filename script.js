let bookings = JSON.parse(localStorage.getItem('homestay_v10_db')) || [];
const roomsCount = 10;

// Khởi tạo Select Room R1-R10
const rSelect = document.getElementById('bk-room-id');
for(let i=1; i<=roomsCount; i++) rSelect.innerHTML += `<option value="R${i}">Phòng R${i}</option>`;

function showToast(msg, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<i class="fas ${type==='success'?'fa-check-circle':'fa-times-circle'}"></i> <span>${msg}</span>`;
    container.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; setTimeout(()=>toast.remove(), 500); }, 3500);
}

function switchTab(tab) {
    ['sec-booking', 'sec-rooms', 'sec-reports'].forEach(s => document.getElementById(s).classList.add('hidden'));
    ['btn-booking', 'btn-rooms', 'btn-reports'].forEach(b => document.getElementById(b).className = 'flex-1 py-4 text-center text-slate-500');
    document.getElementById(`sec-${tab}`).classList.remove('hidden');
    document.getElementById(`btn-${tab}`).className = 'flex-1 py-4 text-center tab-active';
    if(tab === 'rooms') renderRooms();
    if(tab === 'reports') renderReports();
}

// --- LOGIC ĐẶT PHÒNG ---
function autoCalculatePrice() {
    const cin = document.getElementById('bk-in').value;
    const cout = document.getElementById('bk-out').value;
    if(cin && cout) {
        let total = 0; let curr = new Date(cin);
        while(curr < new Date(cout)) {
            total += (curr.getDay() === 5 || curr.getDay() === 6) ? 1500000 : 1200000;
            curr.setDate(curr.getDate() + 1);
        }
        document.getElementById('bk-price').placeholder = `Tạm tính: ${total.toLocaleString()}đ`;
    }
}

function addBooking() {
    const name = document.getElementById('bk-name').value.trim();
    const cin = document.getElementById('bk-in').value;
    const cout = document.getElementById('bk-out').value;
    const rid = document.getElementById('bk-room-id').value;
    
    const today = new Date(); today.setHours(0,0,0,0);
    const dIn = new Date(cin); const dOut = new Date(cout);

    if(!name || !cin || !cout) return showToast("Vui lòng điền đủ Tên và Ngày!", "error");
    if(dIn < today) return showToast("Ngày Check-in không được ở quá khứ!", "error");
    if(dOut <= dIn) return showToast("Ngày Check-out phải sau ngày Check-in!", "error");

    const conflict = bookings.some(b => b.roomId === rid && (dIn < new Date(b.checkOut) && dOut > new Date(b.checkIn)));
    if(conflict) return showToast(`Phòng ${rid} đã có người đặt trong thời gian này!`, "error");

    let price = parseInt(document.getElementById('bk-price').value);
    if(!price) {
        price = 0; let curr = new Date(cin);
        while(curr < new Date(cout)) { price += (curr.getDay() === 5 || curr.getDay() === 6) ? 1500000 : 1200000; curr.setDate(curr.getDate() + 1); }
    }

    bookings.push({ name, phone: document.getElementById('bk-phone').value, roomId: rid, checkIn: cin, checkOut: cout, source: document.getElementById('bk-source').value, totalPrice: price, id: Date.now() });
    localStorage.setItem('homestay_v10_db', JSON.stringify(bookings));
    showToast(`Thành công! Đã đặt phòng ${rid} cho ${name}`);
    switchTab('rooms');
}

// --- TAB SƠ ĐỒ PHÒNG ---
function renderRooms() {
    const gOcc = document.getElementById('grid-occupied');
    const gOut = document.getElementById('grid-checkout');
    const gIn = document.getElementById('grid-checkin');
    gOcc.innerHTML = ''; gOut.innerHTML = ''; gIn.innerHTML = '';

    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    for(let i=1; i<=roomsCount; i++) {
        const rid = `R${i}`;
        const active = bookings.find(b => rid === b.roomId && now >= new Date(b.checkIn) && now < new Date(b.checkOut));
        const incoming = bookings.find(b => rid === b.roomId && b.checkIn === todayStr && !active);

        if(active) {
            gOcc.innerHTML += `<div class="room-card border-red-500 p-4 shadow-sm"><span class="text-xl font-black">${rid}</span><p class="font-bold truncate mt-2 text-indigo-700">${active.name}</p></div>`;
            if(active.checkOut === todayStr) {
                gOut.innerHTML += `<div class="room-card border-orange-500 p-4 shadow-sm"><span class="text-xl font-black">${rid}</span><p class="font-bold truncate mt-2 text-sm">${active.name}</p></div>`;
            }
        }
        if(incoming) {
            gIn.innerHTML += `<div class="room-card border-amber-500 p-4 shadow-sm"><span class="text-xl font-black">${rid}</span><p class="font-bold truncate mt-2 text-sm">${incoming.name}</p></div>`;
        }
    }
}

// --- TAB BÁO CÁO ---
function renderReports() {
    render7DayGrid(); // Section 1
    
    const sF = document.getElementById('stat-filter').value;
    const dF = document.getElementById('detail-filter').value;
    const today = new Date(); today.setHours(0,0,0,0);

    // Section 2: Stats
    let rev = 0; let guests = 0; let nights = 0;
    bookings.filter(b => isDateInPeriod(b.checkIn, sF)).forEach(b => {
        rev += b.totalPrice; guests++;
        nights += Math.max(1, Math.ceil((new Date(b.checkOut) - new Date(b.checkIn)) / 86400000));
    });
    document.getElementById('stat-revenue').innerText = rev.toLocaleString() + 'đ';
    document.getElementById('stat-guest-count').innerText = guests;
    const possibleNights = (sF === 'month' ? 30 : (sF === 'week' ? 7 : 1)) * roomsCount;
    document.getElementById('stat-occupancy').innerText = Math.round((nights/possibleNights)*100) + "%";

    // Section 3: Warning
    const warnList = document.getElementById('warning-list'); warnList.innerHTML = '';
    const next3 = new Date(today); next3.setDate(today.getDate() + 3);
    const warns = bookings.filter(b => { const d = new Date(b.checkIn); return d >= today && d <= next3; });
    document.getElementById('section-warning').classList.toggle('hidden', warns.length === 0);
    warns.forEach(b => warnList.innerHTML += `<div class="bg-white p-3 rounded-xl border-l-4 border-red-500 shadow-sm text-xs font-bold text-red-700">${b.checkIn}: ${b.name} (${b.roomId})</div>`);

    // Section 4: Detail
    const dBody = document.getElementById('rpt-detail-body'); dBody.innerHTML = '';
    bookings.filter(b => isDateInPeriod(b.checkIn, dF)).forEach(b => {
        const n = Math.max(1, Math.ceil((new Date(b.checkOut)-new Date(b.checkIn))/86400000));
        dBody.innerHTML += `<tr><td class="p-4 font-bold text-slate-700">${b.name}</td><td>${b.phone}</td><td class="font-bold">${b.roomId}</td><td>${b.checkIn}</td><td>${b.checkOut}</td><td>${n}</td><td class="font-bold text-indigo-700">${b.totalPrice.toLocaleString()}đ</td></tr>`;
    });
}

// SECTION 1: RENDER GRID (PHÒNG VS NGÀY)
function render7DayGrid() {
    const table = document.getElementById('table-7day-grid');
    table.innerHTML = '';
    
    // Tạo Header: Ngày (7 ngày tới)
    const headerRow = document.createElement('tr');
    headerRow.innerHTML = '<th>Ngày \\ Phòng</th>';
    const dates = [];
    for(let i=0; i<8; i++) {
        let d = new Date(); d.setDate(d.getDate() + i);
        const dStr = d.toISOString().split('T')[0];
        dates.push(dStr);
        headerRow.innerHTML += `<th>${d.toLocaleDateString('vi-VN', {day:'2-digit', month:'2-digit'})}</th>`;
    }
    table.appendChild(headerRow);

    // Tạo các Hàng: Phòng R1 - R10
    for(let r=1; r<=roomsCount; r++) {
        const rid = `R${r}`;
        const row = document.createElement('tr');
        row.innerHTML = `<td class="font-bold text-indigo-600 bg-slate-50">${rid}</td>`;
        
        dates.forEach(dateStr => {
            const dateObj = new Date(dateStr);
            // Tìm khách đang ở trong ngày này tại phòng này
            const booking = bookings.find(b => b.roomId === rid && (dateObj >= new Date(b.checkIn) && dateObj < new Date(b.checkOut)));
            if(booking) {
                row.innerHTML += `<td class="cell-booked">${booking.name}</td>`;
            } else {
                row.innerHTML += `<td>---</td>`;
            }
        });
        table.appendChild(row);
    }
}

function isDateInPeriod(dateStr, period) {
    const d = new Date(dateStr); const now = new Date();
    if(period === 'day') return d.toDateString() === now.toDateString();
    if(period === 'week') {
        const diff = now.getDate() - now.getDay() + (now.getDay() === 0 ? -6 : 1);
        const start = new Date(now.setDate(diff)); start.setHours(0,0,0,0);
        return d >= start;
    }
    return d.getMonth() === new Date().getMonth() && d.getFullYear() === new Date().getFullYear();
}

setInterval(() => {
    if(document.getElementById('current-time')) {
        document.getElementById('current-time').innerText = new Date().toLocaleString('vi-VN');
    }
}, 1000);

switchTab('booking');