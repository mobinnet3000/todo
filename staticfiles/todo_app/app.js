const API_BASE = '/api/';
let TOKEN = localStorage.getItem('token');
let currentConfirmCallback = null;
let searchTimeout = null;

/* ==== PARTICLES BACKGROUND ==== */
function initParticles() {
    const canvas = document.getElementById('particles-canvas');
    const ctx = canvas.getContext('2d');
    let particles = [];
    const colors = ['#6c5ce7', '#a29bfe', '#fd79a8', '#00cec9', '#fdcb6e'];

    function resize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    let mouse = { x: canvas.width / 2, y: canvas.height / 2 };
    document.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
    document.addEventListener('mouseleave', () => { mouse.x = canvas.width / 2; mouse.y = canvas.height / 2; });

    class Particle {
        constructor() {
            this.reset();
        }
        reset() {
            this.x = Math.random() * canvas.width;
            this.y = Math.random() * canvas.height;
            this.baseSize = Math.random() * 3 + 1;
            this.size = this.baseSize;
            this.color = colors[Math.floor(Math.random() * colors.length)];
            this.alpha = Math.random() * 0.5 + 0.2;
            this.pulse = Math.random() * 2 * Math.PI;
            this.orbitAngle = Math.random() * Math.PI * 2;
            this.orbitRadius = Math.random() * 80 + 40;
            this.orbitSpeed = (Math.random() - 0.5) * 0.02;
            this.freeSpeedX = (Math.random() - 0.5) * 0.4;
            this.freeSpeedY = (Math.random() - 0.5) * 0.4;
            this.isOrbiting = false;
            this.trail = [];
        }
        update() {
            this.pulse += 0.02;
            const dx = mouse.x - this.x;
            const dy = mouse.y - this.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < 250) {
                this.isOrbiting = true;
                const attract = (250 - dist) / 250;
                const targetDist = 50 + (1 - attract) * this.orbitRadius;
                this.orbitAngle += this.orbitSpeed + attract * 0.03;
                const targetX = mouse.x + Math.cos(this.orbitAngle) * targetDist;
                const targetY = mouse.y + Math.sin(this.orbitAngle) * targetDist;
                this.x += (targetX - this.x) * 0.04;
                this.y += (targetY - this.y) * 0.04;
                this.size = this.baseSize + attract * 3;
                this.alpha = 0.6 + attract * 0.4;
            } else {
                this.isOrbiting = false;
                this.x += this.freeSpeedX;
                this.y += this.freeSpeedY;
                this.size = this.baseSize;
                this.alpha = this.alpha * 0.99 + 0.2 * 0.01;
            }

            this.trail.push({ x: this.x, y: this.y });
            if (this.trail.length > 8) this.trail.shift();

            if (this.x < -10) this.x = canvas.width + 10;
            if (this.x > canvas.width + 10) this.x = -10;
            if (this.y < -10) this.y = canvas.height + 10;
            if (this.y > canvas.height + 10) this.y = -10;
        }
        draw() {
            if (this.trail.length > 1) {
                ctx.beginPath();
                ctx.moveTo(this.trail[0].x, this.trail[0].y);
                for (let i = 1; i < this.trail.length; i++) {
                    ctx.lineTo(this.trail[i].x, this.trail[i].y);
                }
                ctx.strokeStyle = this.color;
                ctx.globalAlpha = this.isOrbiting ? 0.15 : 0.05;
                ctx.lineWidth = 1;
                ctx.stroke();
            }
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fillStyle = this.color;
            ctx.globalAlpha = this.alpha * (0.6 + 0.4 * Math.sin(this.pulse));
            ctx.fill();
            if (this.isOrbiting) {
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.size * 2.5, 0, Math.PI * 2);
                ctx.fillStyle = this.color;
                ctx.globalAlpha = 0.08;
                ctx.fill();
            }
        }
    }

    for (let i = 0; i < 80; i++) particles.push(new Particle());

    function connectParticles() {
        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                const dx = particles[i].x - particles[j].x;
                const dy = particles[i].y - particles[j].y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 120) {
                    const opacity = (1 - dist / 120) * 0.12;
                    ctx.beginPath();
                    ctx.strokeStyle = `rgba(162,155,254,${opacity})`;
                    ctx.lineWidth = 0.5;
                    ctx.moveTo(particles[i].x, particles[i].y);
                    ctx.lineTo(particles[j].x, particles[j].y);
                    ctx.stroke();
                }
            }
        }
        const dx = mouse.x - canvas.width / 2;
        const dy = mouse.y - canvas.height / 2;
        const mouseMoveDist = Math.sqrt(dx * dx + dy * dy);
        if (mouseMoveDist > 5) {
            ctx.beginPath();
            ctx.arc(mouse.x, mouse.y, 120, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(108,92,231,0.06)';
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(mouse.x, mouse.y, 200, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(108,92,231,0.03)';
            ctx.stroke();
        }
    }

    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        particles.forEach(p => { p.update(); p.draw(); });
        ctx.globalAlpha = 1;
        connectParticles();
        requestAnimationFrame(animate);
    }
    animate();
}

