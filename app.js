// ====================================================================
// HomeVet - Módulo de Cliente y Reservas (app.js)
// Conexión con HomeVetDB, catálogo interactivo, reservas Lunes a Domingo
// sin horario establecido y redirección directa a WhatsApp.
// ====================================================================

const WHATSAPP_NUMBER = '63184686';
const WHATSAPP_COUNTRY_CODE = '591'; // Bolivia (+591)

// REPOSITORIO DE ICONOS SVG VECTORIALES
const ICONS = {
  stethoscope: `<svg class="svg-icon" viewBox="0 0 24 24"><path d="M4.5 3v5a4.5 4.5 0 0 0 9 0V3"/><path d="M13.5 14a4.5 4.5 0 0 0-9 0"/><path d="M9 18v3"/><circle cx="9" cy="21" r="1"/><path d="M18 10h2a2 2 0 0 1 2 2v2a4 4 0 0 1-4 4h-1.5"/></svg>`,
  syringe: `<svg class="svg-icon" viewBox="0 0 24 24"><path d="m18 2 4 4"/><path d="m17 7 3-3"/><path d="M19 9 8.7 19.3c-1 1-2.5 1-3.4 0l-.6-.6c-1-1-1-2.5 0-3.4L15 5"/><path d="m9 11 4 4"/><path d="m5 19-3 3"/><path d="m14 4 6 6"/></svg>`,
  paw: `<svg class="svg-icon" viewBox="0 0 24 24"><path d="M12 11c-2.5 0-4.5 1.8-4.5 4 0 2.5 2 4.5 4.5 4.5s4.5-2 4.5-4.5c0-2.2-2-4-4.5-4z"/><circle cx="5.5" cy="9.5" r="2"/><circle cx="9" cy="5.5" r="2"/><circle cx="15" cy="5.5" r="2"/><circle cx="18.5" cy="9.5" r="2"/></svg>`,
  bandage: `<svg class="svg-icon" viewBox="0 0 24 24"><rect width="18" height="18" x="3" y="3" rx="4"/><path d="m9 9 6 6"/><path d="m15 9-6 6"/></svg>`,
  microscope: `<svg class="svg-icon" viewBox="0 0 24 24"><path d="M6 18h8"/><path d="M3 22h18"/><path d="m14 22-.5-4.5a7 7 0 0 0-4.9-6.1L6 10"/><path d="M9 14h2"/><path d="M12 6 8.5 2.5a2.12 2.12 0 0 0-3 3L9 9"/><path d="m12 6 3 3"/></svg>`,
  file: `<svg class="svg-icon" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
  sparkles: `<svg class="svg-icon" viewBox="0 0 24 24"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/></svg>`,
  heart: `<svg class="svg-icon" viewBox="0 0 24 24"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`,
  mapPin: `<svg class="svg-icon" viewBox="0 0 24 24"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`,
  check: `<svg class="svg-icon" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>`
};

let currentPetFilter = 'todos';
let selectedBookingPetType = 'Perro';
let selectedBookingTime = 'A coordinar';
let selectedServiceIds = [];

// INICIALIZACIÓN AL CARGAR EL DOM
document.addEventListener('DOMContentLoaded', async () => {
  await renderServicesCatalog();
  await populateBookingServicesList();
  setupDateValidation();
  setupEventListeners();

  // Escuchar cambios en tiempo real desde el panel del administrador
  if (window.HomeVetDB) {
    window.HomeVetDB.onChange(async () => {
      await renderServicesCatalog();
      await populateBookingServicesList();
    });
  }
});

// ==========================================
// RENDERIZADO DEL CATÁLOGO DE SERVICIOS
// (Sin tiempo de llegada)
// ==========================================

async function renderServicesCatalog() {
  const container = document.getElementById('services-grid');
  if (!container || !window.HomeVetDB) return;

  try {
    const services = await window.HomeVetDB.getServices(true); // Solo servicios activos
    const filtered = services.filter(s => {
      if (currentPetFilter === 'todos') return true;
      if (currentPetFilter === 'perro') return s.petType === 'Perro' || s.petType === 'Ambos';
      if (currentPetFilter === 'gato') return s.petType === 'Gato' || s.petType === 'Ambos';
      if (currentPetFilter === 'ambos') return s.petType === 'Ambos';
      return true;
    });

    if (filtered.length === 0) {
      container.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 3rem; color: var(--text-secondary);">
          <p>No se encontraron servicios disponibles para el filtro seleccionado.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = filtered.map(service => {
      const badgeClass = service.petType === 'Perro' ? 'pet-perro' : (service.petType === 'Gato' ? 'pet-gato' : 'pet-ambos');
      const badgeText = service.petType === 'Ambos' ? 'Caninos y Felinos' : (service.petType === 'Perro' ? 'Solo Caninos' : 'Solo Felinos');
      const iconSvg = ICONS[service.iconType] || ICONS.stethoscope;

      return `
        <div class="service-card" data-service-id="${service.id}">
          <div class="service-badge ${badgeClass}">${badgeText}</div>
          <div class="service-icon-wrapper">${iconSvg}</div>
          <h3 class="service-title">${escapeHTML(service.title)}</h3>
          <p class="service-desc">${escapeHTML(service.description)}</p>
          
          <div class="service-meta">
            <div class="service-meta-item">
              ${ICONS.mapPin}
              <span>Atención a Domicilio</span>
            </div>
            <div class="service-meta-item service-meta-cat">
              <span>${escapeHTML(service.category || 'Servicio Clínico')}</span>
            </div>
          </div>

          <div class="service-pricing">
            <div class="price-tag">Bs. ${service.price} <span>/ servicio</span></div>
            <button class="btn btn-outline" style="padding: 0.45rem 1rem; font-size: 0.82rem;" onclick="quickBookService(${service.id})">
              Reservar Cita
            </button>
          </div>
        </div>
      `;
    }).join('');
  } catch (err) {
    console.error('Error cargando catálogo de servicios:', err);
  }
}

// FILTRADO POR TIPO DE MASCOTA
window.filterServicesByPet = function(type, buttonElement) {
  currentPetFilter = type;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  if (buttonElement) buttonElement.classList.add('active');
  renderServicesCatalog();
};

// BOTÓN DIRECTO "RESERVAR CITA" DESDE UNA TARJETA
window.quickBookService = function(serviceId) {
  const numericId = parseInt(serviceId);
  if (!selectedServiceIds.includes(numericId)) {
    selectedServiceIds.push(numericId);
  }
  syncServiceCheckboxesUI();
  updateBookingSummary();

  const bookingSection = document.getElementById('reservar');
  if (bookingSection) {
    bookingSection.scrollIntoView({ behavior: 'smooth' });
  }
};

// ==========================================
// FORMULARIO DE RESERVAS
// ==========================================

async function populateBookingServicesList() {
  const container = document.getElementById('booking-services-list');
  if (!container || !window.HomeVetDB) return;

  try {
    const services = await window.HomeVetDB.getServices(true);

    // Preservar seleccionados válidos; si no hay ninguno aún, seleccionar el primero por defecto
    const activeIds = services.map(s => s.id);
    selectedServiceIds = selectedServiceIds.filter(id => activeIds.includes(id));
    if (selectedServiceIds.length === 0 && services.length > 0) {
      selectedServiceIds = [services[0].id];
    }

    if (services.length === 0) {
      container.innerHTML = `<div style="padding: 1rem; color: var(--text-muted); font-size: 0.9rem;">No hay servicios activos en este momento.</div>`;
      updateBookingSummary();
      return;
    }

    container.innerHTML = services.map(s => {
      const checked = selectedServiceIds.includes(s.id);
      const petTag = s.petType === 'Ambos' ? 'Caninos y Felinos' : (s.petType === 'Perro' ? 'Caninos' : 'Felinos');
      return `
        <label class="booking-service-item ${checked ? 'selected' : ''}" data-service-id="${s.id}">
          <input type="checkbox" class="booking-service-checkbox" value="${s.id}" data-price="${s.price}" data-title="${escapeHTML(s.title)}" ${checked ? 'checked' : ''} onchange="toggleBookingService(${s.id}, this.checked)">
          <span class="booking-service-check" aria-hidden="true">${ICONS.check}</span>
          <span class="booking-service-info">
            <strong>${escapeHTML(s.title)}</strong>
            <small>${escapeHTML(s.category || 'Clínica')} • ${petTag}</small>
          </span>
          <span class="booking-service-price">Bs. ${s.price}</span>
        </label>
      `;
    }).join('');

    updateBookingSummary();
  } catch (err) {
    console.error('Error poblando selector de servicios:', err);
  }
}

window.toggleBookingService = function(serviceId, isChecked) {
  const id = parseInt(serviceId);
  if (isChecked) {
    if (!selectedServiceIds.includes(id)) selectedServiceIds.push(id);
  } else {
    selectedServiceIds = selectedServiceIds.filter(item => item !== id);
  }
  syncServiceCheckboxesUI();
  updateBookingSummary();
};

function syncServiceCheckboxesUI() {
  document.querySelectorAll('.booking-service-item').forEach(item => {
    const id = parseInt(item.getAttribute('data-service-id'));
    const checkbox = item.querySelector('.booking-service-checkbox');
    const isSelected = selectedServiceIds.includes(id);
    if (checkbox) checkbox.checked = isSelected;
    item.classList.toggle('selected', isSelected);
  });
}

window.selectPetType = function(type) {
  selectedBookingPetType = type;
  document.querySelectorAll('.pet-radio-card').forEach(card => {
    card.classList.toggle('active', card.getAttribute('data-pet') === type);
  });
  updateBookingSummary();
};

window.selectTimePreference = function(pref, element) {
  selectedBookingTime = pref;
  document.querySelectorAll('.time-pref-chip').forEach(chip => chip.classList.remove('active'));
  if (element) element.classList.add('active');

  const exactInput = document.getElementById('booking-time-exact');
  if (exactInput) exactInput.value = '';
  updateBookingSummary();
};

function setupDateValidation() {
  const dateInput = document.getElementById('booking-date');
  if (!dateInput) return;

  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  const todayISO = `${yyyy}-${mm}-${dd}`;

  // Se permiten todos los días (Lunes a Domingo) desde hoy en adelante
  dateInput.min = todayISO;
  dateInput.value = todayISO;

  dateInput.addEventListener('change', () => {
    updateBookingSummary();
  });
}

window.getCurrentLocation = function() {
  const locationInput = document.getElementById('booking-location');
  if (!navigator.geolocation) {
    showToast('Tu navegador no cuenta con soporte para geolocalización.', 'error');
    return;
  }

  showToast('Obteniendo tu ubicación actual...', 'info');
  navigator.geolocation.getCurrentPosition(
    (position) => {
      const lat = position.coords.latitude.toFixed(5);
      const lng = position.coords.longitude.toFixed(5);
      const mapsUrl = `https://maps.google.com/?q=${lat},${lng}`;
      locationInput.value = `Ubicación GPS: Lat ${lat}, Lng ${lng} (${mapsUrl})`;
      showToast('Ubicación GPS obtenida correctamente.', 'success');
      updateBookingSummary();
    },
    () => {
      showToast('No fue posible obtener la ubicación GPS automática. Por favor escribe tu dirección manualmente.', 'error');
    },
    { timeout: 8000 }
  );
};

