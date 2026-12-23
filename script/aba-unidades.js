// =========================================================
// CONTROLE DE ABAS DE UNIDADE (Apenas Localização)
// =========================================================

export function iniciarAbasUnidades() {
    const grupos = document.querySelectorAll('[data-grupo-abas]');

    grupos.forEach((grupo) => {
        const container = grupo.parentElement;
        const botoes = grupo.querySelectorAll('[data-aba-btn]');
        const paineis = container.querySelectorAll('[data-aba-painel]');

        botoes.forEach((btn) => {
            btn.addEventListener('click', () => {
                const alvo = btn.dataset.abaBtn;

                botoes.forEach((b) => b.classList.toggle('ativa', b === btn));

                paineis.forEach((painel) => {
                    painel.classList.toggle('ativa', painel.dataset.abaPainel === alvo);
                });
            });
        });
    });
}