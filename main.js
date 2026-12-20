import { iniciarMenu } from './script/menu.js?v=2';
import { iniciarCronometro } from './script/cronometro.js?v=2';
import { iniciarOcultarAvaliacao } from './script/ocultar-avaliacao.js?v=2'; 
import './script/externos.js?v=2';

async function init() {
    iniciarMenu();
    iniciarOcultarAvaliacao();

    try {
        await iniciarCronometro();
    } catch (erro) {
        console.error("Erro ao iniciar o cronômetro:", erro);
    }
}

if (document.readyState === 'loading') { 
    document.addEventListener('DOMContentLoaded', init);
} else { 
    init(); 
}