function formatPetLabel(petType) {
  if (petType === 'Perro') return 'Caninos (Perro)';
  if (petType === 'Gato') return 'Felinos (Gato)';
  return 'Ambos (Perro y Gato)';
}

function updateBookingSummary() {
  const checkboxes = document.querySelectorAll('.booking-service-checkbox:checked');
  const summaryServices = document.getElementById('summary-services-list');
  const summaryTotal = document.getElementById('summary-total-price');
  const summaryPet = document.getElementById('summary-pet-type');
  const summaryDateTime = document.getElementById('summary-date-time');

  let total = 0;
  let selectedItems = [];

  checkboxes.forEach(cb => {
    const price = parseFloat(cb.getAttribute('data-price')) || 0;
    const title = cb.getAttribute('data-title') || '';
    total += price;
    selectedItems.push({ title, price });
  });

  if (summaryServices) {
    if (selectedItems.length > 0) {
      summaryServices.innerHTML = selectedItems.map(item => `
        <div style="display:flex; justify-content:space-between; gap:0.5rem; padding:0.2rem 0;">
          <span>• ${escapeHTML(item.title)}</span>
          <strong style="white-space:nowrap;">Bs. ${item.price}</strong>
        </div>
      `).join('');
    } else {
      summaryServices.innerHTML = '<span style="color:var(--text-muted)">Ningún servicio seleccionado</span>';
    }
  }

  if (summaryTotal) {
    summaryTotal.innerText = `Bs. ${total}`;
  }

  if (summaryPet) {
    summaryPet.innerText = formatPetLabel(selectedBookingPetType);
  }

  if (summaryDateTime) {
    const dateVal = document.getElementById('booking-date')?.value || 'Fecha por definir';
    summaryDateTime.innerText = `${dateVal} • ${selectedBookingTime || 'A coordinar'}`;
  }
}