/* ==== INTERACTIVE PARTICLES ==== */
let interactiveRadius = 0;
function drawInteractiveField() {
    ctx.beginPath();
    ctx.arc(mouse.x, mouse.y, interactiveRadius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(108,92,231,0.15)';
    ctx.lineWidth = 2;
    ctx.stroke();
}

/* ==== ACTIVITY DETECTION & REACTIVITY ==== */
function checkActivity() {
    const currentTime = Date.now();
    if (currentTime - lastActivityTime > 5000) { interactiveRadius = 0; }
}
let lastActivityTime = Date.now();

document.addEventListener('mousemove', e => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    lastActivityTime = Date.now();
});
document.addEventListener('click', () => { 
    lastActivityTime = Date.now(); 
    interactiveRadius = 300;
    setTimeout(() => interactiveRadius = Math.max(0, interactiveRadius - 20), 100);
});

const body = document.body;
body.addEventListener('touchstart', () => { interactiveRadius = 300; }, { passive: true });

/* ==== ENHANCED BUTTON EFFECTS ==== */
function initButtons() {
    const buttons = document.querySelectorAll('.btn');
    buttons.forEach(btn => {
        btn.addEventListener('mouseenter', (ev) => {
            const x = ev?.clientX ?? Math.random() * window.innerWidth;
            const y = ev?.clientY ?? Math.random() * window.innerHeight;
            btn.style.backgroundPosition = `${x}px ${y}px`;
        });
        btn.addEventListener('mousedown', e => {
            const rect = btn.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * 100;
            const y = ((e.clientY - rect.top) / rect.height) * 100;
            btn.style.backgroundPosition = `${x}% ${y}%`;
        });
    });
}

function simulateRipple(e) {
    const button = e.currentTarget;
    const ripple = document.createElement('div');
    ripple.className = 'ripple';
    const rect = button.getBoundingClientRect();
    ripple.style.position = 'absolute';
    ripple.style.width = ripple.style.height = '0px';
    ripple.style.left = `${e.clientX - rect.left - 25}px`;
    ripple.style.top = `${e.clientY - rect.top - 25}px`;
    ripple.style.borderRadius = '50%';
    ripple.style.background = 'rgba(255, 255, 255, 0.3)';
    ripple.style.animation = 'rippleEffect 0.6s ease-out';
    ripple.style.pointerEvents = 'none';
    button.style.position = 'relative';
    button.appendChild(ripple);
    setTimeout(() => ripple.remove(), 600);
}

initButtons();

