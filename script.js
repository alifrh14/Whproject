// --- KONFIGURASI GUDANG ---
const RACKS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
const LEVELS = 5; // Lantai
const COLS = 10;  // Baris/Kolom

// --- DATABASE LOKAL (Disimpan di Memori Browser) ---
let warehouseData = JSON.parse(localStorage.getItem('warehouseData')) || {}; 
let productVariants = JSON.parse(localStorage.getItem('productVariants')) || ['Produk Contoh A', 'Produk Contoh B'];

// --- INIT SAAT LOAD ---
window.onload = function() {
    initDropdowns();
    renderMap();
    renderTable();
    updateProductDropdown();
};

function showTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.navbar button').forEach(el => el.classList.remove('active'));
    document.getElementById(tabId).classList.add('active');
    event.target.classList.add('active');
    if(tabId === 'tab-map') renderMap(); // Refresh map saat tab dibuka
    if(tabId === 'tab-data') renderTable();
}

// --- INISIALISASI DROPDOWN ---
function initDropdowns() {
    const rackSel = document.getElementById('rackIn');
    const levelSel = document.getElementById('levelIn');
    const colSel = document.getElementById('colIn');

    RACKS.forEach(r => rackSel.add(new Option(`Rak ${r}`, r)));
    for(let i=1; i<=LEVELS; i++) levelSel.add(new Option(`Lantai ${i}`, i));
    for(let i=1; i<=COLS; i++) colSel.add(new Option(`Baris ${i}`, i));
}

function updateProductDropdown() {
    const sel = document.getElementById('productSelect');
    sel.innerHTML = '';
    productVariants.forEach(p => sel.add(new Option(p, p)));
}

function tambahVarianBaru() {
    let nama = prompt("Masukkan Nama Produk Baru:");
    if (nama) {
        productVariants.push(nama);
        localStorage.setItem('productVariants', JSON.stringify(productVariants));
        updateProductDropdown();
        alert("Varian ditambahkan!");
    }
}

function updateLocPreview() {
    const r = document.getElementById('rackIn').value;
    const l = document.getElementById('levelIn').value;
    const c = document.getElementById('colIn').value;
    document.getElementById('targetCellPreview').innerText = `${r}-${l}-${c}`;
}

// --- FUNGSI UTAMA: INPUT BARANG ---
document.getElementById('inboundForm').onsubmit = function(e) {
    e.preventDefault();
    
    // Ambil Data
    const r = document.getElementById('rackIn').value;
    const l = document.getElementById('levelIn').value;
    const c = document.getElementById('colIn').value;
    const cellId = `${r}-${l}-${c}`; // ID Unik: A-1-1

    // Cek Apakah Cell Terisi?
    if (warehouseData[cellId]) {
        alert(`GAGAL! Lokasi ${cellId} sudah terisi oleh ${warehouseData[cellId].product}`);
        return;
    }

    // Simpan Data
    const item = {
        id: cellId,
        product: document.getElementById('productSelect').value,
        qty: document.getElementById('qty').value,
        code: document.getElementById('prodCode').value,
        shift: document.getElementById('shift').value,
        timestamp: new Date().toLocaleString()
    };

    warehouseData[cellId] = item;
    saveData();
    alert(`Berhasil! Barang disimpan di ${cellId}`);
    renderMap();
    e.target.reset();
    updateLocPreview();
};

// --- FUNGSI MAPPING VISUAL ---
function renderMap() {
    const container = document.getElementById('warehouseMap');
    container.innerHTML = ''; // Reset

    RACKS.forEach(rack => {
        let rackHtml = `<div class="rack-container"><div class="rack-title">RAK ${rack}</div><div class="rack-levels">`;
        
        for (let l = 1; l <= LEVELS; l++) {
            rackHtml += `<div class="level-row">`;
            for (let c = 1; c <= COLS; c++) {
                let cellId = `${rack}-${l}-${c}`;
                let isFilled = warehouseData[cellId] ? 'filled' : '';
                let info = isFilled ? `${warehouseData[cellId].product} (${warehouseData[cellId].qty})` : 'Kosong';
                
                rackHtml += `<div class="cell ${isFilled}" onclick="alert('Info Cell ${cellId}:\\n${info}')" data-info="${info}">${l}.${c}</div>`;
            }
            rackHtml += `</div>`; // Tutup Level Row
        }
        
        rackHtml += `</div></div>`; // Tutup Rack
        container.innerHTML += rackHtml;
    });
}

// --- FUNGSI RELOKASI & OUTBOUND ---
function prosesPindah() {
    let src = document.getElementById('moveSource').value.trim().toUpperCase();
    let dst = document.getElementById('moveDest').value.trim().toUpperCase();

    if (!warehouseData[src]) { alert("Lokasi ASAL kosong!"); return; }
    if (warehouseData[dst]) { alert("Lokasi TUJUAN sudah terisi!"); return; }

    // Pindahkan
    warehouseData[dst] = warehouseData[src];
    warehouseData[dst].id = dst; // Update ID
    delete warehouseData[src];
    
    saveData();
    alert(`Sukses memindahkan dari ${src} ke ${dst}`);
    renderMap();
}

function prosesKeluar() {
    let src = document.getElementById('outSource').value.trim().toUpperCase();
    if (!warehouseData[src]) { alert("Lokasi tersebut sudah kosong!"); return; }
    
    if(confirm(`Yakin mengeluarkan ${warehouseData[src].product} dari ${src}?`)) {
        delete warehouseData[src];
        saveData();
        alert("Barang berhasil dikeluarkan.");
        renderMap();
    }
}

// --- FUNGSI DATA & EXPORT ---
function renderTable() {
    const tbody = document.getElementById('stockTableBody');
    tbody.innerHTML = '';
    
    // Sort keys agar urut A-J
    Object.keys(warehouseData).sort().forEach(key => {
        let item = warehouseData[key];
        let row = `<tr>
            <td>${item.id}</td>
            <td>${item.product}</td>
            <td>${item.qty}</td>
            <td>${item.code}</td>
            <td>${item.timestamp}<br>Shift ${item.shift}</td>
        </tr>`;
        tbody.innerHTML += row;
    });
}

function exportToExcel() {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "LOKASI,PRODUK,QTY,KODE_PROD,WAKTU_MASUK,SHIFT\n"; // Header

    Object.keys(warehouseData).sort().forEach(key => {
        let i = warehouseData[key];
        // Menggabungkan data dengan koma
        csvContent += `${i.id},${i.product},${i.qty},${i.code},${i.timestamp},${i.shift}\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "stok_gudang.csv");
    document.body.appendChild(link);
    link.click();
}

function saveData() {
    localStorage.setItem('warehouseData', JSON.stringify(warehouseData));
}

function resetData() {
    if(confirm("HAPUS SEMUA DATA STOK? Tidak bisa dibatalkan!")) {
        localStorage.removeItem('warehouseData');
        location.reload();
    }
}