// ==========================================
// SUBMIT DE RESERVA, REGISTRO PARA EL ADMIN Y WHATSAPP
// ==========================================

window.handleBookingSubmit = async function(event) {
  event.preventDefault();

  const name = document.getElementById('booking-name').value.trim();
  const phone = document.getElementById('booking-phone').value.trim();
  const location = document.getElementById('booking-location').value.trim();
  const petName = document.getElementById('booking-pet-name').value.trim();
  const date = document.getElementById('booking-date').value;
  const notes = document.getElementById('booking-notes').value.trim();

  if (!name || !phone || !location || !date) {
    showToast('Por favor completa todos los campos requeridos con asterisco (*).', 'error');
    return;
  }

  const checkedServices = Array.from(document.querySelectorAll('.booking-service-checkbox:checked'));
  if (checkedServices.length === 0) {
    showToast('Selecciona al menos un servicio para tu reserva.', 'error');
    return;
  }

  let total = 0;
  let serviceIds = [];
  let serviceNamesArr = [];
  let serviceDetails = [];

  checkedServices.forEach(cb => {
    const price = parseFloat(cb.getAttribute('data-price')) || 0;
    const title = cb.getAttribute('data-title') || '';
    total += price;
    serviceIds.push(parseInt(cb.value));
    serviceNamesArr.push(title);
    serviceDetails.push(`• ${title} — Bs. ${price}`);
  });

  const reservationId = 'HV-' + Math.floor(1000 + Math.random() * 9000);

  const reservationRecord = {
    id: reservationId,
    clientName: name,
    clientPhone: phone,
    location: location,
    petType: selectedBookingPetType,
    petName: petName || 'No indicado',
    date: date,
    time: selectedBookingTime || 'A coordinar',
    serviceIds: serviceIds,
    serviceNames: serviceNamesArr.join(', '),
    totalPrice: total,
    notes: notes || 'Sin notas adicionales',
    status: 'Pendiente'
  };

  try {
    if (window.HomeVetDB) {
      await window.HomeVetDB.addReservation(reservationRecord);
    }
  } catch (err) {
    console.error('Error guardando reserva:', err);
    showToast('Ocurrió un problema al guardar tu reserva. Intenta nuevamente.', 'error');
    return;
  }

  const whatsappMessage =
`*NUEVA RESERVA DE SERVICIO A DOMICILIO - HOMEVET*
──────────────────────────────────────
Codigo: ${reservationId}
Cliente: ${name}
Telefono: ${phone}
Direccion de Visita: ${location}
Mascota: ${formatPetLabel(selectedBookingPetType)} (${petName || 'Sin nombre especificado'})
Fecha: ${date}
Horario: ${selectedBookingTime || 'A coordinar'} (Lunes a Domingo - Sin horario fijo)

Servicios Solicitados:
${serviceDetails.join('\n')}

Total Estimado: Bs. ${total}
Sintomas / Observaciones: ${notes || 'Ninguna'}
──────────────────────────────────────
Hola HomeVet, solicito confirmar mi reserva a domicilio.`;

  const encodedMessage = encodeURIComponent(whatsappMessage);
  const whatsappUrl = `https://wa.me/${WHATSAPP_COUNTRY_CODE}${WHATSAPP_NUMBER}?text=${encodedMessage}`;

  showConfirmationModal(reservationRecord, whatsappUrl);
};

