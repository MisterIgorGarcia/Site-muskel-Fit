import { iniciarMenu } from './script/menu.js?v=5';
import { iniciarCronometro } from './script/cronometro.js?v=5';
import { iniciarOcultarAvaliacao } from './script/ocultar-avaliacao.js?v=5';
import './script/externos.js?v=5';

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