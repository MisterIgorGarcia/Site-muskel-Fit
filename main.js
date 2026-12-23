import { iniciarMenu } from './script/menu.js?v=10';
import { iniciarCronometro } from './script/cronometro.js?v=10';
import { iniciarOcultarAvaliacao } from './script/ocultar-avaliacao.js?v=10';
import { iniciarAbasUnidades } from './script/aba-unidades.js?v=10';
import './script/externos.js?v=10';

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