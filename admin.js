// ====================================================================
// HomeVet - Panel de Administración Especializado (admin.js)
// Gestión de Servicios y Precios, Reservas Clientes (en tiempo real),
// Registro General filtrable, y Gastos y Ganancias mensuales.
// ====================================================================

const WHATSAPP_COUNTRY_CODE = '591';

const ICONS = {
  stethoscope: `<svg class="svg-icon" viewBox="0 0 24 24"><path d="M4.5 3v5a4.5 4.5 0 0 0 9 0V3"/><path d="M13.5 14a4.5 4.5 0 0 0-9 0"/><path d="M9 18v3"/><circle cx="9" cy="21" r="1"/><path d="M18 10h2a2 2 0 0 1 2 2v2a4 4 0 0 1-4 4h-1.5"/></svg>`,
  syringe: `<svg class="svg-icon" viewBox="0 0 24 24"><path d="m18 2 4 4"/><path d="m17 7 3-3"/><path d="M19 9 8.7 19.3c-1 1-2.5 1-3.4 0l-.6-.6c-1-1-1-2.5 0-3.4L15 5"/><path d="m9 11 4 4"/><path d="m5 19-3 3"/><path d="m14 4 6 6"/></svg>`,
  paw: `<svg class="svg-icon" viewBox="0 0 24 24"><path d="M12 11c-2.5 0-4.5 1.8-4.5 4 0 2.5 2 4.5 4.5 4.5s4.5-2 4.5-4.5c0-2.2-2-4-4.5-4z"/><circle cx="5.5" cy="9.5" r="2"/><circle cx="9" cy="5.5" r="2"/><circle cx="15" cy="5.5" r="2"/><circle cx="18.5" cy="9.5" r="2"/></svg>`,
  bandage: `<svg class="svg-icon" viewBox="0 0 24 24"><rect width="18" height="18" x="3" y="3" rx="4"/><path d="m9 9 6 6"/><path d="m15 9-6 6"/></svg>`,
  microscope: `<svg class="svg-icon" viewBox="0 0 24 24"><path d="M6 18h8"/><path d="M3 22h18"/><path d="m14 22-.5-4.5a7 7 0 0 0-4.9-6.1L6 10"/><path d="M9 14h2"/><path d="M12 6 8.5 2.5a2.12 2.12 0 0 0-3 3L9 9"/><path d="m12 6 3 3"/></svg>`,
  file: `<svg class="svg-icon" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
  sparkles: `<svg class="svg-icon" viewBox="0 0 24 24"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/></svg>`,
  heart: `<svg class="svg-icon" viewBox="0 0 24 24"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`,
  trash: `<svg class="svg-icon" viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>`,
  check: `<svg class="svg-icon" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>`,
  chat: `<svg class="svg-icon" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`
};

let currentReservationFilter = 'Todas';
let currentAdminServicePetFilter = 'todos';
let deferredAdminPrompt = null;

// INICIALIZACIÓN
document.addEventListener('DOMContentLoaded', async () => {
  initFinanceDefaults();
  checkAdminAuth();
  setupEventListeners();
  setupAdminPwaInstaller();

  // Activar pestaña según hash (ej. shortcuts de PWA Admin)
  const initialHash = window.location.hash.replace('#', '');
  if (['services', 'reservations', 'registry', 'finances'].includes(initialHash)) {
    const tabBtn = document.querySelector(`.admin-tab[data-tab="${initialHash}"]`);
    if (tabBtn) switchAdminTab(initialHash, tabBtn);
  }

  // Sincronización automática en tiempo real cuando llegan reservas o cambian datos
  if (window.HomeVetDB) {
    window.HomeVetDB.onChange(async (event) => {
      if (!isAdminAuthenticated()) return;
      await refreshAllAdminViews();
      if (event && event.type === 'reservation_added' && event.payload) {
        showToast(`Nueva reserva recibida: #${event.payload.id} (${event.payload.clientName})`, 'success');
      }
    });
  }

  // Refresco al volver a enfocar la ventana o app PWA
  window.addEventListener('focus', () => {
    if (isAdminAuthenticated()) refreshAllAdminViews();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && isAdminAuthenticated()) {
      refreshAllAdminViews();
    }
  });
});

// ==========================================
// CONTROL DE AUTENTICACIÓN
// ==========================================

function isAdminAuthenticated() {
  return (
    sessionStorage.getItem('homevet_admin_authenticated') === 'true' ||
    localStorage.getItem('homevet_admin_authenticated') === 'true'
  );
}

function setAdminAuthenticated(val, persistent = false) {
  if (val) {
    sessionStorage.setItem('homevet_admin_authenticated', 'true');
    if (persistent) {
      localStorage.setItem('homevet_admin_authenticated', 'true');
    } else {
      localStorage.removeItem('homevet_admin_authenticated');
    }
  } else {
    sessionStorage.removeItem('homevet_admin_authenticated');
    localStorage.removeItem('homevet_admin_authenticated');
  }
}

function getAdminCredentials() {
  const custom = localStorage.getItem('homevet_admin_custom_creds');
  if (custom) {
    try {
      return JSON.parse(custom);
    } catch (e) {}
  }
  return ADMIN_CREDENTIALS;
}

function checkAdminAuth() {
  const loginSection = document.getElementById('admin-login-view');
  const dashboardSection = document.getElementById('admin-dashboard-view');
  const emailDisplay = document.getElementById('admin-current-email-display');
  const creds = getAdminCredentials();

  if (emailDisplay) {
    emailDisplay.innerText = creds.email;
  }

  if (isAdminAuthenticated()) {
    if (loginSection) loginSection.style.display = 'none';
    if (dashboardSection) dashboardSection.style.display = 'block';
    refreshAllAdminViews();
  } else {
    if (loginSection) loginSection.style.display = 'flex';
    if (dashboardSection) dashboardSection.style.display = 'none';
  }
}

