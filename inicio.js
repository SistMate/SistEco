/* Inicio: ingresar enunciado o ver ejemplos.
   Archivo NUEVO. No modifica app.js ni estilos.css. */
(function () {
'use strict';
const $ = id => document.getElementById(id);

/* =============== EJERCICIOS DEL GRUPO =============== */
const EJERCICIOS = [
  {
    id: 'ej-17',
    titulo: 'Ej. 17: Anualidad equivalente (Depósitos)',
    enunciados: ['Una persona deposita hoy $ 500 e incrementa cada depósito sucesivo en 20 %. ¿Qué anualidad acumulará la misma cantidad durante un período de 8 años, cuando los depósitos ganan 10 % anual?'],
    datos: { dir:'cre', mode:'A', amt:'500', g:'20', i:'10', n:'8', k:'', i0:'', sv:'', tim:'hoy', unidad:'año', proyecto:'Ejercicio 17' }
  },
  {
    id: 'ej-18',
    titulo: 'Ej. 18: Deporte acuático (Valor presente)',
    enunciados: ['Los ingenieros de una división de la dirección nacional del deporte, desarrollaron una innovación en un deporte acuático existente para hacerlo más excitante... costo de mantenimiento sea de $ 1 900 el año, y aumente 11 % anual... valor de salvamento de $ 1 500... inicial 9 000... 12 % anual.'],
    datos: { dir:'cre', mode:'A', amt:'1900', g:'11', i:'12', n:'8', k:'', i0:'9000', sv:'1500', tim:'fin', unidad:'año', proyecto:'Ejercicio 18' }
  },
  {
    id: 'ej-19',
    titulo: 'Ej. 19: Valor futuro (G.G. creciente)',
    enunciados: ['Calcule el valor futuro de una serie gradiente geométrico de pagos donde la cantidad en el año 1 sea $ 7 000 y cada cantidad siguiente aumente 5 % anual. Utilice una tasa de interés de 15 % anual y un período de tiempo de 10 años.'],
    datos: { dir:'cre', mode:'A', amt:'7000', g:'5', i:'15', n:'10', k:'', i0:'', sv:'', tim:'fin', unidad:'año', proyecto:'Ejercicio 19' }
  },
  {
    id: 'ej-20',
    titulo: 'Ej. 20: Ahorro consultoría (Valor futuro)',
    enunciados: ['Suponga que su firma de consultoría quiere comenzar a ahorrar dinero para el reemplazo de los servidores de la red. Si su compañía invierte $ 2 500 al final del año 1 y aumenta los ahorros en 6 % cada año, ¿cuánto habrá en la cuenta dentro de 10 años si ésta gana interés a una tasa de 7 % anual?'],
    datos: { dir:'cre', mode:'A', amt:'2500', g:'6', i:'7', n:'10', k:'', i0:'', sv:'', tim:'fin', unidad:'año', proyecto:'Ejercicio 20' }
  },
  {
    id: 'gg-1',
    titulo: 'G.G. 1: Depósitos para acumular $30,000',
    enunciados: ['Una compañía planea hacer depósitos de manera que cada uno sea un 15 % mayor que el anterior. ¿Cuál será el valor del primer depósito (al final del año 1) si la compañía desea acumular $ 30 000 al final del año 16? Suponga que la tasa de interés de la compañía es 10 % anual.'],
    datos: { dir:'cre', mode:'F', amt:'30000', g:'15', i:'10', n:'16', k:'', i0:'', sv:'', tim:'fin', unidad:'año', proyecto:'Gradiente 1' }
  },
  {
    id: 'gg-2',
    titulo: 'G.G. 2: Tiempo de ahorro (Tanteo)',
    enunciados: ['¿Cuánto tiempo le tomaría a una cuenta de ahorros el acumular $ 30 000 si se depositan $ 1 500 al final del año 1 y la cantidad depositada va aumentando un 15 % cada año? Asuma que la tasa de interés es 10 % anual.'],
    datos: { dir:'cre', mode:'A', amt:'1500', g:'15', i:'10', n:'9', k:'', i0:'', sv:'', tim:'fin', unidad:'año', proyecto:'Gradiente 2 (Aprox. n=9)' }
  },
  {
    id: 'gg-3',
    titulo: 'G.G. 3: Materiales (G.G. decreciente)',
    enunciados: ['El precio de los materiales de un proceso es de $ 130.000 el primer año y disminuye 3 % cada año. La tasa de interés es de 12 % anual durante 8 años. Calcule el valor presente del suministro.'],
    datos: { dir:'dec', mode:'A', amt:'130000', g:'3', i:'12', n:'8', k:'', i0:'', sv:'', tim:'fin', unidad:'año', proyecto:'Gradiente 3' }
  },
  {
    id: 'gg-4',
    titulo: 'G.G. 4: Aditivo químico (Con pagos iguales)',
    enunciados: ['Los ingenieros químicos en un laboratorio han determinado que un aditivo químico aumentará la repelencia del agua en 20 %... compra de 5 años a $ 9 000 por año... aumentará en 20 % por año durante los siguientes 8 años... inversión inicial de $ 45 000... tasa de 10 %.'],
    datos: { dir:'cre', mode:'A', amt:'9000', g:'20', i:'10', n:'13', k:'5', i0:'45000', sv:'', tim:'fin', unidad:'año', proyecto:'Gradiente 4' }
  },
  {
    id: 'gg-5',
    titulo: 'G.G. 5: Costo de máquina (Con pagos iguales)',
    enunciados: ['Calcule el valor actual de una máquina que tiene un costo inicial de $ 35 000, una vida de 10 años y un costo de operación anual de $ 14 900 durante los primeros 4 años, aumentando en 12 % anual a partir de entonces. Utilice una tasa de interés de 18 % anual.'],
    datos: { dir:'cre', mode:'A', amt:'14900', g:'12', i:'18', n:'10', k:'4', i0:'35000', sv:'', tim:'fin', unidad:'año', proyecto:'Gradiente 5' }
  },
  {
    id: 'gg-6',
    titulo: 'G.G. 6: Fondo universitario (Teórico)',
    enunciados: ['El día que nació su hijo, su padre decidió abrir una cuenta de ahorros... 8 % anual. Hará una serie de depósitos de cantidades iguales en cada cumpleaños... hasta el decimocuarto... cuatro retiros anuales de 20 000 dólares... ¿Cuáles de los siguientes cinco enunciados son correctos para calcular el depósito anual requerido? (Ejercicio teórico)'],
    datos: { dir:'cre', mode:'A', amt:'0', g:'0', i:'8', n:'18', k:'', i0:'', sv:'', tim:'fin', unidad:'año', proyecto:'Gradiente 6' } 
  }
];

/* =============== reconocer el ejercicio (texto) =============== */
function limpio(t){ return String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
function palabras(t){ return new Set(t.match(/[a-z]{3,}/g) || []); }
function numeros(t){
  const s = t.replace(/(\d) (?=\d{3}(?!\d))/g, '$1');
  const out = new Set();
  (s.match(/\d+(?:[.,]\d+)*/g) || []).forEach(x => {
    if (/^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(x)) x = x.replace(/\./g, '').replace(',', '.');
    else x = x.replace(',', '.');
    out.add(String(Number(x)));
  });
  return out;
}
function puntaje(texto, enun){
  const a = limpio(texto), b = limpio(enun);
  const Wa = palabras(a), Wb = palabras(b), Na = numeros(a), Nb = numeros(b);
  let w = 0, n = 0, extra = 0;
  Wb.forEach(x => { if (Wa.has(x)) w++; });
  Nb.forEach(x => { if (Na.has(x)) n++; });
  Na.forEach(x => { if (!Nb.has(x)) extra++; });
  return { pal: Wb.size ? w / Wb.size : 0, num: Nb.size ? n / Nb.size : 0, extra };
}
function buscar(texto){
  let mejor = null;
  EJERCICIOS.forEach(e => e.enunciados.forEach(en => {
    const p = puntaje(texto, en);
    const ok = (p.pal >= 0.85 && p.num === 1 && p.extra === 0);
    if (ok && (!mejor || p.pal + p.num > mejor.s)) mejor = { e, s: p.pal + p.num };
  }));
  return mejor ? mejor.e : null;
}

/* =============== usar el formulario de app.js =============== */
function radio(name, value){
  const r = document.querySelector('input[name="' + name + '"][value="' + value + '"]');
  if (r) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }
}
function campo(id, v){
  const e = $(id);
  if (e) { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }
}
function resolverConEjercicio(e){
  if (e.id === 'gg-6') {
    alert('El ejercicio G.G. 6 es una pregunta teórica sobre fórmulas. Revisa la teoría en tu libro.');
    return;
  }
  const d = e.datos;
  radio('dir', d.dir); radio('mode', d.mode); radio('tim', d.tim);
  ['amt', 'g', 'i', 'n', 'k', 'i0', 'sv'].forEach(id => campo(id, d[id] || ''));
  if ($('unidad')) $('unidad').value = d.unidad || 'año';
  if ($('proyecto')) $('proyecto').value = d.proyecto || '';
  if ($('boxOpc') && (d.k || d.i0 || d.sv)) $('boxOpc').open = true;
  const f = $('frm');
  if (f.requestSubmit) f.requestSubmit(); else $('btnCalc').click();
}

/* =============== construir la pantalla de inicio =============== */
const empty = $('empty');
if (!empty) return;
empty.classList.add('ini-activo');

const iconos = {
  texto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>',
  ejemplo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><path d="M14 2v6h6M16 13H8M16 17H8"/></svg>'
};

const ini = document.createElement('div');
ini.className = 'ini';
ini.id = 'ini';
ini.innerHTML =
  '<div class="ini-head">' +
    '<div>' +
      '<h2 class="ini-h">Resuelve tus <em>ejercicios</em></h2>' +
      '<p class="ini-sub">Selecciona un ejercicio de la lista o ingresa el enunciado para usar la calculadora.</p>' +
    '</div>' +
    '<div class="ini-tema">' +
      '<div>' +
        '<h2>Gradiente Geométrico</h2>' +
        '<div class="cad">A<sub>1</sub> → A<sub>2</sub> → A<sub>3</sub> → ··· → A<sub>n</sub></div>' +
        '<small>g: crecimiento constante · i: tasa de interés · n: períodos</small>' +
      '</div>' +
      '<svg viewBox="0 0 74 50" aria-hidden="true"><rect x="2" y="34" width="10" height="14" fill="#0e7c86" opacity=".55"/><rect x="16" y="26" width="10" height="22" fill="#0e7c86" opacity=".75"/><rect x="30" y="18" width="10" height="30" fill="#0e7c86"/><rect x="44" y="10" width="10" height="38" fill="#0e7c86"/><rect x="58" y="2" width="10" height="46" fill="#f2b84b"/></svg>' +
    '</div>' +
  '</div>' +

  '<div class="ini-card">' +
    '<div class="ini-tabs" role="tablist" aria-label="Cómo ingresar el ejercicio">' +
      '<button type="button" class="on" data-t="texto">' + iconos.texto + 'Ingresar enunciado</button>' +
      '<button type="button" data-t="ejemplo">' + iconos.ejemplo + 'Ver ejemplos</button>' +
    '</div>' +
    '<div class="ini-cuerpo">' +
      '<div>' +
        '<div data-p="texto"><label for="iniTexto" class="sr" style="margin:0;position:absolute;left:-9999px">Enunciado del ejercicio</label>' +
          '<textarea id="iniTexto" placeholder="Escribe aquí el enunciado de tu ejercicio..."></textarea></div>' +
        '<div data-p="ejemplo" hidden><div class="ini-ejemplo">' +
          '<label for="iniLista" style="font-weight:600;font-size:0.9rem;margin-bottom:8px;display:block;color:var(--navy)">Elige el ejercicio:</label>' +
          '<select id="iniLista" class="ini-select"></select>' +
          '<p id="iniTextoEjemplo" class="ini-texto-ejemplo"></p>' +
        '</div></div>' +
      '</div>' +
      '<div class="ini-botones">' +
        '<button type="button" class="btn primary" id="iniResolver">Resolver ejercicio →</button>' +
        '<button type="button" class="btn ghost dark" id="iniLimpiar">Limpiar</button>' +
      '</div>' +
    '</div>' +
    '<div class="msg" id="iniMsg" role="alert" hidden></div>' +
    '<div class="ini-info" id="iniInfo" role="status" hidden></div>' +
  '</div>';

empty.insertBefore(ini, empty.firstChild);

// Llenar la lista de selección
const listaSelect = $('iniLista');
EJERCICIOS.forEach(e => {
    const o = document.createElement('option');
    o.value = e.id;
    o.textContent = e.titulo;
    listaSelect.appendChild(o);
});
$('iniTextoEjemplo').textContent = EJERCICIOS[0].enunciados[0];

/* =============== comportamiento =============== */
let pestana = 'texto';

function mostrarPestana(t){
  pestana = t;
  ini.querySelectorAll('.ini-tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  ini.querySelectorAll('[data-p]').forEach(p => { p.hidden = (p.dataset.p !== t); });
  avisar();
}
function avisar(error, info){
  const m = $('iniMsg'), i = $('iniInfo');
  m.hidden = !error; m.textContent = error || '';
  i.hidden = !info; i.textContent = info || '';
}
function reiniciar(){
  $('iniTexto').value = '';
  mostrarPestana('texto');
}

async function resolver(){
  avisar();
  if (pestana === 'texto') {
    const texto = $('iniTexto').value;
    if (!texto.trim()) { avisar('Escribe el enunciado del ejercicio.'); return; }
    const e = buscar(texto);
    if (e) { resolverConEjercicio(e); return; }
    avisar('No reconocí el texto exacto. Ve a la pestaña "Ver ejemplos" y elige tu ejercicio de la lista.');
    mostrarPestana('ejemplo');
    return;
  }
  
  if (pestana === 'ejemplo') {
    const e = EJERCICIOS.find(x => x.id === listaSelect.value);
    if (e) { resolverConEjercicio(e); }
    return;
  }
}

// Eventos
ini.querySelectorAll('.ini-tabs button').forEach(b => b.addEventListener('click', () => mostrarPestana(b.dataset.t)));
$('iniResolver').addEventListener('click', resolver);
$('iniLimpiar').addEventListener('click', reiniciar);
$('iniTexto').addEventListener('input', () => avisar());

// Actualizar texto al cambiar de opción en la lista
listaSelect.addEventListener('change', () => {
    const ej = EJERCICIOS.find(x => x.id === listaSelect.value);
    if (ej) $('iniTextoEjemplo').textContent = ej.enunciados[0];
});

/* Cuando su botón «Limpiar» deja otra vez a la vista este bloque, se empieza de cero */
new MutationObserver(() => { if (!empty.hidden) reiniciar(); }).observe(empty, { attributes: true, attributeFilter: ['hidden'] });

})();