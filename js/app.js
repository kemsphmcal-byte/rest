/**
 * Sistema de Gestión de Restaurante
 * Aplicación SPA con API del servidor
 * Autor: MiniMax Agent
 */

// ========================================
// UTILIDADES
// ========================================

const Utils = {
    // Formatear货币 para Guaraníes (Paraguay)
    formatCurrency(amount) {
        return new Intl.NumberFormat('es-PY', {
            style: 'currency',
            currency: 'PYG',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(amount).replace('PYG', 'Gs.');
    },
    
    // Generar ID único
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },
    
    // Formatear fecha
    formatDate(date) {
        return new Date(date).toLocaleDateString('es-PY', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        });
    },
    
    // Formatear hora
    formatTime(date) {
        return new Date(date).toLocaleTimeString('es-PY', {
            hour: '2-digit',
            minute: '2-digit'
        });
    },
    
    // Formatear fecha y hora
    formatDateTime(date) {
        return `${this.formatDate(date)} ${this.formatTime(date)}`;
    },
    
    // Calcular IVA (10% para Paraguay)
    calculateIVA(amount) {
        const ivaRate = parseFloat(Storage.getSetting('ivaRate')) || 10;
        const ivaBase = amount / (1 + (ivaRate / 100));
        return {
            ivaAmount: amount - ivaBase,
            ivaBase: ivaBase,
            ivaRate: ivaRate
        };
    },
    
    // Convertir número a letras para factura
    numberToWords(num) {
        const ones = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'];
        const tens = ['', 'diez', 'veinte', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
        const scales = ['', 'mil', 'millón', 'mil millones'];
        
        if (num === 0) return 'cero';
        
        let words = '';
        let scaleIndex = 0;
        
        while (num > 0) {
            const chunk = num % 1000;
            if (chunk !== 0) {
                let chunkWords = '';
                const hundreds = Math.floor(chunk / 100);
                const remainder = chunk % 100;
                
                if (hundreds > 0) {
                    chunkWords += hundreds === 1 ? 'ciento ' : (hundreds * 10 < 200 ? 'ciento ' : (hundreds + 'cientos '));
                }
                
                if (remainder > 0) {
                    if (remainder < 10) {
                        chunkWords += ones[remainder];
                    } else if (remainder < 20) {
                        chunkWords += remainder === 10 ? 'diez' : 
                                     remainder === 11 ? 'once' : 
                                     remainder === 12 ? 'doce' : 
                                     remainder === 13 ? 'trece' : 
                                     remainder === 14 ? 'catorce' : 
                                     remainder === 15 ? 'quince' : 
                                     remainder === 16 ? 'dieciséis' : 
                                     remainder === 17 ? 'diecisiete' : 
                                     remainder === 18 ? 'dieciocho' : 'diecinueve';
                    } else {
                        const ten = Math.floor(remainder / 10);
                        const one = remainder % 10;
                        chunkWords += ten === 2 && one === 0 ? 'veinte' : 
                                     ten === 2 ? 'veinti' + ones[one] : 
                                     tens[ten] + (one > 0 ? ' y ' + ones[one] : '');
                    }
                }
                
                words = chunkWords + (scaleIndex > 0 ? ' ' + scales[scaleIndex] : '') + ' ' + words;
            }
            num = Math.floor(num / 1000);
            scaleIndex++;
        }
        
        return words.trim().toUpperCase();
    }
};

// ========================================
// API - Comunicación con el servidor
// ========================================

const API = {
    baseUrl: '/api',
    
    async get(resource) {
        try {
            const response = await fetch(`${this.baseUrl}/${resource}`);
            if (!response.ok) {
                throw new Error(`Error HTTP: ${response.status}`);
            }
            return await response.json();
        } catch (error) {
            console.error(`Error fetching ${resource}:`, error);
            return null;
        }
    },
    
    async set(resource, data) {
        try {
            const response = await fetch(`${this.baseUrl}/${resource}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });
            if (!response.ok) {
                throw new Error(`Error HTTP: ${response.status}`);
            }
            return await response.json();
        } catch (error) {
            console.error(`Error saving ${resource}:`, error);
            return { success: false, error: error.message };
        }
    },
    
    async uploadImage(file) {
        try {
            const formData = new FormData();
            formData.append('image', file);
            
            const response = await fetch(`${this.baseUrl}/upload`, {
                method: 'POST',
                body: formData
            });
            
            if (!response.ok) {
                throw new Error(`Error HTTP: ${response.status}`);
            }
            
            return await response.json();
        } catch (error) {
            console.error('Error uploading image:', error);
            return { success: false, error: error.message };
        }
    },
    
    async exportData() {
        try {
            const response = await fetch(`${this.baseUrl}/export`);
            if (!response.ok) {
                throw new Error(`Error HTTP: ${response.status}`);
            }
            return await response.blob();
        } catch (error) {
            console.error('Error exporting data:', error);
            return null;
        }
    },
    
    async importData(file) {
        try {
            const formData = new FormData();
            formData.append('file', file);
            
            const response = await fetch(`${this.baseUrl}/import`, {
                method: 'POST',
                body: formData
            });
            
            if (!response.ok) {
                throw new Error(`Error HTTP: ${response.status}`);
            }
            
            return await response.json();
        } catch (error) {
            console.error('Error importing data:', error);
            return { success: false, error: error.message };
        }
    }
};

// ========================================
// STORAGE - Gestión de datos con API
// ========================================

const Storage = {
    async get(key, defaultValue = null) {
        const data = await API.get(key);
        return data !== null ? data : defaultValue;
    },
    
    async set(key, value) {
        return await API.set(key, value);
    },
    
    async remove(key) {
        // Las imágenes se manejan a nivel de servidor
        console.log(`Removing ${key} from server storage`);
    },
    
    // Productos
    async getProducts() {
        return await this.get('products', this.getDefaultProducts());
    },
    
    async saveProducts(products) {
        return await this.set('products', products);
    },
    
    // Pedidos
    async getOrders() {
        return await this.get('orders', []);
    },
    
    async saveOrders(orders) {
        return await this.set('orders', orders);
    },
    
    // Mesas
    async getTables() {
        return await this.get('tables', this.getDefaultTables());
    },
    
    async saveTables(tables) {
        return await this.set('tables', tables);
    },
    
    // Clientes
    async getClients() {
        return await this.get('clients', this.getDefaultClients());
    },
    
    async saveClients(clients) {
        return await this.set('clients', clients);
    },
    
    // Usuarios
    async getUsers() {
        return await this.get('users', this.getDefaultUsers());
    },
    
    async saveUsers(users) {
        return await this.set('users', users);
    },
    
    // Ventas
    async getSales() {
        return await this.get('sales', []);
    },
    
    async saveSales(sales) {
        return await this.set('sales', sales);
    },
    
    // Configuración
    async getSettings() {
        return await this.get('settings', this.getDefaultSettings());
    },
    
    async saveSettings(settings) {
        return await this.set('settings', settings);
    },
    
    async getSetting(key) {
        const settings = await this.getSettings();
        return settings[key];
    },
    
    async setSetting(key, value) {
        const settings = await this.getSettings();
        settings[key] = value;
        return await this.saveSettings(settings);
    },
    
    // Datos por defecto
    getDefaultProducts() {
        return [
            { id: 'p1', name: 'Hamburguesa Clásica', category: 'Hamburguesas', price: 25000, stock: 50, icon: '🍔', type: 'food' },
            { id: 'p2', name: 'Hamburguesa Doble', category: 'Hamburguesas', price: 35000, stock: 30, icon: '🍔', type: 'food' },
            { id: 'p3', name: 'Papas Fritas', category: 'Entradas', price: 12000, stock: 100, icon: '🍟', type: 'food' },
            { id: 'p4', name: 'Aros de Cebolla', category: 'Entradas', price: 10000, stock: 40, icon: '🧅', type: 'food' },
            { id: 'p5', name: 'Coca Cola', category: 'Bebidas', price: 8000, stock: 100, icon: '🥤', type: 'drink' },
            { id: 'p6', name: 'Agua Natural', category: 'Bebidas', price: 5000, stock: 80, icon: '💧', type: 'drink' },
            { id: 'p7', name: 'Jugo Natural', category: 'Bebidas', price: 10000, stock: 50, icon: '🧃', type: 'drink' },
            { id: 'p8', name: 'Lomitos Clásicos', category: 'Lomitos', price: 35000, stock: 25, icon: '🥩', type: 'food' },
            { id: 'p9', name: 'Pizza Margherita', category: 'Pizzas', price: 28000, stock: 20, icon: '🍕', type: 'food' },
            { id: 'p10', name: 'Shawarma Árabe', category: 'Arabes', price: 22000, stock: 30, icon: '🌮', type: 'food' },
            { id: 'p11', name: 'Falafel Plate', category: 'Arabes', price: 20000, stock: 15, icon: '🫓', type: 'food' },
            { id: 'p12', name: 'Flan Casero', category: 'Postres', price: 8000, stock: 40, icon: '🍮', type: 'food' },
            { id: 'p13', name: 'Brownie con Helado', category: 'Postres', price: 12000, stock: 25, icon: '🍫', type: 'food' },
            { id: 'p14', name: 'Cerveza Artesanal', category: 'Bebidas', price: 15000, stock: 60, icon: '🍺', type: 'drink' },
            { id: 'p15', name: 'Vino Tinto', category: 'Bebidas', price: 45000, stock: 20, icon: '🍷', type: 'drink' },
            { id: 'p16', name: 'Chivito Clásico', category: 'Chivitos', price: 45000, stock: 20, icon: '🥪', type: 'food' },
            { id: 'p17', name: 'Chivito Especial', category: 'Chivitos', price: 55000, stock: 15, icon: '🥪', type: 'food' },
            { id: 'p18', name: 'Lomipizza Personal', category: 'Lomipizza', price: 32000, stock: 25, icon: '🍕', type: 'food' },
            { id: 'p19', name: 'Lomipizza Familiar', category: 'Lomipizza', price: 55000, stock: 15, icon: '🍕', type: 'food' },
            { id: 'p20', name: 'Lomo以为是 Artesanal', category: 'Otros Gourmet', price: 48000, stock: 10, icon: '🥩', type: 'food' },
            { id: 'p21', name: 'Risotto de Champiñones', category: 'Otros Gourmet', price: 38000, stock: 12, icon: '🍄', type: 'food' },
            { id: 'p22', name: 'Salmón a la Parrilla', category: 'Otros Gourmet', price: 65000, stock: 8, icon: '🐟', type: 'food' }
        ];
    },
    
    getDefaultTables() {
        return [
            { id: 't1', number: 1, capacity: 4, status: 'available' },
            { id: 't2', number: 2, capacity: 4, status: 'available' },
            { id: 't3', number: 3, capacity: 6, status: 'available' },
            { id: 't4', number: 4, capacity: 2, status: 'available' },
            { id: 't5', number: 5, capacity: 8, status: 'available' },
            { id: 't6', number: 6, capacity: 4, status: 'available' },
            { id: 't7', number: 7, capacity: 6, status: 'available' },
            { id: 't8', number: 8, capacity: 10, status: 'available' }
        ];
    },
    
    getDefaultClients() {
        return [
            { id: 'c1', name: 'Consumidor Final', ci: '0', email: '', phone: '', totalPurchases: 0 },
            { id: 'c2', name: 'Juan Pérez', ci: '1234567-8', email: 'juan@email.com', phone: '0981 123456', totalPurchases: 1500000 },
            { id: 'c3', name: 'María López', ci: '2345678-9', email: 'maria@email.com', phone: '0982 234567', totalPurchases: 850000 }
        ];
    },
    
    getDefaultUsers() {
        return [
            { id: 'u1', username: 'admin', password: 'admin123', name: 'Administrador', role: 'admin', active: true, lastLogin: null },
            { id: 'u2', username: 'mesero', password: 'mesero123', name: 'Mesero Principal', role: 'waiter', active: true, lastLogin: null },
            { id: 'u3', username: 'mesero2', password: 'mesero123', name: 'Mesero 2', role: 'waiter', active: true, lastLogin: null },
            { id: 'u4', username: 'barra', password: 'barra123', name: 'Barra', role: 'barra', active: true, lastLogin: null }
        ];
    },
    
    getDefaultSettings() {
        return {
            restaurantName: 'Mija',
            ruc: '80012345-6',
            address: 'Av. España y 15 de Agosto',
            phone: '021 123-456',
            email: 'info@elbuensabor.com',
            ivaRate: 10,
            invoiceSeries: '001',
            timbrado: '12345678',
            timbradoStart: '2024-01-01',
            timbradoEnd: '2025-12-31',
            invoiceCounter: 1,
            printerType: 'thermal80',
            ticketCopies: 2
        };
    },
    
    // Exportar datos
    async exportData() {
        const blob = await API.exportData();
        if (blob) {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `restaurante_backup_${new Date().toISOString().split('T')[0]}.json`;
            a.click();
            URL.revokeObjectURL(url);
        }
    },
    
    // Importar datos
    async importData(file) {
        return await API.importData(file);
    },
    
    // Reiniciar datos
    async resetData() {
        await this.saveProducts(this.getDefaultProducts());
        await this.saveTables(this.getDefaultTables());
        await this.saveClients(this.getDefaultClients());
        await this.saveUsers(this.getDefaultUsers());
        await this.saveOrders([]);
        await this.saveSales([]);
        await this.saveSettings(this.getDefaultSettings());
    }
};

// ========================================
// TOAST - Sistema de notificaciones
// ========================================

const Toast = {
    show(message, type = 'info', duration = 3000) {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icons = {
            success: '✓',
            error: '✗',
            warning: '⚠',
            info: 'ℹ'
        };
        
        toast.innerHTML = `
            <span class="toast-icon">${icons[type]}</span>
            <span class="toast-message">${message}</span>
        `;
        
        container.appendChild(toast);
        
        setTimeout(() => {
            toast.style.animation = 'slideIn 0.3s ease reverse';
            setTimeout(() => toast.remove(), 300);
        }, duration);
    }
};

// ========================================
// MODAL - Sistema de modales
// ========================================

const Modal = {
    open(title, content, footerContent = '', onClose = null) {
        document.getElementById('modal-title').textContent = title;
        document.getElementById('modal-body').innerHTML = content;
        document.getElementById('modal-footer').innerHTML = footerContent;
        document.getElementById('modal').classList.remove('hidden');
        
        document.querySelector('.modal-close').onclick = () => this.close(onClose);
        document.querySelector('.modal-overlay').onclick = () => this.close(onClose);
    },
    
    close(onClose = null) {
        document.getElementById('modal').classList.add('hidden');
        if (onClose) onClose();
    },
    
    showForm(title, formHtml, onSubmit) {
        this.open(title, `
            <form id="modal-form">${formHtml}</form>
            <div class="form-actions">
                <button type="button" class="btn btn-outline" onclick="Modal.close()">Cancelar</button>
                <button type="submit" form="modal-form" class="btn btn-primary">Guardar</button>
            </div>
        `);
        
        document.getElementById('modal-form').onsubmit = (e) => {
            e.preventDefault();
            onSubmit();
        };
    },
    
    showConfirm(title, message, onConfirm, onCancel = null) {
        this.open(title, `
            <p>${message}</p>
            <div class="form-actions">
                <button type="button" class="btn btn-outline" onclick="Modal.close()">Cancelar</button>
                <button type="button" class="btn btn-danger" id="confirm-btn">Confirmar</button>
            </div>
        `);

        document.getElementById('confirm-btn').onclick = () => {
            onConfirm();
            this.close();
        };
    },

    showPrompt(title, message, onConfirm, confirmText = 'Confirmar', cancelText = 'Cancelar') {
        this.open(title, `
            <p>${message}</p>
            <textarea id="prompt-input" class="form-control" placeholder="Agregar nota opcional..." rows="3" style="width: 100%; margin-top: 10px; padding: 10px; border: 1px solid #ddd; border-radius: 5px; resize: vertical;"></textarea>
            <div class="form-actions">
                <button type="button" class="btn btn-outline" id="prompt-cancel-btn">${cancelText}</button>
                <button type="button" class="btn btn-primary" id="prompt-confirm-btn">${confirmText}</button>
            </div>
        `);

        document.getElementById('prompt-cancel-btn').onclick = () => {
            onConfirm('');
            this.close();
        };

        document.getElementById('prompt-confirm-btn').onclick = () => {
            const note = document.getElementById('prompt-input').value.trim();
            onConfirm(note);
            this.close();
        };
    }
};

// ========================================
// AUTH - Sistema de autenticación
// ========================================

const Auth = {
    currentUser: null,
    
    async init() {
        const storedUser = localStorage.getItem('currentUser');
        this.currentUser = storedUser ? JSON.parse(storedUser) : null;
        
        if (this.currentUser) {
            await this.updateUserLastLogin();
            App.showApp();
        } else {
            App.showLogin();
        }
        
        document.getElementById('login-form').onsubmit = (e) => {
            e.preventDefault();
            this.login();
        };
        
        document.getElementById('logout-btn').onclick = () => this.logout();
        
        // Evento para cambio de contraseña
        document.getElementById('change-password-btn').onclick = () => this.showChangePasswordForm();
    },
    
    async login() {
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        const errorEl = document.getElementById('login-error');
        
        const users = await Storage.getUsers();
        const user = users.find(u => u.username === username && u.password === password);
        
        if (user) {
            if (!user.active) {
                errorEl.textContent = 'Usuario inactivo. Contacte al administrador.';
                return;
            }
            
            this.currentUser = user;
            localStorage.setItem('currentUser', JSON.stringify(user));
            await this.updateUserLastLogin();
            App.showApp();
            Toast.show('Bienvenido, ' + user.name, 'success');
        } else {
            errorEl.textContent = 'Usuario o contraseña incorrectos.';
        }
    },
    
    logout() {
        localStorage.removeItem('currentUser');
        this.currentUser = null;
        App.showLogin();
        Toast.show('Sesión cerrada', 'info');
    },
    
    async updateUserLastLogin() {
        if (!this.currentUser) return;
        
        const users = await Storage.getUsers();
        const userIndex = users.findIndex(u => u.id === this.currentUser.id);
        
        if (userIndex !== -1) {
            users[userIndex].lastLogin = new Date().toISOString();
            await Storage.saveUsers(users);
        }
    },
    
    hasRole(roles) {
        if (!this.currentUser) return false;
        return roles.includes(this.currentUser.role);
    }
};

// ========================================
// APP - Controlador principal
// ========================================

const App = {
    currentView: 'pos',
    cart: [],
    selectedTable: null,
    selectedClient: null,
    barOnlyMode: false, // Modo "solo barra" - no imprime en cocina
    
    async init() {
        await Auth.init();
        this.setupEventListeners();
        this.initCharts();
    },
    
    showLogin() {
        document.getElementById('login-screen').classList.remove('hidden');
        document.getElementById('app').classList.add('hidden');
        document.getElementById('username').value = '';
        document.getElementById('password').value = '';
        document.getElementById('login-error').textContent = '';
    },
    
    async showApp() {
        document.getElementById('login-screen').classList.add('hidden');
        document.getElementById('app').classList.remove('hidden');
        
        // Configurar información del sidebar
        const settings = await Storage.getSettings();
        document.getElementById('sidebar-restaurant-name').textContent = settings.restaurantName;
        document.getElementById('restaurant-name').textContent = settings.restaurantName;
        document.getElementById('current-user').textContent = Auth.currentUser.name;
        document.getElementById('current-role').textContent = Auth.currentUser.role;
        
        // Mostrar/ocultar botones según el rol
        const isAdmin = Auth.hasRole(['admin']);
        const isBarra = Auth.hasRole(['barra']);
        
        // Botón de cambiar contraseña (solo admin)
        const changePasswordBtn = document.getElementById('change-password-btn');
        if (changePasswordBtn) {
            if (isAdmin) {
                changePasswordBtn.classList.remove('hidden');
            } else {
                changePasswordBtn.classList.add('hidden');
            }
        }
        
        // Botón de menú móvil (no necesitan los de barra)
        const mobileMenuBtn = document.getElementById('mobile-menu-btn');
        if (mobileMenuBtn) {
            if (isBarra) {
                mobileMenuBtn.classList.add('hidden');
            } else {
                mobileMenuBtn.classList.remove('hidden');
            }
        }
        
        // Generar menú según el rol
        this.generateNavMenu();
        
        // Determinar vista inicial según el rol
        const initialView = isBarra ? 'barra' : 'pos';
        
        // Mostrar vista inicial
        this.showView(initialView);
    },
    
    generateNavMenu() {
        const nav = document.getElementById('nav-menu');
        const isAdmin = Auth.hasRole(['admin']);
        const isBarra = Auth.hasRole(['barra']);
        
        let menuItems = [];
        
        // Si es barra, solo mostrar vista de barra (sin acceso a POS ni mesas)
        if (isBarra) {
            menuItems = [
                { id: 'barra', icon: '🍹', label: 'Panel de Barra' }
            ];
        } else {
            // Meseros y admin ven las opciones normales
            menuItems = [
                { id: 'pos', icon: '🖥️', label: 'Punto de Venta' },
                { id: 'orders', icon: '📋', label: 'Pedidos' },
                { id: 'tables', icon: '🪑', label: 'Mesas' }
            ];
        }
        
        if (isAdmin) {
            menuItems.push(
                { id: 'barra', icon: '🍹', label: 'Panel de Barra' },
                { id: 'products', icon: '🍽️', label: 'Productos' },
                { id: 'clients', icon: '👥', label: 'Clientes' },
                { id: 'users', icon: '👤', label: 'Usuarios' },
                { id: 'sales', icon: '💰', label: 'Ventas' },
                { id: 'reports', icon: '📊', label: 'Reportes' },
                { id: 'settings', icon: '⚙️', label: 'Configuración' }
            );
        }
        
        nav.innerHTML = menuItems.map(item => `
            <li>
                <a href="#" data-view="${item.id}" class="${item.id === this.currentView ? 'active' : ''}">
                    <span class="nav-icon">${item.icon}</span>
                    <span>${item.label}</span>
                </a>
            </li>
        `).join('');
        
        // Agregar eventos de navegación
        nav.querySelectorAll('a').forEach(link => {
            link.onclick = (e) => {
                e.preventDefault();
                this.showView(link.dataset.view);
            };
        });
    },
    
    async showView(viewId) {
        this.currentView = viewId;
        
        // Actualizar navegación activa
        document.querySelectorAll('.sidebar-nav a').forEach(link => {
            link.classList.toggle('active', link.dataset.view === viewId);
        });
        
        // Ocultar todas las vistas
        document.querySelectorAll('.view').forEach(view => {
            view.classList.remove('active');
        });
        
        // Mostrar vista seleccionada
        document.getElementById(`${viewId}-view`).classList.add('active');
        
        // Cargar datos de la vista
        await this.loadViewData(viewId);
    },
    
    async loadViewData(viewId) {
        switch (viewId) {
            case 'pos':
                await this.loadPOSView();
                break;
            case 'orders':
                await this.loadOrdersView();
                break;
            case 'tables':
                await this.loadTablesView();
                break;
            case 'products':
                await this.loadProductsView();
                break;
            case 'clients':
                await this.loadClientsView();
                break;
            case 'users':
                await this.loadUsersView();
                break;
            case 'sales':
                await this.loadSalesView();
                break;
            case 'barra':
                await this.loadBarraView();
                break;
            case 'reports':
                await this.loadReportsView();
                break;
            case 'settings':
                await this.loadSettingsView();
                break;
        }
    },
    
    setupEventListeners() {
        // Búsqueda de productos
        document.getElementById('product-search').oninput = (e) => {
            this.filterProducts(e.target.value);
        };
        
        // Toggle del carrito en móvil (click en el encabezado)
        const cartHeader = document.querySelector('.cart-header');
        if (cartHeader) {
            cartHeader.onclick = () => {
                const cartPanel = document.querySelector('.cart-panel');
                if (cartPanel) {
                    cartPanel.classList.toggle('expanded');
                }
            };
        }
        
        // Toggle del sidebar en móvil
        const mobileMenuBtn = document.getElementById('mobile-menu-btn');
        const sidebar = document.getElementById('sidebar');
        if (mobileMenuBtn && sidebar) {
            mobileMenuBtn.onclick = () => {
                sidebar.classList.toggle('open');
            };
            
            // Cerrar sidebar al hacer click fuera
            document.addEventListener('click', (e) => {
                if (window.innerWidth <= 768) {
                    if (!sidebar.contains(e.target) && !mobileMenuBtn.contains(e.target)) {
                        sidebar.classList.remove('open');
                    }
                }
            });
        }
        
        // Selector de mesa
        document.getElementById('table-select').onchange = async (e) => {
            const tableId = e.target.value;
            const isAdmin = Auth.hasRole(['admin']);
            
            if (!tableId) {
                this.selectedTable = null;
                this.updateCartTableInfo();
                this.updateAddToOrderButton();
                return;
            }
            
            // Si es delivery o local, no necesita asignación
            if (tableId === 'delivery' || tableId === 'local') {
                this.selectedTable = tableId;
                this.updateCartTableInfo();
                this.updateAddToOrderButton();
                return;
            }
            
            // Verificar acceso a la mesa
            const canAccess = await this.canAccessTable(tableId);
            if (!canAccess) {
                const table = await this.getTableInfo(tableId);
                Toast.show(`No puedes acceder a esta mesa. Está asignada a ${table?.assignedWaiterName}`, 'warning');
                e.target.value = this.selectedTable || '';
                return;
            }
            
            // Asignar mesa al mesero si no está asignada
            const table = await this.getTableInfo(tableId);
            if (!table.assignedWaiterId && !isAdmin) {
                // Mostrar confirmación antes de asignar
                Modal.showConfirm('Asignar Mesa', 
                    `¿Deseas asignar la Mesa ${table.number} a tu nombre?`, 
                    async () => {
                        await this.assignTableToWaiter(tableId);
                        this.selectedTable = tableId;
                        this.updateCartTableInfo();
                        this.updateAddToOrderButton();
                    },
                    () => {
                        // Cancelar - resetear selector
                        e.target.value = '';
                    }
                );
            } else {
                this.selectedTable = tableId;
                this.updateCartTableInfo();
                this.updateAddToOrderButton();
            }
        };
        
        // Toggle para enviar solo a barra (sin impresión en cocina)
        const barOnlyToggle = document.getElementById('bar-only-toggle');
        if (barOnlyToggle) {
            barOnlyToggle.onchange = (e) => {
                this.barOnlyMode = e.target.checked;
                const label = document.getElementById('bar-only-label');
                if (label) {
                    label.textContent = e.target.checked ? '🏪 Solo BARRA (sin cocina)' : '📋 Todos los pedidos';
                    label.style.color = e.target.checked ? '#f59e0b' : '';
                }
            };
        }
        
        // Descuento
        document.getElementById('discount-percent').onchange = () => {
            this.updateCartTotals();
        };
        
        // Búsqueda de cliente
        document.getElementById('search-client-btn').onclick = () => {
            this.searchClient();
        };
        
        document.getElementById('client-ci').onkeypress = (e) => {
            if (e.key === 'Enter') this.searchClient();
        };
        
        // Confirmar pedido
        document.getElementById('add-to-order-btn').onclick = () => {
            this.confirmOrder();
        };
        
        // Filtro de pedidos
        document.getElementById('orders-filter').onchange = (e) => {
            this.filterOrders(e.target.value);
        };
        
        // Exportar ventas
        document.getElementById('export-sales-btn').onclick = () => {
            this.exportSalesToExcel();
        };
        
        // Generar reporte
        document.getElementById('generate-report-btn').onclick = () => {
            this.loadReportsView();
        };
        
        // Configuración de período de reporte
        document.getElementById('report-period').onchange = (e) => {
            const customDates = document.getElementById('report-start').parentElement;
            customDates.classList.toggle('hidden', e.target.value !== 'custom');
        };
        
        // Exportar/Importar datos
        document.getElementById('export-data-btn').onclick = async () => {
            await Storage.exportData();
            Toast.show('Datos exportados correctamente', 'success');
        };
        
        document.getElementById('import-data-btn').onclick = () => {
            document.getElementById('import-file').click();
        };
        
        document.getElementById('import-file').onchange = async (e) => {
            if (e.target.files[0]) {
                const result = await Storage.importData(e.target.files[0]);
                if (result.success) {
                    Toast.show('Datos importados correctamente', 'success');
                    this.loadViewData(this.currentView);
                } else {
                    Toast.show(result.error || 'Error al importar', 'error');
                }
            }
        };
        
        // Importar clientes desde Excel
        document.getElementById('import-excel-clients-btn').onclick = () => {
            document.getElementById('import-clients-file').click();
        };
        
        document.getElementById('import-clients-file').onchange = async (e) => {
            if (e.target.files[0]) {
                await this.importExcelFile(e.target.files[0], 'clients');
            }
        };
        
        // Importar productos desde Excel
        document.getElementById('import-excel-products-btn').onclick = () => {
            document.getElementById('import-products-file').click();
        };
        
        document.getElementById('import-products-file').onchange = async (e) => {
            if (e.target.files[0]) {
                await this.importExcelFile(e.target.files[0], 'products');
            }
        };
        
        // Reiniciar datos
        document.getElementById('reset-data-btn').onclick = () => {
            Modal.showConfirm('Reiniciar Datos', '¿Estás seguro? Esto eliminará todos los datos personalizados.', async () => {
                await Storage.resetData();
                Toast.show('Datos reiniciados', 'success');
                this.loadViewData(this.currentView);
            });
        };
        
        // Forms de configuración
        document.getElementById('settings-restaurant-form').onsubmit = (e) => {
            e.preventDefault();
            this.saveRestaurantSettings();
        };
        
        document.getElementById('settings-fiscal-form').onsubmit = (e) => {
            e.preventDefault();
            this.saveFiscalSettings();
        };
        
        document.getElementById('settings-print-form').onsubmit = (e) => {
            e.preventDefault();
            this.savePrintSettings();
        };

        document.getElementById('settings-email-form').onsubmit = (e) => {
            e.preventDefault();
            this.saveEmailSettings();
        };
    },
    
    // ========================================
    // VISTA POS
    // ========================================
    async loadPOSView() {
        await this.loadTables();
        await this.loadCategories();
        const products = await Storage.getProducts();
        this.renderProducts(products);
    },
    
    async loadTables() {
        const select = document.getElementById('table-select');
        const tables = await Storage.getTables();
        const isAdmin = Auth.hasRole(['admin']);
        const currentUser = Auth.currentUser;
        
        // Opciones especiales para delivery y retiro local (solo admin)
        const specialOptions = isAdmin ? `
            <optgroup label="─── Pedidos Especiales ───">
                <option value="delivery">🚗 Delivery</option>
                <option value="local">🏪 Retiro en Local</option>
            </optgroup>
        ` : '';
        
        // Generar opciones de mesas con información de asignación
        select.innerHTML = '<option value="">Seleccionar</option>' +
            tables.map(t => {
                let label = `🪑 Mesa ${t.number}`;
                let disabled = false;
                let className = '';
                
                // Verificar asignación de mesa
                if (t.assignedWaiterId) {
                    if (t.assignedWaiterId === currentUser?.id) {
                        label += ` (Yo)`;
                        className = 'my-assignment';
                    } else if (!isAdmin) {
                        // Mesa asignada a otro mesero
                        disabled = true;
                    }
                }
                
                return `<option value="${t.id}" ${disabled ? 'disabled' : ''} class="${className}">${label}</option>`;
            }).join('') +
            specialOptions;
        
        if (this.selectedTable) {
            select.value = this.selectedTable;
        }
    },
    
    // Asignar mesa al mesero actual
    async assignTableToWaiter(tableId) {
        const tables = await Storage.getTables();
        const table = tables.find(t => t.id === tableId);
        const currentUser = Auth.currentUser;
        
        if (!table || !currentUser) return false;
        
        // Verificar si ya está asignada
        if (table.assignedWaiterId && table.assignedWaiterId !== currentUser.id) {
            Toast.show(`Esta mesa está asignada a ${table.assignedWaiterName}`, 'warning');
            return false;
        }
        
        // Asignar al mesero actual
        table.assignedWaiterId = currentUser.id;
        table.assignedWaiterName = currentUser.name;
        table.assignedAt = new Date().toISOString();
        table.status = 'occupied';
        
        await Storage.saveTables(tables);
        await this.loadTables();
        
        Toast.show(`Mesa ${table.number} asignada a ti`, 'success');
        return true;
    },
    
    // Liberar mesa de la asignación del mesero
    async releaseTableFromWaiter(tableId, releaseByAdmin = false) {
        const tables = await Storage.getTables();
        const table = tables.find(t => t.id === tableId);
        
        if (!table) return false;
        
        // Verificar si hay pedidos sin pagar en esta mesa
        const orders = await Storage.getOrders();
        const unpaidOrders = orders.filter(o => o.tableId === tableId && o.status !== 'paid');
        
        if (unpaidOrders.length > 0 && !releaseByAdmin) {
            Toast.show('No puedes liberar la mesa mientras hay pedidos sin facturar', 'warning');
            return false;
        }
        
        // Liberar la mesa
        table.assignedWaiterId = null;
        table.assignedWaiterName = null;
        table.assignedAt = null;
        
        // Solo marcar como disponible si no hay pedidos activos
        const activeOrders = orders.filter(o => o.tableId === tableId && o.status !== 'paid');
        if (activeOrders.length === 0) {
            table.status = 'available';
        }
        
        await Storage.saveTables(tables);
        await this.loadTables();
        
        const message = releaseByAdmin 
            ? `Mesa ${table.number} liberada por el administrador`
            : `Mesa ${table.number} liberada`;
        
        Toast.show(message, 'success');
        return true;
    },
    
    // Verificar si el mesero puede acceder a la mesa
    async canAccessTable(tableId) {
        const tables = await Storage.getTables();
        const table = tables.find(t => t.id === tableId);
        const currentUser = Auth.currentUser;
        const isAdmin = Auth.hasRole(['admin']);
        
        if (!table || !currentUser) return false;
        
        // Admin siempre puede acceder
        if (isAdmin) return true;
        
        // Si no está asignada, puede asignarla
        if (!table.assignedWaiterId) return true;
        
        // Solo el mesero asignado puede acceder
        return table.assignedWaiterId === currentUser.id;
    },
    
    // Obtener información de la mesa
    async getTableInfo(tableId) {
        const tables = await Storage.getTables();
        return tables.find(t => t.id === tableId);
    },
    
    // Mostrar selector de mesas con asignaciones
    async showTableAssignmentModal() {
        const tables = await Storage.getTables();
        const currentUser = Auth.currentUser;
        const isAdmin = Auth.hasRole(['admin']);
        const users = await Storage.getUsers();
        const waiters = isAdmin ? users.filter(u => u.role === 'waiter') : [];
        
        const tablesHtml = tables.map(table => {
            const isAssigned = !!table.assignedWaiterId;
            const isMyTable = table.assignedWaiterId === currentUser?.id;
            const isAvailable = table.status === 'available';
            
            let statusClass = '';
            let statusText = '';
            let waiterBadge = '';
            
            if (isAssigned) {
                statusClass = 'assigned';
                statusText = `Asignada a: ${table.assignedWaiterName}`;
                waiterBadge = `<span class="waiter-badge-assignment">👤 ${table.assignedWaiterName}</span>`;
                
                if (isMyTable) {
                    statusClass += ' my-table';
                    statusText = 'Asignada a ti';
                }
            } else if (isAvailable) {
                statusClass = 'available';
                statusText = 'Libre';
            } else {
                statusClass = 'occupied';
                statusText = 'Ocupada';
            }
            
            return `
                <div class="table-assignment-card ${statusClass}" data-table-id="${table.id}">
                    <div class="table-assignment-header">
                        <h4>Mesa ${table.number}</h4>
                        ${waiterBadge}
                    </div>
                    <div class="table-assignment-body">
                        <p class="table-status">${statusText}</p>
                        <p class="table-capacity">Capacidad: ${table.capacity} personas</p>
                    </div>
                    <div class="table-assignment-actions">
                        ${isMyTable ? 
                            `<button class="btn btn-outline btn-sm" onclick="App.releaseTableFromWaiter('${table.id}')">Liberar</button>` :
                            (!isAssigned && isAvailable) ?
                                `<button class="btn btn-primary btn-sm" onclick="App.assignTableAndClose('${table.id}')">Tomar Mesa</button>` :
                                (isAdmin && isAssigned) ?
                                    `<button class="btn btn-danger btn-sm" onclick="App.releaseTableFromWaiter('${table.id}', true)">Liberar</button>` :
                                    ''
                        }
                    </div>
                </div>
            `;
        }).join('');
        
        Modal.open('Gestión de Mesas', `
            <div class="table-assignments-grid">
                ${tablesHtml}
            </div>
        `);
    },
    
    // Asignar mesa y cerrar modal
    async assignTableAndClose(tableId) {
        if (await this.assignTableToWaiter(tableId)) {
            Modal.close();
            this.selectedTable = tableId;
            this.updateCartTableInfo();
            this.updateAddToOrderButton();
        }
    },
    
    async loadCategories() {
        const products = await Storage.getProducts();
        const categories = [...new Set(products.map(p => p.category))];
        const container = document.getElementById('category-buttons');
        
        container.innerHTML = categories.map(cat => `
            <button class="category-tab" data-category="${cat}">${cat}</button>
        `).join('');
        
        container.querySelectorAll('.category-tab').forEach(btn => {
            btn.onclick = () => {
                container.querySelectorAll('.category-tab').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.filterProductsByCategory(btn.dataset.category);
            };
        });
        
        // Evento para "Todos"
        document.querySelector('.category-tab[data-category="all"]').onclick = async () => {
            container.querySelectorAll('.category-tab').forEach(b => b.classList.remove('active'));
            document.querySelector('.category-tab[data-category="all"]').classList.add('active');
            const products = await Storage.getProducts();
            this.renderProducts(products);
        };
    },
    
    loadProducts() {
        // Products ya cargados por loadCategories
    },
    
    renderProducts(products) {
        const grid = document.getElementById('products-grid');
        
        if (products.length === 0) {
            grid.innerHTML = '<p style="text-align: center; color: #64748b; grid-column: 1/-1;">No se encontraron productos</p>';
            return;
        }
        
        grid.innerHTML = products.map(p => `
            <div class="product-card" data-id="${p.id}" onclick="App.addToCart('${p.id}')">
                <div class="product-image">
                    ${p.image ? `<img src="${p.image}" alt="${p.name}" onerror="this.style.display='none'; this.parentElement.textContent='${p.icon || '🍽️'}'">` : (p.icon || '🍽️')}
                </div>
                <div class="product-info">
                    <h4 class="product-name">${p.name}</h4>
                    <p class="product-category">${p.category}</p>
                    <span class="product-price">${Utils.formatCurrency(p.price)}</span>
                </div>
            </div>
        `).join('');
    },
    
    async filterProducts(searchTerm) {
        const term = searchTerm.toLowerCase();
        const products = await Storage.getProducts();
        const filtered = products.filter(p => 
            p.name.toLowerCase().includes(term) || 
            p.category.toLowerCase().includes(term)
        );
        this.renderProducts(filtered);
    },
    
    async filterProductsByCategory(category) {
        const products = await Storage.getProducts();
        const filtered = category === 'all' 
            ? products 
            : products.filter(p => p.category === category);
        this.renderProducts(filtered);
    },
    
    async addToCart(productId) {
        const products = await Storage.getProducts();
        const product = products.find(p => p.id === productId);
        
        if (!product) return;
        
        if (product.stock <= 0) {
            Toast.show('Producto sin stock', 'warning');
            return;
        }
        
        // Preguntar por notas si es comida (para cocina)
        if (product.type === 'food') {
            Modal.showPrompt('Nota del Producto', 
                `¿Deseas agregar una nota a "${product.name}"?\nEj: "Sin tomate", "Con salsa aparte", etc.`,
                async (note) => {
                    const noteText = note ? note.trim() : '';
                    this.addToCartWithNote(product, noteText);
                },
                'Agregar nota',
                'Sin nota'
            );
        } else {
            this.addToCartWithNote(product, '');
        }
    },
    
    addToCartWithNote(product, note) {
        const existingItem = this.cart.find(item => item.productId === product.id);
        
        if (existingItem) {
            // Si ya existe, aumentar cantidad
            if (existingItem.quantity >= product.stock) {
                Toast.show('Stock insuficiente', 'warning');
                return;
            }
            existingItem.quantity++;
            
            // Si tenía nota anterior y ahora quiere agregar, actualizar
            if (note && !existingItem.note) {
                existingItem.note = note;
            }
        } else {
            this.cart.push({
                productId: product.id,
                name: product.name,
                price: product.price,
                category: product.category,
                type: product.type,
                quantity: 1,
                note: note || ''
            });
        }
        
        this.renderCart();
        this.updateCartTotals();
        this.updateAddToOrderButton();
    },
    
    renderCart() {
        const container = document.getElementById('cart-items');
        
        if (this.cart.length === 0) {
            container.innerHTML = `
                <div class="cart-empty">
                    <span>🛒</span>
                    <p>El carrito está vacío</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = this.cart.map((item, index) => `
            <div class="cart-item" data-index="${index}">
                <div class="cart-item-info">
                    <h4>${item.name}</h4>
                    ${item.note ? `<span class="item-note">📝 ${item.note}</span>` : ''}
                    <span>${Utils.formatCurrency(item.price)}</span>
                </div>
                <div class="cart-item-controls">
                    <button class="qty-btn minus" onclick="App.updateCartItem(${index}, -1)">-</button>
                    <span class="qty-value">${item.quantity}</span>
                    <button class="qty-btn plus" onclick="App.updateCartItem(${index}, 1)">+</button>
                    <button class="remove-btn" onclick="App.removeFromCart(${index})">&times;</button>
                </div>
            </div>
        `).join('');
    },
    
    updateCartItem(index, change) {
        const item = this.cart[index];
        if (!item) return;
        
        item.quantity += change;
        
        if (item.quantity <= 0) {
            this.removeFromCart(index);
        } else {
            this.renderCart();
            this.updateCartTotals();
            this.updateAddToOrderButton();
        }
    },
    
    removeFromCart(index) {
        this.cart.splice(index, 1);
        this.renderCart();
        this.updateCartTotals();
        this.updateAddToOrderButton();
    },
    
    updateCartTotals() {
        const subtotal = this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const discountPercent = parseFloat(document.getElementById('discount-percent').value) || 0;
        const discountAmount = subtotal * (discountPercent / 100);
        const subtotalAfterDiscount = subtotal - discountAmount;
        
        const { ivaAmount } = Utils.calculateIVA(subtotalAfterDiscount);
        
        const total = subtotalAfterDiscount;
        
        document.getElementById('cart-subtotal').textContent = Utils.formatCurrency(subtotal);
        document.getElementById('cart-iva').textContent = Utils.formatCurrency(ivaAmount);
        document.getElementById('cart-discount').textContent = '- ' + Utils.formatCurrency(discountAmount);
        document.getElementById('cart-total').textContent = Utils.formatCurrency(total);
    },
    
    async updateCartTableInfo() {
        const info = document.getElementById('cart-table-info');
        if (this.selectedTable) {
            if (this.selectedTable === 'delivery') {
                info.textContent = '🚗 Delivery';
            } else if (this.selectedTable === 'local') {
                info.textContent = '🏪 Retiro Local';
            } else {
                const tables = await Storage.getTables();
                const table = tables.find(t => t.id === this.selectedTable);
                info.textContent = table ? `Mesa ${table.number}` : 'Mesa asignada';
            }
        } else {
            info.textContent = 'Sin mesa asignada';
        }
    },
    
    updateAddToOrderButton() {
        const btn = document.getElementById('add-to-order-btn');
        btn.disabled = !this.selectedTable || this.cart.length === 0;
    },
    
    async searchClient() {
        const ci = document.getElementById('client-ci').value.trim();
        const clients = await Storage.getClients();
        const client = clients.find(c => c.ci === ci);
        
        const infoEl = document.getElementById('client-info');
        
        if (client) {
            this.selectedClient = client;
            infoEl.classList.remove('hidden');
            infoEl.innerHTML = `
                <strong>${client.name}</strong><br>
                CI/RUC: ${client.ci}<br>
                Total compras: ${Utils.formatCurrency(client.totalPurchases)}
            `;
        } else {
            // Si no existe, ofrecer crear
            Modal.showConfirm('Cliente No Encontrado', `¿Desear crear un nuevo cliente con CI/RUC: ${ci}?`, async () => {
                this.selectedClient = { id: Utils.generateId(), name: 'Nuevo Cliente', ci: ci, email: '', phone: '', totalPurchases: 0 };
                const clients = await Storage.getClients();
                clients.push(this.selectedClient);
                await Storage.saveClients(clients);
                Toast.show('Cliente creado', 'success');
                infoEl.classList.remove('hidden');
                infoEl.innerHTML = `
                    <strong>${this.selectedClient.name}</strong><br>
                    CI/RUC: ${this.selectedClient.ci}
                `;
                Modal.close();
            });
        }
    },
    
    async confirmOrder() {
        if (!this.selectedTable || this.cart.length === 0) return;
        
        // Verificar si es delivery o local (solo admin puede)
        const isDelivery = this.selectedTable === 'delivery';
        const isLocal = this.selectedTable === 'local';
        const isAdmin = Auth.hasRole(['admin']);
        
        if ((isDelivery || isLocal) && !isAdmin) {
            Toast.show('Solo el administrador puede crear pedidos de Delivery o Retiro en Local', 'warning');
            return;
        }
        
        // Determinar si es mesa normal, delivery o retiro local
        let tableNumber = '';
        let tableName = '';
        
        if (isDelivery) {
            tableNumber = 'DELIVERY';
            tableName = '🚗 Delivery';
        } else if (isLocal) {
            tableNumber = 'LOCAL';
            tableName = '🏪 Retiro Local';
        } else {
            const tables = await Storage.getTables();
            const table = tables.find(t => t.id === this.selectedTable);
            if (!table) {
                Toast.show('Mesa no válida', 'error');
                return;
            }
            tableNumber = table.number;
            tableName = `Mesa ${table.number}`;
        }
        
        const subtotal = this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const discountPercent = parseFloat(document.getElementById('discount-percent').value) || 0;
        const discountAmount = subtotal * (discountPercent / 100);
        
        const order = {
            id: Utils.generateId(),
            tableId: this.selectedTable,
            tableNumber: tableNumber,
            orderType: isDelivery ? 'delivery' : (isLocal ? 'local' : 'table'),
            waiterId: Auth.currentUser.id,
            waiterName: Auth.currentUser.name,
            items: [...this.cart],
            subtotal: subtotal,
            discount: discountAmount,
            discountPercent: discountPercent,
            total: subtotal - discountAmount,
            status: 'pending',
            client: this.selectedClient,
            createdAt: new Date().toISOString(),
            barOnly: this.barOnlyMode, // Marcar si es solo para barra (sin impresión en cocina)
            drinksDelivered: [] // Array de IDs de items de bebidas entregados por la barra
        };
        
        // Guardar pedido
        const orders = await Storage.getOrders();
        orders.push(order);
        await Storage.saveOrders(orders);
        
        // Separar items por tipo para impresión
        const foodItems = order.items.filter(item => item.type === 'food');
        const drinkItems = order.items.filter(item => item.type === 'drink');
        
        // Solo imprimir en cocina si NO es modo "solo barra"
        if (!this.barOnlyMode) {
            // Imprimir ticket de cocina para comidas (SIEMPRE para delivery y local)
            if (foodItems.length > 0) {
                Print.kitchenTicket(order, 'kitchen');
            }
            
            // Solo imprimir en barra si hay COMIDA y el admin quiere ver las bebidas
            // Si SOLO hay bebidas, no imprimir (el mesero llevará la orden verbalmente)
            if (drinkItems.length > 0 && foodItems.length > 0 && Auth.hasRole(['admin'])) {
                Print.kitchenTicket(order, 'bar');
                Toast.show('Pedido enviado a BARRA', 'success');
            } else if (drinkItems.length > 0) {
                Toast.show('Bebidas preparadas: ' + drinkItems.map(d => d.name).join(', '), 'info');
            }
        } else {
            // Modo solo barra - solo mostrar notificación
            if (drinkItems.length > 0) {
                Toast.show('🏪 Pedido solo para BARRA (sin impresión)', 'info');
            } else if (foodItems.length > 0) {
                Toast.show('🏪 Pedido de comida solo para BARRA (sin cocina)', 'info');
            }
        }
        
        // Limpiar carrito
        this.cart = [];
        this.selectedTable = null;
        this.selectedClient = null;
        
        // Resetear formulario
        document.getElementById('table-select').value = '';
        document.getElementById('client-ci').value = '';
        document.getElementById('client-info').classList.add('hidden');
        document.getElementById('discount-percent').value = 0;
        
        this.renderCart();
        this.updateCartTableInfo();
        this.updateCartTotals();
        this.updateAddToOrderButton();
        
        // Mensaje según tipo de pedido
        if (isDelivery) {
            Toast.show('Pedido para Delivery creado ✓', 'success');
        } else if (isLocal) {
            Toast.show('Pedido para Retiro en Local creado ✓', 'success');
        } else {
            Toast.show('Pedido confirmado correctamente', 'success');
        }
        
        // Recargar vistas
        if (!isDelivery && !isLocal) {
            await this.loadTables();
        }
    },
    
    // ========================================
    // VISTA PEDIDOS
    // ========================================
    async loadOrdersView() {
        const orders = await Storage.getOrders();
        
        // Obtener información de las mesas
        const tables = await Storage.getTables();
        
        // Renderizar pedidos
        this.renderOrders(orders, tables);
        
        // Filtro
        document.getElementById('orders-filter').onchange = async (e) => {
            await this.filterOrders(e.target.value);
        };
    },
    
    async filterOrders(status) {
        const orders = await Storage.getOrders();
        const tables = await Storage.getTables();
        
        let filtered = orders;
        if (status !== 'all') {
            filtered = orders.filter(o => o.status === status);
        }
        
        this.renderOrders(filtered, tables);
    },
    
    renderOrders(orders, tables) {
        const tbody = document.getElementById('orders-table-body');
        const emptyEl = document.getElementById('orders-empty');
        
        // Safety check - if elements don't exist, do nothing
        if (!tbody || !emptyEl) {
            console.warn('Orders table elements not found in DOM');
            return;
        }
        
        if (orders.length === 0) {
            tbody.innerHTML = '';
            emptyEl.classList.remove('hidden');
            return;
        }
        
        emptyEl.classList.add('hidden');
        
        // CORRECCIÓN: Ordenar pedidos por fecha - más nuevos primero
        orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        
        tbody.innerHTML = orders.map(order => {
            // Determinar mesa/tipo
            let tableInfo = '';
            if (order.orderType === 'delivery') {
                tableInfo = '🚗 Delivery';
            } else if (order.orderType === 'local') {
                tableInfo = '🏪 Retiro Local';
            } else {
                const table = tables.find(t => t.id === order.tableId);
                tableInfo = table ? `Mesa ${table.number}` : order.tableNumber;
            }
            
            // Obtener fecha y hora
            const created = new Date(order.createdAt);
            
            // Generar detalles de items para mostrar en la tabla (incluyendo notas)
            const itemsDetails = order.items.slice(0, 3).map(item => {
                let itemHtml = `<div class="order-item-detail"><span class="item-qty">${item.quantity}x</span> ${item.name}`;
                if (item.note) {
                    itemHtml += ` <span class="item-note-inline">(${item.note})</span>`;
                }
                itemHtml += '</div>';
                return itemHtml;
            }).join('');
            const moreItems = order.items.length > 3 ? `<div class="order-item-more">+${order.items.length - 3} más...</div>` : '';
            
            // Determinar badge de estado (solo pending, delivered o paid)
            let statusClass = '';
            let statusText = '';
            if (order.status === 'pending') {
                statusClass = 'status-pending';
                statusText = 'Pendiente';
            } else if (order.status === 'delivered') {
                statusClass = 'status-ready';
                statusText = 'Entregado';
            } else if (order.status === 'paid') {
                statusClass = 'status-paid';
                statusText = 'Pagado';
            }
            
            // Verificar permisos
            const isAdmin = Auth.hasRole(['admin']);
            
            // Solo mostrar botón de facturar mesa si es delivery/local o mesa normal con status delivered
            const showTableBillBtn = (order.orderType === 'table' || order.orderType === 'delivery' || order.orderType === 'local') && 
                                     order.status === 'delivered';
            
            return `
                <tr>
                    <td><strong>${order.id.substring(0, 8).toUpperCase()}</strong></td>
                    <td>${Utils.formatDate(created)}<br><small>${Utils.formatTime(created)}</small></td>
                    <td>${tableInfo}</td>
                    <td>
                        <div class="order-items-preview">
                            ${itemsDetails}
                            ${moreItems}
                        </div>
                    </td>
                    <td><strong>${Utils.formatCurrency(order.total)}</strong></td>
                    <td>
                        <span class="status-badge ${statusClass}">${statusText}</span>
                    </td>
                    <td class="actions">
                        ${order.status === 'pending' ? `
                            ${isAdmin ? `
                                <button class="btn btn-outline btn-sm" onclick="App.editOrder('${order.id}')" title="Modificar Pedido">✏️</button>
                                <button class="btn btn-danger btn-sm" onclick="App.cancelOrder('${order.id}')" title="Cancelar Pedido">✕</button>
                                <button class="btn btn-success btn-sm" onclick="App.updateOrderStatus('${order.id}', 'delivered')" title="Marcar como Entregado">✓</button>
                            ` : ''}
                        ` : ''}
                        ${order.status === 'delivered' ? `
                            ${isAdmin ? `
                                <button class="btn btn-primary btn-sm" onclick="App.showPaymentForOrder('${order.id}')" title="Facturar Este Pedido">💰</button>
                                ${showTableBillBtn ? `
                                    <button class="btn btn-warning btn-sm" onclick="App.showPaymentForTable('${order.tableId}')" title="Facturar Toda la Mesa">📊</button>
                                ` : ''}
                            ` : ''}
                            <button class="btn btn-outline btn-sm" onclick="App.showOrderDetails('${order.id}')" title="Ver Detalles">👁️</button>
                        ` : ''}
                        ${order.status === 'paid' ? `
                            <button class="btn btn-outline btn-sm" onclick="App.showOrderDetails('${order.id}')" title="Ver Detalles">👁️</button>
                        ` : ''}
                    </td>
                </tr>
            `;
        }).join('');
    },
    
    async updateOrderStatus(orderId, status) {
        const orders = await Storage.getOrders();
        const order = orders.find(o => o.id === orderId);
        
        if (order) {
            order.status = status;
            await Storage.saveOrders(orders);
            
            if (status === 'delivered') {
                Toast.show('Pedido marcado como Entregado', 'success');
            }
            
            // Recargar vista
            await this.loadOrdersView();
        }
    },
    
    async cancelOrder(orderId) {
        const isAdmin = Auth.hasRole(['admin']);
        if (!isAdmin) {
            Toast.show('Solo el administrador puede cancelar pedidos', 'warning');
            return;
        }

        // Mostrar modal para ingresar motivo de cancelación
        Modal.open('Cancelar Pedido', `
            <div class="form-group">
                <label>Motivo de la cancelación</label>
                <textarea id="cancel-reason" class="form-control" rows="3" placeholder="Ingresa el motivo de la cancelación..."></textarea>
            </div>
            <div class="form-actions">
                <button type="button" class="btn btn-outline" onclick="Modal.close()">Volver</button>
                <button type="button" class="btn btn-danger" id="confirm-cancel-btn">✕ Cancelar Pedido</button>
            </div>
        `);

        document.getElementById('confirm-cancel-btn').onclick = async () => {
            const reason = document.getElementById('cancel-reason').value.trim() || 'No especificado';
            const settings = await Storage.getSettings();

            const orders = await Storage.getOrders();
            const orderIndex = orders.findIndex(o => o.id === orderId);

            if (orderIndex === -1) {
                Toast.show('Pedido no encontrado', 'error');
                return;
            }

            const order = orders[orderIndex];

            // Imprimir ticket de cancelación ANTES de cambiar el estado
            Print.cancellationTicket(order, reason, settings);

            orders[orderIndex].status = 'cancelled';
            await Storage.saveOrders(orders);

            Toast.show('Pedido cancelado e impreso', 'success');
            Modal.close();
            await this.loadOrdersView();
        };
    },
    
    async editOrder(orderId) {
        const isAdmin = Auth.hasRole(['admin']);
        if (!isAdmin) {
            Toast.show('Solo el administrador puede modificar pedidos', 'warning');
            return;
        }

        const orders = await Storage.getOrders();
        const order = orders.find(o => o.id === orderId);

        if (!order) {
            Toast.show('Pedido no encontrado', 'error');
            return;
        }

        // No permitir editar pedidos ya pagados
        if (order.status === 'paid') {
            Toast.show('No se puede editar un pedido ya pagado', 'warning');
            return;
        }

        // Generar HTML para los items editables
        const itemsHtml = order.items.map((item, index) => `
            <div class="edit-order-item" data-index="${index}">
                <div class="edit-item-info">
                    <span class="edit-item-name">${item.quantity}x ${item.name}</span>
                    ${item.note ? `<span class="edit-item-note">📝 ${item.note}</span>` : ''}
                </div>
                <div class="edit-item-actions">
                    <button type="button" class="btn btn-sm btn-outline" onclick="App.editOrderItem(${index}, 'decrease')" ${item.quantity <= 1 ? 'disabled' : ''}>-</button>
                    <span class="edit-item-qty">${item.quantity}</span>
                    <button type="button" class="btn btn-sm btn-outline" onclick="App.editOrderItem(${index}, 'increase')">+</button>
                    <button type="button" class="btn btn-sm btn-danger" onclick="App.editOrderItem(${index}, 'remove')">✕</button>
                </div>
                <div class="edit-item-price">
                    ${Utils.formatCurrency(item.price * item.quantity)}
                </div>
            </div>
        `).join('');

        // Generar opciones de productos para agregar
        const products = await Storage.getProducts();
        const foodProducts = products.filter(p => p.type === 'food' && p.active);
        const drinkProducts = products.filter(p => p.type === 'drink' && p.active);

        const addProductOptions = [...foodProducts, ...drinkProducts]
            .map(p => `<option value="${p.id}">${p.name} (${Utils.formatCurrency(p.price)})</option>`)
            .join('');

        Modal.open(`Editar Pedido #${order.id.substring(0, 8).toUpperCase()}`, `
            <div class="edit-order-container">
                <div class="edit-order-info">
                    <p><strong>Mesa:</strong> ${order.tableNumber}</p>
                    <p><strong>Mesero:</strong> ${order.waiterName}</p>
                    <p><strong>Fecha:</strong> ${Utils.formatDate(order.createdAt)} ${Utils.formatTime(order.createdAt)}</p>
                </div>

                <div class="edit-order-items">
                    <h4>Items del Pedido</h4>
                    <div id="edit-items-list">
                        ${itemsHtml}
                    </div>
                </div>

                <div class="edit-order-add">
                    <h4>Agregar Producto</h4>
                    <div class="edit-add-row">
                        <select id="edit-add-product">
                            <option value="">Seleccionar producto...</option>
                            ${addProductOptions}
                        </select>
                        <button type="button" class="btn btn-primary btn-sm" onclick="App.editAddProduct()">Agregar</button>
                    </div>
                </div>

                <div class="edit-order-totals">
                    <div class="total-row">
                        <span>Subtotal:</span>
                        <span id="edit-subtotal">${Utils.formatCurrency(order.subtotal)}</span>
                    </div>
                    <div class="total-row">
                        <span>Descuento:</span>
                        <span>${Utils.formatCurrency(order.discount)}</span>
                    </div>
                    <div class="total-row total-final">
                        <span>TOTAL:</span>
                        <span id="edit-total">${Utils.formatCurrency(order.total)}</span>
                    </div>
                </div>

                <div class="form-actions">
                    <button type="button" class="btn btn-outline" onclick="Modal.close()">Cancelar</button>
                    <button type="button" class="btn btn-primary" onclick="App.saveOrderEdit('${orderId}')">Guardar Cambios</button>
                </div>
            </div>
        `);

        // Guardar referencia para edición
        this.editingOrder = { ...order, items: [...order.items] };
    },

    editOrderItem(index, action) {
        if (!this.editingOrder || !this.editingOrder.items[index]) return;

        const item = this.editingOrder.items[index];

        if (action === 'increase') {
            item.quantity++;
        } else if (action === 'decrease' && item.quantity > 1) {
            item.quantity--;
        } else if (action === 'remove') {
            this.editingOrder.items.splice(index, 1);
        }

        this.updateEditOrderView();
    },

    editAddProduct() {
        const productSelect = document.getElementById('edit-add-product');
        const productId = productSelect.value;

        if (!productId) {
            Toast.show('Selecciona un producto', 'warning');
            return;
        }

        if (!this.editingOrder) return;

        // Buscar el producto
        Storage.getProducts().then(products => {
            const product = products.find(p => p.id === productId);
            if (!product) {
                Toast.show('Producto no encontrado', 'error');
                return;
            }

            // Verificar si ya existe el producto en el pedido
            const existingItem = this.editingOrder.items.find(i => i.productId === product.id);
            if (existingItem) {
                existingItem.quantity++;
            } else {
                this.editingOrder.items.push({
                    productId: product.id,
                    name: product.name,
                    price: product.price,
                    category: product.category,
                    type: product.type,
                    quantity: 1,
                    note: ''
                });
            }

            this.updateEditOrderView();
            productSelect.value = '';
        });
    },

    updateEditOrderView() {
        if (!this.editingOrder) return;

        // Recalcular totales
        const subtotal = this.editingOrder.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const discount = subtotal * (this.editingOrder.discountPercent / 100);
        const total = subtotal - discount;

        // Actualizar HTML de items
        const itemsHtml = this.editingOrder.items.map((item, index) => `
            <div class="edit-order-item" data-index="${index}">
                <div class="edit-item-info">
                    <span class="edit-item-name">${item.quantity}x ${item.name}</span>
                    ${item.note ? `<span class="edit-item-note">📝 ${item.note}</span>` : ''}
                </div>
                <div class="edit-item-actions">
                    <button type="button" class="btn btn-sm btn-outline" onclick="App.editOrderItem(${index}, 'decrease')" ${item.quantity <= 1 ? 'disabled' : ''}>-</button>
                    <span class="edit-item-qty">${item.quantity}</span>
                    <button type="button" class="btn btn-sm btn-outline" onclick="App.editOrderItem(${index}, 'increase')">+</button>
                    <button type="button" class="btn btn-sm btn-danger" onclick="App.editOrderItem(${index}, 'remove')">✕</button>
                </div>
                <div class="edit-item-price">
                    ${Utils.formatCurrency(item.price * item.quantity)}
                </div>
            </div>
        `).join('');

        document.getElementById('edit-items-list').innerHTML = itemsHtml || '<p class="empty-message">No hay items en el pedido</p>';

        // Actualizar totales
        document.getElementById('edit-subtotal').textContent = Utils.formatCurrency(subtotal);
        document.getElementById('edit-total').textContent = Utils.formatCurrency(total);
    },

    async saveOrderEdit(orderId) {
        if (!this.editingOrder || this.editingOrder.items.length === 0) {
            Toast.show('El pedido debe tener al menos un producto', 'warning');
            return;
        }

        const orders = await Storage.getOrders();
        const orderIndex = orders.findIndex(o => o.id === orderId);

        if (orderIndex === -1) {
            Toast.show('Pedido no encontrado', 'error');
            return;
        }

        const oldOrder = orders[orderIndex];

        // Recalcular totales
        const subtotal = this.editingOrder.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const discount = subtotal * (this.editingOrder.discountPercent / 100);
        const total = subtotal - discount;

        // Verificar si hubo cambios
        const hasChanges = oldOrder.subtotal !== subtotal || oldOrder.discount !== discount || oldOrder.total !== total ||
            JSON.stringify(oldOrder.items) !== JSON.stringify(this.editingOrder.items);

        // Actualizar pedido
        orders[orderIndex].items = [...this.editingOrder.items];
        orders[orderIndex].subtotal = subtotal;
        orders[orderIndex].discount = discount;
        orders[orderIndex].total = total;
        orders[orderIndex].editedAt = new Date().toISOString();
        orders[orderIndex].editedBy = Auth.currentUser?.name;

        await Storage.saveOrders(orders);

        // Imprimir ticket de modificación si hubo cambios
        if (hasChanges) {
            const settings = await Storage.getSettings();
            const editNote = `Modificación por: ${Auth.currentUser?.name}`;
            Print.editedTicket(orders[orderIndex], editNote, settings);
        }

        Toast.show('Pedido actualizado correctamente', 'success');
        Modal.close();

        // Recargar vista
        await this.loadOrdersView();
    },
    
    async showPaymentForOrder(orderId) {
        // Verificar que solo admin pueda facturar
        const isAdmin = Auth.hasRole(['admin']);
        if (!isAdmin) {
            Toast.show('Solo el administrador puede facturar pedidos', 'warning');
            return;
        }

        const orders = await Storage.getOrders();
        const order = orders.find(o => o.id === orderId);

        if (!order) {
            Toast.show('Pedido no encontrado', 'error');
            return;
        }

        const settings = await Storage.getSettings();
        const { ivaBase } = Utils.calculateIVA(order.total);

        // Generar detalles de items
        const itemsDetails = order.items.map(item => `
            <div class="payment-item">
                <span>${item.quantity}x ${item.name}</span>
                <span>${Utils.formatCurrency(item.price * item.quantity)}</span>
            </div>
        `).join('');

        // Generar opciones de clientes
        const clients = await Storage.getClients();
        const clientsOptions = clients.map(c => `<option value="${c.name} (${c.ci})">`).join('\n');

        // Mostrar modal de pago con botones de confirmación en el footer
        Modal.open('Facturar Pedido', `
            <div class="payment-summary">
                <div class="payment-info">
                    <p><strong>Pedido:</strong> #${order.id.substring(0, 8).toUpperCase()}</p>
                    <p><strong>Mesa:</strong> ${order.tableNumber}</p>
                    <p><strong>Mesero:</strong> ${order.waiterName}</p>
                    <p><strong>Fecha:</strong> ${Utils.formatDate(order.createdAt)} ${Utils.formatTime(order.createdAt)}</p>
                </div>
                <div class="payment-items">
                    <h4>Items del Pedido:</h4>
                    ${itemsDetails}
                </div>
                <div class="payment-totals">
                    <div class="total-row">
                        <span>Subtotal:</span>
                        <span>${Utils.formatCurrency(order.subtotal)}</span>
                    </div>
                    ${order.discount > 0 ? `
                        <div class="total-row">
                            <span>Descuento:</span>
                            <span>-${Utils.formatCurrency(order.discount)}</span>
                        </div>
                    ` : ''}
                    <div class="total-row iva-row">
                        <span>IVA (10%):</span>
                        <span>${Utils.formatCurrency(order.total - ivaBase)}</span>
                    </div>
                    <div class="total-row total-final">
                        <span>TOTAL:</span>
                        <span>${Utils.formatCurrency(order.total)}</span>
                    </div>
                </div>
            </div>
            <div class="form-group">
                <label>Método de Pago</label>
                <select id="order-payment-method">
                    <option value="efectivo">Efectivo</option>
                    <option value="tarjeta">Tarjeta</option>
                    <option value="transferencia">Transferencia</option>
                </select>
            </div>
            <div class="form-group">
                <label>Buscar Cliente (nombre o CI/RUC)</label>
                <input type="text" id="order-client-search" placeholder="Escribe para buscar..." list="clients-list">
                <datalist id="clients-list">
                    ${clientsOptions}
                </datalist>
                <button type="button" class="btn btn-sm btn-outline" style="margin-top: 5px;" onclick="App.showAddClientForm()">+ Nuevo Cliente</button>
            </div>
            <div class="form-group" id="new-client-fields" style="display: none;">
                <label>Nuevo Cliente</label>
                <input type="text" id="new-client-name" placeholder="Nombre del cliente" style="margin-bottom: 5px;">
                <input type="text" id="new-client-ci" placeholder="CI/RUC" style="margin-bottom: 5px;">
                <input type="email" id="new-client-email" placeholder="Email (opcional para enviar factura)">
                <button type="button" class="btn btn-success btn-sm" style="margin-top: 8px;" onclick="App.saveNewClientFromOrder()">💾 Guardar Cliente</button>
            </div>
            <div class="form-group">
                <label>Cliente (seleccionado)</label>
                <select id="order-payment-client">
                    ${clients.map(c => `
                        <option value="${c.id}" data-name="${c.name}" data-ci="${c.ci}" ${order.client?.id === c.id ? 'selected' : ''}>${c.name} (${c.ci})</option>
                    `).join('')}
                </select>
            </div>
            <div class="form-group">
                <label>Email para enviar factura (opcional)</label>
                <input type="email" id="order-client-email" placeholder="cliente@email.com">
            </div>
        `, `
            <button type="button" class="btn btn-outline" onclick="Modal.close()">Cancelar</button>
            <button type="button" class="btn btn-primary" id="confirm-payment-btn">💰 Confirmar Pago e Imprimir</button>
        `);

        // Configurar búsqueda de clientes
        document.getElementById('order-client-search').oninput = (e) => {
            const searchTerm = e.target.value.toLowerCase();
            const clientSelect = document.getElementById('order-payment-client');
            const newClientFields = document.getElementById('new-client-fields');

            // CORRECCIÓN: Buscar cliente EXACTO por ID primero, luego por nombre o CI
            // Si el término de búsqueda coincide exactamente con un ID, usar ese
            const exactIdMatch = clients.find(c => c.id === searchTerm);
            if (exactIdMatch) {
                clientSelect.value = exactIdMatch.id;
                document.getElementById('order-client-email').value = exactIdMatch.email || '';
                newClientFields.style.display = 'none';
                return;
            }

            // Buscar coincidencias
            const matchingClients = clients.filter(c =>
                c.name.toLowerCase().includes(searchTerm) ||
                c.ci.toLowerCase().includes(searchTerm)
            );

            if (matchingClients.length === 1) {
                // Solo una coincidencia, seleccionar automáticamente
                const matchingClient = matchingClients[0];
                clientSelect.value = matchingClient.id;
                document.getElementById('order-client-email').value = matchingClient.email || '';
                newClientFields.style.display = 'none';
            } else if (matchingClients.length > 1) {
                // Múltiples coincidencias - no auto-seleccionar, dejar que el usuario elija del select
                newClientFields.style.display = 'none';
            } else if (searchTerm.length > 2) {
                // No hay coincidencias y el término es suficientemente largo
                newClientFields.style.display = 'block';
                // Si el término contiene "(", es formato "Nombre (CI)", sino es solo CI/RUC
                if (searchTerm.includes('(')) {
                    document.getElementById('new-client-name').value = searchTerm.split(' (')[0] || '';
                    document.getElementById('new-client-ci').value = searchTerm.match(/\(([^)]+)\)/)?.[1] || '';
                } else {
                    // El usuario busca por CI/RUC directamente, poner en campo CI/RUC
                    document.getElementById('new-client-name').value = '';
                    document.getElementById('new-client-ci').value = searchTerm;
                }
            }
        };

        // Configurar botón de confirmación
        document.getElementById('confirm-payment-btn').onclick = async () => {
            const paymentMethod = document.getElementById('order-payment-method').value;
            const clientId = document.getElementById('order-payment-client').value;
            const clientEmail = document.getElementById('order-client-email').value;

            // Buscar cliente directamente de la base de datos actualizada
            const allClients = await Storage.getClients();
            let selectedClient = allClients.find(c => c.id === clientId);

            // Si no se encontró en la DB y el formulario de nuevo cliente está visible, crear nuevo cliente
            if (!selectedClient && document.getElementById('new-client-fields').style.display !== 'none') {
                const newName = document.getElementById('new-client-name').value;
                const newCi = document.getElementById('new-client-ci').value;
                const newEmail = document.getElementById('new-client-email').value;

                if (!newName || !newCi) {
                    Toast.show('Ingresa nombre y CI/RUC del cliente', 'warning');
                    return;
                }

                // Verificar si ya existe otro cliente con el mismo CI
                const existingCi = allClients.find(c => c.ci === newCi);
                if (existingCi) {
                    Toast.show('Ya existe un cliente con este CI/RUC: ' + existingCi.name, 'warning');
                    return;
                }

                selectedClient = {
                    id: Utils.generateId(),
                    name: newName,
                    ci: newCi,
                    email: newEmail,
                    phone: '',
                    totalPurchases: 0
                };

                allClients.push(selectedClient);
                await Storage.saveClients(allClients);

                Toast.show('Cliente guardado: ' + newName, 'success');
            }

            await this.processOrderPayment(order, selectedClient, paymentMethod, settings, clientEmail);
        };
    },

    // Guardar nuevo cliente desde el modal de facturación de pedido individual
    async saveNewClientFromOrder() {
        const newName = document.getElementById('new-client-name').value;
        const newCi = document.getElementById('new-client-ci').value;
        const newEmail = document.getElementById('new-client-email').value;

        if (!newName || !newCi) {
            Toast.show('Ingresa nombre y CI/RUC del cliente', 'warning');
            return;
        }

        const clients = await Storage.getClients();
        
        // Verificar si ya existe un cliente con el mismo CI
        const existingClient = clients.find(c => c.ci === newCi);
        if (existingClient) {
            Toast.show('Ya existe un cliente con este CI/RUC', 'error');
            return;
        }

        const newClient = {
            id: Utils.generateId(),
            name: newName,
            ci: newCi,
            email: newEmail,
            phone: '',
            totalPurchases: 0
        };

        clients.push(newClient);
        await Storage.saveClients(clients);

        Toast.show('Cliente guardado: ' + newName, 'success');

        // Actualizar el select de clientes
        const clientSelect = document.getElementById('order-payment-client');
        if (clientSelect) {
            const newOption = document.createElement('option');
            newOption.value = newClient.id;
            newOption.textContent = `${newClient.name} (${newClient.ci})`;
            newOption.selected = true;
            clientSelect.appendChild(newOption);
        }

        // Actualizar el campo de email
        document.getElementById('order-client-email').value = newEmail || '';

        // Ocultar el formulario de nuevo cliente
        document.getElementById('new-client-fields').style.display = 'none';
        document.getElementById('order-client-search').value = '';
    },

    // Guardar nuevo cliente desde el modal de facturación de mesa
    async saveNewClientFromTable() {
        const newName = document.getElementById('table-new-client-name').value;
        const newCi = document.getElementById('table-new-client-ci').value;
        const newEmail = document.getElementById('table-new-client-email').value;

        if (!newName || !newCi) {
            Toast.show('Ingresa nombre y CI/RUC del cliente', 'warning');
            return;
        }

        const clients = await Storage.getClients();
        
        // Verificar si ya existe un cliente con el mismo CI
        const existingClient = clients.find(c => c.ci === newCi);
        if (existingClient) {
            Toast.show('Ya existe un cliente con este CI/RUC', 'error');
            return;
        }

        const newClient = {
            id: Utils.generateId(),
            name: newName,
            ci: newCi,
            email: newEmail,
            phone: '',
            totalPurchases: 0
        };

        clients.push(newClient);
        await Storage.saveClients(clients);

        Toast.show('Cliente guardado: ' + newName, 'success');

        // Actualizar el select de clientes
        const clientSelect = document.getElementById('table-payment-client');
        if (clientSelect) {
            const newOption = document.createElement('option');
            newOption.value = newClient.id;
            newOption.textContent = `${newClient.name} (${newClient.ci})`;
            newOption.selected = true;
            clientSelect.appendChild(newOption);
        }

        // Actualizar el campo de email
        document.getElementById('table-client-email').value = newEmail || '';

        // Ocultar el formulario de nuevo cliente
        document.getElementById('table-new-client-fields').style.display = 'none';
        document.getElementById('table-client-search').value = '';
    },

    // Mostrar formulario para agregar nuevo cliente
    showAddClientForm() {
        // Detectar si estamos en el modal de mesa o de pedido individual
        const tableFields = document.getElementById('table-new-client-fields');
        const orderFields = document.getElementById('new-client-fields');

        if (tableFields) {
            tableFields.style.display = 'block';
            document.getElementById('table-new-client-name').focus();
        } else if (orderFields) {
            orderFields.style.display = 'block';
            document.getElementById('new-client-name').focus();
        }
    },
    
    async processOrderPayment(order, client, paymentMethod, settings, clientEmail = '') {
        // Generar número de factura
        settings.invoiceCounter++;
        await Storage.saveSettings(settings);

        const invoiceNumber = `${settings.invoiceSeries}-${String(settings.invoiceCounter).padStart(7, '0')}`;

        // Calcular IVA
        const { ivaAmount } = Utils.calculateIVA(order.total);

        // Crear venta
        const sale = {
            id: Utils.generateId(),
            invoiceNumber: invoiceNumber,
            orderId: order.id,
            tableId: order.tableId,
            clientId: client?.id,
            clientName: client?.name || 'Consumidor Final',
            clientCi: client?.ci || '0',
            clientEmail: clientEmail,
            items: order.items,
            subtotal: order.subtotal,
            discount: order.discount,
            iva: ivaAmount,
            total: order.total,
            paymentMethod: paymentMethod,
            createdAt: new Date().toISOString()
        };

        // Guardar venta
        const sales = await Storage.getSales();
        sales.push(sale);
        await Storage.saveSales(sales);

        // Actualizar cliente
        if (client) {
            const clients = await Storage.getClients();
            const clientIndex = clients.findIndex(c => c.id === client.id);
            if (clientIndex !== -1) {
                clients[clientIndex].totalPurchases += order.total;
                await Storage.saveClients(clients);
            }
        }

        // Actualizar estado del pedido
        const orders = await Storage.getOrders();
        const orderIndex = orders.findIndex(o => o.id === order.id);
        if (orderIndex !== -1) {
            orders[orderIndex].status = 'paid';
            await Storage.saveOrders(orders);
        }

        // Imprimir factura
        Print.invoice(sale, client || { name: sale.clientName, ci: sale.clientCi }, settings);

        // Enviar por email si se proporcionó
        if (clientEmail) {
            await Print.sendInvoiceByEmail(sale, client || { name: sale.clientName, ci: sale.clientCi }, settings, clientEmail);
        }

        // Cerrar modal y recargar vista
        Modal.close();
        Toast.show('Venta registrada: ' + invoiceNumber, 'success');
        await this.loadOrdersView();
    },
    
    // ========================================
    // FACTURACIÓN POR MESA COMPLETA
    // ========================================
    
    async showPaymentForTable(tableId) {
        // Verificar que solo admin pueda facturar
        const isAdmin = Auth.hasRole(['admin']);
        if (!isAdmin) {
            Toast.show('Solo el administrador puede facturar pedidos', 'warning');
            return;
        }

        const orders = await Storage.getOrders();
        const tables = await Storage.getTables();
        const table = tables.find(t => t.id === tableId);

        // Obtener solo pedidos pendientes y entregados de esta mesa
        const tableOrders = orders.filter(o =>
            o.tableId === tableId &&
            (o.status === 'pending' || o.status === 'delivered')
        );

        if (tableOrders.length === 0) {
            Toast.show('No hay pedidos para facturar en esta mesa', 'warning');
            return;
        }

        const settings = await Storage.getSettings();
        const clients = await Storage.getClients();
        const clientsOptions = clients.map(c => `<option value="${c.id}" data-name="${c.name}" data-ci="${c.ci}">${c.name} (${c.ci})</option>`).join('\n');

        // Calcular totales combinados
        const combinedSubtotal = tableOrders.reduce((sum, o) => sum + o.subtotal, 0);
        const combinedDiscount = tableOrders.reduce((sum, o) => sum + o.discount, 0);
        const combinedTotal = tableOrders.reduce((sum, o) => sum + o.total, 0);
        const { ivaBase } = Utils.calculateIVA(combinedTotal);

        // Generar detalles de todos los items
        let allItemsHtml = '';
        tableOrders.forEach((order, idx) => {
            const orderItems = order.items.map(item => `
                <div class="payment-item">
                    <span>${item.quantity}x ${item.name} <small>(#${order.id.substring(0, 6)})</small></span>
                    <span>${Utils.formatCurrency(item.price * item.quantity)}</span>
                </div>
            `).join('');
            allItemsHtml += `
                <div class="payment-order-group">
                    <div class="payment-order-header">Pedido #${order.id.substring(0, 8).toUpperCase()} - ${order.waiterName}</div>
                    ${orderItems}
                </div>
            `;
        });

        Modal.open(`Facturar Mesa ${table ? table.number : tableId}`, `
            <div class="payment-summary table-payment-summary">
                <div class="payment-info">
                    <p><strong>Mesa:</strong> ${table ? table.number : tableId}</p>
                    <p><strong>Pedidos a facturar:</strong> ${tableOrders.length}</p>
                    <p><strong>Meseros:</strong> ${[...new Set(tableOrders.map(o => o.waiterName))].join(', ')}</p>
                </div>
                <div class="payment-items">
                    <h4>Todos los Items:</h4>
                    ${allItemsHtml}
                </div>
                <div class="payment-totals">
                    <div class="total-row">
                        <span>Subtotal:</span>
                        <span>${Utils.formatCurrency(combinedSubtotal)}</span>
                    </div>
                    ${combinedDiscount > 0 ? `
                        <div class="total-row">
                            <span>Descuento:</span>
                            <span>-${Utils.formatCurrency(combinedDiscount)}</span>
                        </div>
                    ` : ''}
                    <div class="total-row iva-row">
                        <span>IVA (10%):</span>
                        <span>${Utils.formatCurrency(combinedTotal - ivaBase)}</span>
                    </div>
                    <div class="total-row total-final">
                        <span>TOTAL A PAGAR:</span>
                        <span>${Utils.formatCurrency(combinedTotal)}</span>
                    </div>
                </div>
            </div>
            <div class="form-group">
                <label>Método de Pago</label>
                <select id="table-payment-method">
                    <option value="efectivo">Efectivo</option>
                    <option value="tarjeta">Tarjeta</option>
                    <option value="transferencia">Transferencia</option>
                </select>
            </div>
            <div class="form-group">
                <label>Buscar Cliente (nombre o CI/RUC)</label>
                <input type="text" id="table-client-search" placeholder="Escribe para buscar..." list="table-clients-list">
                <datalist id="table-clients-list">
                    ${clients.map(c => `<option value="${c.name} (${c.ci})">`).join('\n')}
                </datalist>
                <button type="button" class="btn btn-sm btn-outline" style="margin-top: 5px;" onclick="App.showAddClientForm()">+ Nuevo Cliente</button>
            </div>
            <div class="form-group" id="table-new-client-fields" style="display: none;">
                <label>Nuevo Cliente</label>
                <input type="text" id="table-new-client-name" placeholder="Nombre del cliente" style="margin-bottom: 5px;">
                <input type="text" id="table-new-client-ci" placeholder="CI/RUC" style="margin-bottom: 5px;">
                <input type="email" id="table-new-client-email" placeholder="Email (opcional para enviar factura)">
                <button type="button" class="btn btn-success btn-sm" style="margin-top: 8px;" onclick="App.saveNewClientFromTable()">💾 Guardar Cliente</button>
            </div>
            <div class="form-group">
                <label>Cliente (seleccionado)</label>
                <select id="table-payment-client">
                    <option value="" data-name="Consumidor Final" data-ci="0">Consumidor Final</option>
                    ${clientsOptions}
                </select>
            </div>
            <div class="form-group">
                <label>Email para enviar factura (opcional)</label>
                <input type="email" id="table-client-email" placeholder="cliente@email.com">
            </div>
        `, `
            <button type="button" class="btn btn-outline" onclick="Modal.close()">Cancelar</button>
            <button type="button" class="btn btn-primary" id="confirm-table-payment-btn">💰 Facturar Toda la Mesa</button>
        `);

        // Configurar búsqueda de clientes
        document.getElementById('table-client-search').oninput = (e) => {
            const searchTerm = e.target.value.toLowerCase();
            const clientSelect = document.getElementById('table-payment-client');
            const newClientFields = document.getElementById('table-new-client-fields');

            // CORRECCIÓN: Buscar cliente EXACTO por ID primero, luego por nombre o CI
            // Si el término de búsqueda coincide exactamente con un ID, usar ese
            const exactIdMatch = clients.find(c => c.id === searchTerm);
            if (exactIdMatch) {
                clientSelect.value = exactIdMatch.id;
                document.getElementById('table-client-email').value = exactIdMatch.email || '';
                newClientFields.style.display = 'none';
                return;
            }

            // Buscar coincidencias
            const matchingClients = clients.filter(c =>
                c.name.toLowerCase().includes(searchTerm) ||
                c.ci.toLowerCase().includes(searchTerm)
            );

            if (matchingClients.length === 1) {
                // Solo una coincidencia, seleccionar automáticamente
                const matchingClient = matchingClients[0];
                clientSelect.value = matchingClient.id;
                document.getElementById('table-client-email').value = matchingClient.email || '';
                newClientFields.style.display = 'none';
            } else if (matchingClients.length > 1) {
                // Múltiples coincidencias - no auto-seleccionar, dejar que el usuario elija del select
                newClientFields.style.display = 'none';
            } else if (searchTerm.length > 2) {
                // No hay coincidencias y el término es suficientemente largo
                newClientFields.style.display = 'block';
                // Si el término contiene "(", es formato "Nombre (CI)", sino es solo CI/RUC
                if (searchTerm.includes('(')) {
                    document.getElementById('table-new-client-name').value = searchTerm.split(' (')[0] || '';
                    document.getElementById('table-new-client-ci').value = searchTerm.match(/\(([^)]+)\)/)?.[1] || '';
                } else {
                    // El usuario busca por CI/RUC directamente, poner en campo CI/RUC
                    document.getElementById('table-new-client-name').value = '';
                    document.getElementById('table-new-client-ci').value = searchTerm;
                }
            }
        };

        // Configurar botón de confirmación
        document.getElementById('confirm-table-payment-btn').onclick = async () => {
            const paymentMethod = document.getElementById('table-payment-method').value;
            const clientSelect = document.getElementById('table-payment-client');
            const clientId = clientSelect.value;
            const clientEmail = document.getElementById('table-client-email').value;

            // Buscar cliente directamente de la base de datos actualizada
            const allClients = await Storage.getClients();
            let selectedClient = allClients.find(c => c.id === clientId);

            // Si no se encontró en la DB y el formulario de nuevo cliente está visible, crear nuevo cliente
            if (!selectedClient && document.getElementById('table-new-client-fields').style.display !== 'none') {
                const newName = document.getElementById('table-new-client-name').value;
                const newCi = document.getElementById('table-new-client-ci').value;
                const newEmail = document.getElementById('table-new-client-email').value;

                if (!newName || !newCi) {
                    Toast.show('Ingresa nombre y CI/RUC del cliente', 'warning');
                    return;
                }

                // Verificar si ya existe otro cliente con el mismo CI
                const existingCi = allClients.find(c => c.ci === newCi);
                if (existingCi) {
                    Toast.show('Ya existe un cliente con este CI/RUC: ' + existingCi.name, 'warning');
                    return;
                }

                selectedClient = {
                    id: Utils.generateId(),
                    name: newName,
                    ci: newCi,
                    email: newEmail,
                    phone: '',
                    totalPurchases: 0
                };

                allClients.push(selectedClient);
                await Storage.saveClients(allClients);

                Toast.show('Cliente guardado: ' + newName, 'success');
            }

            await this.processTablePayment(tableId, tableOrders, selectedClient, paymentMethod, settings, clientEmail);
        };
    },
    
    async processTablePayment(tableId, tableOrders, client, paymentMethod, settings, clientSelect) {
        // Generar número de factura
        settings.invoiceCounter++;
        await Storage.saveSettings(settings);
        
        const invoiceNumber = `${settings.invoiceSeries}-${String(settings.invoiceCounter).padStart(7, '0')}`;
        
        // Combinar todos los items de todos los pedidos
        const allItems = [];
        tableOrders.forEach(order => {
            order.items.forEach(item => {
                const existingItem = allItems.find(i => i.name === item.name && i.price === item.price);
                if (existingItem) {
                    existingItem.quantity += item.quantity;
                } else {
                    allItems.push({ ...item });
                }
            });
        });
        
        // Calcular totales combinados
        const combinedSubtotal = tableOrders.reduce((sum, o) => sum + o.subtotal, 0);
        const combinedDiscount = tableOrders.reduce((sum, o) => sum + o.discount, 0);
        const combinedTotal = tableOrders.reduce((sum, o) => sum + o.total, 0);
        const { ivaAmount } = Utils.calculateIVA(combinedTotal);
        
        // Crear venta combinada
        const sale = {
            id: Utils.generateId(),
            invoiceNumber: invoiceNumber,
            orderIds: tableOrders.map(o => o.id), // Guardar referencias a todos los pedidos
            tableId: tableId,
            clientId: client?.id,
            clientName: client?.name || 'Consumidor Final',
            clientCi: client?.ci || '0',
            items: allItems,
            subtotal: combinedSubtotal,
            discount: combinedDiscount,
            iva: ivaAmount,
            total: combinedTotal,
            paymentMethod: paymentMethod,
            createdAt: new Date().toISOString()
        };
        
        // Guardar venta
        const sales = await Storage.getSales();
        sales.push(sale);
        await Storage.saveSales(sales);
        
        // Actualizar cliente
        if (client) {
            const clients = await Storage.getClients();
            const clientIndex = clients.findIndex(c => c.id === client.id);
            if (clientIndex !== -1) {
                clients[clientIndex].totalPurchases += combinedTotal;
                await Storage.saveClients(clients);
            }
        }
        
        // Actualizar estado de todos los pedidos de la mesa
        const orders = await Storage.getOrders();
        tableOrders.forEach(tableOrder => {
            const orderIndex = orders.findIndex(o => o.id === tableOrder.id);
            if (orderIndex !== -1) {
                orders[orderIndex].status = 'paid';
            }
        });
        await Storage.saveOrders(orders);
        
        // Imprimir factura combinada
        Print.invoice(sale, client || { name: sale.clientName, ci: sale.clientCi }, settings);
        
        // Cerrar modal y recargar vista
        Modal.close();
        Toast.show(`Mesa facturada: ${invoiceNumber}`, 'success');
        await this.loadOrdersView();
    },
    
    async showOrderDetails(orderId) {
        const orders = await Storage.getOrders();
        const order = orders.find(o => o.id === orderId);
        const tables = await Storage.getTables();
        
        if (!order) return;
        
        // Determinar mesa/tipo
        let tableInfo = '';
        if (order.orderType === 'delivery') {
            tableInfo = '🚗 Delivery';
        } else if (order.orderType === 'local') {
            tableInfo = '🏪 Retiro Local';
        } else {
            const table = tables.find(t => t.id === order.tableId);
            tableInfo = table ? `Mesa ${table.number}` : order.tableNumber;
        }
        
        // Generar detalles de items
        const itemsHtml = order.items.map(item => `
            <div class="order-detail-item">
                <div class="item-info">
                    <span class="item-qty">${item.quantity}x</span>
                    <span class="item-name">${item.name}</span>
                </div>
                <span class="item-price">${Utils.formatCurrency(item.price * item.quantity)}</span>
            </div>
        `).join('');
        
        // Generar estado
        let statusText = '';
        let statusClass = '';
        if (order.status === 'pending') {
            statusText = 'Pendiente';
            statusClass = 'status-pending';
        } else if (order.status === 'delivered') {
            statusText = 'Entregado';
            statusClass = 'status-ready';
        } else if (order.status === 'paid') {
            statusText = 'Pagado';
            statusClass = 'status-paid';
        }
        
        // Determinar acciones según estado
        let actionsHtml = '';
        const isAdmin = Auth.hasRole(['admin']);
        if (order.status === 'delivered' && isAdmin) {
            actionsHtml = `
                <button class="btn btn-primary btn-block" style="margin-top: 16px;" onclick="App.showPaymentForOrder('${order.id}')">
                    💰 Facturar Pedido
                </button>
            `;
        }
        
        Modal.open(`Pedido #${order.id.substring(0, 8).toUpperCase()}`, `
            <div class="order-details-container">
                <div class="order-details-header">
                    <div class="order-meta">
                        <p><strong>Mesa/Tipo:</strong> ${tableInfo}</p>
                        <p><strong>Mesero:</strong> ${order.waiterName}</p>
                        <p><strong>Fecha:</strong> ${Utils.formatDate(order.createdAt)} ${Utils.formatTime(order.createdAt)}</p>
                        <p><strong>Estado:</strong> <span class="status-badge ${statusClass}">${statusText}</span></p>
                    </div>
                </div>
                <div class="order-items-list">
                    <h4>Items del Pedido</h4>
                    ${itemsHtml}
                </div>
                <div class="order-totals">
                    <div class="total-row">
                        <span>Subtotal:</span>
                        <span>${Utils.formatCurrency(order.subtotal)}</span>
                    </div>
                    ${order.discount > 0 ? `
                    <div class="total-row">
                        <span>Descuento:</span>
                        <span>-${Utils.formatCurrency(order.discount)}</span>
                    </div>
                    ` : ''}
                    <div class="total-row total-final">
                        <span>Total:</span>
                        <span>${Utils.formatCurrency(order.total)}</span>
                    </div>
                </div>
                ${actionsHtml}
            </div>
        `);
    },
    
    // ========================================
    // VISTA MESAS
    // ========================================
    async loadTablesView() {
        const tables = await Storage.getTables();
        
        const container = document.getElementById('tables-grid');
        
        container.innerHTML = tables.map(table => {
            let statusClass = '';
            let statusIcon = '';
            
            switch (table.status) {
                case 'available':
                    statusClass = 'table-available';
                    statusIcon = '🪑';
                    break;
                case 'occupied':
                    statusClass = 'table-occupied';
                    statusIcon = '🍽️';
                    break;
                case 'reserved':
                    statusClass = 'table-reserved';
                    statusIcon = '📅';
                    break;
            }
            
            return `
                <div class="table-card ${statusClass}" onclick="App.showTableActions('${table.id}')">
                    <div class="table-number">${table.number}</div>
                    <div class="table-icon">${statusIcon}</div>
                    <div class="table-info">
                        <span class="table-capacidad">${table.capacity} personas</span>
                        <span class="table-status-text">${this.getStatusText(table.status)}</span>
                    </div>
                    ${table.assignedWaiterName ? `
                        <div class="table-waiter">
                            <span class="waiter-badge">👤 ${table.assignedWaiterName}</span>
                        </div>
                    ` : ''}
                </div>
            `;
        }).join('');
        
        // Botón para nueva mesa
        if (Auth.hasRole(['admin'])) {
            document.getElementById('add-table-btn').onclick = () => {
                this.showTableForm();
            };
        } else {
            document.getElementById('add-table-btn').classList.add('hidden');
        }
    },
    
    getStatusText(status) {
        const texts = {
            available: 'Disponible',
            occupied: 'Ocupada',
            reserved: 'Reservada'
        };
        return texts[status] || status;
    },
    
    async showTableActions(tableId) {
        const tables = await Storage.getTables();
        const table = tables.find(t => t.id === tableId);
        const currentUser = Auth.currentUser;
        const isAdmin = Auth.hasRole(['admin']);
        
        if (!table) return;
        
        // Verificar si hay pedidos activos en esta mesa
        const orders = await Storage.getOrders();
        const activeOrders = orders.filter(o => o.tableId === tableId && o.status !== 'paid');
        const pendingOrders = activeOrders.filter(o => ['pending', 'preparing', 'ready'].includes(o.status));
        const servedOrders = activeOrders.filter(o => o.status === 'served');
        
        let actions = '';
        
        // Acciones según el estado y rol
        if (table.status === 'available' && !table.assignedWaiterId) {
            actions = `<button class="btn btn-primary btn-block" onclick="App.assignTableAndShowForm('${table.id}')">Abrir Mesa</button>`;
        } else if (table.status === 'available' && table.assignedWaiterId === currentUser?.id) {
            actions = `<button class="btn btn-primary btn-block" onclick="App.assignTableAndShowForm('${table.id}')">Abrir Mesa</button>`;
        } else if (table.status === 'available' && table.assignedWaiterId && table.assignedWaiterId !== currentUser?.id && !isAdmin) {
            actions = `<p style="text-align: center; color: #f59e0b;">Mesa asignada a ${table.assignedWaiterName}</p>`;
        } else if (servedOrders.length > 0) {
            // Solo admin puede facturar
            if (isAdmin) {
                actions = `<button class="btn btn-warning btn-block" onclick="App.showPaymentForTable('${table.id}')">💰 Cobrar Mesa (${servedOrders.length} pedido${servedOrders.length > 1 ? 's' : ''})</button>`;
            } else {
                actions = `<p style="text-align: center; color: #10b981;">Pedido listo para facturar</p>`;
            }
        } else if (pendingOrders.length > 0) {
            actions = `<p style="text-align: center; color: #f59e0b;">Hay ${pendingOrders.length} pedido${pendingOrders.length > 1 ? 's' : ''} en preparación</p>`;
        } else if (activeOrders.length > 0) {
            actions = `<p style="text-align: center; color: #64748b;">Mesa con pedidos activos</p>`;
        }
        
        // Admin puede liberar mesas
        if (isAdmin && table.assignedWaiterId) {
            actions += `<button class="btn btn-outline btn-block" style="margin-top: 8px;" onclick="App.releaseTableFromWaiter('${table.id}', true)">Liberar Mesa</button>`;
        }
        
        Modal.open(`Mesa ${table.number}`, `
            <div class="table-detail">
                <div class="table-detail-info">
                    <p><strong>Capacidad:</strong> ${table.capacity} personas</p>
                    <p><strong>Estado:</strong> ${this.getStatusText(table.status)}</p>
                    ${table.assignedWaiterId ? `<p><strong>Asignada a:</strong> ${table.assignedWaiterName}</p>` : ''}
                    ${activeOrders.length > 0 ? `<p><strong>Pedidos activos:</strong> ${activeOrders.length}</p>` : ''}
                </div>
                <div class="table-detail-actions">
                    ${actions}
                </div>
            </div>
        `);
    },
    
    async assignTableAndShowForm(tableId) {
        const isAdmin = Auth.hasRole(['admin']);
        
        // Verificar si ya está asignada a otro mesero
        const canAccess = await this.canAccessTable(tableId);
        
        if (!canAccess && !isAdmin) {
            const table = await this.getTableInfo(tableId);
            Toast.show(`No puedes acceder a esta mesa. Está asignada a ${table?.assignedWaiterName}`, 'warning');
            return;
        }
        
        // Asignar mesa
        if (!isAdmin) {
            await this.assignTableToWaiter(tableId);
        }
        
        // Cerrar modal y seleccionar mesa
        Modal.close();
        this.selectedTable = tableId;
        
        // Ir a POS
        this.showView('pos');
        Toast.show('Mesa asignada. Selecciona los productos.', 'success');
    },
    
    // ========================================
    // PROCESAR PAGO POR MESA
    // ========================================
    
    async processPayment(orders, total, method, client) {
        const settings = await Storage.getSettings();
        
        // Generar número de factura
        const invoiceNumber = `${settings.invoiceSeries}-${String(settings.invoiceCounter).padStart(7, '0')}`;
        
        // Actualizar contador
        settings.invoiceCounter++;
        await Storage.saveSettings(settings);
        
        // Combinar items de todas las órdenes
        const allItems = [];
        orders.forEach(order => {
            order.items.forEach(item => {
                const existing = allItems.find(i => i.productId === item.productId);
                if (existing) {
                    existing.quantity += item.quantity;
                    existing.total += item.price * item.quantity;
                } else {
                    allItems.push({
                        ...item,
                        total: item.price * item.quantity
                    });
                }
            });
        });
        
        // Calcular IVA
        const { ivaAmount } = Utils.calculateIVA(total);
        
        // Crear venta
        const sale = {
            id: Utils.generateId(),
            invoiceNumber: invoiceNumber,
            orders: orders.map(o => o.id),
            items: allItems,
            subtotal: orders.reduce((sum, o) => sum + o.subtotal, 0),
            discount: orders.reduce((sum, o) => sum + o.discount, 0),
            iva: ivaAmount,
            total: total,
            paymentMethod: method,
            clientId: client?.id || 'c1',
            clientName: client?.name || 'Consumidor Final',
            clientCi: client?.ci || '0',
            createdAt: new Date().toISOString()
        };
        
        // Guardar venta
        const sales = await Storage.getSales();
        sales.push(sale);
        await Storage.saveSales(sales);
        
        // Actualizar pedidos
        const allOrders = await Storage.getOrders();
        orders.forEach(order => {
            const idx = allOrders.findIndex(o => o.id === order.id);
            if (idx !== -1) {
                allOrders[idx].status = 'paid';
            }
        });
        await Storage.saveOrders(allOrders);
        
        // Actualizar cliente
        if (client) {
            const clients = await Storage.getClients();
            const clientIdx = clients.findIndex(c => c.id === client.id);
            if (clientIdx !== -1) {
                clients[clientIdx].totalPurchases = (clients[clientIdx].totalPurchases || 0) + total;
                await Storage.saveClients(clients);
            }
        }
        
        // Liberar mesa
        const tables = await Storage.getTables();
        const table = tables.find(t => t.id === orders[0].tableId);
        if (table && table.status === 'occupied') {
            table.status = 'available';
            table.assignedWaiterId = null;
            table.assignedWaiterName = null;
            await Storage.saveTables(tables);
        }
        
        // Imprimir factura
        Print.invoice(sale, client || { name: 'Consumidor Final', ci: '0' }, settings);
        
        Modal.close();
        Toast.show('Pago procesado correctamente', 'success');
        
        // Recargar vistas
        await this.loadTablesView();
        await this.loadOrdersView();
    },
    
    showTableForm(table = null) {
        const isEdit = !!table;
        
        Modal.showForm(isEdit ? 'Editar Mesa' : 'Nueva Mesa', `
            <div class="form-group">
                <label>Número de Mesa</label>
                <input type="number" id="table-number" value="${table ? table.number : ''}" min="1" required>
            </div>
            <div class="form-group">
                <label>Capacidad (personas)</label>
                <input type="number" id="table-capacity" value="${table ? table.capacity : ''}" min="1" required>
            </div>
        `, async () => {
            const number = parseInt(document.getElementById('table-number').value);
            const capacity = parseInt(document.getElementById('table-capacity').value);
            
            if (!number || !capacity) {
                Toast.show('Por favor complete todos los campos', 'warning');
                return;
            }
            
            const tables = await Storage.getTables();
            
            // Verificar número único
            if (tables.some(t => t.number === number && t.id !== table?.id)) {
                Toast.show('Ya existe una mesa con ese número', 'error');
                return;
            }
            
            if (isEdit) {
                const index = tables.findIndex(t => t.id === table.id);
                if (index !== -1) {
                    tables[index] = { ...tables[index], number, capacity };
                    await Storage.saveTables(tables);
                    Toast.show('Mesa actualizada', 'success');
                }
            } else {
                tables.push({
                    id: Utils.generateId(),
                    number,
                    capacity,
                    status: 'available'
                });
                await Storage.saveTables(tables);
                Toast.show('Mesa creada', 'success');
            }
            
            Modal.close();
            await this.loadTablesView();
        });
    },
    
    async deleteTable(tableId) {
        const tables = await Storage.getTables();
        const table = tables.find(t => t.id === tableId);
        
        Modal.showConfirm('Eliminar Mesa', `¿Estás seguro de eliminar la Mesa ${table.number}?`, async () => {
            const filtered = tables.filter(t => t.id !== tableId);
            await Storage.saveTables(filtered);
            Modal.close();
            await this.loadTablesView();
            Toast.show('Mesa eliminada', 'success');
        });
    },
    
    // ========================================
    // VISTA PRODUCTOS
    // ========================================
    async loadProductsView() {
        const products = await Storage.getProducts();
        const categories = [...new Set(products.map(p => p.category))];
        
        // Cargar categorías en filtro
        const categoryFilter = document.getElementById('products-category-filter');
        categoryFilter.innerHTML = '<option value="all">Todas las categorías</option>' +
            categories.map(c => `<option value="${c}">${c}</option>`).join('');
        
        // Búsqueda
        document.getElementById('products-search').oninput = (e) => {
            this.filterProductsTable(e.target.value, categoryFilter.value);
        };
        
        // Filtro por categoría
        categoryFilter.onchange = (e) => {
            this.filterProductsTable(document.getElementById('products-search').value, e.target.value);
        };
        
        // Botón nuevo producto
        document.getElementById('add-product-btn').onclick = () => {
            this.showProductForm();
        };
        
        await this.renderProductsTable(products);
    },
    
    async renderProductsTable(products) {
        const tbody = document.getElementById('products-table-body');
        
        tbody.innerHTML = products.map(product => `
            <tr>
                <td>
                    <div class="product-thumb">
                        ${product.image ? `<img src="${product.image}" alt="${product.name}" onerror="this.style.display='none'; this.parentElement.textContent='${product.icon || '🍽️'}'">` : (product.icon || '🍽️')}
                    </div>
                </td>
                <td><strong>${product.name}</strong></td>
                <td>${product.category}</td>
                <td>${Utils.formatCurrency(product.price)}</td>
                <td>${product.stock}</td>
                <td class="actions">
                    <button class="btn btn-outline btn-icon" onclick="App.editProduct('${product.id}')">✏️</button>
                    <button class="btn btn-danger btn-icon" onclick="App.deleteProduct('${product.id}')">🗑️</button>
                </td>
            </tr>
        `).join('');
    },
    
    async filterProductsTable(search, category) {
        let products = await Storage.getProducts();
        
        if (search) {
            const term = search.toLowerCase();
            products = products.filter(p => p.name.toLowerCase().includes(term));
        }
        
        if (category !== 'all') {
            products = products.filter(p => p.category === category);
        }
        
        await this.renderProductsTable(products);
    },
    
    showProductForm(product = null) {
        const isEdit = !!product;
        const products = Storage.getSyncProducts ? Storage.getSyncProducts() : [];
        const existingCategories = [...new Set(products.map(p => p.category))];
        
        // Generate unique IDs for file inputs
        const fileInputId = 'product-image-file-' + (product?.id || 'new');
        const previewId = 'image-preview-' + (product?.id || 'new');
        const imagePathId = 'product-image-path-' + (product?.id || 'new');
        
        const formHtml = `
            <div class="form-group">
                <label>Nombre del Producto</label>
                <input type="text" id="product-name" value="${product ? product.name : ''}" required>
            </div>
            <div class="form-group">
                <label>Categoría</label>
                <input type="text" id="product-category" list="categories" value="${product ? product.category : ''}" required>
                <datalist id="categories">
                    ${existingCategories.map(c => `<option value="${c}">`).join('')}
                </datalist>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Precio (Gs.)</label>
                    <input type="number" id="product-price" value="${product ? product.price : ''}" min="0" required>
                </div>
                <div class="form-group">
                    <label>Stock</label>
                    <input type="number" id="product-stock" value="${product ? product.stock : ''}" min="0" required>
                </div>
            </div>
            
            <!-- Image Upload Section -->
            <div class="form-group">
                <label>Imagen del Producto</label>
                <div class="image-upload-zone" id="${fileInputId}">
                    <input type="file" id="${fileInputId}" accept="image/png, image/jpeg, image/webp" class="image-upload-input">
                    <div class="image-upload-content">
                        <div class="image-upload-icon">📷</div>
                        <p class="image-upload-text">Haz clic o arrastra una imagen aquí</p>
                        <p class="image-upload-hint">Máximo 5MB - PNG, JPG, WebP</p>
                    </div>
                </div>
                <div id="${previewId}" class="image-preview-container ${product?.image ? '' : 'hidden'}">
                    <img id="${previewId}-img" src="${product?.image || ''}" alt="Vista previa" class="image-preview-img">
                    <button type="button" class="image-remove-btn" onclick="App.removeProductImage('${fileInputId}', '${previewId}', '${imagePathId}')">✕</button>
                </div>
                <input type="hidden" id="${imagePathId}" value="${product?.image || ''}">
            </div>
            
            <div class="form-row">
                <div class="form-group">
                    <label>Icono (emoji) - Solo si no hay imagen</label>
                    <input type="text" id="product-icon" value="${product ? product.icon : ''}" placeholder="🍔">
                </div>
                <div class="form-group">
                    <label>Tipo</label>
                    <select id="product-type">
                        <option value="food" ${product?.type === 'food' ? 'selected' : ''}>Comida</option>
                        <option value="drink" ${product?.type === 'drink' ? 'selected' : ''}>Bebida</option>
                    </select>
                </div>
            </div>
        `;
        
        // Store edit mode for save handler
        window._editingProduct = product;
        window._productFileInputId = fileInputId;
        window._productPreviewId = previewId;
        window._productImagePathId = imagePathId;
        
        Modal.showForm(isEdit ? 'Editar Producto' : 'Nuevo Producto', formHtml, async () => {
            await this.saveProduct();
        });
        
        // Initialize image upload handlers after modal is rendered
        setTimeout(() => {
            this.initImageUpload(fileInputId, previewId, imagePathId);
        }, 100);
    },
    
    initImageUpload(fileInputId, previewId, imagePathId) {
        const fileInput = document.getElementById(fileInputId);
        const uploadZone = fileInput?.parentElement;
        
        if (!fileInput || !uploadZone) return;
        
        // Click on zone triggers file input
        uploadZone.onclick = (e) => {
            if (e.target.tagName !== 'INPUT' && !e.target.classList.contains('image-remove-btn')) {
                fileInput.click();
            }
        };
        
        // File input change handler
        fileInput.onchange = async (e) => {
            if (e.target.files && e.target.files[0]) {
                await this.handleImageUpload(e.target.files[0], previewId, imagePathId);
            }
        };
        
        // Drag and drop handlers
        uploadZone.ondragover = (e) => {
            e.preventDefault();
            uploadZone.classList.add('drag-over');
        };
        
        uploadZone.ondragleave = (e) => {
            e.preventDefault();
            uploadZone.classList.remove('drag-over');
        };
        
        uploadZone.ondrop = async (e) => {
            e.preventDefault();
            uploadZone.classList.remove('drag-over');
            
            if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                const file = e.dataTransfer.files[0];
                if (file.type.startsWith('image/')) {
                    fileInput.files = e.dataTransfer.files;
                    await this.handleImageUpload(file, previewId, imagePathId);
                } else {
                    Toast.show('Por favor selecciona un archivo de imagen válido', 'error');
                }
            }
        };
    },
    
    async handleImageUpload(file, previewId, imagePathId) {
        // Validate file type
        const validTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
        const fileType = (file.type || '').toLowerCase();
        const fileExtension = (file.name || '').split('.').pop().toLowerCase();
        
        // Check if it's a valid image by type or extension
        const isValidType = validTypes.includes(fileType) || ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(fileExtension);
        
        if (!isValidType) {
            Toast.show('Formato no válido. Usa PNG, JPG, WebP o GIF', 'error');
            return;
        }
        
        // Check file size (5MB max from server)
        const MAX_SIZE = 5 * 1024 * 1024;
        if (file.size > MAX_SIZE) {
            Toast.show('La imagen es muy grande. Máximo 5MB', 'error');
            return;
        }
        
        // Show loading
        Toast.show('Subiendo imagen...', 'info');
        
        // Debug: log file info
        console.log('Uploading file:', file.name, 'type:', file.type, 'size:', file.size);
        
        // Upload to server
        const result = await API.uploadImage(file);
        
        if (result.success) {
            const imagePath = result.path;
            
            // Update preview
            const previewContainer = document.getElementById(previewId);
            const previewImg = document.getElementById(previewId + '-img');
            const uploadZone = previewContainer?.previousElementSibling;
            
            if (previewImg && previewContainer) {
                previewImg.src = imagePath;
                previewContainer.classList.remove('hidden');
                uploadZone?.classList.add('has-image');
            }
            
            // Store image path in hidden input
            const hiddenInput = document.getElementById(imagePathId);
            if (hiddenInput) {
                hiddenInput.value = imagePath;
            }
            
            Toast.show('Imagen subida correctamente', 'success');
        } else {
            Toast.show(result.error || 'Error al subir la imagen', 'error');
        }
    },
    
    removeProductImage(fileInputId, previewId, imagePathId) {
        const previewContainer = document.getElementById(previewId);
        const previewImg = document.getElementById(previewId + '-img');
        const fileInput = document.getElementById(fileInputId);
        const hiddenInput = document.getElementById(imagePathId);
        const uploadZone = previewContainer?.previousElementSibling;
        
        if (previewContainer && previewImg) {
            previewContainer.classList.add('hidden');
            previewImg.src = '';
        }
        
        if (fileInput) {
            fileInput.value = '';
        }
        
        if (hiddenInput) {
            hiddenInput.value = '';
        }
        
        if (uploadZone) {
            uploadZone.classList.remove('has-image');
        }
    },
    
    async saveProduct() {
        const name = document.getElementById('product-name').value.trim();
        const category = document.getElementById('product-category').value.trim();
        const price = parseFloat(document.getElementById('product-price').value);
        const stock = parseInt(document.getElementById('product-stock').value);
        const hiddenInput = document.getElementById(window._productImagePathId);
        const image = hiddenInput ? hiddenInput.value.trim() : '';
        const icon = document.getElementById('product-icon').value.trim() || '🍽️';
        const type = document.getElementById('product-type').value;
        
        if (!name || !category || isNaN(price) || isNaN(stock)) {
            Toast.show('Por favor complete todos los campos', 'warning');
            return;
        }
        
        const products = await Storage.getProducts();
        const product = window._editingProduct;
        
        if (product) {
            const index = products.findIndex(p => p.id === product.id);
            if (index !== -1) {
                products[index] = { ...products[index], name, category, price, stock, image, icon, type };
                await Storage.saveProducts(products);
                Toast.show('Producto actualizado', 'success');
            }
        } else {
            products.push({
                id: Utils.generateId(),
                name,
                category,
                price,
                stock,
                image,
                icon,
                type
            });
            await Storage.saveProducts(products);
            Toast.show('Producto creado', 'success');
        }
        
        // Cleanup
        window._editingProduct = null;
        window._productFileInputId = null;
        window._productPreviewId = null;
        window._productImagePathId = null;
        
        Modal.close();
        await this.loadProductsView();
        await this.loadCategories();
    },
    
    async editProduct(productId) {
        const products = await Storage.getProducts();
        const product = products.find(p => p.id === productId);
        if (product) {
            this.showProductForm(product);
        }
    },
    
    async deleteProduct(productId) {
        const products = await Storage.getProducts();
        const product = products.find(p => p.id === productId);
        
        Modal.showConfirm('Eliminar Producto', `¿Estás seguro de eliminar "${product.name}"?`, async () => {
            const filtered = products.filter(p => p.id !== productId);
            await Storage.saveProducts(filtered);
            Modal.close();
            await this.loadProductsView();
            Toast.show('Producto eliminado', 'success');
        });
    },
    
    // ========================================
    // VISTA CLIENTES
    // ========================================
    async loadClientsView() {
        const clients = await Storage.getClients();
        
        // Búsqueda
        document.getElementById('clients-search').oninput = (e) => {
            this.filterClientsTable(e.target.value);
        };
        
        // Botón nuevo cliente
        document.getElementById('add-client-btn').onclick = () => {
            this.showClientForm();
        };
        
        await this.renderClientsTable(clients);
    },
    
    async renderClientsTable(clients) {
        const tbody = document.getElementById('clients-table-body');
        
        tbody.innerHTML = clients.map(client => `
            <tr>
                <td><strong>${client.name}</strong></td>
                <td>${client.ci}</td>
                <td>${client.email || '-'}</td>
                <td>${client.phone || '-'}</td>
                <td>${Utils.formatCurrency(client.totalPurchases)}</td>
                <td class="actions">
                    <button class="btn btn-outline btn-icon" onclick="App.editClient('${client.id}')">✏️</button>
                    <button class="btn btn-danger btn-icon" onclick="App.deleteClient('${client.id}')">🗑️</button>
                </td>
            </tr>
        `).join('');
    },
    
    async filterClientsTable(search) {
        let clients = await Storage.getClients();
        
        if (search) {
            const term = search.toLowerCase();
            clients = clients.filter(c => 
                c.ci.toLowerCase().includes(term) || 
                c.name.toLowerCase().includes(term)
            );
        }
        
        await this.renderClientsTable(clients);
    },
    
    showClientForm(client = null) {
        const isEdit = !!client;
        
        const formHtml = `
            <div class="form-group">
                <label>Nombre Completo / Razón Social</label>
                <input type="text" id="form-client-name" value="${client ? client.name : ''}" required>
            </div>
            <div class="form-group">
                <label>CI / RUC</label>
                <input type="text" id="form-client-ci" value="${client ? client.ci : ''}" required>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Email</label>
                    <input type="email" id="form-client-email" value="${client ? client.email : ''}">
                </div>
                <div class="form-group">
                    <label>Teléfono</label>
                    <input type="text" id="form-client-phone" value="${client ? client.phone : ''}">
                </div>
            </div>
        `;
        
        // Store edit mode for save handler
        window._editingClient = client;
        
        Modal.showForm(isEdit ? 'Editar Cliente' : 'Nuevo Cliente', formHtml, async () => {
            const name = document.getElementById('form-client-name').value.trim();
            const ci = document.getElementById('form-client-ci').value.trim();
            const email = document.getElementById('form-client-email').value.trim();
            const phone = document.getElementById('form-client-phone').value.trim();
            
            if (!name || !ci) {
                Toast.show('Nombre y CI/RUC son requeridos', 'warning');
                return;
            }
            
            const clients = await Storage.getClients();
            
            // Verificar CI único
            if (clients.some(c => c.ci === ci && c.id !== client?.id)) {
                Toast.show('Ya existe un cliente con ese CI/RUC', 'error');
                return;
            }
            
            if (isEdit) {
                const index = clients.findIndex(c => c.id === client.id);
                if (index !== -1) {
                    clients[index] = { ...clients[index], name, ci, email, phone };
                    await Storage.saveClients(clients);
                    Toast.show('Cliente actualizado', 'success');
                }
            } else {
                clients.push({
                    id: Utils.generateId(),
                    name,
                    ci,
                    email,
                    phone,
                    totalPurchases: 0
                });
                await Storage.saveClients(clients);
                Toast.show('Cliente creado', 'success');
            }
            
            window._editingClient = null;
            Modal.close();
            await this.loadClientsView();
        });
    },
    
    async editClient(clientId) {
        const clients = await Storage.getClients();
        const client = clients.find(c => c.id === clientId);
        if (client) {
            this.showClientForm(client);
        }
    },
    
    async deleteClient(clientId) {
        const clients = await Storage.getClients();
        const client = clients.find(c => c.id === clientId);
        
        Modal.showConfirm('Eliminar Cliente', `¿Estás seguro de eliminar a "${client.name}"?`, async () => {
            const filtered = clients.filter(c => c.id !== clientId);
            await Storage.saveClients(filtered);
            Modal.close();
            await this.loadClientsView();
            Toast.show('Cliente eliminado', 'success');
        });
    },
    
    // ========================================
    // VISTA USUARIOS (Admin)
    // ========================================
    async loadUsersView() {
        const users = await Storage.getUsers();
        
        const tbody = document.getElementById('users-table-body');
        
        tbody.innerHTML = users.map(user => `
            <tr>
                <td><strong>${user.username}</strong></td>
                <td>${user.name}</td>
                <td><span class="badge">${user.role === 'admin' ? 'Administrador' : (user.role === 'barra' ? 'Barra' : 'Mesero')}</span></td>
                <td>
                    <span class="status-badge ${user.active ? 'status-ready' : 'status-pending'}">
                        ${user.active ? 'Activo' : 'Inactivo'}
                    </span>
                </td>
                <td>${user.lastLogin ? Utils.formatDateTime(user.lastLogin) : 'Nunca'}</td>
                <td class="actions">
                    <button class="btn btn-outline btn-icon" onclick="App.editUser('${user.id}')">✏️</button>
                    <button class="btn btn-${user.active ? 'danger' : 'success'} btn-icon" onclick="App.toggleUserStatus('${user.id}')">
                        ${user.active ? '🚫' : '✅'}
                    </button>
                </td>
            </tr>
        `).join('');
        
        // Botón nuevo usuario
        document.getElementById('add-user-btn').onclick = () => {
            this.showUserForm();
        };
    },
    
    showUserForm(user = null) {
        const isEdit = !!user;
        
        const formHtml = `
            <div class="form-group">
                <label>Nombre del Usuario</label>
                <input type="text" id="user-name" value="${user ? user.name : ''}" required>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Usuario</label>
                    <input type="text" id="user-username" value="${user ? user.username : ''}" ${isEdit ? 'readonly' : ''} required>
                </div>
                <div class="form-group">
                    <label>Contraseña</label>
                    <input type="password" id="user-password" placeholder="${isEdit ? 'Dejar vacío para no cambiar' : ''}" ${!isEdit ? 'required' : ''}>
                </div>
            </div>
            <div class="form-group">
                <label>Rol</label>
                <select id="user-role">
                    <option value="waiter" ${user?.role === 'waiter' ? 'selected' : ''}>Mesero</option>
                    <option value="barra" ${user?.role === 'barra' ? 'selected' : ''}>Barra</option>
                    <option value="admin" ${user?.role === 'admin' ? 'selected' : ''}>Administrador</option>
                </select>
            </div>
        `;
        
        // Store edit mode for save handler
        window._editingUser = user;
        
        Modal.showForm(isEdit ? 'Editar Usuario' : 'Nuevo Usuario', formHtml, async () => {
            const name = document.getElementById('user-name').value.trim();
            const username = document.getElementById('user-username').value.trim();
            const password = document.getElementById('user-password').value;
            const role = document.getElementById('user-role').value;
            
            if (!name || !username) {
                Toast.show('Por favor complete todos los campos', 'warning');
                return;
            }
            
            const users = await Storage.getUsers();
            
            if (!isEdit && !password) {
                Toast.show('La contraseña es requerida', 'warning');
                return;
            }
            
            // Verificar username único
            if (users.some(u => u.username === username && u.id !== user?.id)) {
                Toast.show('Ya existe un usuario con ese nombre', 'error');
                return;
            }
            
            if (isEdit) {
                const index = users.findIndex(u => u.id === user.id);
                if (index !== -1) {
                    users[index] = { 
                        ...users[index], 
                        name, 
                        role,
                        ...(password && { password })
                    };
                    await Storage.saveUsers(users);
                    Toast.show('Usuario actualizado', 'success');
                }
            } else {
                users.push({
                    id: Utils.generateId(),
                    username,
                    password,
                    name,
                    role,
                    active: true,
                    lastLogin: null
                });
                await Storage.saveUsers(users);
                Toast.show('Usuario creado', 'success');
            }
            
            window._editingUser = null;
            Modal.close();
            await this.loadUsersView();
        });
    },
    
    async editUser(userId) {
        const users = await Storage.getUsers();
        const user = users.find(u => u.id === userId);
        if (user) {
            this.showUserForm(user);
        }
    },
    
    async toggleUserStatus(userId) {
        const users = await Storage.getUsers();
        const user = users.find(u => u.id === userId);
        
        if (user) {
            user.active = !user.active;
            await Storage.saveUsers(users);
            await this.loadUsersView();
            Toast.show(`Usuario ${user.active ? 'activado' : 'desactivado'}`, 'success');
        }
    },
    
    // ========================================
    // CAMBIO DE CONTRASEÑA
    // ========================================
    showChangePasswordForm() {
        const isAdmin = Auth.hasRole(['admin']);
        
        if (!isAdmin) {
            Toast.show('Solo administradores pueden cambiar contraseñas', 'warning');
            return;
        }
        
        Modal.open('Cambiar Contraseña', `
            <div class="form-group">
                <label>Usuario</label>
                <select id="password-user-select">
                    <option value="">Seleccionar usuario...</option>
                </select>
            </div>
            <div class="form-group">
                <label>Nueva Contraseña</label>
                <input type="password" id="new-password" placeholder="Ingrese nueva contraseña">
            </div>
            <div class="form-group">
                <label>Confirmar Contraseña</label>
                <input type="password" id="confirm-password" placeholder="Confirme la nueva contraseña">
            </div>
        `);
        
        // Cargar usuarios en el select
        this.loadUsersForPasswordSelect();
        
        // Evento del botón confirmar
        document.querySelector('.modal-overlay .btn-primary').onclick = async () => {
            const userId = document.getElementById('password-user-select').value;
            const newPassword = document.getElementById('new-password').value;
            const confirmPassword = document.getElementById('confirm-password').value;
            
            if (!userId) {
                Toast.show('Selecciona un usuario', 'warning');
                return;
            }
            
            if (!newPassword || newPassword.length < 4) {
                Toast.show('La contraseña debe tener al menos 4 caracteres', 'warning');
                return;
            }
            
            if (newPassword !== confirmPassword) {
                Toast.show('Las contraseñas no coinciden', 'error');
                return;
            }
            
            // Actualizar contraseña
            const users = await Storage.getUsers();
            const userIndex = users.findIndex(u => u.id === userId);
            
            if (userIndex === -1) {
                Toast.show('Usuario no encontrado', 'error');
                return;
            }
            
            users[userIndex].password = newPassword;
            await Storage.saveUsers(users);
            
            Toast.show('Contraseña actualizada correctamente', 'success');
            Modal.close();
        };
    },
    
    async loadUsersForPasswordSelect() {
        const users = await Storage.getUsers();
        const select = document.getElementById('password-user-select');
        
        // Agregar opción para cambiar propia contraseña
        select.innerHTML = `
            <option value="${Auth.currentUser.id}">${Auth.currentUser.name} (Mi usuario)</option>
            <optgroup label="Otros usuarios">
                ${users.filter(u => u.id !== Auth.currentUser.id).map(u => 
                    `<option value="${u.id}">${u.name} (${u.role === 'admin' ? 'Admin' : u.role === 'barra' ? 'Barra' : 'Mesero'})</option>`
                ).join('')}
            </optgroup>
        `;
    },
    
    // ========================================
    // VISTA BARRA
    // ========================================
    async loadBarraView() {
        const orders = await Storage.getOrders();
        const tables = await Storage.getTables();
        
        // Filtrar pedidos que tienen bebidas Y están pendientes o entregados
        const drinkOrders = orders.filter(o => {
            const hasDrinks = o.items.some(item => item.type === 'drink');
            return hasDrinks && (o.status === 'pending' || o.status === 'delivered');
        });

        // Ordenar por fecha (más recientes primero)
        drinkOrders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        // Actualizar estadísticas - contar pedidos donde todas las bebidas están entregadas
        let pendingCount = 0;
        let deliveredCount = 0;

        drinkOrders.forEach(order => {
            const drinksDelivered = order.drinksDelivered || [];
            const drinkItems = order.items.filter(item => item.type === 'drink');

            // Verificar si todas las bebidas están entregadas (usando productId)
            const allDrinksDelivered = drinkItems.length > 0 &&
                drinkItems.every(item => drinksDelivered.includes(item.productId)) &&
                drinksDelivered.length >= drinkItems.length;

            if (allDrinksDelivered || order.status === 'delivered') {
                deliveredCount++;
            } else {
                pendingCount++;
            }
        });

        document.getElementById('barra-pending').textContent = pendingCount;
        document.getElementById('barra-delivered').textContent = deliveredCount;
        
        // Renderizar pedidos de bebidas
        const container = document.getElementById('barra-orders');
        
        if (drinkOrders.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <span style="font-size: 64px;">🍹</span>
                    <h3>No hay pedidos de bebidas</h3>
                    <p>Los pedidos de bebidas aparecerán aquí</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = drinkOrders.map(order => {
            // Obtener nombre de mesa
            let tableName = order.tableNumber;
            if (order.tableId && order.tableId !== 'delivery' && order.tableId !== 'local') {
                const table = tables.find(t => t.id === order.tableId);
                tableName = table ? `Mesa ${table.number}` : order.tableNumber;
            } else if (order.tableId === 'delivery') {
                tableName = '🚗 Delivery';
            } else if (order.tableId === 'local') {
                tableName = '🏪 Retiro Local';
            }

            const isAdmin = Auth.hasRole(['admin']);

            // Filtrar solo bebidas del pedido
            const drinkItems = order.items.filter(item => item.type === 'drink');

            // Obtener array drinksDelivered (inicializar si no existe)
            const drinksDelivered = order.drinksDelivered || [];

            // Verificar si todas las bebidas están entregadas
            // Usamos productId porque los items no tienen id único
            const allDrinksDelivered = drinkItems.length > 0 &&
                (order.status === 'delivered' ||
                 (drinksDelivered.length >= drinkItems.length &&
                  drinkItems.every(item => drinksDelivered.includes(item.productId))));

            // Determinar si mostrar botón (solo si NO todas las bebidas están entregadas)
            const showButton = !(allDrinksDelivered || order.status === 'delivered');

            return `
                <div class="drink-order-card ${(allDrinksDelivered || order.status === 'delivered') ? 'delivered' : ''}" data-order-id="${order.id}">
                    <div class="drink-order-header">
                        <span class="drink-order-table">${tableName}</span>
                        <span class="drink-order-time">${Utils.formatTime(order.createdAt)}</span>
                    </div>
                    <div class="drink-order-items">
                        ${drinkItems.map(item => `
                            <div class="drink-order-item ${(drinksDelivered.includes(item.productId) || order.status === 'delivered') ? 'delivered-item' : ''}">
                                <span class="qty">${item.quantity}x</span>
                                <span class="name">${item.name}</span>
                                ${item.note ? `<span class="note">📝 ${item.note}</span>` : ''}
                                ${(drinksDelivered.includes(item.productId) || order.status === 'delivered') ? '<span class="delivered-badge">✓ Entregado</span>' : ''}
                            </div>
                        `).join('')}
                    </div>
                    <div class="drink-order-actions">
                        ${showButton && (isAdmin || Auth.hasRole(['barra'])) ? `
                            <button class="btn btn-primary" onclick="App.markDrinkOrderDelivered('${order.id}')">
                                ✓ Marcar Entregado
                            </button>
                        ` : `
                            <button class="btn btn-outline" disabled>
                                ${(isAdmin || Auth.hasRole(['barra'])) ? '✓ Entregado' : 'Pendiente'}
                            </button>
                        `}
                        <span style="color: var(--text-secondary); font-size: 13px; align-self: center;">
                            Mozo: ${order.waiterName}
                        </span>
                    </div>
                </div>
            `;
        }).join('');
    },
    
    async markDrinkOrderDelivered(orderId) {
        // Admin y barra pueden marcar bebidas como entregadas
        const canMark = Auth.hasRole(['admin', 'barra']);
        if (!canMark) {
            Toast.show('Solo el administrador o barra puede marcar como entregado', 'warning');
            return;
        }

        const orders = await Storage.getOrders();
        const orderIndex = orders.findIndex(o => o.id === orderId);

        if (orderIndex === -1) {
            Toast.show('Pedido no encontrado', 'error');
            return;
        }

        const order = orders[orderIndex];

        // Inicializar drinksDelivered si no existe
        if (!order.drinksDelivered) {
            order.drinksDelivered = [];
        }

        // Obtener productIds de todas las bebidas del pedido
        const drinkProductIds = order.items
            .filter(item => item.type === 'drink')
            .map(item => item.productId);

        // Agregar todos los productIds de bebidas al array drinksDelivered
        drinkProductIds.forEach(productId => {
            if (!order.drinksDelivered.includes(productId)) {
                order.drinksDelivered.push(productId);
            }
        });

        // Verificar si todas las bebidas están entregadas
        const allDrinksDelivered = drinkProductIds.every(productId => order.drinksDelivered.includes(productId));
        const hasFood = order.items.some(item => item.type === 'food');

        if (hasFood) {
            // Si tiene comida, verificar si las bebidas están todas entregadas
            if (allDrinksDelivered) {
                Toast.show('Todas las bebidas marcadas como entregadas (comida pendiente)', 'success');
            } else {
                Toast.show('Bebidas marcadas como entregadas', 'success');
            }
        } else {
            // Si solo tiene bebidas, cambiar el estado del pedido a delivered
            order.status = 'delivered';
            Toast.show('Pedido marcado como entregado', 'success');
        }

        await Storage.saveOrders(orders);
        await this.loadBarraView();
    },
    
    // ========================================
    // VISTA VENTAS
    // ========================================
    async loadSalesView() {
        const sales = await Storage.getSales();
        const tbody = document.getElementById('sales-table-body');
        
        // Filtrar por fecha
        const dateFilter = document.getElementById('sales-date-filter');
        let filtered = sales;
        
        if (dateFilter.value) {
            const filterDate = new Date(dateFilter.value).toDateString();
            filtered = sales.filter(s => new Date(s.createdAt).toDateString() === filterDate);
        }
        
        // Ordenar por fecha descendente
        filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        
        tbody.innerHTML = filtered.map(sale => `
            <tr>
                <td><strong>${sale.invoiceNumber}</strong></td>
                <td>${Utils.formatDate(sale.createdAt)}</td>
                <td>${sale.clientName}</td>
                <td>${sale.clientCi}</td>
                <td>${sale.items.length}</td>
                <td>${Utils.formatCurrency(sale.total)}</td>
                <td>${sale.paymentMethod || 'Efectivo'}</td>
                <td class="actions">
                    <button class="btn btn-outline btn-icon" onclick="App.reprintInvoice('${sale.id}')">🖨️</button>
                </td>
            </tr>
        `).join('');
    },
    
    async exportSalesToExcel() {
        const sales = await Storage.getSales();
        
        // Generar HTML table para Excel
        let excelHtml = `
            <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
            <head>
                <meta charset="UTF-8">
                <title>Reporte de Ventas</title>
                <style>
                    table { border-collapse: collapse; width: 100%; }
                    th, td { border: 1px solid #000; padding: 6px; font-size: 11px; }
                    th { background-color: #1e3a5f; color: white; }
                    .number { text-align: right; }
                    .products { max-width: 300px; }
                </style>
            </head>
            <body>
                <h2>Reporte de Ventas</h2>
                <table>
                    <tr>
                        <th>N° Factura</th>
                        <th>Fecha</th>
                        <th>Cliente</th>
                        <th>CI/RUC</th>
                        <th class="products">Productos</th>
                        <th>Cantidad</th>
                        <th>Subtotal</th>
                        <th>IVA</th>
                        <th>Descuento</th>
                        <th>Total</th>
                        <th>Método Pago</th>
                    </tr>
        `;
        
        sales.forEach(sale => {
            // Generar lista de productos con cantidades
            const productsList = sale.items.map(item => `${item.quantity}x ${item.name}`).join(', ');
            
            excelHtml += `
                <tr>
                    <td>${sale.invoiceNumber}</td>
                    <td>${Utils.formatDate(sale.createdAt)}</td>
                    <td>${sale.clientName}</td>
                    <td>${sale.clientCi}</td>
                    <td class="products">${productsList}</td>
                    <td class="number">${sale.items.length}</td>
                    <td class="number">${sale.subtotal.toFixed(0)}</td>
                    <td class="number">${sale.iva.toFixed(0)}</td>
                    <td class="number">${(sale.discount || 0).toFixed(0)}</td>
                    <td class="number">${sale.total.toFixed(0)}</td>
                    <td>${sale.paymentMethod || 'Efectivo'}</td>
                </tr>
            `;
        });
        
        excelHtml += `
                </table>
            </body>
            </html>
        `;
        
        // Crear y descargar como Excel
        const blob = new Blob([excelHtml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ventas_${new Date().toISOString().split('T')[0]}.xls`;
        a.click();
        URL.revokeObjectURL(url);
        
        Toast.show('Ventas exportadas a Excel', 'success');
    },
    
    async reprintInvoice(saleId) {
        const sales = await Storage.getSales();
        const sale = sales.find(s => s.id === saleId);
        if (sale) {
            const clients = await Storage.getClients();
            const client = clients.find(c => c.id === sale.clientId);
            const settings = await Storage.getSettings();
            Print.invoice(sale, client || { name: sale.clientName, ci: sale.clientCi }, settings);
        }
    },
    
    // ========================================
    // VISTA REPORTES
    // ========================================
    async loadReportsView() {
        const period = document.getElementById('report-period').value;
        let startDate, endDate;
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        switch (period) {
            case 'today':
                startDate = today;
                endDate = new Date(today);
                endDate.setHours(23, 59, 59, 999);
                break;
            case 'week':
                startDate = new Date(today);
                startDate.setDate(startDate.getDate() - 7);
                endDate = today;
                break;
            case 'month':
                startDate = new Date(today.getFullYear(), today.getMonth(), 1);
                endDate = today;
                break;
            case 'custom':
                startDate = new Date(document.getElementById('report-start').value);
                endDate = new Date(document.getElementById('report-end').value);
                endDate.setHours(23, 59, 59, 999);
                break;
        }
        
        const sales = await Storage.getSales();
        const filteredSales = sales.filter(s => {
            const saleDate = new Date(s.createdAt);
            return saleDate >= startDate && saleDate <= endDate;
        });
        
        // Estadísticas
        const totalSales = filteredSales.reduce((sum, s) => sum + s.total, 0);
        const totalInvoices = filteredSales.length;
        const totalProducts = filteredSales.reduce((sum, s) => sum + s.items.reduce((itemSum, item) => itemSum + item.quantity, 0), 0);
        
        // Clientes nuevos este mes (estimación por ID)
        const clients = await Storage.getClients();
        const newClients = clients.length;
        
        document.getElementById('stat-sales').textContent = Utils.formatCurrency(totalSales);
        document.getElementById('stat-invoices').textContent = totalInvoices;
        document.getElementById('stat-products').textContent = totalProducts;
        document.getElementById('stat-clients').textContent = newClients;
        
        // Productos más vendidos
        const productSales = {};
        filteredSales.forEach(sale => {
            sale.items.forEach(item => {
                if (!productSales[item.name]) {
                    productSales[item.name] = 0;
                }
                productSales[item.name] += item.quantity;
            });
        });
        
        const topProducts = Object.entries(productSales)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);
        
        document.getElementById('top-products-list').innerHTML = topProducts.map(([name, count]) => `
            <div class="top-item">
                <span class="top-item-name">${name}</span>
                <span class="top-item-count">${count} vend.</span>
            </div>
        `).join('') || '<p>No hay datos disponibles</p>';
        
        // Ventas por categoría
        const categorySales = {};
        filteredSales.forEach(sale => {
            sale.items.forEach(item => {
                if (!categorySales[item.category]) {
                    categorySales[item.category] = 0;
                }
                categorySales[item.category] += item.price * item.quantity;
            });
        });
        
        this.updateChart(categorySales);
        
        // Ventas recientes
        const recentSales = filteredSales
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .slice(0, 5);
        
        document.getElementById('recent-sales').innerHTML = recentSales.map(sale => `
            <div class="recent-sale">
                <div class="recent-sale-info">
                    <h4>${sale.clientName}</h4>
                    <p>Factura ${sale.invoiceNumber} - ${Utils.formatDate(sale.createdAt)}</p>
                </div>
                <div class="recent-sale-amount">${Utils.formatCurrency(sale.total)}</div>
            </div>
        `).join('') || '<p>No hay ventas en este período</p>';
    },
    
    initCharts() {
        // Chart.js se cargará dinámicamente si es necesario
        // Por ahora usamos canvas básico
    },
    
    updateChart(categoryData) {
        const canvas = document.getElementById('sales-chart');
        const ctx = canvas.getContext('2d');
        
        // Configurar tamaño del canvas
        canvas.width = canvas.offsetWidth;
        canvas.height = 250;
        
        const labels = Object.keys(categoryData);
        const data = Object.values(categoryData);
        const colors = ['#1e3a5f', '#f59e0b', '#10b981', '#ef4444', '#3b82f6', '#8b5cf6', '#ec4899'];
        
        // Calcular posición
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        const radius = Math.min(centerX, centerY) - 40;
        
        // Limpiar canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        if (data.length === 0) {
            ctx.fillStyle = '#64748b';
            ctx.font = '14px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('No hay datos disponibles', centerX, centerY);
            return;
        }
        
        const total = data.reduce((sum, val) => sum + val, 0);
        let startAngle = -Math.PI / 2;
        
        // Dibujar sectores
        data.forEach((value, index) => {
            const sliceAngle = (value / total) * 2 * Math.PI;
            
            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            ctx.arc(centerX, centerY, radius, startAngle, startAngle + sliceAngle);
            ctx.closePath();
            
            ctx.fillStyle = colors[index % colors.length];
            ctx.fill();
            
            startAngle += sliceAngle;
        });
        
        // Dibujar círculo central (donut)
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius * 0.5, 0, 2 * Math.PI);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        
        // Leyenda
        let legendY = 30;
        labels.forEach((label, index) => {
            const percentage = ((data[index] / total) * 100).toFixed(1);
            
            ctx.fillStyle = colors[index % colors.length];
            ctx.fillRect(canvas.width - 120, legendY, 15, 15);
            
            ctx.fillStyle = '#1e293b';
            ctx.font = '11px sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(`${label.substring(0, 15)} (${percentage}%)`, canvas.width - 100, legendY + 12);
            
            legendY += 25;
        });
    },
    
    // ========================================
    // CONFIGURACIÓN
    // ========================================
    async loadSettingsView() {
        const settings = await Storage.getSettings();
        
        // Datos del restaurante
        document.getElementById('setting-name').value = settings.restaurantName || '';
        document.getElementById('setting-ruc').value = settings.ruc || '';
        document.getElementById('setting-address').value = settings.address || '';
        document.getElementById('setting-phone').value = settings.phone || '';
        document.getElementById('setting-email').value = settings.email || '';
        
        // Configuración fiscal
        document.getElementById('setting-iva-rate').value = settings.ivaRate || 10;
        document.getElementById('setting-invoice-series').value = settings.invoiceSeries || '';
        document.getElementById('setting-timbrado').value = settings.timbrado || '';
        document.getElementById('setting-timbrado-start').value = settings.timbradoStart || '';
        document.getElementById('setting-timbrado-end').value = settings.timbradoEnd || '';
        document.getElementById('setting-invoice-counter').value = settings.invoiceCounter || 1;
        
        // Configuración de impresión
        document.getElementById('setting-printer-type').value = settings.printerType || 'thermal80';
        document.getElementById('setting-ticket-copies').value = settings.ticketCopies || 2;

        // Configuración de Gmail
        document.getElementById('setting-gmail-user').value = settings.gmailUser || '';
        document.getElementById('setting-gmail-app-password').value = settings.gmailAppPassword || '';
    },
    
    async saveRestaurantSettings() {
        await Storage.setSetting('restaurantName', document.getElementById('setting-name').value);
        await Storage.setSetting('ruc', document.getElementById('setting-ruc').value);
        await Storage.setSetting('address', document.getElementById('setting-address').value);
        await Storage.setSetting('phone', document.getElementById('setting-phone').value);
        await Storage.setSetting('email', document.getElementById('setting-email').value);
        
        Toast.show('Configuración guardada', 'success');
        await this.loadSettingsView();
    },
    
    async saveFiscalSettings() {
        await Storage.setSetting('ivaRate', parseFloat(document.getElementById('setting-iva-rate').value));
        await Storage.setSetting('invoiceSeries', document.getElementById('setting-invoice-series').value);
        await Storage.setSetting('timbrado', document.getElementById('setting-timbrado').value);
        await Storage.setSetting('timbradoStart', document.getElementById('setting-timbrado-start').value);
        await Storage.setSetting('timbradoEnd', document.getElementById('setting-timbrado-end').value);
        await Storage.setSetting('invoiceCounter', parseInt(document.getElementById('setting-invoice-counter').value));
        
        Toast.show('Configuración fiscal guardada', 'success');
    },
    
    async savePrintSettings() {
        await Storage.setSetting('printerType', document.getElementById('setting-printer-type').value);
        await Storage.setSetting('ticketCopies', parseInt(document.getElementById('setting-ticket-copies').value));

        Toast.show('Configuración de impresión guardada', 'success');
    },

    async saveEmailSettings() {
        await Storage.setSetting('gmailUser', document.getElementById('setting-gmail-user').value);
        await Storage.setSetting('gmailAppPassword', document.getElementById('setting-gmail-app-password').value);

        Toast.show('Configuración de email guardada', 'success');
    },

    // ========================================
    // IMPORTAR DESDE EXCEL
    // ========================================
    async importExcelFile(file, type) {
        const progressEl = document.getElementById('import-progress');
        const progressFill = progressEl?.querySelector('.progress-fill');
        const progressText = progressEl?.querySelector('.progress-text');
        
        // Mostrar progreso
        if (progressEl) {
            progressEl.classList.remove('hidden');
            if (progressFill) progressFill.style.width = '30%';
            if (progressText) progressText.textContent = 'Leyendo archivo...';
        }
        
        const formData = new FormData();
        formData.append('file', file);
        
        try {
            const response = await fetch(`/api/import/${type}`, {
                method: 'POST',
                body: formData
            });
            
            if (progressFill) progressFill.style.width = '70%';
            if (progressText) progressText.textContent = 'Procesando datos...';
            
            const result = await response.json();
            
            if (progressFill) progressFill.style.width = '100%';
            
            if (result.success) {
                Toast.show(result.message, 'success');
                
                if (result.imported !== undefined) {
                    let details = `Importados: ${result.imported}`;
                    if (result.duplicates) details += `, Duplicados omitidos: ${result.duplicates}`;
                    if (result.errors) details += `, Errores: ${result.errors}`;
                    Toast.show(details, 'info', 5000);
                }
                
                // Recargar la vista actual
                await this.loadViewData(this.currentView);
                
                // Si estamos en la vista de clientes o productos, recargar específicamente
                if (type === 'clients' && this.currentView === 'clients') {
                    await this.loadClientsView();
                } else if (type === 'products' && this.currentView === 'products') {
                    await this.loadProductsView();
                }
            } else {
                Toast.show(result.error || 'Error al importar', 'error');
            }
        } catch (error) {
            console.error('Error importing Excel:', error);
            Toast.show('Error al importar: ' + error.message, 'error');
        } finally {
            // Ocultar progreso después de un momento
            setTimeout(() => {
                if (progressEl) {
                    progressEl.classList.add('hidden');
                    if (progressFill) progressFill.style.width = '0%';
                }
            }, 1000);
        }
    }
};

// ========================================
// IMPRESIÓN
// ========================================

const Print = {
    // Ticket de cocina
    kitchenTicket(order, type) {
        const settings = Storage.getSyncSettings ? Storage.getSyncSettings() : {};
        const isKitchen = type === 'kitchen';
        const title = isKitchen ? 'COCINA' : 'BARRA';
        const items = order.items.filter(item => isKitchen ? item.type === 'food' : item.type === 'drink');
        
        const ticketHtml = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Ticket ${title}</title>
                <style>
                    body { font-family: 'Courier New', monospace; font-size: 12px; margin: 0; padding: 10px; }
                    .ticket { width: 80mm; max-width: 100%; }
                    .header { text-align: center; margin-bottom: 15px; border-bottom: 1px dashed #000; padding-bottom: 10px; }
                    .title { font-size: 18px; font-weight: bold; }
                    .info { font-size: 10px; margin: 5px 0; }
                    .items { margin: 15px 0; }
                    .item { display: flex; flex-direction: column; margin: 5px 0; }
                    .item-row { display: flex; justify-content: space-between; }
                    .item-qty { width: 30px; font-weight: bold; }
                    .item-name { flex: 1; }
                    .item-note { font-size: 10px; color: #d97706; font-style: italic; margin-left: 35px; margin-top: 2px; }
                    .footer { margin-top: 20px; text-align: center; border-top: 1px dashed #000; padding-top: 10px; }
                    @media print {
                        body { -webkit-print-color-adjust: exact; }
                    }
                </style>
            </head>
            <body>
                <div class="ticket">
                    <div class="header">
                        <div class="title">${title}</div>
                        <div class="info">${settings.restaurantName || 'Restaurante'}</div>
                        <div class="info">Mesa: ${order.tableNumber}</div>
                        <div class="info">Pedido: ${order.id.substring(0, 6).toUpperCase()}</div>
                        <div class="info">Mesero: ${order.waiterName}</div>
                        <div class="info">${new Date().toLocaleTimeString()}</div>
                    </div>
                    <div class="items">
                        ${items.map(item => `
                            <div class="item">
                                <div class="item-row">
                                    <span class="item-qty">${item.quantity}x</span>
                                    <span class="item-name">${item.name}</span>
                                </div>
                                ${item.note ? `<div class="item-note">📝 ${item.note}</div>` : ''}
                            </div>
                        `).join('')}
                    </div>
                    <div class="footer">
                        *****************
                    </div>
                </div>
            </body>
            </html>
        `;
        
        this.printHtml(ticketHtml);
    },
    
    // Factura completa
    async invoice(sale, client, settings) {
        const ivaInfo = Utils.calculateIVA(sale.total);

        const invoiceHtml = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Factura ${sale.invoiceNumber}</title>
                <style>
                    body {
                        font-family: 'Arial', sans-serif;
                        font-size: 12px;
                        margin: 0;
                        padding: 20px;
                        color: #000;
                    }
                    .invoice {
                        width: 80mm;
                        max-width: 100%;
                        margin: 0 auto;
                    }
                    .header {
                        text-align: center;
                        margin-bottom: 20px;
                        border-bottom: 1px solid #000;
                        padding-bottom: 15px;
                    }
                    .logo { margin-bottom: 10px; }
                    .logo img { max-width: 80px; max-height: 80px; object-fit: contain; }
                    .title { font-size: 16px; font-weight: bold; margin: 5px 0; }
                    .info { font-size: 10px; margin: 2px 0; }
                    .section { margin: 15px 0; }
                    .section-title { font-weight: bold; margin-bottom: 10px; border-bottom: 1px solid #ccc; padding-bottom: 5px; }
                    table { width: 100%; border-collapse: collapse; margin: 10px 0; }
                    th, td { padding: 5px; text-align: left; border-bottom: 1px solid #eee; }
                    th { font-size: 10px; text-transform: uppercase; }
                    .text-right { text-align: right; }
                    .totals { margin-top: 15px; border-top: 2px solid #000; padding-top: 10px; }
                    .total-row { display: flex; justify-content: space-between; margin: 3px 0; }
                    .total-final { font-size: 16px; font-weight: bold; margin-top: 10px; padding-top: 10px; border-top: 1px solid #000; }
                    .footer {
                        margin-top: 20px;
                        text-align: center;
                        border-top: 1px solid #000;
                        padding-top: 15px;
                        font-size: 10px;
                    }
                    .iva-info { font-size: 9px; margin-top: 10px; }
                    .phone-large { font-size: 14px; font-weight: bold; margin: 15px 0 5px 0; }
                    .delivery-msg { font-size: 11px; font-weight: bold; margin-bottom: 5px; }
                    .phone-number { font-size: 16px; font-weight: bold; }
                    @media print {
                        body { -webkit-print-color-adjust: exact; }
                    }
                </style>
            </head>
            <body>
                <div class="invoice">
                    <div class="header">
                        <div class="logo"><img src="images/logo.png" alt="Logo"></div>
                        <div class="title">${settings.restaurantName || 'Restaurante'}</div>
                        <div class="info">RUC: ${settings.ruc || ''}</div>
                        <div class="info">${settings.address || ''}</div>
                        <div class="info">Tel: ${settings.phone || ''} | Email: ${settings.email || ''}</div>
                    </div>

                    <div class="section">
                        <div class="section-title">DATOS FACTURA</div>
                        <div class="info"><strong>Factura N°:</strong> ${sale.invoiceNumber}</div>
                        <div class="info"><strong>Timbrado N°:</strong> ${settings.timbrado || ''}</div>
                        <div class="info"><strong>Vigencia:</strong> ${settings.timbradoStart || ''} al ${settings.timbradoEnd || ''}</div>
                        <div class="info"><strong>Fecha:</strong> ${Utils.formatDate(sale.createdAt)} ${Utils.formatTime(sale.createdAt)}</div>
                        <div class="info"><strong>Condición:</strong> Efectivo/Transferencia</div>
                    </div>

                    <div class="section">
                        <div class="section-title">DATOS CLIENTE</div>
                        <div class="info"><strong>Señor(es):</strong> ${client.name}</div>
                        <div class="info"><strong>RUC/CI:</strong> ${client.ci}</div>
                    </div>

                    <div class="section">
                        <div class="section-title">DETALLE</div>
                        <table>
                            <thead>
                                <tr>
                                    <th style="width: 15%;">Cant.</th>
                                    <th style="width: 50%;">Descripción</th>
                                    <th style="width: 17%;">P. Unit.</th>
                                    <th style="width: 18%;">Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${sale.items.map(item => `
                                    <tr>
                                        <td class="text-right">${item.quantity}</td>
                                        <td>${item.name}</td>
                                        <td class="text-right">${Utils.formatCurrency(item.price)}</td>
                                        <td class="text-right">${Utils.formatCurrency(item.price * item.quantity)}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>

                    <div class="totals">
                        <div class="total-row">
                            <span>Subtotal:</span>
                            <span>${Utils.formatCurrency(ivaInfo.ivaBase)}</span>
                        </div>
                        ${sale.discount > 0 ? `
                        <div class="total-row">
                            <span>Descuento:</span>
                            <span>-${Utils.formatCurrency(sale.discount)}</span>
                        </div>
                        ` : ''}
                        <div class="total-row">
                            <span>Liquidación IVA (10%):</span>
                            <span>${Utils.formatCurrency(ivaInfo.ivaAmount)}</span>
                        </div>
                        <div class="total-row total-final">
                            <span>TOTAL A PAGAR:</span>
                            <span>${Utils.formatCurrency(sale.total)}</span>
                        </div>
                        <div style="margin-top: 10px; font-size: 10px;">
                            <strong>Son:</strong> ${Utils.numberToWords(Math.floor(sale.total))} GUARANÍES
                        </div>
                    </div>

                    <div class="footer">
                        <div class="delivery-msg">RETIROS Y DELIVERY A ESTE NÚMERO</div>
                        <div class="phone-number">${settings.phone || ''}</div>
                        <div class="iva-info">Precios incluyen IVA</div>
                        <div>Authorized by SET</div>
                        <div>Gracias por su visita!</div>
                    </div>
                </div>
            </body>
            </html>
        `;

        this.printHtml(invoiceHtml);
    },

    // Ticket de cancelación
    cancellationTicket(order, reason, settings) {
        const ticketHtml = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Ticket de Cancelación</title>
                <style>
                    body { font-family: 'Courier New', monospace; font-size: 12px; margin: 0; padding: 10px; }
                    .ticket { width: 80mm; max-width: 100%; }
                    .header { text-align: center; margin-bottom: 15px; border-bottom: 1px dashed #000; padding-bottom: 10px; }
                    .title { font-size: 20px; font-weight: bold; color: #dc2626; }
                    .info { font-size: 10px; margin: 5px 0; }
                    .cancel-reason { font-size: 11px; margin: 15px 0; padding: 10px; background: #fee2e2; border-radius: 5px; }
                    .items { margin: 15px 0; border-top: 1px dashed #000; padding-top: 10px; }
                    .item { display: flex; justify-content: space-between; margin: 5px 0; }
                    .total-cancel { font-size: 14px; font-weight: bold; margin-top: 15px; border-top: 1px dashed #000; padding-top: 10px; }
                    .footer { margin-top: 20px; text-align: center; border-top: 1px dashed #000; padding-top: 10px; }
                    @media print {
                        body { -webkit-print-color-adjust: exact; }
                    }
                </style>
            </head>
            <body>
                <div class="ticket">
                    <div class="header">
                        <div class="title">*** CANCELADO ***</div>
                        <div class="info">${settings.restaurantName || 'Restaurante'}</div>
                        <div class="info">Fecha: ${new Date().toLocaleString()}</div>
                    </div>
                    <div class="cancel-reason">
                        <strong>Motivo:</strong> ${reason || 'No especificado'}
                    </div>
                    <div class="info"><strong>Pedido:</strong> ${order.id.substring(0, 8).toUpperCase()}</div>
                    <div class="info"><strong>Mesa:</strong> ${order.tableNumber}</div>
                    <div class="info"><strong>Mesero:</strong> ${order.waiterName}</div>
                    <div class="items">
                        <div><strong>Items cancelados:</strong></div>
                        ${order.items.map(item => `
                            <div class="item">
                                <span>${item.quantity}x ${item.name}</span>
                                <span>${Utils.formatCurrency(item.price * item.quantity)}</span>
                            </div>
                        `).join('')}
                    </div>
                    <div class="total-cancel">
                        <div class="item">
                            <span>Subtotal:</span>
                            <span>${Utils.formatCurrency(order.subtotal)}</span>
                        </div>
                        <div class="item">
                            <span>Total cancelado:</span>
                            <span>${Utils.formatCurrency(order.total)}</span>
                        </div>
                    </div>
                    <div class="footer">
                        *****************
                        <div>Cancelado por: ${Auth.currentUser?.name || 'Admin'}</div>
                    </div>
                </div>
            </body>
            </html>
        `;

        this.printHtml(ticketHtml);
    },

    // Enviar factura por email
    async sendInvoiceByEmail(sale, client, settings, recipientEmail) {
        if (!recipientEmail) {
            Toast.show('Ingresa un correo electrónico', 'warning');
            return false;
        }

        // Validar formato de email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(recipientEmail)) {
            Toast.show('Ingresa un correo electrónico válido', 'warning');
            return false;
        }

        try {
            // Generar contenido HTML del email
            const iva = Utils.calculateIVA(sale.total);
            const itemsHtml = sale.items.map(item => `
                <tr>
                    <td style="padding: 8px; border-bottom: 1px solid #ddd;">${item.name}</td>
                    <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: center;">${item.quantity}</td>
                    <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">${Utils.formatCurrency(item.price)}</td>
                    <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">${Utils.formatCurrency(item.price * item.quantity)}</td>
                </tr>
            `).join('');

            const emailHtml = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <style>
                    body { font-family: Arial, sans-serif; color: #333; line-height: 1.6; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                    .header { text-align: center; margin-bottom: 20px; padding-bottom: 20px; border-bottom: 2px solid #1e3a5f; }
                    .logo { max-width: 150px; margin-bottom: 10px; }
                    h1 { color: #1e3a5f; margin: 10px 0; }
                    .info-box { background: #f8f9fa; padding: 15px; border-radius: 8px; margin: 15px 0; }
                    .info-row { display: flex; justify-content: space-between; margin: 5px 0; }
                    table { width: 100%; border-collapse: collapse; margin: 15px 0; }
                    th { background: #1e3a5f; color: white; padding: 10px; text-align: left; }
                    .totals { margin-top: 20px; border-top: 2px solid #1e3a5f; padding-top: 15px; }
                    .total-row { display: flex; justify-content: space-between; margin: 5px 0; }
                    .final-total { font-size: 18px; font-weight: bold; color: #1e3a5f; }
                    .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; color: #666; font-size: 12px; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>${settings.restaurantName || 'Restaurante'}</h1>
                        <p>RUC: ${settings.ruc || ''}</p>
                        <p>${settings.address || ''}</p>
                        <p>Tel: ${settings.phone || ''}</p>
                    </div>
                    
                    <div class="info-box">
                        <h2 style="margin-top: 0; color: #1e3a5f;">Factura N° ${sale.invoiceNumber}</h2>
                        <div class="info-row">
                            <span><strong>Fecha:</strong></span>
                            <span>${Utils.formatDate(sale.createdAt)} ${Utils.formatTime(sale.createdAt)}</span>
                        </div>
                        <div class="info-row">
                            <span><strong>Cliente:</strong></span>
                            <span>${client.name || 'Consumidor Final'}</span>
                        </div>
                        <div class="info-row">
                            <span><strong>CI/RUC:</strong></span>
                            <span>${client.ci || '0'}</span>
                        </div>
                    </div>
                    
                    <table>
                        <thead>
                            <tr>
                                <th>Producto</th>
                                <th style="text-align: center;">Cant.</th>
                                <th style="text-align: right;">P. Unit.</th>
                                <th style="text-align: right;">Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${itemsHtml}
                        </tbody>
                    </table>
                    
                    <div class="totals">
                        <div class="total-row">
                            <span>Subtotal:</span>
                            <span>${Utils.formatCurrency(iva.ivaBase)}</span>
                        </div>
                        ${sale.discount > 0 ? `
                        <div class="total-row">
                            <span>Descuento:</span>
                            <span>-${Utils.formatCurrency(sale.discount)}</span>
                        </div>
                        ` : ''}
                        <div class="total-row">
                            <span>IVA (10%):</span>
                            <span>${Utils.formatCurrency(iva.ivaAmount)}</span>
                        </div>
                        <div class="total-row final-total">
                            <span>TOTAL:</span>
                            <span>${Utils.formatCurrency(sale.total)}</span>
                        </div>
                        <p style="margin-top: 10px; font-style: italic; color: #666;">
                            <strong>Son:</strong> ${Utils.numberToWords(Math.floor(sale.total))} GUARANÍES
                        </p>
                    </div>
                    
                    <div class="footer">
                        <p>Gracias por su visita. Vuelva pronto.</p>
                        <p>${settings.restaurantName || 'Restaurante'} - ${settings.address || ''}</p>
                    </div>
                </div>
            </body>
            </html>
            `;

            // Enviar email usando el endpoint del servidor
            const response = await fetch('/api/send-email', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    to: recipientEmail,
                    subject: `Factura ${sale.invoiceNumber} - ${settings.restaurantName || 'Restaurante'}`,
                    html: emailHtml
                })
            });

            const result = await response.json();

            if (result.success) {
                Toast.show(`Factura enviada a: ${recipientEmail}`, 'success');
                console.log('Email enviado exitosamente:', result.messageId);
                return true;
            } else {
                throw new Error(result.error || result.details || 'Error desconocido');
            }
        } catch (error) {
            console.error('Error sending email:', error);
            Toast.show('Error al enviar factura: ' + error.message, 'error');
            return false;
        }
    },

    // Ticket de modificación/editar
    editedTicket(order, note, settings) {
        const ticketHtml = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Ticket de Modificación</title>
                <style>
                    body { font-family: 'Courier New', monospace; font-size: 12px; margin: 0; padding: 10px; }
                    .ticket { width: 80mm; max-width: 100%; }
                    .header { text-align: center; margin-bottom: 15px; border-bottom: 1px dashed #000; padding-bottom: 10px; }
                    .title { font-size: 18px; font-weight: bold; color: #2563eb; }
                    .info { font-size: 10px; margin: 5px 0; }
                    .edit-note { font-size: 11px; margin: 15px 0; padding: 10px; background: #dbeafe; border-radius: 5px; }
                    .items { margin: 15px 0; border-top: 1px dashed #000; padding-top: 10px; }
                    .item { display: flex; justify-content: space-between; margin: 5px 0; }
                    .total-edit { font-size: 14px; font-weight: bold; margin-top: 15px; border-top: 1px dashed #000; padding-top: 10px; }
                    .footer { margin-top: 20px; text-align: center; border-top: 1px dashed #000; padding-top: 10px; }
                    @media print {
                        body { -webkit-print-color-adjust: exact; }
                    }
                </style>
            </head>
            <body>
                <div class="ticket">
                    <div class="header">
                        <div class="title">*** EDITADO ***</div>
                        <div class="info">${settings.restaurantName || 'Restaurante'}</div>
                        <div class="info">Fecha: ${new Date().toLocaleString()}</div>
                    </div>
                    <div class="edit-note">
                        <strong>${note}</strong>
                    </div>
                    <div class="info"><strong>Pedido:</strong> ${order.id.substring(0, 8).toUpperCase()}</div>
                    <div class="info"><strong>Mesa:</strong> ${order.tableNumber}</div>
                    <div class="items">
                        <div><strong>Items actuales:</strong></div>
                        ${order.items.map(item => `
                            <div class="item">
                                <span>${item.quantity}x ${item.name}</span>
                                <span>${Utils.formatCurrency(item.price * item.quantity)}</span>
                            </div>
                        `).join('')}
                    </div>
                    <div class="total-edit">
                        <div class="item">
                            <span>Nuevo Total:</span>
                            <span>${Utils.formatCurrency(order.total)}</span>
                        </div>
                    </div>
                    <div class="footer">
                        *****************
                    </div>
                </div>
            </body>
            </html>
        `;

        this.printHtml(ticketHtml);
    },

    printHtml(html) {
        const printWindow = window.open('', '_blank');
        
        // Verificar si se abrió la ventana (popup no bloqueado)
        if (!printWindow) {
            Toast.show('Las ventanas emergentes están bloqueadas. Por favor permite las ventanas emergentes para imprimir.', 'error', 5000);
            return;
        }
        
        try {
            printWindow.document.write(html);
            printWindow.document.close();
            printWindow.onload = () => {
                // Pequeño delay para asegurar que el contenido se cargó
                setTimeout(() => {
                    printWindow.print();
                }, 250);
            };
        } catch (err) {
            console.error('Error printing:', err);
            Toast.show('Error al preparar impresión: ' + err.message, 'error');
        }
    }
};

// ========================================
// INICIALIZACIÓN
// ========================================

document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
