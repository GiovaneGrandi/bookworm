/**
 * O lugar da leitora na página: a primeira letra à vista. Quando a largura ou o ajuste do texto
 * mudam, o Readium guarda o número da página, que passa a ser outro ponto do livro, e o locator
 * dele só conhece o parágrafo. A letra não depende de paginação: volta-se à página em que ela
 * estiver (RN-02.16e, RN-DV.15). O trecho roda dentro da própria folha do capítulo.
 *
 * Enquanto a letra continua à vista, ela não é trocada: senão, dobrar e abrir várias vezes
 * escorregaria para o começo da página a cada volta.
 */
export const LUGAR = `
  if (!window.__bwLugar) {
    var g = (window.__bwLugar = { no: null, i: 0, y: 0, largura: innerWidth, ate: 0, vez: 0, rolouEm: -1e4, pendente: false, ativa: false });
    var faixa = document.createRange();
    var folha = function () { return document.scrollingElement; };
    var rolando = function () { return document.documentElement.style.cssText.indexOf('readium-scroll-on') >= 0; };
    // innerWidth arredonda; a largura de verdade é a que o Readium usa para paginar.
    var pagina = function () {
      try { return Android.getViewportWidth() / devicePixelRatio; } catch (e) { return innerWidth; }
    };
    var caixa = function (no, i) {
      faixa.setStart(no, i);
      faixa.setEnd(no, i + 1);
      return faixa.getClientRects()[0] || null; // espaço colapsado ou texto escondido não tem caixa
    };
    var ficouAntes = function (b) { return rolando() ? b.bottom <= 1 : b.left < -1; };
    var aVista = function (b) {
      return !ficouAntes(b) && (rolando() ? b.top < innerHeight : b.left < pagina() - 1);
    };
    var ultima = function (no) {
      for (var i = no.data.length - 1; i >= 0; i--) {
        var b = caixa(no, i);
        if (b) return b;
      }
      return null;
    };
    // Busca binária: a ordem do texto é a ordem das colunas. Item sem caixa passa a vez ao seguinte.
    var primeiro = function (n, caixaDe) {
      var de = 0, ate = n, achado = -1;
      while (de < ate) {
        var meio = (de + ate) >> 1, k = meio, b = null;
        while (k < ate && !(b = caixaDe(k))) k++;
        if (!b) ate = meio;
        else if (ficouAntes(b)) de = k + 1;
        else { achado = k; ate = meio; }
      }
      return achado;
    };
    var guardada = function () { return g.no && g.no.isConnected ? caixa(g.no, g.i) : null; };
    var repaginando = function () { return performance.now() < g.ate || innerWidth !== g.largura; };
    g.marcar = function () {
      g.pendente = false;
      if (repaginando()) return;
      var b = guardada();
      if (b && aVista(b)) { g.y = b.top; return; }
      var nos = [], anda = document.createTreeWalker(document.body, 4), no;
      while ((no = anda.nextNode())) {
        if (no.data.trim() && !no.parentElement.closest('.bw-tutor,script,style')) nos.push(no);
      }
      var n = primeiro(nos.length, function (k) { return ultima(nos[k]); });
      if (n < 0) { g.no = null; return; }
      var i = primeiro(nos[n].data.length, function (k) { return caixa(nos[n], k); });
      b = i < 0 ? null : caixa(nos[n], i);
      g.no = b && aVista(b) ? nos[n] : null; // página só de figura não tem letra
      g.i = i;
      g.y = b ? b.top : 0;
    };
    var ajeitar = function () {
      var b = guardada();
      if (!b) return;
      if (rolando()) {
        if (Math.abs(b.top - g.y) > 1) folha().scrollTop += b.top - g.y;
      } else if (!aVista(b)) {
        var p = pagina();
        folha().scrollLeft = Math.floor((b.left + scrollX + 1) / p) * p;
      }
    };
    // As colunas mudam em mais de um passo (largura, depois as preferências): insiste por um
    // instante, e para assim que ela põe o dedo na página.
    g.voltar = function () {
      g.largura = innerWidth;
      // Ela acabou de virar e a letra nova ainda não foi marcada: a guardada é da página anterior.
      if (g.pendente || !g.no || !g.no.isConnected) return false;
      var vez = ++g.vez;
      g.ate = performance.now() + 1200;
      [0, 60, 200, 450, 800, 1150].forEach(function (ms) {
        setTimeout(function () { if (vez === g.vez) ajeitar(); }, ms);
      });
      return true;
    };
    // Espera a virada animada terminar antes de olhar a página.
    g.marcarQuandoParar = function () {
      if (repaginando()) return;
      clearTimeout(g.espera);
      var b = guardada();
      g.pendente = !b || !aVista(b) || performance.now() - g.rolouEm < 150;
      var olhar = function () {
        if (performance.now() - g.rolouEm < 150) g.espera = setTimeout(olhar, 100);
        else g.marcar();
      };
      g.espera = setTimeout(olhar, 350);
    };
    g.esquecer = function () {
      clearTimeout(g.espera);
      g.vez++;
      g.ate = 0;
      g.pendente = false;
      g.ativa = false;
      g.no = null;
    };
    // O Readium às vezes avisa a posição antes de chegar a ela: a folha se remarca ao assentar.
    addEventListener('scroll', function () {
      g.rolouEm = performance.now();
      if (g.ativa) g.marcarQuandoParar();
    }, { passive: true });
    addEventListener('touchstart', function () { g.vez++; g.ate = 0; }, { capture: true, passive: true });
    addEventListener('resize', function () { g.voltar(); });
  }
  var ehEsta = function (href) { return decodeURIComponent(location.pathname).endsWith(href); };`;

const alvo = (href: string) => {
  const arquivo = href.split('#')[0] ?? href;
  try {
    return JSON.stringify(decodeURIComponent(arquivo));
  } catch {
    return JSON.stringify(arquivo);
  }
};

/** Só a folha do capítulo aberto guarda o lugar; as vizinhas esquecem o delas. */
export const marcar = (href: string) => `${LUGAR}
  if (!ehEsta(${alvo(href)})) { window.__bwLugar.esquecer(); return ''; }
  window.__bwLugar.ativa = true;
  window.__bwLugar.marcarQuandoParar();
  return '1';`;

/** Um ajuste do texto vai repaginar: até a volta, nada do que aparecer é o lugar dela. */
export const segurar = () => `${LUGAR}
  if (window.__bwLugar.no) window.__bwLugar.ate = performance.now() + 2000;
  return '';`;

/** Folhas montadas de novo: a letra marcada enquanto carregavam não é a da leitora. */
export const esquecer = () => `${LUGAR}
  window.__bwLugar.esquecer();
  return '';`;

export const voltar = (href: string) => `${LUGAR}
  return ehEsta(${alvo(href)}) && window.__bwLugar.voltar() ? '1' : '';`;