/* ==== MAGIC ENERGY FIELD ==== */
function drawEnergyField() {
    const now = Date.now();
    const phase = (now % 3000) / 3000 * Math.PI * 4;
    const radius1 = 200 + Math.sin(phase) * 50;
    const radius2 = 400 + Math.cos(phase * 0.7) * 100;
    const gradient1 = ctx.createLinearGradient(mouse.x - radius1, mouse.y - radius1, mouse.x + radius1, mouse.y + radius1);
    gradient1.addColorStop(0, 'rgba(108,92,231,0.03)');
    gradient1.addColorStop(0.5, 'rgba(108,92,231,0.01)');
    gradient1.addColorStop(1, 'rgba(108,92,231,0.04)');
    ctx.fillStyle = gradient1;
    ctx.beginPath();
    ctx.arc(mouse.x, mouse.y, radius1, 0, Math.PI * 2);
    ctx.fill();

    const gradient2 = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, radius2);
    gradient2.addColorStop(0, 'rgba(253,121,168,0.02)');
    gradient2.addColorStop(1, 'rgba(253,121,168,0)');
    ctx.fillStyle = gradient2;
    ctx.beginPath();
    ctx.arc(mouse.x, mouse.y, radius2, 0, Math.PI * 2);
    ctx.fill();
}

const rainbowColors = ['#6c5ce7', '#a29bfe', '#fd79a8', '#00cec9', '#fdcb6e', '#ff7675', '#00b894', '#74b9ff'];
function drawRainbowAura() {
    const gradient = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 400);
    const colorStep = Date.now() * 0.01;
    for (let i = 0; i < rainbowColors.length; i++) {
        const ratio = (colorStep + i * 0.15) % 1;
        gradient.addColorStop(ratio, rainbowColors[i]);
    }
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(mouse.x, mouse.y, 400, 0, Math.PI * 2);
    ctx.fill();
}

/* ==== CHROMATIC SUNBURST ==== */
function drawChromaticSunburst() {
    const now = Date.now();
    const rays = 12;
    const raySpeed = Date.now() * 0.008;

    for (let i = 0; i < rays; i++) {
        const angle = (i * Math.PI * 2 / rays) + raySpeed;
        const rayLength = 150 + Math.sin(angle * 3) * 50;
        ctx.beginPath();
        ctx.moveTo(mouse.x, mouse.y);
        ctx.lineTo(mouse.x + Math.cos(angle) * rayLength, mouse.y + Math.sin(angle) * rayLength);
        ctx.strokeStyle = `hsla(${(i * 360 / rays + now * 0.05) % 360}, 80%, 60%, ${(1 - rayLength / 250)})`;
        ctx.lineWidth = 2 + Math.sin(angle * 4) * 1;
        ctx.stroke();
    }
}

