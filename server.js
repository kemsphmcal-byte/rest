/**
 * Servidor Local para Sistema de Restaurante
 * Maneja archivos estáticos, imágenes y API de datos
 * 
 * Uso: node server.js
 * Acceso: http://localhost:3000 o http://192.168.x.x:3000
 */

const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const os = require('os');
const XLSX = require('xlsx');
const nodemailer = require('nodemailer');

// ============================================
// CONFIGURACIÓN
// ============================================
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const IMAGES_DIR = path.join(__dirname, 'images');

// Crear carpetas si no existen
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(IMAGES_DIR)) fs.mkdirSync(IMAGES_DIR, { recursive: true });

// ============================================
// EXPRESS SETUP
// ============================================
const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Servir archivos estáticos
app.use(express.static(__dirname));
app.use('/images', express.static(IMAGES_DIR));

// ============================================
// CONFIGURAR MULTER
// ============================================
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, IMAGES_DIR);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        cb(null, 'img-' + uniqueSuffix + ext);
    }
});

const upload = multer({ 
    storage: storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB máximo
    fileFilter: (req, file, cb) => {
        // Aceptar por extensión
        const allowedExtensions = /jpeg|jpg|png|gif|webp|bmp|tiff/;
        const ext = path.extname(file.originalname).toLowerCase();
        const isValid = allowedExtensions.test(ext);
        
        if (isValid) {
            cb(null, true);
        } else {
            cb(new Error('Extension no permitida: ' + ext));
        }
    }
});

// ============================================
// RUTAS API - IMÁGENES
// ============================================

// Subir imagen con manejo de errores inline
app.post('/api/upload', (req, res) => {
    upload.single('image')(req, res, (err) => {
        if (err) {
            console.log('Error en upload:', err.message);
            return res.status(400).json({ error: err.message });
        }
        
        if (!req.file) {
            console.log('No se recibió archivo');
            return res.status(400).json({ error: 'No se recibió ningún archivo' });
        }
        
        console.log('Imagen guardada:', req.file.filename);
        res.json({
            success: true,
            filename: req.file.filename,
            path: `/images/${req.file.filename}`
        });
    });
});

// ============================================
// RUTAS API - DATOS
// ============================================

// Obtener datos de un recurso
app.get('/api/:resource', (req, res) => {
    const { resource } = req.params;
    const validResources = ['products', 'tables', 'clients', 'users', 'orders', 'sales', 'settings'];
    
    if (!validResources.includes(resource)) {
        return res.status(400).json({ error: 'Recurso no válido' });
    }
    
    const filePath = path.join(DATA_DIR, `${resource}.json`);
    
    // Valores por defecto para cada recurso
    const defaults = {
        products: getDefaultProducts(),
        tables: getDefaultTables(),
        clients: getDefaultClients(),
        users: getDefaultUsers(),
        orders: [],
        sales: [],
        settings: getDefaultSettings()
    };
    
    if (fs.existsSync(filePath)) {
        try {
            const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
            res.json(data);
        } catch (err) {
            res.status(500).json({ error: 'Error al leer datos' });
        }
    } else {
        // Crear archivo con valores por defecto
        fs.writeFileSync(filePath, JSON.stringify(defaults[resource] || [], null, 2));
        res.json(defaults[resource] || []);
    }
});

// Guardar datos de un recurso
app.post('/api/:resource', (req, res) => {
    const { resource } = req.params;
    const validResources = ['products', 'tables', 'clients', 'users', 'orders', 'sales', 'settings'];
    
    if (!validResources.includes(resource)) {
        return res.status(400).json({ error: 'Recurso no válido' });
    }
    
    const filePath = path.join(DATA_DIR, `${resource}.json`);
    
    try {
        fs.writeFileSync(filePath, JSON.stringify(req.body, null, 2));
        res.json({ success: true, message: `${resource} guardado correctamente` });
    } catch (err) {
        res.status(500).json({ error: 'Error al guardar datos' });
    }
});

// ============================================
// ENVIAR EMAIL CON GMAIL
// ============================================

