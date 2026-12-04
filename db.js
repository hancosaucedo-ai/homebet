// ====================================================================
// HomeVet - Módulo de Base de Datos Estructurada (IndexedDB + Storage)
// Base de datos local transaccional con sincronización en tiempo real
// entre pestañas/ventanas (Cliente y Administrador) y soporte financiero.
// ====================================================================

const DB_NAME = 'HomeVet_Database';
const DB_VERSION = 2;
const SYNC_CHANNEL_NAME = 'homevet_db_sync_channel';

// CREDENCIALES ADMINISTRADOR POR DEFECTO
const ADMIN_CREDENTIALS = {
  email: 'admin@homevet.com',
  password: 'admin123'
};

// Auxiliar para fechas relativas al mes actual (para datos de demostración)
function getRelativeISODate(daysOffset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function getCurrentTimestampStr(daysOffset = 0, timeStr = '09:30') {
  return `${getRelativeISODate(daysOffset)} ${timeStr}`;
}

// SERVICIOS INICIALES DE DEMOSTRACIÓN (CATÁLOGO CLÍNICO PROFESIONAL)
const INITIAL_SERVICES = [
  {
    id: 1,
    title: 'Consulta Médica General a Domicilio',
    category: 'Consulta',
    petType: 'Ambos',
    price: 120,
    description: 'Evaluación física completa: auscultación, temperatura, ojos, oídos, piel y mucosas en la comodidad y tranquilidad de tu hogar.',
    iconType: 'stethoscope',
    active: true,
    updatedAt: new Date().toISOString()
  },
  {
    id: 2,
    title: 'Vacunación y Desparasitación Integral',
    category: 'Preventivo',
    petType: 'Ambos',
    price: 90,
    description: 'Aplicación de vacunas (Séxtuple/Óctuple para canes, Triple Felina para gatos, o Antirrábica) más desparasitación interna con carnet oficial.',
    iconType: 'syringe',
    active: true,
    updatedAt: new Date().toISOString()
  },
  {
    id: 3,
    title: 'Control Pediátrico Cachorros y Gatitos',
    category: 'Preventivo',
    petType: 'Ambos',
    price: 100,
    description: 'Primera revisión veterinaria para nuevos miembros del hogar: plan nutricional, pautas de crianza, higiene y cronograma de vacunas.',
    iconType: 'paw',
    active: true,
    updatedAt: new Date().toISOString()
  },
  {
    id: 4,
    title: 'Curación de Heridas y Tratamiento',
    category: 'Tratamiento',
    petType: 'Ambos',
    price: 110,
    description: 'Limpieza aséptica de heridas, cambio de vendajes, retiro de puntos, administración de inyectables y analgésicos indicados.',
    iconType: 'bandage',
    active: true,
    updatedAt: new Date().toISOString()
  },
  {
    id: 5,
    title: 'Toma de Muestras y Laboratorio Clínico',
    category: 'Diagnóstico',
    petType: 'Ambos',
    price: 150,
    description: 'Extracción de sangre, raspados cutáneos o muestras biológicas a domicilio, sin el estrés de traslados a clínicas.',
    iconType: 'microscope',
    active: true,
    updatedAt: new Date().toISOString()
  },
  {
    id: 6,
    title: 'Certificado Zoosanitario de Salud y Viaje',
    category: 'Documentos',
    petType: 'Ambos',
    price: 130,
    description: 'Emisión oficial de certificado veterinario de salud para viajes nacionales, aerolíneas o trámites de bienestar animal.',
    iconType: 'file',
    active: true,
    updatedAt: new Date().toISOString()
  },
  {
    id: 7,
    title: 'Baño Medicado y Cuidado Dermatológico',
    category: 'Dermatología',
    petType: 'Perro',
    price: 140,
    description: 'Tratamiento dérmico con champú medicado especial para problemas de hongos, alergias, dermatitis o control antiparasitario.',
    iconType: 'sparkles',
    active: true,
    updatedAt: new Date().toISOString()
  },
  {
    id: 8,
    title: 'Atención Geriátrica y Cuidados Paliativos',
    category: 'Especialidad',
    petType: 'Ambos',
    price: 135,
    description: 'Atención compasiva para pacientes de la tercera edad: control del dolor crónico articular, movilidad y calidad de vida.',
    iconType: 'heart',
    active: true,
    updatedAt: new Date().toISOString()
  }
];

// RESERVAS INICIALES DE DEMOSTRACIÓN (CON FECHAS DEL MES ACTUAL)
const INITIAL_RESERVATIONS = [
  {
    id: 'HV-8921',
    clientName: 'Valeria Méndez',
    clientPhone: '77234567',
    location: 'Av. Las Palmas #450, Edif. Los Pinos, Apto 3B (Zona Norte)',
    petType: 'Perro',
    petName: 'Rocky (Golden Retriever, 3 años)',
    date: getRelativeISODate(0),
    time: 'Mañana',
    serviceIds: [2],
    serviceNames: 'Vacunación y Desparasitación Integral',
    totalPrice: 90,
    notes: 'Es muy dócil. Tiene carnet de vacunación al día.',
    status: 'Confirmada',
    createdAt: getCurrentTimestampStr(0, '08:30')
  },
  {
    id: 'HV-8922',
    clientName: 'Carlos Gutiérrez',
    clientPhone: '71098234',
    location: 'Calle Tulipanes #124, casa verde con portón negro',
    petType: 'Gato',
    petName: 'Michi (Gato común, 2 años)',
    date: getRelativeISODate(0),
    time: 'A coordinar',
    serviceIds: [1],
    serviceNames: 'Consulta Médica General a Domicilio',
    totalPrice: 120,
    notes: 'No quiere comer desde ayer y está decaído.',
    status: 'Pendiente',
    createdAt: getCurrentTimestampStr(0, '09:15')
  },
  {
    id: 'HV-8920',
    clientName: 'Mariana Suarez',
    clientPhone: '76543210',
    location: 'Condominio Sevilla 2, Casa #88 (Anillo 3)',
    petType: 'Ambos',
    petName: 'Lucas (Perro) y Luna (Gata)',
    date: getRelativeISODate(-1),
    time: 'Tarde',
    serviceIds: [1, 2],
    serviceNames: 'Consulta Médica General a Domicilio, Vacunación y Desparasitación Integral',
    totalPrice: 210,
    notes: 'Revisión semestral preventiva de ambos.',
    status: 'Completada',
    createdAt: getCurrentTimestampStr(-1, '14:20')
  }
];

class HomeVetDatabase {
  constructor() {
    this.db = null;
    this.listeners = [];
    this.syncChannel = null;
    this.isReadyPromise = this.init();

    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        this.syncChannel = new BroadcastChannel(SYNC_CHANNEL_NAME);
        this.syncChannel.onmessage = (event) => {
          this.notifyListeners(event.data);
        };
      }
      if (typeof window !== 'undefined') {
        window.addEventListener('storage', (e) => {
          if (
            e.key === 'homevet_db_version_ping' ||
            e.key === 'homevet_reservations' ||
            e.key === 'homevet_services' ||
            e.key === 'homevet_expenses'
          ) {
            this.notifyListeners({ type: 'storage_sync', key: e.key });
          }
        });
      }
    } catch (err) {
      console.warn('Sync channel not available:', err);
    }
  }

  // Inicializar IndexedDB con respaldo automático en LocalStorage
  async init() {
    return new Promise((resolve) => {
      if (typeof window === 'undefined' || !window.indexedDB) {
        console.warn('IndexedDB no soportado en este entorno. Usando LocalStorage.');
        this.ensureLocalStorageSeed();
        resolve(null);
        return;
      }

      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;

        // Store: services
        if (!db.objectStoreNames.contains('services')) {
          const serviceStore = db.createObjectStore('services', { keyPath: 'id' });
          serviceStore.createIndex('category', 'category', { unique: false });
          serviceStore.createIndex('petType', 'petType', { unique: false });
          serviceStore.createIndex('active', 'active', { unique: false });
          serviceStore.createIndex('price', 'price', { unique: false });
        }

        // Store: reservations
        if (!db.objectStoreNames.contains('reservations')) {
          const resStore = db.createObjectStore('reservations', { keyPath: 'id' });
          resStore.createIndex('date', 'date', { unique: false });
          resStore.createIndex('status', 'status', { unique: false });
          resStore.createIndex('clientPhone', 'clientPhone', { unique: false });
          resStore.createIndex('createdAt', 'createdAt', { unique: false });
        }

        // Store: expenses (Egresos y Gastos mensuales)
        if (!db.objectStoreNames.contains('expenses')) {
          const expStore = db.createObjectStore('expenses', { keyPath: 'id' });
          expStore.createIndex('date', 'date', { unique: false });
          expStore.createIndex('category', 'category', { unique: false });
          expStore.createIndex('createdAt', 'createdAt', { unique: false });
        }

        // Store: config
        if (!db.objectStoreNames.contains('config')) {
          db.createObjectStore('config', { keyPath: 'key' });
        }
      };

      request.onsuccess = async (event) => {
        this.db = event.target.result;
        await this.ensureInitialSeed();
        resolve(this.db);
      };

      request.onerror = (event) => {
        console.error('Error abriendo IndexedDB:', event.target.error);
        this.ensureLocalStorageSeed();
        resolve(null);
      };
    });
  }

  // Comprobar y sembrar datos iniciales si la BD está vacía
  async ensureInitialSeed() {
    if (!this.db) {
      this.ensureLocalStorageSeed();
      return;
    }

    try {
      const services = await this.getAllFromStore('services');
      if (!services || services.length === 0) {
        const cached = localStorage.getItem('homevet_services');
        const seedServices = cached ? JSON.parse(cached) : INITIAL_SERVICES;
        for (const s of seedServices) {
          await this.putInStore('services', s);
        }
      }

      const reservations = await this.getAllFromStore('reservations');
      if (!reservations || reservations.length === 0) {
        const cachedRes = localStorage.getItem('homevet_reservations');
        const seedRes = cachedRes ? JSON.parse(cachedRes) : INITIAL_RESERVATIONS;
        for (const r of seedRes) {
          await this.putInStore('reservations', r);
        }
      }

      if (!localStorage.getItem('homevet_expenses')) {
        localStorage.setItem('homevet_expenses', JSON.stringify([]));
      } else {
        const expenses = await this.getAllFromStore('expenses');
        if (!expenses || expenses.length === 0) {
          const cachedExp = JSON.parse(localStorage.getItem('homevet_expenses') || '[]');
          for (const ex of cachedExp) {
            await this.putInStore('expenses', ex);
          }
        }
      }

      await this.syncMirrorToLocalStorage();
    } catch (err) {
      console.warn('Error en sembrado inicial:', err);
      this.ensureLocalStorageSeed();
    }
  }

  ensureLocalStorageSeed() {
    if (!localStorage.getItem('homevet_services')) {
      localStorage.setItem('homevet_services', JSON.stringify(INITIAL_SERVICES));
    }
    if (!localStorage.getItem('homevet_reservations')) {
      localStorage.setItem('homevet_reservations', JSON.stringify(INITIAL_RESERVATIONS));
    }
    if (!localStorage.getItem('homevet_expenses')) {
      localStorage.setItem('homevet_expenses', JSON.stringify([]));
    }
  }

  async syncMirrorToLocalStorage() {
    try {
      const services = await this.getAllFromStore('services');
      const reservations = await this.getAllFromStore('reservations');
      const expenses = await this.getAllFromStore('expenses');
      if (services) localStorage.setItem('homevet_services', JSON.stringify(services));
      if (reservations) localStorage.setItem('homevet_reservations', JSON.stringify(reservations));
      if (expenses) localStorage.setItem('homevet_expenses', JSON.stringify(expenses));
    } catch (e) {
      // Ignorar si falla localStorage
    }
  }

  // Operaciones genéricas con IndexedDB (resuelve en tx.oncomplete para consistencia cross-tab)
  getAllFromStore(storeName) {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        const raw = localStorage.getItem(`homevet_${storeName}`);
        resolve(raw ? JSON.parse(raw) : []);
        return;
      }
      try {
        const tx = this.db.transaction(storeName, 'readonly');
        const store = tx.objectStore(storeName);
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      } catch (err) {
        const raw = localStorage.getItem(`homevet_${storeName}`);
        resolve(raw ? JSON.parse(raw) : []);
      }
    });
  }

  getOneFromStore(storeName, key) {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        const list = JSON.parse(localStorage.getItem(`homevet_${storeName}`) || '[]');
        resolve(list.find(item => item.id === key) || null);
        return;
      }
      try {
        const tx = this.db.transaction(storeName, 'readonly');
        const store = tx.objectStore(storeName);
        const req = store.get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      } catch (err) {
        reject(err);
      }
    });
  }

  putInStore(storeName, value) {
    return new Promise((resolve, reject) => {
      try {
        const list = JSON.parse(localStorage.getItem(`homevet_${storeName}`) || '[]');
        const idx = list.findIndex(item => item.id === value.id);
        if (idx >= 0) {
          list[idx] = value;
        } else {
          list.push(value);
        }
        localStorage.setItem(`homevet_${storeName}`, JSON.stringify(list));
      } catch (e) {}

      if (!this.db) {
        resolve(value);
        return;
      }

      try {
        const tx = this.db.transaction(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        store.put(value);
        tx.oncomplete = () => resolve(value);
        tx.onerror = () => reject(tx.error);
      } catch (err) {
        resolve(value);
      }
    });
  }

  deleteFromStore(storeName, key) {
    return new Promise((resolve, reject) => {
      try {
        const list = JSON.parse(localStorage.getItem(`homevet_${storeName}`) || '[]');
        const filtered = list.filter(item => item.id !== key);
        localStorage.setItem(`homevet_${storeName}`, JSON.stringify(filtered));
      } catch (e) {}

      if (!this.db) {
        resolve(true);
        return;
      }

      try {
        const tx = this.db.transaction(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        store.delete(key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      } catch (err) {
        resolve(true);
      }
    });
  }

  // ==========================================
  // MÉTODOS PÚBLICOS: GESTIÓN DE SERVICIOS
  // ==========================================

  async getServices(onlyActive = false) {
    await this.isReadyPromise;
    const list = await this.getAllFromStore('services');
    list.sort((a, b) => a.id - b.id);
    if (onlyActive) {
      return list.filter(s => s.active !== false);
    }
    return list;
  }

  async getService(id) {
    await this.isReadyPromise;
    return await this.getOneFromStore('services', parseInt(id));
  }

  async saveService(service) {
    await this.isReadyPromise;
    let payload;

    if (!service.id) {
      const all = await this.getServices();
      const maxId = all.reduce((max, s) => Math.max(max, s.id || 0), 0);
      payload = {
        ...service,
        id: maxId + 1,
        active: typeof service.active === 'undefined' ? true : service.active,
        iconType: service.iconType || 'stethoscope'
      };
    } else {
      const parsedId = parseInt(service.id);
      const existing = await this.getService(parsedId);
      payload = {
        ...(existing || {}),
        ...service,
        id: parsedId,
        active: typeof service.active === 'undefined' ? (existing ? existing.active : true) : service.active,
        iconType: service.iconType || (existing ? existing.iconType : 'stethoscope')
      };
    }

    payload.price = parseFloat(payload.price) || 0;
    payload.updatedAt = new Date().toISOString();

    await this.putInStore('services', payload);
    this.broadcastChange('service_saved', payload);
    return payload;
  }

  async updateServicePrice(id, newPrice) {
    await this.isReadyPromise;
    const service = await this.getService(id);
    if (!service) throw new Error('Servicio no encontrado');
    service.price = parseFloat(newPrice);
    service.updatedAt = new Date().toISOString();
    await this.putInStore('services', service);
    this.broadcastChange('service_price_updated', service);
    return service;
  }

  async toggleServiceActive(id) {
    await this.isReadyPromise;
    const service = await this.getService(id);
    if (!service) throw new Error('Servicio no encontrado');
    service.active = !service.active;
    service.updatedAt = new Date().toISOString();
    await this.putInStore('services', service);
    this.broadcastChange('service_toggled', service);
    return service;
  }

  async deleteService(id) {
    await this.isReadyPromise;
    await this.deleteFromStore('services', parseInt(id));
    this.broadcastChange('service_deleted', { id: parseInt(id) });
    return true;
  }

  // ==========================================
  // MÉTODOS PÚBLICOS: GESTIÓN DE RESERVAS
  // ==========================================

  async getReservations() {
    await this.isReadyPromise;
    const list = await this.getAllFromStore('reservations');
    list.sort((a, b) => {
      const dateA = a.createdAt || a.date || '';
      const dateB = b.createdAt || b.date || '';
      return dateB.localeCompare(dateA);
    });
    return list;
  }

  async getReservation(id) {
    await this.isReadyPromise;
    return await this.getOneFromStore('reservations', id);
  }

  async addReservation(reservationData) {
    await this.isReadyPromise;
    const id = reservationData.id || ('HV-' + Math.floor(1000 + Math.random() * 9000));
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    const createdAt = reservationData.createdAt || `${yyyy}-${mm}-${dd} ${hh}:${min}`;

    const completeRecord = {
      id: id,
      clientName: (reservationData.clientName || '').trim(),
      clientPhone: (reservationData.clientPhone || '').trim(),
      location: (reservationData.location || '').trim(),
      petType: reservationData.petType || 'Perro',
      petName: (reservationData.petName || 'No indicado').trim(),
      date: reservationData.date,
      time: reservationData.time || 'A coordinar',
      serviceIds: reservationData.serviceIds || [],
      serviceNames: reservationData.serviceNames || '',
      totalPrice: parseFloat(reservationData.totalPrice) || 0,
      notes: (reservationData.notes || 'Ninguna').trim(),
      status: reservationData.status || 'Pendiente',
      createdAt: createdAt,
      updatedAt: now.toISOString(),
      source: 'web_booking'
    };

    await this.putInStore('reservations', completeRecord);
    this.broadcastChange('reservation_added', completeRecord);
    return completeRecord;
  }

  async updateReservationStatus(id, newStatus) {
    await this.isReadyPromise;
    const reservation = await this.getReservation(id);
    if (!reservation) throw new Error('Reserva no encontrada');
    reservation.status = newStatus;
    reservation.updatedAt = new Date().toISOString();
    await this.putInStore('reservations', reservation);
    this.broadcastChange('reservation_status_updated', reservation);
    return reservation;
  }

  async deleteReservation(id) {
    await this.isReadyPromise;
    await this.deleteFromStore('reservations', id);
    this.broadcastChange('reservation_deleted', { id });
    return true;
  }

  // ==========================================
  // MÉTODOS PÚBLICOS: GASTOS Y GANANCIAS MENSUALES
  // ==========================================

  async getExpenses() {
    await this.isReadyPromise;
    const list = await this.getAllFromStore('expenses');
    list.sort((a, b) => {
      const dateCmp = (b.date || '').localeCompare(a.date || '');
      if (dateCmp !== 0) return dateCmp;
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    });
    return list;
  }

  async addExpense(expenseData) {
    await this.isReadyPromise;
    const now = new Date();
    const id = expenseData.id || ('GAS-' + Math.floor(1000 + Math.random() * 9000));
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');

    const record = {
      id,
      date: expenseData.date || `${yyyy}-${mm}-${dd}`,
      concept: (expenseData.concept || '').trim(),
      category: expenseData.category || 'Insumos Médicos',
      amount: Math.max(0, parseFloat(expenseData.amount) || 0),
      notes: (expenseData.notes || '').trim(),
      createdAt: now.toISOString()
    };

    await this.putInStore('expenses', record);
    this.broadcastChange('expense_added', record);
    return record;
  }

  async updateExpense(id, updates) {
    await this.isReadyPromise;
    const existing = await this.getOneFromStore('expenses', id);
    if (!existing) throw new Error('Gasto no encontrado');

    const updated = {
      ...existing,
      ...updates,
      id,
      amount: updates.amount !== undefined ? Math.max(0, parseFloat(updates.amount) || 0) : existing.amount,
      updatedAt: new Date().toISOString()
    };

    await this.putInStore('expenses', updated);
    this.broadcastChange('expense_updated', updated);
    return updated;
  }

  async deleteExpense(id) {
    await this.isReadyPromise;
    await this.deleteFromStore('expenses', id);
    this.broadcastChange('expense_deleted', { id });
    return true;
  }

  async getMonthlyFinancials(yearMonth) {
    await this.isReadyPromise;
    const now = new Date();
    const targetMonth = yearMonth || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const reservations = await this.getReservations();
    const expenses = await this.getExpenses();

    const incomeRecords = reservations.filter((r) => {
      const recordMonth = (r.date || (r.createdAt ? r.createdAt.slice(0, 10) : '')).slice(0, 7);
      return recordMonth === targetMonth && r.status !== 'Cancelada';
    });

    const expenseRecords = expenses.filter((ex) => {
      const expMonth = (ex.date || '').slice(0, 7);
      return expMonth === targetMonth;
    });

    const totalIncome = incomeRecords.reduce((sum, r) => sum + (parseFloat(r.totalPrice) || 0), 0);
    const totalExpenses = expenseRecords.reduce((sum, ex) => sum + (parseFloat(ex.amount) || 0), 0);
    const netProfit = totalIncome - totalExpenses;
    const profitMargin = totalIncome > 0 ? Math.round((netProfit / totalIncome) * 100) : (totalExpenses > 0 ? -100 : 0);

    return {
      yearMonth: targetMonth,
      totalIncome,
      totalExpenses,
      netProfit,
      profitMargin,
      incomeCount: incomeRecords.length,
      expenseCount: expenseRecords.length,
      incomeRecords,
      expenseRecords
    };
  }

  // ==========================================
  // ESTADÍSTICAS Y EXPORTACIÓN
  // ==========================================

  async getStats() {
    await this.isReadyPromise;
    const reservations = await this.getReservations();
    const services = await this.getServices();

    const totalReservations = reservations.length;
    const pendingReservations = reservations.filter(r => r.status === 'Pendiente').length;
    const confirmedReservations = reservations.filter(r => r.status === 'Confirmada' || r.status === 'En Camino').length;
    const completedReservations = reservations.filter(r => r.status === 'Completada').length;
    const totalRevenue = reservations
      .filter(r => r.status !== 'Cancelada')
      .reduce((sum, r) => sum + (parseFloat(r.totalPrice) || 0), 0);
    const activeServices = services.filter(s => s.active !== false).length;

    return {
      totalReservations,
      pendingReservations,
      confirmedReservations,
      completedReservations,
      totalRevenue,
      activeServices,
      totalServices: services.length
    };
  }

  async exportReservationsCSV(customList = null) {
    await this.isReadyPromise;
    const reservations = customList || (await this.getReservations());

    const headers = [
      'Codigo',
      'Fecha_Registro',
      'Cliente',
      'Telefono',
      'Direccion',
      'Mascota_Tipo',
      'Mascota_Nombre',
      'Fecha_Cita',
      'Horario',
      'Tipo_Atencion',
      'Total_Bs',
      'Estado',
      'Notas'
    ];

    const rows = reservations.map(r => [
      r.id,
      r.createdAt || '',
      `"${(r.clientName || '').replace(/"/g, '""')}"`,
      r.clientPhone,
      `"${(r.location || '').replace(/"/g, '""')}"`,
      r.petType,
      `"${(r.petName || '').replace(/"/g, '""')}"`,
      r.date,
      `"${(r.time || '').replace(/"/g, '""')}"`,
      `"${(r.serviceNames || '').replace(/"/g, '""')}"`,
      r.totalPrice,
      r.status,
      `"${(r.notes || '').replace(/"/g, '""')}"`
    ]);

    return '\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
  }

  // ==========================================
  // EVENTOS Y SINCRONIZACIÓN CROSS-TAB
  // ==========================================

  onChange(callback) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter(cb => cb !== callback);
    };
  }

  notifyListeners(data) {
    this.listeners.forEach(cb => {
      try {
        cb(data);
      } catch (err) {
        console.error('Error en listener DB:', err);
      }
    });
  }

  broadcastChange(type, payload) {
    const data = { type, payload, updated: Date.now() };
    this.notifyListeners(data);
    if (this.syncChannel) {
      try {
        this.syncChannel.postMessage(data);
      } catch (e) {}
    }
    try {
      localStorage.setItem('homevet_db_version_ping', String(Date.now()));
    } catch (e) {}
  }
}

// Instancia global compartida
const db = new HomeVetDatabase();
window.HomeVetDB = db;
