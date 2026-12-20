import {
    HORARIOS,
    NOMES_DIAS,
    HORARIO_FERIADO_PADRAO,
    HORARIOS_FERIADOS_CUSTOMIZADOS,
    DATAS_PERSONALIZADAS
} from './config.js?v=6';

const CACHE_FERIADOS = new Map();

// Função única para descobrir a regra de horário de um feriado/data especial
export function obterRegraFeriado(feriado) {
    if (!feriado) return HORARIO_FERIADO_PADRAO;

    // Se a própria data personalizada já trouxe abertura/fechamento
    if (feriado.abertura !== undefined || feriado.fechamento !== undefined) {
        return {
            abertura: feriado.abertura ?? null,
            fechamento: feriado.fechamento ?? null
        };
    }

    // Senão, procura pelo nome no painel de feriados
    return HORARIOS_FERIADOS_CUSTOMIZADOS[feriado.name] || HORARIO_FERIADO_PADRAO;
}

function gerarFeriadosCustomizados(ano) {
    const lista = [];

    for (const [mmdd, valor] of Object.entries(DATAS_PERSONALIZADAS)) {
        if (!valor) continue;

        if (typeof valor === 'string') {
            lista.push({
                date: `${ano}-${mmdd}`,
                name: valor
            });
        } else if (typeof valor === 'object') {
            const item = {
                date: `${ano}-${mmdd}`,
                name: valor.nome || valor.name || 'Data Especial'
            };
            if (valor.abertura !== undefined) item.abertura = valor.abertura;
            if (valor.fechamento !== undefined) item.fechamento = valor.fechamento;
            lista.push(item);
        }
    }

    return lista;
}

export async function obterFeriadosDoAno(ano) {
    if (CACHE_FERIADOS.has(ano)) return CACHE_FERIADOS.get(ano);

    const custom = gerarFeriadosCustomizados(ano);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1500);

    try {
        const resp = await fetch(`https://brasilapi.com.br/api/feriados/v1/${ano}`, {
            signal: controller.signal
        });
        if (!resp.ok) throw new Error('Falha ao buscar feriados');

        const feriadosAPI = await resp.json();
        const listaAPI = Array.isArray(feriadosAPI) ? feriadosAPI : [];

        // Mescla API + datas personalizadas (personalizadas têm prioridade)
        const mapa = new Map();
        listaAPI.forEach(f => mapa.set(f.date, f));
        custom.forEach(f => mapa.set(f.date, f));

        const resultado = Array.from(mapa.values()).sort((a, b) => a.date.localeCompare(b.date));
        CACHE_FERIADOS.set(ano, resultado);
        return resultado;
    } catch (erro) {
        console.warn('Falha ao buscar feriados na API (usando apenas datas personalizadas):', erro);
        CACHE_FERIADOS.set(ano, custom);
        return custom;
    } finally {
        clearTimeout(timeoutId);
    }
}

async function verificarFeriado(dataISO) {
    const ano = parseInt(dataISO.slice(0, 4), 10);
    const feriados = await obterFeriadosDoAno(ano);
    const feriado = feriados.find(f => f.date === dataISO);
    return feriado ? { ehFeriado: true, feriado, nome: feriado.name } : { ehFeriado: false };
}

export function intervalosAbertos(dia) {
    const h = HORARIOS[dia];
    if (h.pausa) {
        return [[h.abertura, h.pausa.inicio], [h.pausa.fim, h.fechamento]];
    }
    return [[h.abertura, h.fechamento]];
}

function formatarHoraLocal(h) {
    return String(h).padStart(2, '0') + ':00';
}