// Endpoint para enviar facturas por email
app.post('/api/send-email', async (req, res) => {
    const { to, subject, html, attachments } = req.body;
    
    // Obtener configuración de email desde settings.json
    const settingsPath = path.join(DATA_DIR, 'settings.json');
    let settings = {};
    
    try {
        if (fs.existsSync(settingsPath)) {
            settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
        }
    } catch (err) {
        console.error('Error leyendo settings:', err);
    }
    
    const gmailUser = settings.gmailUser;
    const gmailAppPassword = settings.gmailAppPassword;
    
    // Validar configuración
    if (!gmailUser || !gmailAppPassword) {
        return res.status(400).json({ 
            error: 'Configuración de email incompleta',
            details: 'Falta gmailUser o gmailAppPassword en la configuración'
        });
    }
    
    // Validar destinatario
    if (!to || !to.includes('@')) {
        return res.status(400).json({ error: 'Destinatario de email inválido' });
    }
    
    try {
        // Configurar transporter de nodemailer
        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: gmailUser,
                pass: gmailAppPassword
            }
        });
        
        // Configurar email
        const mailOptions = {
            from: `"${settings.restaurantName || 'Restaurante'}" <${gmailUser}>`,
            to: to,
            subject: subject || 'Factura del Restaurante',
            html: html || '<p>Su factura adjunta</p>',
            attachments: attachments || []
        };
        
        // Enviar email
        const info = await transporter.sendMail(mailOptions);
        
        console.log('Email enviado:', info.messageId);
        
        res.json({ 
            success: true, 
            messageId: info.messageId,
            message: 'Email enviado correctamente'
        });
        
    } catch (error) {
        console.error('Error enviando email:', error);
        res.status(500).json({ 
            error: 'Error al enviar email',
            details: error.message 
        });
    }
});

// ============================================
// EXPORTAR DATOS
// ============================================

