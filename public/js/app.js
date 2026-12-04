document.addEventListener('DOMContentLoaded', () => {
    // 1. Verificación de sesión autenticada
    const token = localStorage.getItem('lexvault_token');
    const usuarioRaw = localStorage.getItem('lexvault_usuario');

    if (!token || !usuarioRaw) {
        window.location.href = 'index.html';
        return;
    }

    let usuario;
    try {
        usuario = JSON.parse(usuarioRaw);
    } catch {
        localStorage.clear();
        window.location.href = 'index.html';
        return;
    }

    // 2. Poblar identidad y rol en la barra lateral y encabezado
    document.getElementById('displayUserName').textContent = usuario.nombre;
    document.getElementById('displayUserRole').textContent = `Rol: ${usuario.rol}`;
    document.getElementById('roleBadge').textContent = `${usuario.rol} (${usuario.email})`;

    const navExpedientes = document.getElementById('navExpedientes');
    const navAuditoria = document.getElementById('navAuditoria');
    const vistaExpedientes = document.getElementById('vistaExpedientes');
    const vistaAuditoria = document.getElementById('vistaAuditoria');
    const headerTitle = document.getElementById('headerTitle');

    // Control visual basado en permisos polimórficos del usuario
    if (usuario.permisos && usuario.permisos.puedeVerAuditoria === false) {
        navAuditoria.classList.add('hidden');
    }

    // 3. Sistema de Alertas Reactivas (Historia de Usuario HU-02)
    const alertBanner = document.getElementById('alertBanner');
    const alertBannerText = document.getElementById('alertBannerText');
    let alertTimeout = null;

    function mostrarAlerta(mensaje, tipo = 'exito') {
        if (alertTimeout) clearTimeout(alertTimeout);

        alertBanner.classList.remove(
            'hidden',
            'bg-green-50',
            'border-green-300',
            'text-green-800',
            'bg-red-50',
            'border-red-300',
            'text-red-800',
            'alert-animate'
        );

        if (tipo === 'error') {
            alertBanner.classList.add('bg-red-50', 'border-red-300', 'text-red-800', 'alert-animate');
        } else {
            alertBanner.classList.add('bg-green-50', 'border-green-300', 'text-green-800', 'alert-animate');
        }

        alertBannerText.textContent = mensaje;

        alertTimeout = setTimeout(() => {
            alertBanner.classList.add('hidden');
        }, 4500);
    }

    document.getElementById('closeAlertBtn').addEventListener('click', () => {
        alertBanner.classList.add('hidden');
    });

    // Helper para peticiones autenticadas con JWT
    async function apiFetch(url, options = {}) {
        const headers = options.headers ? { ...options.headers } : {};
        headers['Authorization'] = `Bearer ${token}`;

        const response = await fetch(url, { ...options, headers });

        if (response.status === 401) {
            localStorage.clear();
            window.location.href = 'index.html';
            throw new Error('Sesión expirada. Inicie sesión nuevamente.');
        }

        return response;
    }

    // 4. Navegación entre Expedientes y Auditoría
    navExpedientes.addEventListener('click', () => {
        vistaExpedientes.classList.remove('hidden');
        vistaAuditoria.classList.add('hidden');
        headerTitle.textContent = 'Gestión de Contratos y Expedientes';

        navExpedientes.classList.add('bg-slate-800', 'text-white');
        navExpedientes.classList.remove('text-slate-400');
        navAuditoria.classList.remove('bg-slate-800', 'text-white');
        navAuditoria.classList.add('text-slate-400');

        cargarExpedientes();
    });

    navAuditoria.addEventListener('click', () => {
        vistaExpedientes.classList.add('hidden');
        vistaAuditoria.classList.remove('hidden');
        headerTitle.textContent = 'Pista de Auditoría Forense del Sistema';

        navAuditoria.classList.add('bg-slate-800', 'text-white');
        navAuditoria.classList.remove('text-slate-400');
        navExpedientes.classList.remove('bg-slate-800', 'text-white');
        navExpedientes.classList.add('text-slate-400');

        cargarAuditoria();
    });

    document.getElementById('refreshAuditoriaBtn').addEventListener('click', () => {
        cargarAuditoria();
    });

    // 5. Carga y Renderizado de Expedientes (GET /api/expedientes)
    const tbody = document.getElementById('documentTableBody');
    const expedienteTargetSelect = document.getElementById('expedienteTargetSelect');
    const nuevoTituloContainer = document.getElementById('nuevoTituloContainer');

    expedienteTargetSelect.addEventListener('change', () => {
        if (expedienteTargetSelect.value === '') {
            nuevoTituloContainer.classList.remove('hidden');
        } else {
            nuevoTituloContainer.classList.add('hidden');
        }
    });

    function obtenerColorEstado(estado) {
        switch (estado) {
            case 'Aprobado':
                return 'bg-green-100 text-green-800';
            case 'Actualizado':
                return 'bg-blue-100 text-blue-800';
            case 'Revisión Pendiente':
                return 'bg-yellow-100 text-yellow-800';
            default:
                return 'bg-slate-100 text-slate-700';
        }
    }

    async function cargarExpedientes() {
        try {
            const response = await apiFetch('/api/expedientes');
            const expedientes = await response.json();

            if (!response.ok) {
                throw new Error(expedientes.error || 'No se pudieron cargar los expedientes.');
            }

            renderizarTablaExpedientes(expedientes);
            actualizarSelectorDestino(expedientes);
        } catch (err) {
            mostrarAlerta(err.message, 'error');
        }
    }

    function actualizarSelectorDestino(expedientes) {
        const valorPrevio = expedienteTargetSelect.value;
        expedienteTargetSelect.innerHTML =
            '<option value="">+ Crear Nuevo Expediente (Inicia en v1.0)</option>';

        expedientes.forEach((exp) => {
            const option = document.createElement('option');
            option.value = String(exp.id);
            option.textContent = `Actualizar ${exp.codigoCaso} - ${exp.titulo} (Actual: ${exp.versionActual})`;
            expedienteTargetSelect.appendChild(option);
        });

        if (valorPrevio) {
            expedienteTargetSelect.value = valorPrevio;
        }
    }

    function renderizarTablaExpedientes(expedientes) {
        tbody.innerHTML = '';

        if (expedientes.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" class="px-6 py-8 text-center text-sm text-slate-500">
                        No hay expedientes registrados aún. Suba el primer documento arriba.
                    </td>
                </tr>
            `;
            return;
        }

        const estadosDisponibles = ['Borrador', 'Revisión Pendiente', 'Actualizado', 'Aprobado'];

        expedientes.forEach((exp) => {
            const fechaFormateada = exp.actualizadoEn
                ? new Date(exp.actualizadoEn).toLocaleDateString('es-CO')
                : '-';

            const tr = document.createElement('tr');
            tr.className = 'hover:bg-slate-50 transition-colors';

            const opcionesEstado = estadosDisponibles
                .map(
                    (est) =>
                        `<option value="${est}" ${exp.estado === est ? 'selected' : ''}>${est}</option>`
                )
                .join('');

            tr.innerHTML = `
                <td class="px-6 py-4 whitespace-nowrap">
                    <div class="flex items-center">
                        <svg class="w-5 h-5 text-slate-400 mr-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"></path>
                        </svg>
                        <div>
                            <div class="text-sm font-semibold text-slate-900">${exp.titulo}</div>
                            <div class="text-xs text-slate-500">${exp.codigoCaso} • Creado por ${exp.creadorNombre || 'Sistema'}</div>
                        </div>
                    </div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <span class="px-2.5 py-0.5 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                        ${exp.versionActual}
                    </span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                    ${fechaFormateada}
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <select data-exp-id="${exp.id}" data-prev-estado="${exp.estado}" class="estado-select text-xs font-semibold rounded-full px-2.5 py-1 border border-slate-200 cursor-pointer ${obtenerColorEstado(exp.estado)}">
                        ${opcionesEstado}
                    </select>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm">
                    <button type="button" data-historial-id="${exp.id}" data-historial-titulo="${exp.titulo}" data-historial-codigo="${exp.codigoCaso}" class="btn-historial px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md text-xs font-medium transition">
                        Historial / Descargar
                    </button>
                </td>
            `;

            tbody.appendChild(tr);
        });

        // Listeners para cambio de estado (PATCH /api/expedientes/:id/estado)
        document.querySelectorAll('.estado-select').forEach((select) => {
            select.addEventListener('change', async (e) => {
                const target = e.target;
                const expedienteId = target.getAttribute('data-exp-id');
                const estadoAnterior = target.getAttribute('data-prev-estado');
                const nuevoEstado = target.value;

                try {
                    const response = await apiFetch(`/api/expedientes/${expedienteId}/estado`, {
                        method: 'PATCH',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({ estado: nuevoEstado })
                    });

                    const data = await response.json();

                    if (!response.ok) {
                        target.value = estadoAnterior;
                        throw new Error(data.error || 'No se pudo cambiar el estado del expediente.');
                    }

                    mostrarAlerta(data.mensaje || `Estado actualizado a ${nuevoEstado}.`, 'exito');
                    cargarExpedientes();
                } catch (err) {
                    mostrarAlerta(err.message, 'error');
                }
            });
        });

        // Listeners para abrir historial de versiones
        document.querySelectorAll('.btn-historial').forEach((btn) => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-historial-id');
                const titulo = btn.getAttribute('data-historial-titulo');
                const codigo = btn.getAttribute('data-historial-codigo');
                abrirModalVersiones(id, titulo, codigo);
            });
        });
    }

    // 6. Subida de Archivos y Versionado Automático (POST /api/expedientes/upload)
    const uploadBtn = document.getElementById('uploadBtn');
    const fileInput = document.getElementById('fileInput');
    const tituloNuevoInput = document.getElementById('tituloNuevoInput');

    uploadBtn.addEventListener('click', async () => {
        if (!fileInput.files || fileInput.files.length === 0) {
            mostrarAlerta('Por favor, seleccione un documento (.pdf, .doc, .docx) antes de subir.', 'error');
            return;
        }

        const formData = new FormData();
        formData.append('archivo', fileInput.files[0]);

        const expedienteId = expedienteTargetSelect.value;
        if (expedienteId) {
            formData.append('expedienteId', expedienteId);
        } else if (tituloNuevoInput.value.trim() !== '') {
            formData.append('titulo', tituloNuevoInput.value.trim());
        }

        uploadBtn.disabled = true;
        uploadBtn.textContent = 'Subiendo...';

        try {
            const response = await apiFetch('/api/expedientes/upload', {
                method: 'POST',
                body: formData
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Error al subir el documento al repositorio.');
            }

            mostrarAlerta(data.mensaje || '¡Archivo subido exitosamente! Nueva versión registrada.', 'exito');
            fileInput.value = '';
            tituloNuevoInput.value = '';
            await cargarExpedientes();
        } catch (err) {
            mostrarAlerta(err.message, 'error');
        } finally {
            uploadBtn.disabled = false;
            uploadBtn.textContent = 'Subir al Repositorio';
        }
    });

    // 7. Modal de Historial de Versiones y Descarga Binaria
    const versionesModal = document.getElementById('versionesModal');
    const versionesTableBody = document.getElementById('versionesTableBody');
    const modalExpedienteTitulo = document.getElementById('modalExpedienteTitulo');
    const modalExpedienteCodigo = document.getElementById('modalExpedienteCodigo');

    document.getElementById('cerrarModalBtn').addEventListener('click', () => {
        versionesModal.classList.add('hidden');
    });

    async function abrirModalVersiones(expedienteId, titulo, codigo) {
        modalExpedienteTitulo.textContent = titulo;
        modalExpedienteCodigo.textContent = `Historial Inmutable • ${codigo}`;
        versionesTableBody.innerHTML = `
            <tr>
                <td colspan="5" class="py-6 text-center text-slate-500">Consultando versiones...</td>
            </tr>
        `;
        versionesModal.classList.remove('hidden');

        try {
            const response = await apiFetch(`/api/expedientes/${expedienteId}/versiones`);
            const versiones = await response.json();

            if (!response.ok) {
                throw new Error(versiones.error || 'No se pudo obtener el historial.');
            }

            versionesTableBody.innerHTML = '';

            if (versiones.length === 0) {
                versionesTableBody.innerHTML = `
                    <tr>
                        <td colspan="5" class="py-6 text-center text-slate-500">Sin versiones registradas.</td>
                    </tr>
                `;
                return;
            }

            versiones.forEach((v) => {
                const fecha = v.creadoEn ? new Date(v.creadoEn).toLocaleString('es-CO') : '-';
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td class="px-4 py-3 font-semibold text-blue-700">${v.numeroVersion}</td>
                    <td class="px-4 py-3 text-slate-800">${v.nombreArchivoOriginal}</td>
                    <td class="px-4 py-3 text-slate-600">${v.subidoPor || 'Usuario'}</td>
                    <td class="px-4 py-3 text-xs text-slate-500">${fecha}</td>
                    <td class="px-4 py-3 text-right">
                        <button type="button" data-version-id="${v.id}" data-filename="${v.nombreArchivoOriginal}" class="btn-descargar-version px-3 py-1 bg-slate-800 hover:bg-slate-900 text-white rounded text-xs font-medium transition">
                            Descargar
                        </button>
                    </td>
                `;
                versionesTableBody.appendChild(tr);
            });

            document.querySelectorAll('.btn-descargar-version').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const versionId = btn.getAttribute('data-version-id');
                    const filename = btn.getAttribute('data-filename');
                    descargarArchivoVersion(versionId, filename);
                });
            });
        } catch (err) {
            versionesModal.classList.add('hidden');
            mostrarAlerta(err.message, 'error');
        }
    }

    async function descargarArchivoVersion(versionId, nombreArchivo) {
        try {
            const response = await apiFetch(`/api/versiones/${versionId}/descargar`);

            if (!response.ok) {
                const errData = await response.json().catch(() => ({}));
                throw new Error(errData.error || 'No se pudo descargar el archivo.');
            }

            const blob = await response.blob();
            const urlDescarga = window.URL.createObjectURL(blob);
            const enlace = document.createElement('a');
            enlace.href = urlDescarga;
            enlace.download = nombreArchivo;
            document.body.appendChild(enlace);
            enlace.click();
            enlace.remove();
            window.URL.revokeObjectURL(urlDescarga);

            mostrarAlerta(`Descarga completada: ${nombreArchivo}`, 'exito');
        } catch (err) {
            mostrarAlerta(err.message, 'error');
        }
    }

    // 8. Consulta de Auditoría Forense (GET /api/auditoria)
    const auditoriaTableBody = document.getElementById('auditoriaTableBody');

    async function cargarAuditoria() {
        auditoriaTableBody.innerHTML = `
            <tr>
                <td colspan="5" class="px-6 py-8 text-center text-sm text-slate-500">Cargando pista de auditoría...</td>
            </tr>
        `;

        try {
            const response = await apiFetch('/api/auditoria');
            const logs = await response.json();

            if (!response.ok) {
                throw new Error(logs.error || 'Acceso denegado a la pista de auditoría.');
            }

            auditoriaTableBody.innerHTML = '';

            if (logs.length === 0) {
                auditoriaTableBody.innerHTML = `
                    <tr>
                        <td colspan="5" class="px-6 py-8 text-center text-sm text-slate-500">No hay eventos registrados.</td>
                    </tr>
                `;
                return;
            }

            logs.forEach((log) => {
                const fecha = log.fechaHora ? new Date(log.fechaHora).toLocaleString('es-CO') : '-';
                const tr = document.createElement('tr');
                tr.className = 'hover:bg-slate-50';
                tr.innerHTML = `
                    <td class="px-6 py-3 whitespace-nowrap text-xs text-slate-500">${fecha}</td>
                    <td class="px-6 py-3 whitespace-nowrap text-sm font-medium text-slate-900">${log.usuario}</td>
                    <td class="px-6 py-3 whitespace-nowrap text-xs">
                        <span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">${log.rol}</span>
                    </td>
                    <td class="px-6 py-3 whitespace-nowrap text-xs font-bold text-slate-800">${log.accion}</td>
                    <td class="px-6 py-3 text-xs text-slate-600">${log.detalle}</td>
                `;
                auditoriaTableBody.appendChild(tr);
            });
        } catch (err) {
            auditoriaTableBody.innerHTML = `
                <tr>
                    <td colspan="5" class="px-6 py-8 text-center text-sm text-red-600">${err.message}</td>
                </tr>
            `;
            mostrarAlerta(err.message, 'error');
        }
    }

    // 9. Cierre de Sesión
    document.getElementById('logoutBtn').addEventListener('click', () => {
        localStorage.removeItem('lexvault_token');
        localStorage.removeItem('lexvault_usuario');
        window.location.href = 'index.html';
    });

    // Inicialización del Dashboard
    cargarExpedientes();
});