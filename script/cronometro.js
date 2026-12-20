import { calcularStatusAcademia, obterFeriadosDoAno } from './status.js?v=2';
import { formatarCronometro } from './utils.js?v=2';
import { HORARIOS, HORARIO_FERIADO_PADRAO, HORARIOS_FERIADOS_CUSTOMIZADOS } from './config.js?v=2';

let atualizando = false;

export async function atualizarCronometroHorarios() {
    if (atualizando) return;
    atualizando = true;

    try {
        const status = await calcularStatusAcademia();
        const agora = new Date();
        const diffSegundos = Math.max(0, Math.floor((status.proximoEvento - agora) / 1000));

        const cronometroEl = document.getElementById('cronometro');
        const textoEl      = document.getElementById('cronometro-texto');
        const cardEl       = document.getElementById('horario-status-card');

        if (cronometroEl) cronometroEl.textContent = formatarCronometro(diffSegundos);
        if (textoEl)      textoEl.innerHTML = status.mensagem;
        if (cardEl) {
            cardEl.classList.toggle('fechado', !status.aberto);
            cardEl.classList.toggle('aberto', status.aberto);
        }

        const badgeHero = document.getElementById('texto-bolinha');
        if (badgeHero) {
            const badge = badgeHero.parentElement;
            const bolinha = badge ? badge.querySelector('.bolinha') : null;

            badgeHero.textContent = status.aberto ? 'ABERTO AGORA' : 'FECHADO AGORA';

            if (badge) {
                badge.classList.toggle('aberto', status.aberto);
                badge.classList.toggle('fechado', !status.aberto);
                badge.style.borderColor = '';
            }

            if (bolinha) {
                bolinha.style.backgroundColor = '';
                bolinha.style.boxShadow = '';
            }
        }

        const dia = agora.getDay();
        document.querySelectorAll('.card-horario').forEach(card => {
            const dias = card.dataset.dia.split(',').map(Number);
            const isHoje = dias.includes(dia);
            card.classList.toggle('hoje', isHoje);

            if (isHoje && status.ehFeriado) {
                card.classList.add('card-feriado');
                
                const iconeEl = card.querySelector('.horario-icone i');
                const linhas = card.querySelectorAll('.horario-linha');
                const tagEl = card.querySelector('.horario-tag');

                if (status.fechadoOdiaTodo) {
                    if (iconeEl) iconeEl.className = 'fa-solid fa-calendar-xmark';
                    linhas.forEach(l => l.style.display = 'none');
                    if (tagEl) {
                        tagEl.className = 'horario-tag fechado';
                        tagEl.textContent = `Fechado - ${status.nomeFeriado}`;
                    }
                    const tituloEl = card.querySelector('h3');
                    if (tituloEl) tituloEl.style.textDecoration = 'line-through';
                } else {
                    if (iconeEl) iconeEl.className = 'fa-solid fa-calendar-day';
                    if (linhas.length > 0) {
                        const ab = status.horarioFeriado.abertura.toString().padStart(2, '0');
                        const fe = status.horarioFeriado.fechamento.toString().padStart(2, '0');
                        linhas[0].innerHTML = `<i class="fa-regular fa-clock"></i> ${ab}h — ${fe}h`;
                        for (let i = 1; i < linhas.length; i++) linhas[i].style.display = 'none';
                    }
                    if (tagEl) {
                        tagEl.className = status.aberto ? 'horario-tag atencao' : 'horario-tag folga';
                        tagEl.textContent = status.aberto ? `Feriado - Aberto` : `Feriado - Fechado`;
                    }
                }
            }
        });
    } catch (erro) {
        console.error('Erro ao atualizar cronômetro:', erro);
    } finally {
        atualizando = false;
    }
}