export async function calcularStatusAcademia() {
    const agora = new Date();
    const dia = agora.getDay();
    const dataISO = agora.toLocaleDateString('sv-SE'); // YYYY-MM-DD local

    const { ehFeriado, feriado, nome: nomeFeriado } = await verificarFeriado(dataISO);

    if (ehFeriado) {
        const horasDecimais = agora.getHours() + agora.getMinutes() / 60 + agora.getSeconds() / 3600;
        const regraFeriado = obterRegraFeriado(feriado);

        let abertura = regraFeriado.abertura;
        let fechamento = regraFeriado.fechamento;
        const fechadoDiaTodo = (abertura === null || fechamento === null);
        const aberto = !fechadoDiaTodo && (horasDecimais >= abertura && horasDecimais < fechamento);

        let proximoEvento = new Date(agora);
        let mensagem = '';

        if (fechadoDiaTodo) {
            const proximoDia = (dia + 1) % 7;
            proximoEvento.setDate(proximoEvento.getDate() + 1);
            proximoEvento.setHours(HORARIOS[proximoDia].abertura, 0, 0, 0);
            mensagem = `Hoje é feriado (<strong>${nomeFeriado}</strong>) e estaremos <strong>fechados</strong>. Abriremos <strong>amanhã</strong> às <strong>${formatarHoraLocal(HORARIOS[proximoDia].abertura)}</strong>.`;
        } else if (aberto) {
            proximoEvento.setHours(fechamento, 0, 0, 0);
            mensagem = `Hoje é feriado (<strong>${nomeFeriado}</strong>). Horário especial: <strong>fecharemos às ${String(fechamento).padStart(2, '0')}:00</strong>.`;
        } else if (horasDecimais < abertura) {
            proximoEvento.setHours(abertura, 0, 0, 0);
            mensagem = `Hoje é feriado (<strong>${nomeFeriado}</strong>). Abriremos às <strong>${String(abertura).padStart(2, '0')}:00</strong>.`;
        } else {
            const proximoDia = (dia + 1) % 7;
            proximoEvento.setDate(proximoEvento.getDate() + 1);
            proximoEvento.setHours(HORARIOS[proximoDia].abertura, 0, 0, 0);
            mensagem = `Hoje é feriado (<strong>${nomeFeriado}</strong>). Academia fechada no momento. Abriremos <strong>amanhã</strong> às <strong>${formatarHoraLocal(HORARIOS[proximoDia].abertura)}</strong>.`;
        }

        return {
            aberto,
            ehFeriado: true,
            nomeFeriado,
            fechadoDiaTodo,
            horarioFeriado: { abertura, fechamento },
            proximoEvento,
            mensagem
        };
    }

    const horasDecimais = agora.getHours() + agora.getMinutes() / 60 + agora.getSeconds() / 3600;
    const intervalos = intervalosAbertos(dia);
    const aberto = intervalos.some(([ini, fim]) => horasDecimais >= ini && horasDecimais < fim);

    const eventosHoje = [];
    intervalos.forEach(([ini, fim]) => {
        eventosHoje.push({ hora: ini, tipo: 'abertura' });
        eventosHoje.push({ hora: fim, tipo: 'fechamento' });
    });
    eventosHoje.sort((a, b) => a.hora - b.hora);

    const proximoHoje = eventosHoje.find(e => e.hora > horasDecimais);
    let proximoEventoData;
    let mensagem;
    const h = HORARIOS[dia];

    if (aberto) {
        const [, fimAtual] = intervalos.find(([ini, fim]) => horasDecimais >= ini && horasDecimais < fim);
        const ehPausa = h.pausa && fimAtual === h.pausa.inicio;
        proximoEventoData = new Date(agora);
        proximoEventoData.setHours(fimAtual, 0, 0, 0);
        mensagem = ehPausa
            ? `Academia <strong>aberta</strong>. Pausa para almoço às <strong>${formatarHoraLocal(fimAtual)}</strong>.`
            : `Academia <strong>aberta</strong>. Fecharemos às <strong>${formatarHoraLocal(fimAtual)}</strong>.`;
    } else if (proximoHoje) {
        proximoEventoData = new Date(agora);
        proximoEventoData.setHours(proximoHoje.hora, 0, 0, 0);
        const emPausa = h.pausa && horasDecimais >= h.pausa.inicio && horasDecimais < h.pausa.fim;
        mensagem = emPausa
            ? `Academia em <strong>pausa para almoço</strong>. Reabriremos às <strong>${formatarHoraLocal(proximoHoje.hora)}</strong>.`
            : `Academia fechada no momento. Abrirá <strong>hoje</strong> às <strong>${formatarHoraLocal(proximoHoje.hora)}</strong>.`;
    } else {
        const offset = 1;
        const proximoDia = (dia + offset) % 7;
        proximoEventoData = new Date(agora);
        proximoEventoData.setDate(proximoEventoData.getDate() + offset);
        proximoEventoData.setHours(HORARIOS[proximoDia].abertura, 0, 0, 0);
        const quando = offset === 1 ? 'amanhã' : `na ${NOMES_DIAS[proximoDia]}`;
        mensagem = `Academia fechada no momento. Abrirá <strong>${quando}</strong> às <strong>${formatarHoraLocal(HORARIOS[proximoDia].abertura)}</strong>.`;
    }

    return { aberto, ehFeriado: false, proximoEvento: proximoEventoData, mensagem };
}