/* ==== BINARY PULSE RING ==== */
function drawBinaryPulse() {
    const time = Date.now() / 500;
    const pulseTime = (time % 1);
    const pulseWaves = 3;

    for (let i = 0; i < pulseWaves; i++) {
        const baseRadius = 600 + pulseTime * 200;
        const waveRadius = baseRadius + Math.sin(time * (i + 2) * Math.PI) * 100;
        const alpha = 0.01 * (1 - pulseTime);
        ctx.beginPath();
        ctx.arc(mouse.x, mouse.y, waveRadius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(0, 222, 203,${alpha})`;
        ctx.lineWidth = 1;
        ctx.stroke();
    }
}

// Add CSS for ripple effect
const style = document.createElement('style');
style.textContent = `
    @keyframes rippleEffect {
        to {
            width: 1000px;
            height: 1000px;
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

/* ==== CONFETTI ==== */
function launchConfetti() {
    const container = document.getElementById('confettiContainer');
    if (!container) return;
    const colors = ['#6c5ce7', '#a29bfe', '#fd79a8', '#00cec9', '#fdcb6e', '#ff7675', '#00b894', '#74b9ff'];
    const shapes = ['square', 'circle'];
    for (let i = 0; i < 50; i++) {
        const piece = document.createElement('div');
        piece.className = 'confetti-piece';
        const color = colors[Math.floor(Math.random() * colors.length)];
        const size = Math.random() * 8 + 4;
        const left = Math.random() * 100;
        const delay = Math.random() * 0.8;
        const duration = Math.random() * 2 + 1.5;
        const shape = shapes[Math.floor(Math.random() * shapes.length)];
        piece.style.cssText = 'left:' + left + '%;width:' + size + 'px;height:' + (shape === 'circle' ? size : size * 1.5) + 'px;background:' + color + ';border-radius:' + (shape === 'circle' ? '50%' : '2px') + ';animation-delay:' + delay + 's;animation-duration:' + duration + 's;';
        container.appendChild(piece);
        setTimeout(function () { piece.remove(); }, (delay + duration) * 1000 + 100);
    }
}

function getHeaders() {
    const headers = { 'Content-Type': 'application/json' };
    if (TOKEN) headers['Authorization'] = `Token ${TOKEN}`;
    return headers;
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    const icons = { success: 'fa-check-circle', error: 'fa-times-circle', info: 'fa-info-circle', warning: 'fa-exclamation-circle' };
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<i class="fas ${icons[type] || icons.info}"></i> ${message}`;
    container.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateY(-20px)'; toast.style.transition = 'all 0.3s'; setTimeout(() => toast.remove(), 300); }, 3000);
}

function showError(elementId, message) {
    const el = document.getElementById(elementId);
    if (el) { el.textContent = message; el.classList.remove('hidden'); }
}

function hideError(elementId) {
    const el = document.getElementById(elementId);
    if (el) el.classList.add('hidden');
}

function showLogin() {
    document.getElementById('login-form').classList.add('active');
    document.getElementById('register-form').classList.remove('active');
    hideError('loginError');
    hideError('registerError');
}

function showRegister() {
    document.getElementById('register-form').classList.add('active');
    document.getElementById('login-form').classList.remove('active');
    hideError('loginError');
    hideError('registerError');
}

function closeAllModals() {
    document.querySelectorAll('.modal').forEach(m => m.classList.add('hidden'));
    document.body.style.overflow = '';
}

function showConfirm(message, callback) {
    document.getElementById('confirmMessage').textContent = message;
    document.getElementById('confirmModal').classList.remove('hidden');
    currentConfirmCallback = callback;
}

function confirmAction() {
    if (currentConfirmCallback) currentConfirmCallback();
    closeAllModals();
    currentConfirmCallback = null;
}

/* ==== AUTH ==== */
document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    hideError('loginError');
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    if (!username || !password) { showError('loginError', 'لطفاً نام کاربری و رمز عبور را وارد کنید'); return; }
    document.querySelector('#loginForm .btn').disabled = true;
    document.querySelector('#loginForm .btn').innerHTML = '<i class="fas fa-spinner fa-spin"></i> در حال ورود...';
    try {
        const res = await fetch(`${API_BASE}login/`, { method: 'POST', headers: getHeaders(), body: JSON.stringify({ username, password }) });
        const data = await res.json();
        if (res.ok) {
            TOKEN = data.token;
            localStorage.setItem('token', TOKEN);
            localStorage.setItem('username', data.username);
            enterApp();
        } else {
            showError('loginError', data.error || 'خطا در ورود');
            document.querySelector('#loginForm .btn').disabled = false;
            document.querySelector('#loginForm .btn').innerHTML = '<i class="fas fa-sign-in-alt"></i> ورود';
        }
    } catch (err) {
        showError('loginError', 'خطا در اتصال به سرور');
        document.querySelector('#loginForm .btn').disabled = false;
        document.querySelector('#loginForm .btn').innerHTML = '<i class="fas fa-sign-in-alt"></i> ورود';
    }
});

document.getElementById('registerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    hideError('registerError');
    const username = document.getElementById('regUsername').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value;
    const password2 = document.getElementById('regPassword2').value;
    if (!username || !password) { showError('registerError', 'لطفاً نام کاربری و رمز عبور را وارد کنید'); return; }
    if (password !== password2) { showError('registerError', 'رمز عبور با تکرار آن مطابقت ندارد'); return; }
    if (password.length < 6) { showError('registerError', 'رمز عبور باید حداقل ۶ کاراکتر باشد'); return; }
    document.querySelector('#registerForm .btn').disabled = true;
    document.querySelector('#registerForm .btn').innerHTML = '<i class="fas fa-spinner fa-spin"></i> در حال ثبت‌نام...';
    try {
        const body = { username, password };
        if (email) body.email = email;
        const res = await fetch(`${API_BASE}register/`, { method: 'POST', headers: getHeaders(), body: JSON.stringify(body) });
        const data = await res.json();
        if (res.ok) {
            TOKEN = data.token;
            localStorage.setItem('token', TOKEN);
            localStorage.setItem('username', data.username);
            enterApp();
        } else {
            showError('registerError', data.error || 'خطا در ثبت‌نام');
            document.querySelector('#registerForm .btn').disabled = false;
            document.querySelector('#registerForm .btn').innerHTML = '<i class="fas fa-user-plus"></i> ثبت‌نام';
        }
    } catch (err) {
        showError('registerError', 'خطا در اتصال به سرور');
        document.querySelector('#registerForm .btn').disabled = false;
        document.querySelector('#registerForm .btn').innerHTML = '<i class="fas fa-user-plus"></i> ثبت‌نام';
    }
});

async function logout() {
    try {
        await fetch(`${API_BASE}logout/`, { method: 'POST', headers: getHeaders() });
    } catch (e) {}
    TOKEN = null;
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    document.getElementById('main-section').classList.add('hidden');
    document.getElementById('auth-section').classList.remove('hidden');
    showLogin();
}

function enterApp() {
    document.getElementById('auth-section').classList.add('hidden');
    document.getElementById('main-section').classList.remove('hidden');
    document.getElementById('usernameDisplay').textContent = localStorage.getItem('username') || 'کاربر';
    loadTodos();
    loadCategories();
    loadStats();
}

/* ==== TODOS ==== */
async function loadTodos() {
    const todoList = document.getElementById('todoList');
    const loading = document.getElementById('loadingIndicator');
    const empty = document.getElementById('emptyState');
    loading.classList.remove('hidden');
    todoList.innerHTML = '';
    empty.classList.add('hidden');

    const params = new URLSearchParams();
    const status = document.getElementById('filterStatus').value;
    const priority = document.getElementById('filterPriority').value;
    const category = document.getElementById('filterCategory').value;
    const search = document.getElementById('searchInput').value.trim();
    if (status) params.append('status', status);
    if (priority) params.append('priority', priority);
    if (category) params.append('category', category);
    if (search) params.append('search', search);

    try {
        const res = await fetch(`${API_BASE}todos/?${params.toString()}`, { headers: getHeaders() });
        if (res.status === 401) { logout(); return; }
        const data = await res.json();
        loading.classList.add('hidden');
        if (data.length === 0) { empty.classList.remove('hidden'); return; }
        data.forEach(todo => todoList.appendChild(createTodoElement(todo)));
    } catch (err) {
        loading.classList.add('hidden');
        showToast('خطا در بارگذاری وظایف', 'error');
    }
}

function createTodoElement(todo) {
    const div = document.createElement('div');
    div.className = `todo-item priority-${todo.priority}`;
    if (todo.status === 'COMPLETED') div.classList.add('completed');

    const isOverdue = todo.due_date && new Date(todo.due_date) < new Date() && todo.status !== 'COMPLETED';

    div.innerHTML = `
        <div class="todo-checkbox">
            <input type="checkbox" id="check-${todo.id}" ${todo.status === 'COMPLETED' ? 'checked' : ''} onchange="toggleComplete(${todo.id}, this.checked)">
            <label for="check-${todo.id}"><i class="fas fa-check"></i></label>
        </div>
        <div class="todo-content">
            <div class="todo-title">${escapeHtml(todo.title)}</div>
            ${todo.description ? `<div class="todo-description">${escapeHtml(todo.description)}</div>` : ''}
            <div class="todo-meta">
                <span class="todo-badge status-${todo.status}"><i class="fas fa-circle"></i> ${todo.status_label}</span>
                <span class="todo-badge priority-${todo.priority}"><i class="fas fa-flag"></i> ${todo.priority_label}</span>
                ${todo.jalali_due_date ? `<span class="todo-badge due-date ${isOverdue ? 'overdue' : ''}"><i class="fas fa-calendar-alt"></i> ${todo.jalali_due_date}</span>` : ''}
                ${todo.category_name ? `<span class="todo-badge"><i class="fas fa-tag"></i> ${todo.category_name}</span>` : ''}
            </div>
        </div>
        <div class="todo-actions">
            <button class="edit-btn" onclick="showEditTodoModal(${todo.id})" title="ویرایش"><i class="fas fa-edit"></i></button>
            <button class="delete-btn" onclick="deleteTodo(${todo.id})" title="حذف"><i class="fas fa-trash-alt"></i></button>
        </div>
    `;
    return div;
}

async function toggleComplete(id, checked) {
    try {
        const status = checked ? 'COMPLETED' : 'PENDING';
        const res = await fetch(`${API_BASE}todos/${id}/`, {
            method: 'PATCH', headers: getHeaders(),
            body: JSON.stringify({ status, is_completed: checked })
        });
        if (res.ok) {
            if (checked) launchConfetti();
            showToast(checked ? 'وظیفه انجام شد ✓' : 'وظیفه به وضعیت در انتظار بازگشت', 'success');
            loadTodos();
            loadStats();
        }
    } catch (e) {
        showToast('خطا در بروزرسانی', 'error');
    }
}

async function deleteTodo(id) {
    showConfirm('آیا از حذف این وظیفه اطمینان دارید؟', async () => {
        try {
            const res = await fetch(`${API_BASE}todos/${id}/`, { method: 'DELETE', headers: getHeaders() });
            if (res.ok) {
                showToast('وظیفه با موفقیت حذف شد', 'success');
                loadTodos();
                loadStats();
                loadCategories();
            }
        } catch (e) {
            showToast('خطا در حذف', 'error');
        }
    });
}

function showAddTodoModal() {
    document.getElementById('modalTitle').textContent = 'وظیفه جدید';
    document.getElementById('modalSubmitText').textContent = 'ذخیره';
    document.getElementById('todoForm').reset();
    document.getElementById('todoId').value = '';
    document.getElementById('todoDueDate').value = '';
    document.getElementById('todoJalaliDate').value = '';
    document.getElementById('todoStatus').value = 'PENDING';
    populateCategorySelect();
    document.getElementById('todoModal').classList.remove('hidden');
}

async function showEditTodoModal(id) {
    document.getElementById('modalTitle').textContent = 'ویرایش وظیفه';
    document.getElementById('modalSubmitText').textContent = 'بروزرسانی';
    document.getElementById('todoForm').reset();
    document.getElementById('todoId').value = id;
    try {
        const res = await fetch(`${API_BASE}todos/${id}/`, { headers: getHeaders() });
        const todo = await res.json();
        document.getElementById('todoTitle').value = todo.title;
        document.getElementById('todoDescription').value = todo.description || '';
        document.getElementById('todoPriority').value = todo.priority;
        document.getElementById('todoStatus').value = todo.status;
        document.getElementById('todoDueDate').value = todo.due_date ? todo.due_date.split('T')[0] : '';
        document.getElementById('todoJalaliDate').value = todo.jalali_due_date || '';
        populateCategorySelect(todo.category);
        document.getElementById('todoModal').classList.remove('hidden');
    } catch (e) {
        showToast('خطا در بارگذاری اطلاعات', 'error');
    }
}

document.getElementById('todoForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('todoId').value;
    const isEdit = !!id;
    const title = document.getElementById('todoTitle').value.trim();
    if (!title) { showToast('عنوان نمی‌تواند خالی باشد', 'warning'); return; }

    const data = {
        title,
        description: document.getElementById('todoDescription').value.trim(),
        priority: parseInt(document.getElementById('todoPriority').value),
        status: document.getElementById('todoStatus').value,
        is_completed: document.getElementById('todoStatus').value === 'COMPLETED',
        due_date: document.getElementById('todoDueDate').value || null,
        category: document.getElementById('todoCategory').value || null,
    };

    document.querySelector('#todoForm .btn').disabled = true;
    document.querySelector('#todoForm .btn').innerHTML = '<i class="fas fa-spinner fa-spin"></i> در حال ذخیره...';

    try {
        const url = isEdit ? `${API_BASE}todos/${id}/` : `${API_BASE}todos/`;
        const method = isEdit ? 'PATCH' : 'POST';
        const res = await fetch(url, { method, headers: getHeaders(), body: JSON.stringify(data) });
        if (res.ok) {
            showToast(isEdit ? 'وظیفه بروزرسانی شد' : 'وظیفه با موفقیت ایجاد شد', 'success');
            closeAllModals();
            loadTodos();
            loadStats();
            loadCategories();
        } else {
            const err = await res.json();
            showToast(Object.values(err).flat().join(', ') || 'خطا در ذخیره', 'error');
        }
    } catch (e) {
        showToast('خطا در اتصال به سرور', 'error');
    }
    document.querySelector('#todoForm .btn').disabled = false;
    document.querySelector('#todoForm .btn').innerHTML = `<i class="fas fa-save"></i> ${isEdit ? 'بروزرسانی' : 'ذخیره'}`;
});

/* ==== CATEGORIES ==== */
async function loadCategories() {
    try {
        const res = await fetch(`${API_BASE}categories/`, { headers: getHeaders() });
        const categories = await res.json();
        const list = document.getElementById('categoryList');
        const filterCat = document.getElementById('filterCategory');
        const currentFilter = filterCat.value;
        filterCat.innerHTML = '<option value="">همه</option>';

        list.innerHTML = `<button class="add-category" onclick="showAddCategoryModal()"><i class="fas fa-plus"></i> دسته‌بندی جدید</button>`;

        categories.forEach(cat => {
            filterCat.innerHTML += `<option value="${cat.id}" ${currentFilter == cat.id ? 'selected' : ''}>${escapeHtml(cat.name)}</option>`;

            const item = document.createElement('div');
            item.className = 'category-item';
            item.innerHTML = `
                <span class="cat-name"><i class="fas fa-tag"></i> ${escapeHtml(cat.name)}</span>
                <span class="cat-count">${cat.todo_count || 0}</span>
                <div class="cat-actions">
                    <button onclick="showEditCategoryModal(${cat.id})" title="ویرایش"><i class="fas fa-edit"></i></button>
                    <button onclick="deleteCategory(${cat.id})" title="حذف"><i class="fas fa-trash-alt"></i></button>
                </div>
            `;
            list.insertBefore(item, list.lastElementChild);
        });
    } catch (e) {
        console.error('Error loading categories:', e);
    }
}

function populateCategorySelect(selectedId = null) {
    const select = document.getElementById('todoCategory');
    select.innerHTML = '<option value="">بدون دسته‌بندی</option>';
    fetch(`${API_BASE}categories/`, { headers: getHeaders() })
        .then(r => r.json())
        .then(cats => {
            cats.forEach(cat => {
                select.innerHTML += `<option value="${cat.id}" ${selectedId == cat.id ? 'selected' : ''}>${escapeHtml(cat.name)}</option>`;
            });
        })
        .catch(() => {});
}

function showAddCategoryModal() {
    document.getElementById('categoryModalTitle').textContent = 'دسته‌بندی جدید';
    document.getElementById('categorySubmitText').textContent = 'ذخیره';
    document.getElementById('categoryForm').reset();
    document.getElementById('categoryId').value = '';
    document.getElementById('categoryModal').classList.remove('hidden');
}

async function showEditCategoryModal(id) {
    document.getElementById('categoryModalTitle').textContent = 'ویرایش دسته‌بندی';
    document.getElementById('categorySubmitText').textContent = 'بروزرسانی';
    document.getElementById('categoryForm').reset();
    document.getElementById('categoryId').value = id;
    try {
        const res = await fetch(`${API_BASE}categories/${id}/`, { headers: getHeaders() });
        const cat = await res.json();
        document.getElementById('categoryName').value = cat.name;
        document.getElementById('categoryDescription').value = cat.description || '';
        document.getElementById('categoryModal').classList.remove('hidden');
    } catch (e) {
        showToast('خطا در بارگذاری اطلاعات', 'error');
    }
}

document.getElementById('categoryForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('categoryId').value;
    const isEdit = !!id;
    const data = {
        name: document.getElementById('categoryName').value.trim(),
        description: document.getElementById('categoryDescription').value.trim(),
    };
    if (!data.name) { showToast('نام دسته‌بندی نمی‌تواند خالی باشد', 'warning'); return; }
    document.querySelector('#categoryForm .btn').disabled = true;
    document.querySelector('#categoryForm .btn').innerHTML = '<i class="fas fa-spinner fa-spin"></i> در حال ذخیره...';
    try {
        const url = isEdit ? `${API_BASE}categories/${id}/` : `${API_BASE}categories/`;
        const method = isEdit ? 'PATCH' : 'POST';
        const res = await fetch(url, { method, headers: getHeaders(), body: JSON.stringify(data) });
        if (res.ok) {
            showToast(isEdit ? 'دسته‌بندی بروزرسانی شد' : 'دسته‌بندی ایجاد شد', 'success');
            closeAllModals();
            loadCategories();
        } else {
            const err = await res.json();
            showToast(Object.values(err).flat().join(', '), 'error');
        }
    } catch (e) {
        showToast('خطا در اتصال به سرور', 'error');
    }
    document.querySelector('#categoryForm .btn').disabled = false;
    document.querySelector('#categoryForm .btn').innerHTML = `<i class="fas fa-save"></i> ${isEdit ? 'بروزرسانی' : 'ذخیره'}`;
});

async function deleteCategory(id) {
    showConfirm('آیا از حذف این دسته‌بندی اطمینان دارید؟ تمام وظایف این دسته بدون دسته‌بندی می‌شوند.', async () => {
        try {
            const res = await fetch(`${API_BASE}categories/${id}/`, { method: 'DELETE', headers: getHeaders() });
            if (res.ok) {
                showToast('دسته‌بندی حذف شد', 'success');
                loadCategories();
                loadTodos();
            }
        } catch (e) {
            showToast('خطا در حذف', 'error');
        }
    });
}

/* ==== STATS ==== */
async function loadStats() {
    try {
        const res = await fetch(`${API_BASE}todos/`, { headers: getHeaders() });
        const todos = await res.json();
        const total = todos.length;
        const pending = todos.filter(t => t.status === 'PENDING').length;
        const inProgress = todos.filter(t => t.status === 'IN_PROGRESS').length;
        const completed = todos.filter(t => t.status === 'COMPLETED').length;
        const cancelled = todos.filter(t => t.status === 'CANCELLED').length;
        const urgent = todos.filter(t => t.priority === 4 && t.status !== 'COMPLETED').length;

        document.getElementById('headerStats').innerHTML = `
            <span class="stat-badge total"><i class="fas fa-list"></i> مجموع: ${total}</span>
            <span class="stat-badge pending"><i class="fas fa-clock"></i> در انتظار: ${pending}</span>
            <span class="stat-badge in-progress"><i class="fas fa-spinner"></i> در حال انجام: ${inProgress}</span>
            <span class="stat-badge completed"><i class="fas fa-check"></i> انجام شده: ${completed}</span>
            <span class="stat-badge urgent"><i class="fas fa-exclamation"></i> فوری: ${urgent}</span>
        `;

        document.getElementById('statsCards').innerHTML = `
            <div class="stat-card"><span class="stat-label">مجموع</span><span class="stat-value">${total}</span></div>
            <div class="stat-card"><span class="stat-label">در انتظار</span><span class="stat-value">${pending}</span></div>
            <div class="stat-card"><span class="stat-label">در حال انجام</span><span class="stat-value">${inProgress}</span></div>
            <div class="stat-card"><span class="stat-label">انجام شده</span><span class="stat-value">${completed}</span></div>
            <div class="stat-card"><span class="stat-label">فوری</span><span class="stat-value">${urgent}</span></div>
        `;
    } catch (e) {}
}

/* ==== SEARCH ==== */
function debounceSearch() {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(loadTodos, 400);
}

/* ==== UTILITIES ==== */
function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

/* ==== INIT ==== */
initParticles();
if (TOKEN) {
    enterApp();
} else {
    document.getElementById('auth-section').classList.remove('hidden');
    document.getElementById('main-section').classList.add('hidden');
}
