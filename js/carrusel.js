'use strict';

// El contacto se activa solo con el número internacional autorizado, sin el signo +.
const telefono = '593979449840';
const uno = selector => document.querySelector(selector);
const todos = selector => Array.from(document.querySelectorAll(selector));
const cabecera = uno('.header');
const menu = uno('#navegacion');
const interruptor = uno('.menu-movil');
const enlaces = todos('#navegacion a');

function desplegar(abierto) {
  menu.classList.toggle('abierto', abierto);
  interruptor.setAttribute('aria-expanded', String(abierto));
}
interruptor.addEventListener('click', () => desplegar(!menu.classList.contains('abierto')));
document.addEventListener('click', evento => {
  if (!interruptor.contains(evento.target)) desplegar(false);
});
document.addEventListener('keydown', evento => {
  if (evento.key === 'Escape' && menu.classList.contains('abierto')) {
    desplegar(false);
    interruptor.focus();
  }
});
cabecera.addEventListener('focusout', e => {
  if (!cabecera.contains(e.relatedTarget)) desplegar(false);
});
function medirCabecera() {
  document.documentElement.style.setProperty('--alto-menu', cabecera.offsetHeight + 'px');
}
medirCabecera();
new ResizeObserver(medirCabecera).observe(cabecera);
window.matchMedia('(max-width:1000px)').addEventListener('change', () => desplegar(false));
const secciones = todos('main section[id]');
function identificarSeccion() {
  const actual = secciones.filter(s => s.getBoundingClientRect().top <= cabecera.offsetHeight + 34).pop() || secciones[0];
  for (const enlace of enlaces) {
    const esActual = enlace.hash === '#' + actual.id;
    enlace.classList.toggle('activo', esActual);
    if (esActual) enlace.setAttribute('aria-current', 'location');
    else enlace.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll', identificarSeccion, {passive:true});
identificarSeccion();

// La lista de productos y el carrusel usan el mismo conjunto filtrado.
const buscar = uno('#buscador-producto');
const filtros = todos('.filtro-btn[data-categoria]');
const articulos = todos('.producto-item');
const anterior = uno('#btn-prev');
const siguiente = uno('#btn-next');
const puntos = uno('#carrusel-dots');
const limpiar = uno('#limpiar');
let categoria = 'Todos';
let visibles = [];
let indice = 0;
const normalizar = texto => texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

function mostrar(posicion) {
  if (!visibles.length) return;
  indice = (posicion + visibles.length) % visibles.length;
  const elegido = visibles[indice];
  const nombre = elegido.querySelector('h3').textContent;
  uno('#carrusel-img').src = elegido.dataset.foto;
  uno('#carrusel-img').alt = nombre;
  uno('.carrusel-caption-titulo').textContent = nombre;
  Array.from(puntos.children).forEach((punto,i) => {
    punto.classList.toggle('activo', i === indice);
    punto.setAttribute('aria-pressed', String(i === indice));
  });
}
function filtrar() {
  const termino = normalizar(buscar.value);
  visibles = articulos.filter(producto => {
    const texto = producto.dataset.nombre + ' ' + producto.querySelector('p').textContent;
    producto.hidden = !((categoria === 'Todos' || categoria === producto.dataset.categoria)
      && normalizar(texto).includes(termino));
    return !producto.hidden;
  });
  filtros.forEach(boton => {
    const activo = categoria === boton.dataset.categoria;
    boton.classList.toggle('activo', activo);
    boton.setAttribute('aria-pressed', String(activo));
  });
  const cantidad = visibles.length;
  uno('#resultado').textContent = cantidad ? cantidad + (cantidad === 1 ? ' producto' : ' productos')
    : 'No encontramos productos. Prueba otra palabra o cambia de categoría.';
  limpiar.hidden = cantidad !== 0;
  uno('.tienda-visual').hidden = !cantidad;
  uno('.tienda-grid').classList.toggle('sin-resultados', !cantidad);
  anterior.hidden = siguiente.hidden = puntos.hidden = cantidad < 2;
  puntos.replaceChildren();
  visibles.forEach((prod,i) => {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'carrusel-dot';
    boton.setAttribute('aria-label', 'Ir a imagen ' + (i+1));
    boton.addEventListener('click', () => mostrar(i));
    puntos.append(boton);
  });
  mostrar(0);
}
anterior.addEventListener('click', () => mostrar(indice - 1));
siguiente.addEventListener('click', () => mostrar(indice + 1));
buscar.addEventListener('input', filtrar);
filtros.forEach(boton => boton.addEventListener('click', () => {
  categoria = boton.dataset.categoria;
  filtrar();
}));
limpiar.addEventListener('click', () => {
  buscar.value = '';
  categoria = 'Todos';
  filtrar();
  buscar.focus();
});
filtrar();

// Se reutiliza la ficha del catálogo para evitar duplicar información.
const detalle = uno('#detalle');
const consulta = uno('#consulta');
function configurarEnlace(enlace, mensaje) {
  if (/^[1-9]\d{7,14}$/.test(telefono)) {
    enlace.href = 'https://wa.me/' + telefono + '?text=' + encodeURIComponent(mensaje);
    enlace.target = '_blank';
    enlace.rel = 'noopener noreferrer';
  } else {
    enlace.href = '#consulta';
    enlace.setAttribute('aria-haspopup','dialog');
    enlace.onclick = evento => {
      evento.preventDefault();
      if (detalle.open) detalle.close();
      uno('#mensaje').textContent = mensaje;
      consulta.showModal();
    };
  }
}
todos('[data-consulta]').forEach(a => configurarEnlace(a, a.dataset.consulta));
articulos.forEach(producto => {
  const titulo = producto.querySelector('h3').textContent;
  const enlace = producto.querySelector('a');
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'ver-detalle';
  boton.textContent = 'Ver detalle';
  boton.setAttribute('aria-label', 'Ver detalle de ' + titulo);
  boton.setAttribute('aria-haspopup','dialog');
  boton.addEventListener('click', () => {
    uno('#detalle-img').src = producto.dataset.foto;
    uno('#detalle-img').alt = titulo;
    uno('#detalle-titulo').textContent = titulo;
    uno('#detalle-texto').textContent = producto.querySelector('p').textContent;
    configurarEnlace(uno('#detalle-consulta'), enlace.dataset.consulta);
    detalle.showModal();
  });
  enlace.before(boton);
});
todos('.acordeon-trigger').forEach((boton,i) => {
  const panel = boton.nextElementSibling;
  panel.id = 'condicion-' + i;
  boton.setAttribute('aria-controls', panel.id);
  boton.addEventListener('click', () => {
    const abierto = boton.closest('.acordeon-item').classList.toggle('abierto');
    boton.setAttribute('aria-expanded', String(abierto));
    boton.querySelector('i').className = 'fa-solid fa-caret-' + (abierto ? 'down' : 'right');
  });
});
