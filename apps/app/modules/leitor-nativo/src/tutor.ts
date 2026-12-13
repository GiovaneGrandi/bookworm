// Os trechos de JS do tutor (RN-02.29), sem dependência do React Native: rodam dentro da
// página do livro e podem ser provados num navegador de verdade.

/** As cores da tira, já resolvidas pelo tema da página: o leitor não lê pigmento. */
export type CoresDoTutor = { fundo: string; tinta: string; sombra: string };

export const cssDoTutor = (c: CoresDoTutor) => `
.bw-tutor{display:none}
.bw-tutor.pronta{display:block!important;margin:.25em -.45em .7em!important;padding:.35em .55em!important;
background:${c.fundo}!important;color:${c.tinta}!important;box-shadow:${c.sombra};border-radius:4px 0 3px 0;
font-size:.84em!important;line-height:1.38!important;font-style:normal!important;font-weight:normal!important;
text-indent:0!important;text-align:left!important;-webkit-hyphens:manual;hyphens:manual;
transform:rotate(-.4deg);-webkit-user-select:none!important;user-select:none!important;
break-inside:avoid;-webkit-column-break-inside:avoid}
.bw-tutor.pronta.par{transform:rotate(.35deg)}
.bw-tutor-dobra{display:none;font-family:monospace!important;font-size:.82em;letter-spacing:.06em;text-transform:uppercase}
html.bw-tutor-dobrado .bw-tutor.pronta:not(.aberta){width:-webkit-fit-content;width:fit-content}
html.bw-tutor-dobrado .bw-tutor.pronta:not(.aberta) .bw-tutor-texto{display:none}
html.bw-tutor-dobrado .bw-tutor.pronta:not(.aberta) .bw-tutor-dobra{display:inline}`;

/**
 * Põe o estilo, liga ou desliga o tutor dobrado e, na primeira vez em cada página, marca o fim
 * de cada frase com uma tira ainda vazia (invisível: nada muda de lugar até ela ter tradução).
 * Devolve as frases cujas tiras ainda esperam tradução.
 */
export function prepararTutor(
  de: string,
  dobrado: boolean,
  cores: CoresDoTutor,
  /** Frases por tira; 0 é o parágrafo inteiro (cortesDoTutor, no núcleo). */
  passo: number
): string {
  return `
  var d = document, de = ${JSON.stringify(de)}, passo = ${passo};
  var est = d.getElementById('bw-tutor-estilo');
  if (!est) { est = d.createElement('style'); est.id = 'bw-tutor-estilo'; (d.head || d.documentElement).appendChild(est); }
  est.textContent = ${JSON.stringify(cssDoTutor(cores))};
  d.documentElement.classList.toggle('bw-tutor-dobrado', ${dobrado});
  var letra = /\\p{L}/u;
  var abrev = /[\\s(“"'‘«—-](?:Mr|Mrs|Ms|Messrs|Dr|Dra|Prof|Profa|St|Sto|Sta|Sr|Sra|Srta|Jr|Mt|Capt|Col|Gen|Lt|Rev|Hon|Gov|Sen|vs|cf|\\p{Lu})\\.\\s*$/u;
  if (!window.__bwFrases && d.body) {
    var frases = []; window.__bwFrases = frases;
    var seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(de, { granularity: 'sentence' }) : null;
    var blocos = d.body.querySelectorAll('p, li, blockquote, dd, dt, h1, h2, h3, h4, h5, h6');
    for (var b = 0; b < blocos.length; b++) {
      var bloco = blocos[b];
      if (bloco.querySelector('p, li, blockquote, dd, dt, div')) continue;
      var texto = bloco.textContent || '';
      if (!letra.test(texto)) continue;
      var fins = [];
      if (seg) {
        var it = seg.segment(texto)[Symbol.iterator](), s;
        while (!(s = it.next()).done) fins.push(s.value.index + s.value.segment.length);
      } else {
        var re = /[^.!?…]+(?:[.!?…]+["'”’»)\\]]*|$)\\s*/g, m;
        while ((m = re.exec(texto)) && m[0]) fins.push(m.index + m[0].length);
      }
      // O segmentador corta depois de "Mr." e de iniciais; esses pontos não fecham frase.
      fins = fins.filter(function (fim, i) {
        return i === fins.length - 1 || !abrev.test(' ' + texto.slice(Math.max(0, fim - 16), fim));
      });
      var andar = d.createTreeWalker(bloco, NodeFilter.SHOW_TEXT), nos = [], n;
      while ((n = andar.nextNode())) nos.push(n);
      var inicio = 0, k = 0, antes = 0;
      for (var f = 0; f < fins.length; f++) {
        // Mesma regra de cortesDoTutor: a cada passo, e a sobra do fim do parágrafo.
        if (f !== fins.length - 1 && !(passo > 0 && (f + 1) % passo === 0)) continue;
        var fim = fins[f], frase = texto.slice(antes, fim).trim();
        antes = fim;
        if (!letra.test(frase)) continue;
        while (k < nos.length && inicio + nos[k].data.length < fim) { inicio += nos[k].data.length; k++; }
        if (k >= nos.length) break;
        var no = nos[k], corte = fim - inicio;
        if (corte < no.data.length) nos.splice(k + 1, 0, no.splitText(corte));
        var marca = d.createElement('span');
        marca.className = 'bw-tutor' + (frases.length % 2 ? ' par' : '');
        marca.setAttribute('data-bw-frase', String(frases.length));
        no.parentNode.insertBefore(marca, no.nextSibling);
        frases.push(frase);
        inicio += no.data.length; k++;
      }
    }
  }
  var fr = window.__bwFrases || [], pend = [], vazias = d.querySelectorAll('.bw-tutor:not(.pronta)');
  for (var i = 0; i < vazias.length; i++) pend.push(fr[+vazias[i].getAttribute('data-bw-frase')]);
  return JSON.stringify(pend);`;
}

