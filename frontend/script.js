const API_BASE = 'http://localhost:5000/api/items';

const form = document.getElementById('itemForm');
const itemsList = document.getElementById('itemsList');
const reminderDaysInput = document.getElementById('reminderDays');
const checkNowBtn = document.getElementById('checkNow');

async function requestNotificationPermission(){
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission !== 'denied'){
    const p = await Notification.requestPermission();
    return p === 'granted';
  }
  return false;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('name').value.trim();
  const purchaseDate = document.getElementById('purchaseDate').value;
  const expiryDate = document.getElementById('expiryDate').value;
  const notes = document.getElementById('notes').value.trim();
  try{
    const res = await fetch(API_BASE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, purchaseDate, expiryDate, notes })
    });
    if (!res.ok) throw new Error('Failed to add');
    form.reset();
    loadItems();
  }catch(err){ alert('Error adding item: ' + err.message); }
});

async function loadItems(){
  const res = await fetch(API_BASE);
  const items = await res.json();
  renderItems(items);
}

function formatDate(d){ const dt = new Date(d); return dt.toLocaleDateString(); }

function renderItems(items){
  itemsList.innerHTML = '';
  items.forEach(item => {
    const li = document.createElement('li');
    li.className = 'item';
    const now = new Date();
    const expiry = new Date(item.expiryDate);
    const diff = Math.ceil((expiry - now)/(1000*60*60*24));
    if(diff <= parseInt(reminderDaysInput.value)) li.classList.add('near');
    li.innerHTML = `
      <div>
        <strong>${escapeHtml(item.name)}</strong>
        <div class="meta">Purchase: ${formatDate(item.purchaseDate)} • Expires: ${formatDate(item.expiryDate)} • ${diff} day(s) left</div>
      </div>
      <div><button class="delete-btn" data-id="${item._id}">Delete</button></div>`;
    itemsList.appendChild(li);
  });
  document.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.id;
      if (!confirm('Delete this item?')) return;
      await fetch(`${API_BASE}/${id}`, { method: 'DELETE' });
      loadItems();
    });
  });
}

function escapeHtml(s){ return s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

async function checkNearExpiryAndNotify(){
  const days = parseInt(reminderDaysInput.value) || 3;
  const res = await fetch(`${API_BASE}/near-expiry?days=${days}`);
  const items = await res.json();
  if (!items || items.length === 0) return;
  const permission = await requestNotificationPermission();
  items.forEach(item => {
    const expiry = new Date(item.expiryDate);
    const diff = Math.ceil((expiry - new Date())/(1000*60*60*24));
    const title = `Expiring soon: ${item.name}`;
    const body = `${item.name} expires on ${formatDate(item.expiryDate)} (${diff} day(s) left)`;
    if (permission) new Notification(title, { body });
  });
  if(items.length > 0){ alert(`${items.length} item(s) will expire within ${days} day(s). Check the list.`); }
}

let pollingInterval = 5 * 60 * 1000;
setInterval(checkNearExpiryAndNotify, pollingInterval);
checkNowBtn.addEventListener('click', checkNearExpiryAndNotify);
window.addEventListener('load', async () => { await requestNotificationPermission(); loadItems(); checkNearExpiryAndNotify(); });