// ==========================================
// LÓGICA DO MODAL DE HORÁRIOS (SEGUNDA A SEXTA)
// ==========================================
async function abrirModalDiasSemana() {
    const modalAntigo = document.getElementById('modal-dias-semana');
    if (modalAntigo) modalAntigo.remove();

    const overlay = document.createElement('div');
    overlay.id = 'modal-dias-semana';
    overlay.className = 'mf-modal-overlay';

    const agora = new Date();
    const anoAtual = agora.getFullYear();

    const diaSemanaAtual = agora.getDay();
    const diffParaSegunda = diaSemanaAtual === 0 ? 1 : 1 - diaSemanaAtual;
    const segunda = new Date(agora);
    segunda.setDate(agora.getDate() + diffParaSegunda);

    const nomesDias = ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira'];
    let listaHTML = '';

    // 1. Monta os dias normais imediatamente (sem esperar API)
    for (let i = 0; i < 5; i++) {
        const dataDia = new Date(segunda);
        dataDia.setDate(segunda.getDate() + i);
        const diaIndex = i + 1;
        const regraNormal = HORARIOS[diaIndex];
        const horarioTexto = `${String(regraNormal.abertura).padStart(2, '0')}h — ${String(regraNormal.fechamento).padStart(2, '0')}h`;

        listaHTML += `
            <div class="mf-dia-item" data-index="${i}">
                <div class="mf-dia-info">
                    <strong>${nomesDias[i]}</strong>
                    <span>${dataDia.getDate().toString().padStart(2, '0')}/${(dataDia.getMonth() + 1).toString().padStart(2, '0')}</span>
                </div>
                <div class="mf-dia-horario">
                    <span class="mf-dia-horario-texto"><i class="fa-regular fa-clock"></i> ${horarioTexto}</span>
                    <span class="mf-tag normal">Normal</span>
                </div>
            </div>
        `;
    }

    overlay.innerHTML = `
        <div class="mf-modal-card">
            <div class="mf-modal-header">
                <h3><i class="fa-solid fa-calendar-week"></i> Horários da Semana</h3>
                <button class="mf-modal-fechar" id="btn-fechar-modal"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <div class="mf-modal-body">
                ${listaHTML}
            </div>
        </div>
    `;

    // 2. Adiciona ao DOM imediatamente e fecha handlers
    document.body.appendChild(overlay);

    document.getElementById('btn-fechar-modal').onclick = () => overlay.remove();
    overlay.onclick = (e) => {
        if (e.target === overlay) overlay.remove();
    };

    // 3. Busca feriados em segundo plano (máx 1.5s) e atualiza o modal
    const feriadosAno = await obterFeriadosDoAno(anoAtual);
    if (!feriadosAno || feriadosAno.length === 0) return;

    for (let i = 0; i < 5; i++) {
        const dataDia = new Date(segunda);
        dataDia.setDate(segunda.getDate() + i);
        const dataISO = dataDia.toLocaleDateString('sv-SE');
        const feriadoDoDia = feriadosAno.find(f => f.date === dataISO);

        if (feriadoDoDia) {
            const itemEl = overlay.querySelector(`.mf-dia-item[data-index="${i}"]`);
            if (!itemEl) continue;

            itemEl.classList.add('mf-dia-feriado');

            const textoEl = itemEl.querySelector('.mf-dia-horario-texto');
            const tagEl   = itemEl.querySelector('.mf-tag');

            const regra = HORARIOS_FERIADOS_CUSTOMIZADOS[feriadoDoDia.name] || HORARIO_FERIADO_PADRAO;

            if (regra.abertura === null) {
                if (textoEl) textoEl.innerHTML = '<i class="fa-solid fa-ban"></i> Fechado o dia todo';
                if (tagEl) {
                    tagEl.className = 'mf-tag fechado';
                    tagEl.textContent = feriadoDoDia.name;
                }
            } else {
                const ab = String(regra.abertura).padStart(2, '0');
                const fe = String(regra.fechamento).padStart(2, '0');
                if (textoEl) textoEl.innerHTML = `<i class="fa-regular fa-clock"></i> ${ab}h — ${fe}h`;
                if (tagEl) {
                    tagEl.className = 'mf-tag feriado';
                    tagEl.textContent = feriadoDoDia.name;
                }
            }
        }
    }
}

export function iniciarCronometro() {
    // 1. Configura o clique e o ícone IMEDIATAMENTE
    const cardSegundaSexta = document.querySelector('.card-horario[data-dia="1,2,3,4,5"]');
    if (cardSegundaSexta) {
        cardSegundaSexta.style.cursor = 'pointer';
        
        const titulo = cardSegundaSexta.querySelector('h3');
        if (titulo && !titulo.innerHTML.includes('fa-up-right-and-down-left')) {
            titulo.innerHTML += ' <i class="fa-solid fa-up-right-and-down-left-from-center" style="font-size: 0.8rem; opacity: 0.5; margin-left: 5px;"></i>';
        }

        cardSegundaSexta.addEventListener('click', abrirModalDiasSemana);
    }

    // 2. Atualiza o cronômetro e agenda o intervalo sem travar
    atualizarCronometroHorarios();
    setInterval(atualizarCronometroHorarios, 1000);
}