function showConfirmationModal(reservation, whatsappUrl) {
  const modal = document.getElementById('confirmation-modal');
  const detailsContainer = document.getElementById('modal-booking-details');
  const btnWhatsApp = document.getElementById('modal-whatsapp-btn');

  if (detailsContainer) {
    detailsContainer.innerHTML = `
      <div style="text-align: center; margin-bottom: 1.5rem;">
        <div style="width: 52px; height: 52px; border-radius: 50%; background: var(--accent-light); color: var(--primary); display: flex; align-items: center; justify-content: center; margin: 0 auto 0.85rem; border: 1px solid var(--accent-subtle);">
          ${ICONS.check}
        </div>
        <h3 style="color: var(--primary); font-size: 1.35rem; font-weight: 800;">Reserva Registrada Exitosamente</h3>
        <p style="color: var(--text-secondary); font-size: 0.88rem; margin-top: 4px;">Código de confirmación: <strong>#${reservation.id}</strong></p>
      </div>

      <div style="background: var(--bg-subtle); padding: 1.25rem; border-radius: var(--radius-md); font-size: 0.88rem; line-height: 1.7; border: 1px solid var(--border-color); margin-bottom: 1.25rem;">
        <div><strong>Cliente:</strong> ${escapeHTML(reservation.clientName)} (${escapeHTML(reservation.clientPhone)})</div>
        <div><strong>Dirección:</strong> ${escapeHTML(reservation.location)}</div>
        <div><strong>Mascota:</strong> ${formatPetLabel(reservation.petType)} — ${escapeHTML(reservation.petName)}</div>
        <div><strong>Fecha y Preferencia:</strong> ${reservation.date} (${escapeHTML(reservation.time)})</div>
        <div><strong>Servicios:</strong> ${escapeHTML(reservation.serviceNames)}</div>
        <div style="margin-top: 0.5rem; font-size: 1.15rem; color: var(--primary); font-weight: 800;">
          <strong>Total Estimado:</strong> Bs. ${reservation.totalPrice}
        </div>
      </div>
      <p style="text-align: center; font-size: 0.82rem; color: var(--text-muted); margin-bottom: 0;">
        Tu solicitud ya quedó registrada y se abrirá WhatsApp para coordinar los detalles finales de tu visita.
      </p>
    `;
  }

  if (btnWhatsApp) {
    btnWhatsApp.onclick = () => {
      window.open(whatsappUrl, '_blank');
    };
  }

  if (modal) modal.classList.add('active');

  window.open(whatsappUrl, '_blank');
}

window.closeModal = function(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.remove('active');
};

function setupEventListeners() {
  const exactTimeInput = document.getElementById('booking-time-exact');
  if (exactTimeInput) {
    exactTimeInput.addEventListener('input', () => {
      if (exactTimeInput.value) {
        selectedBookingTime = `${exactTimeInput.value} hrs`;
        document.querySelectorAll('.time-pref-chip').forEach(chip => chip.classList.remove('active'));
      } else {
        selectedBookingTime = 'A coordinar';
        const firstChip = document.querySelector('.time-pref-chip');
        if (firstChip) firstChip.classList.add('active');
      }
      updateBookingSummary();
    });
  }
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
