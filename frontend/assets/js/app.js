function getApiUrl() {
    const p = window.location.pathname;
    const idx = p.indexOf('/frontend/');
    const root = idx >= 0 ? p.substring(0, idx) : '';
    return window.location.origin + root + '/backend/api';
}
const API_URL = getApiUrl();

// Get auth token
function getToken() {
    return localStorage.getItem('token');
}

// Get user data
function getUser() {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
}

// Set auth data
function setAuth(token, user) {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
}

// Logout
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    const p = window.location.pathname;
    const idx = p.indexOf('/frontend/');
    const root = idx >= 0 ? p.substring(0, idx) : '';
    window.location.href = root + '/frontend/index.html';
}

// Check auth status
function checkAuthStatus() {
    const token = getToken();
    const user = getUser();
    
    if (token && user) {
        document.getElementById('authButtons').style.display = 'none';
        document.getElementById('userMenu').style.display = 'flex';
    } else {
        document.getElementById('authButtons').style.display = 'flex';
        document.getElementById('userMenu').style.display = 'none';
    }
}

// Require auth
function requireAuth() {
    const token = getToken();
    if (!token) {
        window.location.href = 'login.html';
        return false;
    }
    return true;
}

// Require role
function requireRole(...roles) {
    const user = getUser();
    if (!user || !roles.includes(user.role)) {
        alert('Akses ditolak');
    window.location.href = '../index.html';
        return false;
    }
    return true;
}

// API call helper
async function apiCall(endpoint, method = 'GET', data = null) {
    const token = getToken();
    const headers = {
        'Content-Type': 'application/json'
    };
    
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    
    const options = {
        method,
        headers
    };
    
    if (data && (method === 'POST' || method === 'PUT')) {
        options.body = JSON.stringify(data);
    }
    
    try {
        const response = await fetch(`${API_URL}/${endpoint}`, options);
        const result = await response.json();
        
        if (!response.ok) {
            throw new Error(result.message || 'Terjadi kesalahan');
        }
        
        return result;
    } catch (error) {
        throw error;
    }
}

// Show alert
function showAlert(message, type = 'info') {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.textContent = message;
    
    const container = document.querySelector('.container');
    if (container) {
        container.insertBefore(alertDiv, container.firstChild);
        setTimeout(() => alertDiv.remove(), 5000);
    }
}

function showToast(message, type = 'info') {
    let container = document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 250);
    }, 3500);
}

// Format currency
function formatCurrency(amount) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0
    }).format(amount);
}

// Format date
function formatDate(dateString) {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('id-ID', options);
}

// Calculate days between dates
function calculateDays(startDate, endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays || 1;
}

// Hamburger menu toggle
document.addEventListener('DOMContentLoaded', () => {
    const nav = document.querySelector('.navbar .container');
    const navMenu = document.getElementById('navMenu') || document.querySelector('.navbar .nav-menu');
    let hamburger = document.getElementById('hamburger');

    if (nav && navMenu && !hamburger) {
        hamburger = document.createElement('button');
        hamburger.id = 'hamburger';
        hamburger.className = 'hamburger';
        hamburger.setAttribute('aria-label', 'Buka menu navigasi');
        hamburger.innerHTML = '<span></span><span></span><span></span>';
        nav.appendChild(hamburger);
    }
    
    if (hamburger) {
        hamburger.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            hamburger.classList.toggle('active');
        });
    }

    document.querySelectorAll('.nav-menu a').forEach(link => link.addEventListener('click', () => navMenu?.classList.remove('active')));
    if (!document.querySelector('.whatsapp-float')) {
        const whatsapp = document.createElement('a');
        whatsapp.className = 'whatsapp-float';
        whatsapp.style.setProperty('left', '24px', 'important');
        whatsapp.style.setProperty('right', 'auto', 'important');
        whatsapp.style.setProperty('bottom', '24px', 'important');
        whatsapp.href = 'https://wa.me/6281234567890?text=Halo%20Glamping%20Paradise%2C%20saya%20ingin%20bertanya%20tentang%20peminjaman%20alat.';
        whatsapp.target = '_blank';
        whatsapp.rel = 'noopener';
        whatsapp.setAttribute('aria-label', 'Hubungi Glamping Paradise melalui WhatsApp');
        whatsapp.innerHTML = '<span>◔</span><small>Chat us</small>';
        document.body.appendChild(whatsapp);
    }
    
    // Loading Screen
    setTimeout(() => {
        const loadingScreen = document.getElementById('loadingScreen');
        if (loadingScreen) {
            loadingScreen.classList.add('hidden');
        }
    }, 1000);
    
    // Back to Top Button
    const backToTop = document.getElementById('backToTop');
    if (backToTop) {
        window.addEventListener('scroll', () => {
            if (window.pageYOffset > 300) {
                backToTop.classList.add('show');
            } else {
                backToTop.classList.remove('show');
            }
            
            // Update scroll progress
            const scrollProgress = document.getElementById('scrollProgress');
            if (scrollProgress) {
                const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
                const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
                const scrolled = (winScroll / height) * 100;
                scrollProgress.style.width = scrolled + '%';
            }
        });
        
        backToTop.addEventListener('click', () => {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }
    
    // Dark Mode Toggle
    const darkModeToggle = document.getElementById('darkModeToggle');
    if (darkModeToggle) {
        // Check saved preference
        const darkMode = localStorage.getItem('darkMode');
        if (darkMode === 'enabled') {
            document.body.classList.add('dark-mode');
            darkModeToggle.innerHTML = '☀️';
        }
        
        darkModeToggle.addEventListener('click', () => {
            document.body.classList.toggle('dark-mode');
            
            if (document.body.classList.contains('dark-mode')) {
                localStorage.setItem('darkMode', 'enabled');
                darkModeToggle.innerHTML = '☀️';
            } else {
                localStorage.setItem('darkMode', 'disabled');
                darkModeToggle.innerHTML = '🌙';
            }
        });
    }
    
    // Create Particles
    createParticles();
    
    // Animate elements on scroll
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -100px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, observerOptions);
    
    document.querySelectorAll('.card, .feature-card, .step-card').forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(30px)';
        el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(el);
    });
});

// Create Floating Particles
function createParticles() {
    const particlesContainer = document.getElementById('particles');
    if (!particlesContainer) return;
    
    for (let i = 0; i < 30; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.style.left = Math.random() * 100 + '%';
        particle.style.animationDelay = Math.random() * 15 + 's';
        particle.style.animationDuration = (Math.random() * 10 + 10) + 's';
        particlesContainer.appendChild(particle);
    }
}


const CANCELLATION_REASONS = {
    perubahan_rencana: 'Perubahan rencana perjalanan',
    cuaca_buruk: 'Cuaca buruk / tidak mendukung',
    sakit: 'Sakit / masalah kesehatan',
    darurat_keluarga: 'Darurat keluarga / urusan mendadak',
    budget: 'Alasan anggaran / keuangan',
    peralatan_tidak_sesuai: 'Peralatan tidak sesuai kebutuhan',
    lokasi_akses: 'Masalah akses / lokasi sulit dijangkau'
};
function formatCancellationReason(r) {
    return r ? (CANCELLATION_REASONS[r] || r) : '-';
}
function escapeHtml(v) {
    return (v == null ? '' : String(v)).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
