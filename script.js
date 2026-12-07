// ==========================================
// 1. REFERENCIAS AL DOM Y ESTADO INICIAL
// ==========================================
const productosContainer = document.getElementById('productos-container');
const contadorCarrito = document.getElementById('contador-carrito');
const modalCarrito = document.getElementById('modal-carrito');
const carritoItemsContainer = document.getElementById('carrito-items');
const carritoTotalEl = document.getElementById('carrito-total');
const btnAbrirCarrito = document.getElementById('btn-abrir-carrito');
const btnCerrarCarrito = document.getElementById('btn-cerrar-carrito');
const btnVaciarCarrito = document.getElementById('btn-vaciar-carrito');
const btnFinalizarCompra = document.getElementById('btn-finalizar-compra');
const toastEl = document.getElementById('toast-notificacion');
const btnSubir = document.getElementById('btn-subir');

const formContacto = document.getElementById('form-contacto');
const formFeedback = document.getElementById('form-feedback');

const STORAGE_KEY = 'michicafe_carrito';
let productosDisponibles = [];
let carrito = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

// Especialidades originales de tu cafetería (usando tus imágenes locales)
const especialidadesCasa = [
    {
        id: 'michi-1',
        titulo: 'Latte Gatuno',
        descripcion: 'Espresso suave con arte latte en forma de huellita.',
        precio: 3800,
        imagen: 'assets/latte-gato.jpg'
    },
    {
        id: 'michi-2',
        titulo: 'Michi Cookies',
        descripcion: 'Galletitas de manteca caseras para acompañar tu café.',
        precio: 2900,
        imagen: 'assets/cookies-gato.jpg'
    },
    {
        id: 'michi-3',
        titulo: 'Matcha Relajante',
        descripcion: 'Té verde orgánico, ideal para acariciar gatos en paz.',
        precio: 4200,
        imagen: 'assets/matcha-gato.jpg'
    }
];

// ==========================================
// 2. CONSUMO DE API REST (FETCH) Y RENDERIZADO
// ==========================================
async function cargarProductos() {
    try {
        const respuesta = await fetch('https://api.sampleapis.com/coffee/hot');
        if (!respuesta.ok) throw new Error('Error al conectar con la API de café');

        const datosApi = await respuesta.json();

        const seleccionApi = [
            {
                tituloBuscar: 'Black Coffee',
                descripcion: 'Shot intenso de café de especialidad para recargar energías.'
            },
            {
                tituloBuscar: 'Cappuccino',
                descripcion: 'Espresso equilibrado con leche vaporizada y una capa generosa de espuma cremosa.'
            },
            {
                tituloBuscar: 'Caramel Latte',
                descripcion: 'Café con leche suave endulzado con salsa de caramelo artesanal y espuma tibiecita.'
            }
        ];

        const bebidasApi = seleccionApi
            .map((seleccion, index) => {
                const encontrado = datosApi.find(
                    item => item.title && item.title.toLowerCase() === seleccion.tituloBuscar.toLowerCase()
                );
                if (!encontrado) return null;

                return {
                    id: `api-${encontrado.id || index}`,
                    titulo: encontrado.title,
                    descripcion: seleccion.descripcion,
                    precio: 3300 + (index * 450),
                    imagen: encontrado.image
                };
            })
            .filter(Boolean);

        productosDisponibles = [...especialidadesCasa, ...bebidasApi];
    } catch (error) {
        console.warn('No se pudo cargar la API externa, usando menú local:', error);
        productosDisponibles = [...especialidadesCasa];
    }

    renderizarProductos(productosDisponibles);
}

function renderizarProductos(lista) {
    productosContainer.innerHTML = '';

    lista.forEach(producto => {
        const card = document.createElement('article');
        card.className = 'card';
        card.innerHTML = `
            <img src="${producto.imagen}" alt="${producto.titulo}" loading="lazy">
            <h3>${producto.titulo}</h3>
            <p>${producto.descripcion}</p>
            <div class="card-precio">$${producto.precio.toLocaleString('es-AR')}</div>
            <button type="button" class="btn btn-agregar" data-id="${producto.id}">
                Agregar al carrito
            </button>
        `;
        productosContainer.appendChild(card);
    });
}

productosContainer.addEventListener('click', (e) => {
    const boton = e.target.closest('.btn-agregar');
    if (!boton) return;

    const idProducto = boton.dataset.id;
    agregarAlCarrito(idProducto);
});

// ==========================================
// 3. LÓGICA DEL CARRITO + LOCALSTORAGE
// ==========================================
function guardarCarrito() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(carrito));
}

function agregarAlCarrito(idProducto) {
    const producto = productosDisponibles.find(p => p.id === idProducto);
    if (!producto) return;

    const itemExistente = carrito.find(item => item.id === idProducto);

    if (itemExistente) {
        itemExistente.cantidad += 1;
    } else {
        carrito.push({
            id: producto.id,
            titulo: producto.titulo,
            precio: producto.precio,
            cantidad: 1
        });
    }

    guardarCarrito();
    actualizarInterfazCarrito();
    mostrarToast(`🐾 Agregaste "${producto.titulo}" al pedido`);
}

function cambiarCantidad(idProducto, delta) {
    const item = carrito.find(i => i.id === idProducto);
    if (!item) return;

    item.cantidad += delta;

    if (item.cantidad <= 0) {
        eliminarDelCarrito(idProducto);
        return;
    }

    guardarCarrito();
    actualizarInterfazCarrito();
}

function eliminarDelCarrito(idProducto) {
    carrito = carrito.filter(item => item.id !== idProducto);
    guardarCarrito();
    actualizarInterfazCarrito();
}