app.get('/api/export', (req, res) => {
    const data = {};
    
    ['products', 'tables', 'clients', 'users', 'orders', 'sales', 'settings'].forEach(resource => {
        const filePath = path.join(DATA_DIR, `${resource}.json`);
        if (fs.existsSync(filePath)) {
            try {
                data[resource] = JSON.parse(fs.readFileSync(filePath, 'utf8'));
            } catch (err) {
                data[resource] = [];
            }
        }
    });
    
    data.exportDate = new Date().toISOString();
    
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename=restaurante_backup_${new Date().toISOString().split('T')[0]}.json`);
    res.send(JSON.stringify(data, null, 2));
});

// ============================================
// IMPORTAR DESDE EXCEL
// ============================================

// Configurar multer para Excel
const excelUpload = multer({ 
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB máximo
    fileFilter: (req, file, cb) => {
        const allowedExtensions = /xlsx|xls/;
        const ext = path.extname(file.originalname).toLowerCase();
        const isValid = allowedExtensions.test(ext);
        
        if (isValid) {
            cb(null, true);
        } else {
            cb(new Error('Solo se permiten archivos Excel (.xlsx, .xls)'));
        }
    }
});

// Endpoint para importar clientes desde Excel
app.post('/api/import/clients', excelUpload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No se recibió ningún archivo' });
    }
    
    try {
        // Leer el archivo Excel desde memoria
        const workbook = XLSX.read(req.file.buffer, { type: 'buffer', cellDates: true, cellNF: true });
        
        // Obtener la primera hoja
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        
        // Convertir a JSON con manejo de acentos y caracteres especiales
        const data = XLSX.utils.sheet_to_json(sheet, { 
            raw: false, // Convertir a strings para mantener formato
            defval: ''
        });
        
        if (data.length === 0) {
            return res.status(400).json({ error: 'El archivo está vacío o no contiene datos válidos' });
        }
        
        // Normalizar nombres de columnas (convertir a minúsculas y eliminar acentos para matching)
        const normalizeColumn = (str) => str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        
        // Obtener los headers originales y mapearlos
        const headers = Object.keys(data[0]);
        const columnMap = {};
        
        // Mapeo de posibles nombres de columnas
        const mappings = {
            'nombre': ['nombre', 'name', 'cliente', 'razón social', 'razon social', 'cliente/razón social'],
            'ci': ['ci', 'ruc', 'documento', 'c.i.', 'c.i', 'cedula', 'cédula'],
            'email': ['email', 'correo', 'mail', 'e-mail', 'correo electrónico'],
            'teléfono': ['teléfono', 'telefono', 'phone', 'celular', 'mobile', 'tel'],
        };
        
        headers.forEach(header => {
            const normalizedHeader = normalizeColumn(header);
            for (const [key, variations] of Object.entries(mappings)) {
                if (variations.some(v => normalizedHeader.includes(v) || normalizeColumn(v) === normalizedHeader)) {
                    columnMap[key] = header;
                    break;
                }
            }
        });
        
        // Verificar que tenemos las columnas requeridas
        if (!columnMap.nombre || !columnMap.ci) {
            return res.status(400).json({ 
                error: 'El archivo no contiene las columnas requeridas.',
                requiredColumns: 'nombre, ci',
                foundColumns: headers.join(', ')
            });
        }
        
        // Procesar y limpiar los datos
        const clients = [];
        let importCount = 0;
        let errorCount = 0;
        
        data.forEach((row, index) => {
            try {
                const name = (row[columnMap.nombre] || '').toString().trim();
                const ci = (row[columnMap.ci] || '').toString().trim();
                const email = columnMap.email ? (row[columnMap.email] || '').toString().trim() : '';
                const phone = columnMap['teléfono'] ? (row[columnMap['teléfono']] || '').toString().trim() : '';
                
                if (name && ci) {
                    clients.push({
                        id: 'c' + Date.now() + '-' + index,
                        name: name,
                        ci: ci,
                        email: email,
                        phone: phone,
                        totalPurchases: 0
                    });
                    importCount++;
                } else {
                    errorCount++;
                }
            } catch (err) {
                errorCount++;
            }
        });
        
        // Guardar los clientes
        const clientsFilePath = path.join(DATA_DIR, 'clients.json');
        let existingClients = [];
        
        if (fs.existsSync(clientsFilePath)) {
            try {
                existingClients = JSON.parse(fs.readFileSync(clientsFilePath, 'utf8'));
            } catch (err) {
                existingClients = [];
            }
        }
        
        // Combinar con clientes existentes (evitando duplicados por CI)
        const existingCIs = new Set(existingClients.map(c => c.ci));
        const newClients = clients.filter(c => !existingCIs.has(c.ci));
        const mergedClients = [...existingClients, ...newClients];
        
        fs.writeFileSync(clientsFilePath, JSON.stringify(mergedClients, null, 2));
        
        res.json({
            success: true,
            message: `Importación completada`,
            imported: importCount,
            duplicates: clients.length - importCount,
            errors: errorCount,
            total: mergedClients.length
        });
        
    } catch (err) {
        console.error('Error importing Excel:', err);
        res.status(500).json({ error: 'Error al procesar el archivo Excel: ' + err.message });
    }
});

// Endpoint para importar productos desde Excel
app.post('/api/import/products', excelUpload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No se recibió ningún archivo' });
    }
    
    try {
        const workbook = XLSX.read(req.file.buffer, { type: 'buffer', cellDates: true, cellNF: true });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const data = XLSX.utils.sheet_to_json(sheet, { raw: false, defval: '' });
        
        if (data.length === 0) {
            return res.status(400).json({ error: 'El archivo está vacío' });
        }
        
        const normalizeColumn = (str) => str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        
        const headers = Object.keys(data[0]);
        const columnMap = {};
        
        const mappings = {
            'nombre': ['nombre', 'name', 'producto', 'descripcion', 'descripción'],
            'precio': ['precio', 'price', 'valor', 'costo'],
            'categoría': ['categoría', 'categoria', 'category', 'tipo'],
            'stock': ['stock', 'inventario', 'cantidad'],
        };
        
        headers.forEach(header => {
            const normalizedHeader = normalizeColumn(header);
            for (const [key, variations] of Object.entries(mappings)) {
                if (variations.some(v => normalizedHeader.includes(v) || normalizeColumn(v) === normalizedHeader)) {
                    columnMap[key] = header;
                    break;
                }
            }
        });
        
        if (!columnMap.nombre || !columnMap.precio) {
            return res.status(400).json({ 
                error: 'El archivo debe contener columnas de nombre y precio.',
                requiredColumns: 'nombre, precio',
                foundColumns: headers.join(', ')
            });
        }
        
        const products = [];
        let importCount = 0;
        
        data.forEach((row, index) => {
            try {
                const name = (row[columnMap.nombre] || '').toString().trim();
                const priceStr = (row[columnMap.precio] || '0').toString().replace(/[^\d.,-]/g, '').replace(/,/g, '.');
                const price = parseFloat(priceStr) || 0;
                const category = columnMap['categoría'] ? (row[columnMap['categoría']] || 'General').toString().trim() : 'General';
                const stock = columnMap.stock ? parseInt((row[columnMap.stock] || '0').toString().replace(/[^\d]/g, '')) : 0;
                
                if (name && price > 0) {
                    products.push({
                        id: 'p' + Date.now() + '-' + index,
                        name: name,
                        category: category,
                        price: price,
                        stock: stock,
                        icon: '🍽️',
                        type: 'food'
                    });
                    importCount++;
                }
            } catch (err) {
                console.error('Error processing row:', err);
            }
        });
        
        const productsFilePath = path.join(DATA_DIR, 'products.json');
        let existingProducts = [];
        
        if (fs.existsSync(productsFilePath)) {
            try {
                existingProducts = JSON.parse(fs.readFileSync(productsFilePath, 'utf8'));
            } catch (err) {
                existingProducts = [];
            }
        }
        
        const mergedProducts = [...existingProducts, ...products];
        fs.writeFileSync(productsFilePath, JSON.stringify(mergedProducts, null, 2));
        
        res.json({
            success: true,
            message: `Importación completada`,
            imported: importCount,
            total: mergedProducts.length
        });
        
    } catch (err) {
        console.error('Error importing Excel:', err);
        res.status(500).json({ error: 'Error al procesar el archivo Excel: ' + err.message });
    }
});

// ============================================
// DATOS POR DEFECTO
// ============================================

function getDefaultProducts() {
    return [
        { id: 'p1', name: 'Hamburguesa Clásica', category: 'Hamburguesas', price: 25000, stock: 50, icon: '🍔', type: 'food' },
        { id: 'p2', name: 'Hamburguesa Doble', category: 'Hamburguesas', price: 35000, stock: 30, icon: '🍔', type: 'food' },
        { id: 'p3', name: 'Papas Fritas', category: 'Acompañamientos', price: 12000, stock: 100, icon: '🍟', type: 'food' },
        { id: 'p4', name: 'Aros de Cebolla', category: 'Acompañamientos', price: 10000, stock: 40, icon: '🧅', type: 'food' },
        { id: 'p5', name: 'Coca Cola', category: 'Bebidas', price: 8000, stock: 100, icon: '🥤', type: 'drink' },
        { id: 'p6', name: 'Agua Natural', category: 'Bebidas', price: 5000, stock: 80, icon: '💧', type: 'drink' },
        { id: 'p7', name: 'Jugo Natural', category: 'Bebidas', price: 10000, stock: 50, icon: '🧃', type: 'drink' },
        { id: 'p8', name: 'Ensalada Mixta', category: 'Ensaladas', price: 15000, stock: 25, icon: '🥗', type: 'food' },
        { id: 'p9', name: 'Pizza Margherita', category: 'Pizzas', price: 28000, stock: 20, icon: '🍕', type: 'food' },
        { id: 'p10', name: 'Tacos Mexicanos', category: 'Mexicana', price: 22000, stock: 30, icon: '🌮', type: 'food' },
        { id: 'p11', name: 'Pastel de Choclo', category: 'Mexicana', price: 20000, stock: 15, icon: '🌽', type: 'food' },
        { id: 'p12', name: 'Flan Casero', category: 'Postres', price: 8000, stock: 40, icon: '🍮', type: 'food' },
        { id: 'p13', name: 'Brownie con Helado', category: 'Postres', price: 12000, stock: 25, icon: '🍫', type: 'food' },
        { id: 'p14', name: 'Cerveza Artesanal', category: 'Bebidas', price: 15000, stock: 60, icon: '🍺', type: 'drink' },
        { id: 'p15', name: 'Vino Tinto', category: 'Bebidas', price: 45000, stock: 20, icon: '🍷', type: 'drink' }
    ];
}

function getDefaultTables() {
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
}

function getDefaultClients() {
    return [
        { id: 'c1', name: 'Consumidor Final', ci: '0', email: '', phone: '', totalPurchases: 0 },
        { id: 'c2', name: 'Juan Pérez', ci: '1234567-8', email: 'juan@email.com', phone: '0981 123456', totalPurchases: 1500000 },
        { id: 'c3', name: 'María López', ci: '2345678-9', email: 'maria@email.com', phone: '0982 234567', totalPurchases: 850000 }
    ];
}

function getDefaultUsers() {
    return [
        { id: 'u1', username: 'admin', password: 'admin123', name: 'Administrador', role: 'admin', active: true, lastLogin: null },
        { id: 'u2', username: 'mesero', password: 'mesero123', name: 'Mesero Principal', role: 'waiter', active: true, lastLogin: null },
        { id: 'u3', username: 'mesero2', password: 'mesero123', name: 'Mesero 2', role: 'waiter', active: true, lastLogin: null }
    ];
}

function getDefaultSettings() {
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
}

// ============================================
// INICIAR SERVIDOR
// ============================================

app.listen(PORT, () => {
    console.log('╔═══════════════════════════════════════════════════════════╗');
    console.log('║     Sistema de Restaurante - Servidor Local               ║');
    console.log('╠═══════════════════════════════════════════════════════════╣');
    console.log(`║  Servidor iniciado en: http://localhost:${PORT}              ║`);
    
    // Obtener IP local
    const interfaces = os.networkInterfaces();
    let localIP = 'No disponible';
    
    Object.values(interfaces).forEach(iface => {
        iface.forEach(details => {
            if (details.family === 'IPv4' && !details.internal) {
                localIP = details.address;
            }
        });
    });
    
    if (localIP !== 'No disponible') {
        console.log(`║  Acceso en red local: http://${localIP}:${PORT}               ║`);
    }
    
    console.log('╠═══════════════════════════════════════════════════════════╣');
    console.log('║  Carpetas:                                                ║');
    console.log(`║    - Datos: ${DATA_DIR}                        ║`);
    console.log(`║    - Imágenes: ${IMAGES_DIR}                   ║`);
    console.log('╚═══════════════════════════════════════════════════════════╝');
});

// Manejo de errores
process.on('unhandledRejection', (err) => {
    console.error('Error no manejado:', err);
});