window.handleAdminLogin = function(event) {
  event.preventDefault();

  const email = document.getElementById('admin-login-email').value.trim();
  const password = document.getElementById('admin-login-password').value;
  const remember = document.getElementById('admin-remember-session')?.checked ?? true;
  const errorBox = document.getElementById('admin-login-error');
  const creds = getAdminCredentials();

  if (email === creds.email && password === creds.password) {
    setAdminAuthenticated(true, remember);
    if (errorBox) errorBox.style.display = 'none';
    checkAdminAuth();
    showToast('Sesión administrativa iniciada correctamente.', 'success');
  } else {
    if (errorBox) {
      errorBox.innerText = 'Credenciales no válidas. Verifica correo y contraseña.';
      errorBox.style.display = 'block';
    }
  }
};

window.openChangePasswordModal = function() {
  const creds = getAdminCredentials();
  document.getElementById('admin-new-email').value = creds.email;
  document.getElementById('admin-new-password').value = '';
  document.getElementById('admin-confirm-password').value = '';
  document.getElementById('change-password-modal').classList.add('active');
};

window.handleChangeCredentials = function(event) {
  event.preventDefault();
  const email = document.getElementById('admin-new-email').value.trim();
  const pass = document.getElementById('admin-new-password').value;
  const confirmPass = document.getElementById('admin-confirm-password').value;

  if (pass !== confirmPass) {
    showToast('Las contraseñas no coinciden.', 'error');
    return;
  }

  const newCreds = { email, password: pass };
  localStorage.setItem('homevet_admin_custom_creds', JSON.stringify(newCreds));
  closeModal('change-password-modal');
  checkAdminAuth();
  showToast('Credenciales actualizadas correctamente.', 'success');
};

window.handleAdminLogout = function() {
  setAdminAuthenticated(false);
  checkAdminAuth();
  showToast('Has cerrado la sesión administrativa.', 'info');
};

async function refreshAllAdminViews() {
  await renderAdminServices();
  await renderAdminReservations();
  await populateRegistryServiceFilter();
  await renderGeneralRegistry();
  await renderFinances();
  await updateAdminStats();
}

window.refreshAdminPanel = async function() {
  await refreshAllAdminViews();
  showToast('Datos actualizados correctamente.', 'info');
};

// ==========================================
// GESTIÓN DE PESTAÑAS
// ==========================================

window.switchAdminTab = function(tabName, buttonElement) {
  document.querySelectorAll('.admin-tab').forEach(b => b.classList.remove('active'));
  if (buttonElement) buttonElement.classList.add('active');

  const sections = {
    services: document.getElementById('admin-section-services'),
    reservations: document.getElementById('admin-section-reservations'),
    registry: document.getElementById('admin-section-registry'),
    finances: document.getElementById('admin-section-finances')
  };

  Object.entries(sections).forEach(([key, el]) => {
    if (el) el.style.display = key === tabName ? 'block' : 'none';
  });

  if (tabName === 'registry') renderGeneralRegistry();
  if (tabName === 'finances') renderFinances();
  if (tabName === 'reservations') {
    renderAdminReservations();
    updateAdminStats();
  }
};

// ==========================================
// SECCIÓN 1: SERVICIOS Y PRECIOS (EDICIÓN SENCILLA)
// ==========================================

window.filterAdminServices = function(petType, btnElement) {
  currentAdminServicePetFilter = petType;
  document.querySelectorAll('.service-admin-filter-btn').forEach(b => b.classList.remove('active'));
  if (btnElement) btnElement.classList.add('active');
  renderAdminServices();
};

