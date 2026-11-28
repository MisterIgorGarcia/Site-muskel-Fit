// script/export-excel.js

async function exportarExcel() {
    if (typeof paginacao !== 'undefined' && paginacao.matriculas.total === 0 && paginacao.prematriculas.total === 0 && paginacao.alunos.total === 0) {
        return alert('Não há dados cadastrados para exportar.');
    }

    const btnExcel = document.querySelector('button[onclick="exportarExcel()"]');
    const textoOriginal = btnExcel ? btnExcel.innerHTML : 'Exportar Excel';

    try {
        if (btnExcel) btnExcel.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Gerando Excel...';

        const dados = await buscarTodosOsDados();
        
        const todos = [
            ...dados.matriculas, 
            ...dados.prematriculas, 
            ...(dados.alunos || [])
        ];
        
        if (todos.length === 0) {
            return alert('Não há dados para exportar.');
        }

        // FILTRO ANTI-DUPLICATA: Remove duplicados mantendo o registro mais completo/recente
        const prioridadeTipo = { 'matricula-aluno': 3, 'aluno': 3, 'matricula': 2, 'pre-matricula': 1 };
        
        todos.sort((a, b) => {
            const dataA = new Date(a.created_at).getTime();
            const dataB = new Date(b.created_at).getTime();
            if (dataA !== dataB) return dataB - dataA;
            return (prioridadeTipo[b.tipo] || 0) - (prioridadeTipo[a.tipo] || 0);
        });

        const dadosUnicos = [];
        const assinaturas = new Set();

        for (const item of todos) {
            const nomeLimpo = item.nome?.trim().toLowerCase() || '';
            const telLimpo = item.celular?.replace(/\D/g, '') || '';
            const chave = `${nomeLimpo}_${telLimpo}`;

            if (!assinaturas.has(chave)) {
                assinaturas.add(chave);
                dadosUnicos.push(item);
            }
        }

        const dadosFormatados = dadosUnicos.map(item => {
            let tipoExibicao = 'Matrícula';
            if (item.tipo === 'pre-matricula') tipoExibicao = 'Pré-Matrícula';
            else if (item.tipo === 'matricula-aluno' || item.tipo === 'aluno') tipoExibicao = 'Aluno Cadastrado';

            const end = item.rua ? `${item.rua}, ${item.numero_casa || 'S/N'} - ${item.bairro}` : '';
            const deps = Array.isArray(item.dependentes) && item.dependentes.length > 0 
                         ? item.dependentes.map(d => d.nome).join(', ') 
                         : '';

            return {
                Data: new Date(item.created_at).toLocaleDateString('pt-BR'),
                Tipo: tipoExibicao,
                Nome: item.nome, 
                Celular: item.celular, 
                Unidade: item.unidade,
                Modalidade: item.modalidade, 
                Plano: item.plano, 
                Valor: item.preco || '',
                Pagamento: item.pagamento || '',
                Endereço: end,
                Dependentes: deps
            };
        }).sort((a, b) => {
            const [dA, mA, aA] = a.Data.split('/'); 
            const [dB, mB, aB] = b.Data.split('/');
            return new Date(aB, mB - 1, dB) - new Date(aA, mA - 1, dA);
        });

        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.json_to_sheet(dadosFormatados);
        XLSX.utils.book_append_sheet(wb, ws, "Registros");

        const agora = new Date();
        const dia = String(agora.getDate()).padStart(2, '0');
        const mes = String(agora.getMonth() + 1).padStart(2, '0');
        const ano = agora.getFullYear();
        const hora = String(agora.getHours()).padStart(2, '0');
        const minuto = String(agora.getMinutes()).padStart(2, '0');

        XLSX.writeFile(wb, `DadosMuskelfit-${dia}-${mes}-${ano}-${hora}-${minuto}.xlsx`);

    } catch (erro) {
        console.error('Erro ao exportar:', erro);
        alert('Ocorreu um erro ao gerar a planilha.');
    } finally {
        if (btnExcel) btnExcel.innerHTML = textoOriginal;
    }
}