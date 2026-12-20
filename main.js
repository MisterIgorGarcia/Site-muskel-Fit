import { iniciarMenu } from './script/menu.js?v=6';
import { iniciarCronometro } from './script/cronometro.js?v=6';
import { iniciarOcultarAvaliacao } from './script/ocultar-avaliacao.js?v=6';
import './script/externos.js?v=6';

function init() {
    iniciarMenu();
    iniciarOcultarAvaliacao();
    iniciarCronometro();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}