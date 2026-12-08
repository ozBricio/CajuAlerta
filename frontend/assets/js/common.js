window.CAJU_API_BASE_URL = window.CAJU_API_BASE_URL || '';

document.addEventListener('DOMContentLoaded', () => {
  initHeaderScroll();
  initMobileMenu();
  initScrollAnimations();
  initPlatformAccess();
});

window.apiUrl = path => `${window.CAJU_API_BASE_URL || ''}${path}`;

const cajuEscapeHtml = value => String(value).replace(/[&<>'"]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[character]));

const cajuFormatarInline = linha => cajuEscapeHtml(linha)
  .replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>')
  .replace(/(^|[^*])\*([^*\n]+?)\*(?!\*)/g, '$1<strong>$2</strong>')
  .replace(/(^|[\s(])_([^_\n]+?)_(?=[\s).,;:!?]|$)/g, '$1<em>$2</em>')
  .replace(/~([^~\n]+?)~/g, '<del>$1</del>');

/**
 * Formata apenas a linha (sem criar parágrafos/lista). Útil para títulos e resumos.
 */
window.formatarTextoInline = function (texto) {
  if (texto === null || texto === undefined || texto === '') return '';
  return cajuFormatarInline(String(texto));
};

/**
 * Formata textos escritos pelo usuário no estilo WhatsApp:
 *  - Tópicos: linhas que começam com "*", "-" ou "•" viram lista
 *  - Negrito: **texto** ou *texto*
 *  - Itálico: _texto_
 *  - Riscado: ~texto~
 * Retorna HTML seguro (o texto é escapado antes).
 */
window.formatarTextoDescricao = function (texto) {
  if (texto === null || texto === undefined || texto === '') return '';

  const formatarInline = cajuFormatarInline;

  const linhas = String(texto).replace(/\r\n/g, '\n').split('\n');
  const blocos = [];
  let listaAtual = null;

  linhas.forEach(linhaOriginal => {
    const linha = linhaOriginal.trim();

    // Tópicos: "- item" / "• item" sempre; "* item" só quando NÃO parece negrito (*texto*)
    let itemLista = linha.match(/^[-•]\s+(.*)$/);
    if (!itemLista) {
      const itemAsterisco = linha.match(/^\*\s+(.*)$/);
      if (itemAsterisco && !itemAsterisco[1].trim().endsWith('*')) {
        itemLista = itemAsterisco;
      }
    }

    if (itemLista) {
      if (!listaAtual) {
        listaAtual = [];
        blocos.push({ tipo: 'lista', itens: listaAtual });
      }
      listaAtual.push(formatarInline(itemLista[1]));
      return;
    }

    listaAtual = null;

    if (linha === '') {
      blocos.push({ tipo: 'espaco' });
      return;
    }

    blocos.push({ tipo: 'texto', html: formatarInline(linha) });
  });

  const blocosFiltrados = blocos.filter((bloco, indice) => {
    if (bloco.tipo !== 'espaco') return true;
    const anterior = blocos[indice - 1];
    const proximo = blocos[indice + 1];
    if (!anterior || !proximo) return false;
    if (anterior.tipo === 'lista' || proximo.tipo === 'lista') return false;
    if (anterior.tipo === 'espaco') return false;
    return true;
  });

  return blocosFiltrados.map(bloco => {
    if (bloco.tipo === 'lista') return `<ul>${bloco.itens.map(item => `<li>${item}</li>`).join('')}</ul>`;
    if (bloco.tipo === 'espaco') return '<br>';
    return `<p>${bloco.html}</p>`;
  }).join('');
};

async function initPlatformAccess() {
  const navList = document.querySelector('.nav-list');
  if (!navList) return;

  if (window.auth) {
    window.auth.onAuthStateChanged((user) => {
      const existing = navList.querySelectorAll('.platform-entry, .logout-entry');
      existing.forEach(e => e.remove());

      const platformLi = document.createElement('li');
      platformLi.className = 'platform-entry';
      
      if (user) {
        platformLi.innerHTML = `<a class="nav-link platform-link" href="perfil.html">Minha Conta</a>`;
        navList.appendChild(platformLi);
        
        const logoutLi = document.createElement('li');
        logoutLi.className = 'logout-entry';
        logoutLi.innerHTML = `<button id="globalLogoutBtn" class="support-logout">Sair</button>`;
        navList.appendChild(logoutLi);
        
        document.getElementById('globalLogoutBtn').addEventListener('click', async () => { 
            await window.auth.signOut(); 
            window.location.replace('index.html'); 
        });
      } else {
        platformLi.innerHTML = `<a class="nav-link platform-link" href="login.html">Acessar</a>`;
        navList.appendChild(platformLi);
      }
    });
  }
}

function checkAuthStatus() {
  const navList = document.querySelector('.nav-list');
  if (!navList) return;
}

function initHeaderScroll() {
  const header = document.querySelector('.site-header');
  if (!header) return;

  const handleScroll = () => {
    if (window.scrollY > 20) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  };

  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll(); 
}

function initMobileMenu() {
  const toggleBtn = document.getElementById('mobileMenuBtn');
  const mainNav = document.getElementById('mainNav');
  
  if (!toggleBtn || !mainNav) return;

  toggleBtn.addEventListener('click', () => {
    const isExpanded = toggleBtn.getAttribute('aria-expanded') === 'true';
    toggleBtn.setAttribute('aria-expanded', !isExpanded);
    toggleBtn.classList.toggle('active');
    mainNav.classList.toggle('active');
  });

  const navLinks = mainNav.querySelectorAll('.nav-link');
  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      toggleBtn.setAttribute('aria-expanded', 'false');
      toggleBtn.classList.remove('active');
      mainNav.classList.remove('active');
    });
  });
}

function initScrollAnimations() {
  const animatedElements = document.querySelectorAll('.animate-hidden');
  if (animatedElements.length === 0) return;

  const observerOptions = { root: null, rootMargin: '0px', threshold: 0.15 };
  const observer = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('animate-show');
        observer.unobserve(entry.target); 
      }
    });
  }, observerOptions);

  animatedElements.forEach(el => observer.observe(el));
}
