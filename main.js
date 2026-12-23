import { iniciarMenu } from './script/menu.js?v=8';
import { iniciarCronometro } from './script/cronometro.js?v=8';
import { iniciarOcultarAvaliacao } from './script/ocultar-avaliacao.js?v=8';
import { iniciarAbasUnidades } from './script/abas-unidades.js?v=8';
import './script/externos.js?v=8';

function init() {
    iniciarMenu();
    iniciarOcultarAvaliacao();
    iniciarAbasUnidades();
    iniciarCronometro();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}