function actualizarInterfazCarrito() {
    const totalUnidades = carrito.reduce((acc, item) => acc + item.cantidad, 0);
    contadorCarrito.textContent = totalUnidades;

    carritoItemsContainer.innerHTML = '';

    if (carrito.length === 0) {
        carritoItemsContainer.innerHTML = `
            <p>Tu carrito está vacío 😿<br>¡Elegí algo rico de la cafetería!</p>
        `;
        carritoTotalEl.textContent = '$0';
        return;
    }

    let totalCompra = 0;

    carrito.forEach(item => {
        const subtotal = item.precio * item.cantidad;
        totalCompra += subtotal;

        const fila = document.createElement('div');
        fila.className = 'carrito-item';
        fila.innerHTML = `
            <div class="carrito-item-info">
                <h4>${item.titulo}</h4>
                <span>$${item.precio.toLocaleString('es-AR')} c/u — Subtotal: $${subtotal.toLocaleString('es-AR')}</span>
            </div>
            <div class="carrito-controles">
                <button type="button" class="btn-cantidad" data-accion="restar" data-id="${item.id}" aria-label="Disminuir cantidad de ${item.titulo}">-</button>
                <strong>${item.cantidad}</strong>
                <button type="button" class="btn-cantidad" data-accion="sumar" data-id="${item.id}" aria-label="Aumentar cantidad de ${item.titulo}">+</button>
                <button type="button" class="btn-eliminar" data-accion="eliminar" data-id="${item.id}" aria-label="Eliminar ${item.titulo}">🗑️</button>
            </div>
        `;
        carritoItemsContainer.appendChild(fila);
    });

    carritoTotalEl.textContent = `$${totalCompra.toLocaleString('es-AR')}`;
}

carritoItemsContainer.addEventListener('click', (e) => {
    const boton = e.target.closest('button');
    if (!boton) return;

    const { accion, id } = boton.dataset;
    if (accion === 'sumar') cambiarCantidad(id, 1);
    if (accion === 'restar') cambiarCantidad(id, -1);
    if (accion === 'eliminar') eliminarDelCarrito(id);
});

function abrirModalCarrito() {
    modalCarrito.hidden = false;
    btnCerrarCarrito.focus();
}

function cerrarModalCarrito() {
    modalCarrito.hidden = true;
    btnAbrirCarrito.focus();
}

btnAbrirCarrito.addEventListener('click', abrirModalCarrito);
btnCerrarCarrito.addEventListener('click', cerrarModalCarrito);

modalCarrito.addEventListener('click', (e) => {
    if (e.target === modalCarrito) cerrarModalCarrito();
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modalCarrito.hidden) {
        cerrarModalCarrito();
    }
});

btnVaciarCarrito.addEventListener('click', () => {
    if (carrito.length === 0) return;
    carrito = [];
    guardarCarrito();
    actualizarInterfazCarrito();
    mostrarToast('Carrito vaciado');
});

btnFinalizarCompra.addEventListener('click', () => {
    if (carrito.length === 0) {
        mostrarToast('Agregá al menos un producto antes de finalizar');
        return;
    }

    carrito = [];
    guardarCarrito();
    actualizarInterfazCarrito();
    cerrarModalCarrito();
    mostrarToast('🎉 ¡Pedido confirmado! Te esperamos en MichiCafé');
});

// ==========================================
// 4. VALIDACIÓN DE FORMULARIO Y ENVÍO FORMSPREE
// ==========================================
formContacto.addEventListener('submit', async (e) => {
    e.preventDefault();
    formFeedback.className = 'form-feedback';
    formFeedback.textContent = '';

    const nombre = document.getElementById('nombre').value.trim();
    const email = document.getElementById('email').value.trim();
    const mensaje = document.getElementById('mensaje').value.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (nombre.length < 3) {
        mostrarFeedbackFormulario('Por favor, ingresá tu nombre completo (mínimo 3 caracteres).', 'error');
        return;
    }

    if (!emailRegex.test(email)) {
        mostrarFeedbackFormulario('Ingresá un correo electrónico válido (ej: nombre@dominio.com).', 'error');
        return;
    }

    if (mensaje.length < 10) {
        mostrarFeedbackFormulario('Escribí un mensaje de al menos 10 caracteres.', 'error');
        return;
    }

    try {
        const formData = new FormData(formContacto);
        const res = await fetch(formContacto.action, {
            method: 'POST',
            body: formData,
            headers: { 'Accept': 'application/json' }
        });

        if (res.ok) {
            mostrarFeedbackFormulario('✅ ¡Gracias por escribirnos! Te responderemos muy pronto.', 'exito');
            formContacto.reset();
        } else {
            mostrarFeedbackFormulario('Hubo un problema al enviar el formulario. Intentá nuevamente.', 'error');
        }
    } catch {
        mostrarFeedbackFormulario('Error de conexión al enviar el mensaje.', 'error');
    }
});

function mostrarFeedbackFormulario(texto, tipo) {
    formFeedback.textContent = texto;
    formFeedback.className = `form-feedback ${tipo}`;
}

// ==========================================
// 5. UTILIDADES (TOAST Y BOTÓN SUBIR)
// ==========================================
let toastTimeout;
function mostrarToast(mensaje) {
    toastEl.textContent = mensaje;
    toastEl.classList.add('visible');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
        toastEl.classList.remove('visible');
    }, 2600);
}

window.addEventListener('scroll', () => {
    if (window.scrollY > 300) {
        btnSubir.classList.add('mostrar');
    } else {
        btnSubir.classList.remove('mostrar');
    }
});

document.addEventListener('DOMContentLoaded', () => {
    cargarProductos();
    actualizarInterfazCarrito();
});