/** Pousa nas tiras vazias as traduções que já chegaram (frase original → tradução). */
export function preencherTutor(traducoes: Record<string, string>, para: string): string {
  return `
  var mapa = ${JSON.stringify(traducoes)}, fr = window.__bwFrases, d = document, feitas = 0;
  if (!fr) return '0';
  var vazias = d.querySelectorAll('.bw-tutor:not(.pronta)');
  for (var i = 0; i < vazias.length; i++) {
    var marca = vazias[i], t = mapa[fr[+marca.getAttribute('data-bw-frase')]];
    if (!t) continue;
    var texto = d.createElement('span');
    texto.className = 'bw-tutor-texto'; texto.lang = ${JSON.stringify(para)}; texto.textContent = t;
    var dobra = d.createElement('span');
    dobra.className = 'bw-tutor-dobra'; dobra.textContent = '▸ desdobrar';
    marca.appendChild(texto); marca.appendChild(dobra); marca.classList.add('pronta');
    feitas++;
  }
  if (feitas) window.dispatchEvent(new Event('resize'));
  return String(feitas);`;
}

export const MODO_DO_TUTOR = (dobrado: boolean) => `
  var h = document.documentElement;
  h.classList.toggle('bw-tutor-dobrado', ${dobrado});
  var abertas = document.querySelectorAll('.bw-tutor.aberta');
  for (var i = 0; i < abertas.length; i++) abertas[i].classList.remove('aberta');
  window.dispatchEvent(new Event('resize'));
  return '';`;

export const TIRAR_TUTOR = `
  var d = document, tiras = d.querySelectorAll('.bw-tutor');
  for (var i = 0; i < tiras.length; i++) tiras[i].remove();
  var est = d.getElementById('bw-tutor-estilo'); if (est) est.remove();
  d.documentElement.classList.remove('bw-tutor-dobrado');
  if (d.body) d.body.normalize();
  delete window.__bwFrases;
  if (tiras.length) window.dispatchEvent(new Event('resize'));
  return '';`;

// Com o tutor dobrado, o toque numa tira abre ou fecha só aquela frase (RN-02.34).
export const TUTOR_NO_PONTO = `
  if (!document.documentElement.classList.contains('bw-tutor-dobrado')) return '';
  var e = document.elementFromPoint(x, y), t = e && e.closest ? e.closest('.bw-tutor.pronta') : null;
  if (!t) return '';
  t.classList.toggle('aberta');
  window.dispatchEvent(new Event('resize'));
  return '1';`;