async function renderAdminServices() {
  const tbody = document.getElementById('admin-services-table-body');
  if (!tbody || !window.HomeVetDB) return;

  try {
    let services = await window.HomeVetDB.getServices();
    const searchTerm = (document.getElementById('admin-search-services')?.value || '').toLowerCase();

    if (currentAdminServicePetFilter !== 'todos') {
      services = services.filter(s => s.petType === currentAdminServicePetFilter);
    }

    if (searchTerm) {
      services = services.filter(s =>
        (s.title || '').toLowerCase().includes(searchTerm) ||
        (s.category || '').toLowerCase().includes(searchTerm) ||
        (s.description || '').toLowerCase().includes(searchTerm)
      );
    }

    if (services.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align: center; padding: 2rem; color: var(--text-secondary);">
            No se encontraron servicios. Haz clic en "Añadir Nuevo Servicio" para crear uno.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = services.map(s => {
      const iconSvg = ICONS[s.iconType] || ICONS.stethoscope;
      const petLabel = s.petType === 'Ambos' ? 'Caninos y Felinos' : (s.petType === 'Perro' ? 'Solo Caninos' : 'Solo Felinos');
      const isActive = s.active !== false;

      return `
        <tr>
          <td style="text-align: center; color: var(--primary);">${iconSvg}</td>
          <td>
            <strong style="color: var(--text-primary); font-size: 0.95rem;">${escapeHTML(s.title)}</strong>
            <p style="font-size: 0.8rem; color: var(--text-muted); margin-top: 3px; max-width: 340px;">
              ${escapeHTML(s.description)}
            </p>
          </td>
          <td>
            <span class="badge" style="background:#f1f5f9; padding: 0.25rem 0.65rem; border-radius: 6px; font-size: 0.8rem; font-weight:700; color: #334155;">
              ${escapeHTML(s.category)}
            </span>
          </td>
          <td>
            <span style="font-weight: 600; font-size: 0.82rem; color: #475569;">
              ${petLabel}
            </span>
          </td>
          <td>
            <div class="inline-price-group">
              <span class="inline-price-currency">Bs.</span>
              <input type="number" id="inline-price-${s.id}" class="inline-price-input" value="${s.price}" min="1" step="0.5" onkeydown="if(event.key==='Enter'){event.preventDefault(); saveInlinePrice(${s.id});}">
              <button type="button" class="btn btn-primary inline-price-save-btn" onclick="saveInlinePrice(${s.id})" title="Guardar nuevo precio">
                ${ICONS.check}
                <span>Guardar</span>
              </button>
            </div>
          </td>
          <td>
            <button class="status-badge ${isActive ? 'status-completada' : 'status-cancelada'}" style="border:none; cursor:pointer;" onclick="toggleServiceStatus(${s.id})" title="Clic para activar o pausar">
              ${isActive ? 'Activo' : 'Inactivo'}
            </button>
          </td>
          <td>
            <div style="display: flex; gap: 0.4rem; justify-content: flex-end;">
              <button class="btn btn-outline" style="padding: 0.35rem 0.75rem; font-size: 0.78rem; min-height: 36px;" onclick="openEditServiceModal(${s.id})">
                Editar
              </button>
              <button class="btn btn-outline" style="padding: 0.35rem 0.75rem; font-size: 0.78rem; min-height: 36px; color: var(--danger); border-color: var(--danger);" onclick="deleteService(${s.id})">
                Eliminar
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    console.error('Error cargando servicios admin:', err);
  }
}

window.saveInlinePrice = async function(serviceId) {
  const input = document.getElementById(`inline-price-${serviceId}`);
  if (!input) return;

  const newPrice = parseFloat(input.value);
  if (isNaN(newPrice) || newPrice <= 0) {
    showToast('Introduce un precio numérico válido mayor a 0.', 'error');
    return;
  }

  try {
    const updated = await window.HomeVetDB.updateServicePrice(serviceId, newPrice);
    await renderAdminServices();
    await updateAdminStats();
    showToast(`Precio de "${updated.title}" actualizado a Bs. ${newPrice}`, 'success');
  } catch (err) {
    showToast('Error al actualizar el precio.', 'error');
  }
};

window.toggleServiceStatus = async function(serviceId) {
  try {
    const updated = await window.HomeVetDB.toggleServiceActive(serviceId);
    await renderAdminServices();
    await updateAdminStats();
    showToast(`Servicio "${updated.title}" ahora está: ${updated.active ? 'Activo' : 'Inactivo'}`, 'info');
  } catch (err) {
    showToast('Error al cambiar el estado del servicio.', 'error');
  }
};

window.openAddServiceModal = function() {
  document.getElementById('service-modal-title').innerText = 'Añadir Nuevo Servicio';
  document.getElementById('service-modal-id').value = '';
  document.getElementById('service-form-title').value = '';
  document.getElementById('service-form-price').value = '';
  document.getElementById('service-form-category').value = 'Consulta';
  document.getElementById('service-form-pet').value = 'Ambos';
  document.getElementById('service-form-icon').value = 'stethoscope';
  document.getElementById('service-form-desc').value = '';

  document.getElementById('service-modal').classList.add('active');
};

window.openEditServiceModal = async function(serviceId) {
  try {
    const s = await window.HomeVetDB.getService(serviceId);
    if (!s) return;

    document.getElementById('service-modal-title').innerText = 'Editar Servicio';
    document.getElementById('service-modal-id').value = s.id;
    document.getElementById('service-form-title').value = s.title;
    document.getElementById('service-form-price').value = s.price;
    document.getElementById('service-form-category').value = s.category || 'Consulta';
    document.getElementById('service-form-pet').value = s.petType || 'Ambos';
    document.getElementById('service-form-icon').value = s.iconType || 'stethoscope';
    document.getElementById('service-form-desc').value = s.description;

    document.getElementById('service-modal').classList.add('active');
  } catch (err) {
    showToast('Error al abrir el servicio para edición.', 'error');
  }
};

window.handleServiceFormSubmit = async function(event) {
  event.preventDefault();

  const id = document.getElementById('service-modal-id').value;
  const title = document.getElementById('service-form-title').value.trim();
  const price = parseFloat(document.getElementById('service-form-price').value);
  const category = document.getElementById('service-form-category').value;
  const petType = document.getElementById('service-form-pet').value;
  const iconType = document.getElementById('service-form-icon').value || 'stethoscope';
  const desc = document.getElementById('service-form-desc').value.trim();

  if (!title || isNaN(price) || price <= 0 || !desc) {
    showToast('Completa todos los campos obligatorios con valores correctos.', 'error');
    return;
  }

  try {
    const servicePayload = {
      id: id ? parseInt(id) : null,
      title,
      price,
      category,
      petType,
      iconType,
      description: desc
    };

    await window.HomeVetDB.saveService(servicePayload);
    closeModal('service-modal');
    await renderAdminServices();
    await populateRegistryServiceFilter();
    await updateAdminStats();
    showToast(id ? 'Servicio actualizado correctamente.' : 'Nuevo servicio añadido al catálogo.', 'success');
  } catch (err) {
    showToast('Error al guardar el servicio.', 'error');
  }
};

window.deleteService = async function(serviceId) {
  if (!confirm('¿Estás seguro de eliminar este servicio del catálogo?')) return;

  try {
    await window.HomeVetDB.deleteService(serviceId);
    await renderAdminServices();
    await populateRegistryServiceFilter();
    await updateAdminStats();
    showToast('Servicio eliminado del catálogo.', 'info');
  } catch (err) {
    showToast('Error al eliminar el servicio.', 'error');
  }
};

// ==========================================
// SECCIÓN 2: RESERVAS CLIENTES
// ==========================================

window.filterAdminReservations = function(status, btnElement) {
  currentReservationFilter = status;
  document.querySelectorAll('.reservation-filter-btn').forEach(b => b.classList.remove('active'));
  if (btnElement) btnElement.classList.add('active');
  renderAdminReservations();
};

async function renderAdminReservations() {
  const tbody = document.getElementById('admin-reservations-table-body');
  if (!tbody || !window.HomeVetDB) return;

  try {
    let reservations = await window.HomeVetDB.getReservations();
    const searchTerm = (document.getElementById('admin-search-reservations')?.value || '').toLowerCase();

    if (currentReservationFilter !== 'Todas') {
      reservations = reservations.filter(r => r.status === currentReservationFilter);
    }

    if (searchTerm) {
      reservations = reservations.filter(r =>
        (r.clientName || '').toLowerCase().includes(searchTerm) ||
        (r.clientPhone || '').includes(searchTerm) ||
        (r.id || '').toLowerCase().includes(searchTerm) ||
        (r.location || '').toLowerCase().includes(searchTerm) ||
        (r.petName || '').toLowerCase().includes(searchTerm) ||
        (r.serviceNames || '').toLowerCase().includes(searchTerm)
      );
    }

    if (reservations.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align: center; padding: 2.5rem; color: var(--text-secondary);">
            No se encontraron reservas con los filtros actuales.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = reservations.map(r => {
      const clientCleanPhone = (r.clientPhone || '').replace(/\D/g, '');
      const clientWhatsAppMsg = encodeURIComponent(`Hola ${r.clientName}, te contactamos desde HomeVet para coordinar tu cita veterinaria #${r.id} del ${r.date} (${r.time}).`);
      const clientWhatsAppUrl = `https://wa.me/${WHATSAPP_COUNTRY_CODE}${clientCleanPhone}?text=${clientWhatsAppMsg}`;

      return `
        <tr>
          <td>
            <div style="font-weight: 800; color: var(--primary); font-size: 0.95rem;">${escapeHTML(r.id)}</div>
            <div style="font-size: 0.72rem; color: var(--text-muted);">${escapeHTML(r.createdAt || '')}</div>
          </td>
          <td>
            <strong style="color: var(--text-primary);">${escapeHTML(r.clientName)}</strong>
            <div style="display: flex; align-items: center; gap: 0.5rem; margin-top: 3px;">
              <span style="font-size: 0.82rem; color: var(--text-secondary);">${escapeHTML(r.clientPhone)}</span>
              <a href="${clientWhatsAppUrl}" target="_blank" title="Abrir chat de WhatsApp con el cliente" style="color: #059669; display: inline-flex; align-items: center; text-decoration: none;">
                ${ICONS.chat}
              </a>
            </div>
          </td>
          <td style="max-width: 220px;">
            <div style="font-size: 0.82rem; line-height: 1.4; color: #334155;" title="${escapeHTML(r.location)}">
              ${escapeHTML(r.location)}
            </div>
            ${r.notes && r.notes !== 'Ninguna' && r.notes !== 'Sin notas adicionales' ? `<div style="font-size: 0.74rem; color: var(--text-muted); font-style: italic; margin-top: 3px;">Nota: ${escapeHTML(r.notes)}</div>` : ''}
          </td>
          <td>
            <div style="font-weight: 700; font-size: 0.85rem; color: var(--primary);">${formatPetLabel(r.petType)}</div>
            <div style="font-size: 0.76rem; color: var(--text-muted);">${escapeHTML(r.petName || 'Sin datos')}</div>
          </td>
          <td>
            <div style="font-size: 0.88rem; font-weight: 700;">${escapeHTML(r.date)}</div>
            <div style="font-size: 0.8rem; color: var(--text-secondary);">${escapeHTML(r.time || 'A coordinar')}</div>
            <div style="font-size: 0.75rem; color: var(--primary); margin-top: 2px;">${escapeHTML(r.serviceNames || '')}</div>
          </td>
          <td>
            <strong style="color: var(--primary); font-size: 1.1rem; font-weight: 800;">Bs. ${r.totalPrice}</strong>
          </td>
          <td>
            <div style="display: flex; align-items: center; gap: 0.5rem;">
              <select class="form-control" style="padding: 0.35rem 0.6rem; font-size: 0.8rem; width: auto; min-height: 38px; font-weight: 700;" onchange="changeReservationStatus('${r.id}', this.value)">
                <option value="Pendiente" ${r.status === 'Pendiente' ? 'selected' : ''}>Pendiente</option>
                <option value="Confirmada" ${r.status === 'Confirmada' ? 'selected' : ''}>Confirmada</option>
                <option value="En Camino" ${r.status === 'En Camino' ? 'selected' : ''}>En Camino</option>
                <option value="Completada" ${r.status === 'Completada' ? 'selected' : ''}>Completada</option>
                <option value="Cancelada" ${r.status === 'Cancelada' ? 'selected' : ''}>Cancelada</option>
              </select>
              <button onclick="deleteReservationRecord('${r.id}')" title="Eliminar reserva" style="background:none; border:none; color: var(--danger); cursor:pointer; padding: 4px;">
                ${ICONS.trash}
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    console.error('Error renderizando reservas:', err);
  }
}

window.changeReservationStatus = async function(reservationId, newStatus) {
  try {
    await window.HomeVetDB.updateReservationStatus(reservationId, newStatus);
    await updateAdminStats();
    await renderGeneralRegistry();
    await renderFinances();
    showToast(`Estado de reserva ${reservationId} actualizado a: ${newStatus}`, 'success');
  } catch (err) {
    showToast('Error al actualizar el estado de la reserva.', 'error');
  }
};

window.deleteReservationRecord = async function(reservationId) {
  if (!confirm(`¿Eliminar la reserva #${reservationId} del registro?`)) return;

  try {
    await window.HomeVetDB.deleteReservation(reservationId);
    await renderAdminReservations();
    await renderGeneralRegistry();
    await renderFinances();
    await updateAdminStats();
    showToast(`Reserva #${reservationId} eliminada.`, 'info');
  } catch (err) {
    showToast('Error al eliminar la reserva.', 'error');
  }
};

window.exportReservationsCSV = async function() {
  try {
    const csvStr = await window.HomeVetDB.exportReservationsCSV();
    downloadCSV(csvStr, `HomeVet_Reservas_${getTodayISO()}.csv`);
    showToast('Planilla CSV de reservas descargada correctamente.', 'success');
  } catch (err) {
    showToast('Error al exportar archivo CSV.', 'error');
  }
};

// ==========================================
// SECCIÓN 3: REGISTRO GENERAL (FILTROS POR FECHAS, MASCOTAS Y ATENCIÓN)
// ==========================================

async function populateRegistryServiceFilter() {
  const select = document.getElementById('registry-service-filter');
  if (!select || !window.HomeVetDB) return;

  const previousValue = select.value || 'Todos';
  const services = await window.HomeVetDB.getServices();
  const reservations = await window.HomeVetDB.getReservations();

  const serviceTitles = new Set(services.map(s => s.title).filter(Boolean));
  reservations.forEach(r => {
    if (r.serviceNames) {
      r.serviceNames.split(',').map(part => part.trim()).filter(Boolean).forEach(name => serviceTitles.add(name));
    }
  });

  const sortedTitles = Array.from(serviceTitles).sort((a, b) => a.localeCompare(b));
  select.innerHTML = `<option value="Todos">Todas las atenciones</option>` +
    sortedTitles.map(title => `<option value="${escapeHTML(title)}">${escapeHTML(title)}</option>`).join('');

  if (Array.from(select.options).some(opt => opt.value === previousValue)) {
    select.value = previousValue;
  }
}

window.setRegistryDatePreset = function(preset, btnElement) {
  document.querySelectorAll('.registry-preset-btn').forEach(b => b.classList.remove('active'));
  if (btnElement) btnElement.classList.add('active');

  const fromInput = document.getElementById('registry-date-from');
  const toInput = document.getElementById('registry-date-to');
  if (!fromInput || !toInput) return;

  const today = new Date();
  const todayISO = formatLocalISODate(today);

  if (preset === 'all') {
    fromInput.value = '';
    toInput.value = '';
  } else if (preset === 'today') {
    fromInput.value = todayISO;
    toInput.value = todayISO;
  } else if (preset === 'week') {
    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 6);
    fromInput.value = formatLocalISODate(weekAgo);
    toInput.value = todayISO;
  } else if (preset === 'month') {
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    fromInput.value = formatLocalISODate(firstDay);
    toInput.value = formatLocalISODate(lastDay);
  }

  renderGeneralRegistry();
};

window.clearRegistryFilters = function() {
  const fromInput = document.getElementById('registry-date-from');
  const toInput = document.getElementById('registry-date-to');
  const petSelect = document.getElementById('registry-pet-filter');
  const serviceSelect = document.getElementById('registry-service-filter');
  const searchInput = document.getElementById('registry-search');

  if (fromInput) fromInput.value = '';
  if (toInput) toInput.value = '';
  if (petSelect) petSelect.value = 'Todos';
  if (serviceSelect) serviceSelect.value = 'Todos';
  if (searchInput) searchInput.value = '';

  document.querySelectorAll('.registry-preset-btn').forEach((b, idx) => {
    b.classList.toggle('active', idx === 0);
  });

  renderGeneralRegistry();
};

async function getFilteredRegistryRecords() {
  const reservations = await window.HomeVetDB.getReservations();
  const dateFrom = document.getElementById('registry-date-from')?.value || '';
  const dateTo = document.getElementById('registry-date-to')?.value || '';
  const petFilter = document.getElementById('registry-pet-filter')?.value || 'Todos';
  const serviceFilter = document.getElementById('registry-service-filter')?.value || 'Todos';
  const searchTerm = (document.getElementById('registry-search')?.value || '').trim().toLowerCase();

  return reservations.filter(r => {
    const visitDate = r.date || (r.createdAt ? r.createdAt.slice(0, 10) : '');

    if (dateFrom && visitDate < dateFrom) return false;
    if (dateTo && visitDate > dateTo) return false;

    if (petFilter !== 'Todos' && r.petType !== petFilter) return false;

    if (serviceFilter !== 'Todos') {
      const namesList = (r.serviceNames || '').toLowerCase();
      if (!namesList.includes(serviceFilter.toLowerCase())) return false;
    }

    if (searchTerm) {
      const haystack = `${r.id} ${r.clientName} ${r.clientPhone} ${r.petName} ${r.location} ${r.serviceNames}`.toLowerCase();
      if (!haystack.includes(searchTerm)) return false;
    }

    return true;
  });
}

window.renderGeneralRegistry = async function() {
  const tbody = document.getElementById('admin-registry-table-body');
  const summaryBar = document.getElementById('registry-summary-bar');
  if (!tbody || !window.HomeVetDB) return;

  try {
    const filtered = await getFilteredRegistryRecords();
    const totalAmount = filtered
      .filter(r => r.status !== 'Cancelada')
      .reduce((sum, r) => sum + (parseFloat(r.totalPrice) || 0), 0);

    if (summaryBar) {
      summaryBar.innerHTML = `
        <span><strong>${filtered.length}</strong> ${filtered.length === 1 ? 'registro encontrado' : 'registros encontrados'}</span>
        <span>Monto acumulado (sin canceladas): <strong>Bs. ${totalAmount.toFixed(2).replace(/\.00$/, '')}</strong></span>
      `;
    }

    if (filtered.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="8" style="text-align: center; padding: 2.5rem; color: var(--text-secondary);">
            No hay registros que coincidan con los filtros seleccionados.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = filtered.map(r => {
      const statusClass = 'status-' + (r.status || 'Pendiente').toLowerCase().replace(/\s+/g, '-');
      return `
        <tr>
          <td>
            <div style="font-weight: 800; color: var(--primary);">${escapeHTML(r.id)}</div>
            <div style="font-size: 0.72rem; color: var(--text-muted);">${escapeHTML(r.createdAt || '')}</div>
          </td>
          <td>
            <div style="font-weight: 700;">${escapeHTML(r.date || '-')}</div>
            <div style="font-size: 0.76rem; color: var(--text-secondary);">${escapeHTML(r.time || 'A coordinar')}</div>
          </td>
          <td>
            <div style="font-weight: 700; color: var(--text-primary);">${escapeHTML(r.clientName)}</div>
            <div style="font-size: 0.78rem; color: var(--text-secondary);">${escapeHTML(r.clientPhone)}</div>
          </td>
          <td>
            <span class="pet-pill-tag">${formatPetLabel(r.petType)}</span>
            <div style="font-size: 0.76rem; color: var(--text-muted); margin-top: 3px;">${escapeHTML(r.petName || 'No indicado')}</div>
          </td>
          <td style="max-width: 240px;">
            <div style="font-size: 0.84rem; font-weight: 600; color: var(--primary);">${escapeHTML(r.serviceNames || 'Sin especificar')}</div>
          </td>
          <td style="max-width: 210px;">
            <div style="font-size: 0.8rem; color: #334155;">${escapeHTML(r.location)}</div>
            ${r.notes && r.notes !== 'Ninguna' && r.notes !== 'Sin notas adicionales' ? `<div style="font-size: 0.73rem; color: var(--text-muted); font-style: italic; margin-top: 2px;">${escapeHTML(r.notes)}</div>` : ''}
          </td>
          <td>
            <strong style="color: var(--primary); font-weight: 800;">Bs. ${r.totalPrice}</strong>
          </td>
          <td>
            <span class="status-badge ${statusClass}">${escapeHTML(r.status || 'Pendiente')}</span>
          </td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    console.error('Error renderizando registro general:', err);
  }
};

window.exportRegistryCSV = async function() {
  try {
    const filtered = await getFilteredRegistryRecords();
    const csvStr = await window.HomeVetDB.exportReservationsCSV(filtered);
    downloadCSV(csvStr, `HomeVet_Registro_General_${getTodayISO()}.csv`);
    showToast('Registro general filtrado exportado en CSV.', 'success');
  } catch (err) {
    showToast('Error al exportar el registro general.', 'error');
  }
};

// ==========================================
// SECCIÓN 4: GASTOS Y GANANCIAS DEL MES
// ==========================================

function initFinanceDefaults() {
  const monthInput = document.getElementById('finance-month-input');
  const expenseDateInput = document.getElementById('expense-date');
  const now = new Date();
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  if (monthInput && !monthInput.value) {
    monthInput.value = ym;
  }
  if (expenseDateInput && !expenseDateInput.value) {
    expenseDateInput.value = formatLocalISODate(now);
  }
}

window.stepFinanceMonth = function(delta) {
  const monthInput = document.getElementById('finance-month-input');
  if (!monthInput) return;

  const current = monthInput.value || `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
  const [yearStr, monthStr] = current.split('-');
  const dateObj = new Date(parseInt(yearStr), parseInt(monthStr) - 1 + delta, 1);

  const nextYm = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}`;
  monthInput.value = nextYm;
  renderFinances();
};

function formatYearMonthLabel(yearMonth) {
  if (!yearMonth || !yearMonth.includes('-')) return yearMonth;
  const [y, m] = yearMonth.split('-');
  const months = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];
  const idx = parseInt(m, 10) - 1;
  return `${months[idx] || m} ${y}`;
}

window.renderFinances = async function() {
  if (!window.HomeVetDB) return;
  const monthInput = document.getElementById('finance-month-input');
  const selectedMonth = monthInput?.value || `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;

  try {
    const data = await window.HomeVetDB.getMonthlyFinancials(selectedMonth);

    const monthLabel = document.getElementById('finance-month-label');
    const incomeEl = document.getElementById('finance-income-total');
    const incomeCountEl = document.getElementById('finance-income-count');
    const expenseEl = document.getElementById('finance-expense-total');
    const expenseCountEl = document.getElementById('finance-expense-count');
    const profitEl = document.getElementById('finance-net-profit');
    const profitCard = document.getElementById('finance-profit-card');
    const profitStatus = document.getElementById('finance-profit-status');
    const marginBadge = document.getElementById('finance-margin-badge');
    const ratioText = document.getElementById('finance-ratio-text');
    const incomeBar = document.getElementById('finance-ratio-income-bar');
    const expenseBar = document.getElementById('finance-ratio-expense-bar');

    if (monthLabel) monthLabel.innerText = formatYearMonthLabel(selectedMonth);
    if (incomeEl) incomeEl.innerText = `Bs. ${formatMoney(data.totalIncome)}`;
    if (incomeCountEl) incomeCountEl.innerText = `${data.incomeCount} ${data.incomeCount === 1 ? 'atención válida' : 'atenciones válidas'}`;
    if (expenseEl) expenseEl.innerText = `Bs. ${formatMoney(data.totalExpenses)}`;
    if (expenseCountEl) expenseCountEl.innerText = `${data.expenseCount} ${data.expenseCount === 1 ? 'egreso registrado' : 'egresos registrados'}`;

    const isPositive = data.netProfit >= 0;
    if (profitEl) profitEl.innerText = `${data.netProfit < 0 ? '-' : ''}Bs. ${formatMoney(Math.abs(data.netProfit))}`;
    if (profitCard) {
      profitCard.classList.toggle('profit', isPositive);
      profitCard.classList.toggle('loss', !isPositive);
    }
    if (profitStatus) {
      profitStatus.innerText = isPositive
        ? 'Balance mensual positivo (Ingresos - Egresos)'
        : 'Los egresos superan a los ingresos del mes';
    }

    if (marginBadge) {
      marginBadge.innerText = `Margen neto: ${data.profitMargin}%`;
      marginBadge.style.background = isPositive ? '#dcfce7' : '#fee2e2';
      marginBadge.style.color = isPositive ? '#15803d' : '#b91c1c';
    }

    // Barra visual proporcional
    const totalFlow = data.totalIncome + data.totalExpenses;
    const incomePct = totalFlow > 0 ? Math.round((data.totalIncome / totalFlow) * 100) : 100;
    const expensePct = totalFlow > 0 ? 100 - incomePct : 0;
    const expenseOverIncome = data.totalIncome > 0 ? Math.round((data.totalExpenses / data.totalIncome) * 100) : (data.totalExpenses > 0 ? 100 : 0);

    if (incomeBar) incomeBar.style.width = `${incomePct}%`;
    if (expenseBar) expenseBar.style.width = `${expensePct}%`;
    if (ratioText) ratioText.innerText = `${expenseOverIncome}% de egresos respecto a ingresos`;

    // Tabla de egresos del mes
    const expensesBadge = document.getElementById('finance-expenses-badge');
    if (expensesBadge) expensesBadge.innerText = `Total: Bs. ${formatMoney(data.totalExpenses)}`;

    const expBody = document.getElementById('admin-expenses-table-body');
    if (expBody) {
      if (data.expenseRecords.length === 0) {
        expBody.innerHTML = `
          <tr>
            <td colspan="5" style="text-align: center; padding: 2rem; color: var(--text-secondary);">
              No hay gastos registrados en ${formatYearMonthLabel(selectedMonth)}.
            </td>
          </tr>
        `;
      } else {
        expBody.innerHTML = data.expenseRecords.map(ex => `
          <tr>
            <td style="white-space: nowrap; font-weight: 600;">${escapeHTML(ex.date)}</td>
            <td>
              <strong style="color: var(--text-primary);">${escapeHTML(ex.concept)}</strong>
              ${ex.notes ? `<div style="font-size: 0.75rem; color: var(--text-muted);">${escapeHTML(ex.notes)}</div>` : ''}
            </td>
            <td>
              <span class="badge" style="background: #f1f5f9; color: #334155; padding: 0.2rem 0.6rem; border-radius: 6px; font-size: 0.76rem; font-weight: 700;">
                ${escapeHTML(ex.category)}
              </span>
            </td>
            <td><strong style="color: var(--danger); font-weight: 800;">- Bs. ${formatMoney(ex.amount)}</strong></td>
            <td style="text-align: right;">
              <button onclick="deleteExpenseRecord('${ex.id}')" title="Eliminar gasto" style="background:none; border:none; color: var(--danger); cursor:pointer; padding: 4px;">
                ${ICONS.trash}
              </button>
            </td>
          </tr>
        `).join('');
      }
    }

    // Tabla de ingresos del mes
    const incomesBadge = document.getElementById('finance-incomes-badge');
    if (incomesBadge) incomesBadge.innerText = `Total: Bs. ${formatMoney(data.totalIncome)}`;

    const incBody = document.getElementById('admin-monthly-incomes-body');
    if (incBody) {
      if (data.incomeRecords.length === 0) {
        incBody.innerHTML = `
          <tr>
            <td colspan="6" style="text-align: center; padding: 2rem; color: var(--text-secondary);">
              No hay ingresos por reservas registrados en ${formatYearMonthLabel(selectedMonth)}.
            </td>
          </tr>
        `;
      } else {
        incBody.innerHTML = data.incomeRecords.map(r => {
          const statusClass = 'status-' + (r.status || 'Pendiente').toLowerCase().replace(/\s+/g, '-');
          return `
            <tr>
              <td><strong style="color: var(--primary);">${escapeHTML(r.id)}</strong></td>
              <td>${escapeHTML(r.date || '')}</td>
              <td>${escapeHTML(r.clientName)}</td>
              <td style="max-width: 260px; font-size: 0.82rem; color: var(--text-secondary);">${escapeHTML(r.serviceNames || '')}</td>
              <td><span class="status-badge ${statusClass}">${escapeHTML(r.status)}</span></td>
              <td style="text-align: right;"><strong style="color: var(--success); font-weight: 800;">+ Bs. ${formatMoney(r.totalPrice)}</strong></td>
            </tr>
          `;
        }).join('');
      }
    }
  } catch (err) {
    console.error('Error renderizando finanzas:', err);
  }
};

window.handleExpenseSubmit = async function(event) {
  event.preventDefault();

  const date = document.getElementById('expense-date').value;
  const concept = document.getElementById('expense-concept').value.trim();
  const category = document.getElementById('expense-category').value;
  const amount = parseFloat(document.getElementById('expense-amount').value);
  const notes = document.getElementById('expense-notes').value.trim();

  if (!date || !concept || isNaN(amount) || amount <= 0) {
    showToast('Completa fecha, concepto y un monto mayor a 0.', 'error');
    return;
  }

  try {
    await window.HomeVetDB.addExpense({ date, concept, category, amount, notes });

    // Si el gasto pertenece a otro mes, cambiar automáticamente el selector al mes del gasto
    const monthInput = document.getElementById('finance-month-input');
    const expenseMonth = date.slice(0, 7);
    if (monthInput && monthInput.value !== expenseMonth) {
      monthInput.value = expenseMonth;
    }

    document.getElementById('expense-concept').value = '';
    document.getElementById('expense-amount').value = '';
    document.getElementById('expense-notes').value = '';

    await renderFinances();
    showToast('Gasto registrado y ganancia del mes recalculada.', 'success');
  } catch (err) {
    showToast('Error al registrar el gasto.', 'error');
  }
};

window.deleteExpenseRecord = async function(expenseId) {
  if (!confirm('¿Eliminar este gasto del registro mensual?')) return;

  try {
    await window.HomeVetDB.deleteExpense(expenseId);
    await renderFinances();
    showToast('Gasto eliminado correctamente.', 'info');
  } catch (err) {
    showToast('Error al eliminar el gasto.', 'error');
  }
};

// ==========================================
// MÉTRICAS DE RESERVAS CLIENTES
// ==========================================

async function updateAdminStats() {
  if (!window.HomeVetDB) return;

  try {
    const stats = await window.HomeVetDB.getStats();

    const statRes = document.getElementById('stat-total-reservations');
    const statPending = document.getElementById('stat-pending-reservations');
    const statRev = document.getElementById('stat-total-revenue');
    const statServ = document.getElementById('stat-active-services');
    const tabBadge = document.getElementById('tab-pending-badge');

    if (statRes) statRes.innerText = stats.totalReservations;
    if (statPending) statPending.innerText = stats.pendingReservations;
    if (statRev) statRev.innerText = `Bs. ${formatMoney(stats.totalRevenue)}`;
    if (statServ) statServ.innerText = stats.activeServices;

    if (tabBadge) {
      if (stats.pendingReservations > 0) {
        tabBadge.innerText = stats.pendingReservations;
        tabBadge.style.display = 'inline-flex';
      } else {
        tabBadge.style.display = 'none';
      }
    }
  } catch (err) {
    console.error('Error actualizando stats:', err);
  }
}

// ==========================================
// INSTALACIÓN PWA INDEPENDIENTE PARA ADMIN
// ==========================================

function setupAdminPwaInstaller() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredAdminPrompt = e;
    const banner = document.getElementById('admin-pwa-install-banner');
    if (banner && !sessionStorage.getItem('homevet_admin_pwa_dismissed')) {
      banner.style.display = 'flex';
    }
  });
}

window.triggerAdminPwaInstall = async function() {
  if (deferredAdminPrompt) {
    deferredAdminPrompt.prompt();
    await deferredAdminPrompt.userChoice;
    deferredAdminPrompt = null;
    dismissAdminPwaBanner();
  } else {
    document.getElementById('admin-pwa-help-modal')?.classList.add('active');
  }
};

window.dismissAdminPwaBanner = function() {
  const banner = document.getElementById('admin-pwa-install-banner');
  if (banner) banner.style.display = 'none';
  sessionStorage.setItem('homevet_admin_pwa_dismissed', 'true');
};

// ==========================================
// LISTENERS Y UTILIDADES
// ==========================================

function setupEventListeners() {
  const searchReservations = document.getElementById('admin-search-reservations');
  if (searchReservations) {
    searchReservations.addEventListener('input', () => renderAdminReservations());
  }

  const searchServices = document.getElementById('admin-search-services');
  if (searchServices) {
    searchServices.addEventListener('input', () => renderAdminServices());
  }
}

window.closeModal = function(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.remove('active');
};

function formatPetLabel(petType) {
  if (petType === 'Perro') return 'Caninos';
  if (petType === 'Gato') return 'Felinos';
  if (petType === 'Ambos') return 'Ambos (Perro y Gato)';
  return petType || 'Mascota';
}

function formatMoney(num) {
  const n = parseFloat(num) || 0;
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
}

function formatLocalISODate(date) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function getTodayISO() {
  return formatLocalISODate(new Date());
}

function downloadCSV(csvContent, filename) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function showToast(message, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;

  const iconSvg = type === 'success' ? ICONS.check : (type === 'error' ? ICONS.bandage : ICONS.file);
  toast.innerHTML = `<span style="display:flex; align-items:center;">${iconSvg}</span> <span>${escapeHTML(message)}</span>`;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

function escapeHTML(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
