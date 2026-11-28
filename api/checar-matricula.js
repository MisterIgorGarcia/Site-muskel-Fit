// api/checar-matricula.js
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SECRET_KEY
);

// Função para formatar o celular igual à trigger do banco (XX) XXXXX-XXXX
function formatarCelular(celular) {
    if (!celular) return '';
    const num = String(celular).replace(/\D/g, '');
    if (num.length === 11) return `(${num.slice(0,2)}) ${num.slice(2,7)}-${num.slice(7)}`;
    if (num.length === 10) return `(${num.slice(0,2)}) ${num.slice(2,6)}-${num.slice(6)}`;
    return celular;
}

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ erro: 'Método não permitido' });
    }

    const { nome, celular } = req.body;
    if (!nome) {
        return res.status(400).json({ erro: 'O nome é obrigatório.' });
    }

    try {
        const nomeLimpo = nome.trim();
        const celularLimpo = formatarCelular(celular);

        // =========================================================
        // 1ª REGRA: BUSCA EXATA NAS 3 TABELAS
        // Para evitar que o aluno pague a pré-matrícula duas vezes
        // =========================================================
        const tabelas = ['alunos_matriculados', 'prematriculas', 'matriculas'];
        
        for (const tabela of tabelas) {
            let query = supabase.from(tabela).select('nome, celular').ilike('nome', nomeLimpo);
            
            if (celularLimpo) {
                query = query.eq('celular', celularLimpo);
            }

            const { data: matchExato } = await query;

            if (matchExato && matchExato.length > 0) {
                return res.status(200).json({
                    existe: true,
                    match_aproximado: false,
                    nome_sugerido: matchExato[0].nome
                });
            }
        }

        // =========================================================
        // 2ª REGRA: BUSCA APROXIMADA (A Mágica de Correção)
        // =========================================================
        if (celularLimpo) {
            const numsCelular = celularLimpo.replace(/\D/g, '');
            const finalCelular = numsCelular.slice(-4);
            const primeiroNome = nomeLimpo.split(' ')[0];

            if (primeiroNome.length >= 3 && finalCelular.length === 4) {
                
                for (const tabela of tabelas) {
                    const { data: matchAprox } = await supabase
                        .from(tabela)
                        .select('nome, celular')
                        .ilike('nome', `${primeiroNome}%`);

                    if (matchAprox && matchAprox.length > 0) {
                        const encontrado = matchAprox.find(a => 
                            a.celular && a.celular.replace(/\D/g, '').endsWith(finalCelular)
                        );
                        
                        if (encontrado) {
                            return res.status(200).json({
                                existe: true,
                                match_aproximado: true,
                                nome_sugerido: encontrado.nome
                            });
                        }
                    }
                }
            }
        }

        // Se passou por tudo e não achou nada
        return res.status(200).json({ existe: false });

    } catch (error) {
        console.error('Erro interno na checagem:', error);
        return res.status(500).json({ erro: 'Erro interno no servidor.' });
    }
}