//ESTE ARQUIVO CONTROLA TODA FUNCIONALIDADE DAS BADGES DE ABERTO OU FECHADO DO SITE//

import { HORARIOS_BADGE } from './config.js';

export function atualizarBadge() {
    const agora = new Date();
    const dia = agora.getDay();
    const hora = agora.getHours() + agora.getMinutes() / 60;

    let aberto = false;

    if (dia >= 1 && dia <= 5) {
        const { abre, fecha } = HORARIOS_BADGE.semana;
        aberto = hora >= abre && hora < fecha;
    } else if (dia === 6) {
        const [mIni, mFim] = HORARIOS_BADGE.sabado.manha;
        const [tIni, tFim] = HORARIOS_BADGE.sabado.tarde;
        aberto = (hora >= mIni && hora < mFim) || (hora >= tIni && hora < tFim);
    } else if (dia === 0) {
        const { abre, fecha } = HORARIOS_BADGE.domingo;
        aberto = hora >= abre && hora < fecha;
    }

    const badge = document.getElementById('statusatualhtml');
    if (!badge) return;

    const texto = document.getElementById('texto-bolinha');
    const bolinha = badge.querySelector('.bolinha');

    if (texto) {
        texto.textContent = aberto ? 'ABERTO AGORA' : 'FECHADO AGORA';
    }

    badge.classList.toggle('aberto', aberto);
    badge.classList.toggle('fechado', !aberto);

    // Limpa estilos inline para não conflitar com o CSS
    badge.style.borderColor = '';
    if (bolinha) {
        bolinha.style.backgroundColor = '';
        bolinha.style.boxShadow = '';
    }
}

export function iniciarBadge() {
    atualizarBadge();
    setInterval(atualizarBadge, 60000);
}