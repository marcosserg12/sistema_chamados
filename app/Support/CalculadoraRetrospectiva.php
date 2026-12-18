<?php

namespace App\Support;

use Carbon\Carbon;

/**
 * Monta os números da retrospectiva a partir dos dados brutos do ano.
 * Não acessa o banco: recebe tudo pronto de RetrospectivaService::carregarBase().
 *
 * Abertos = chamados criados no ano. Resoluções = última resolução de cada
 * chamado dentro do ano, creditada a quem marcou Resolvido.
 */
class CalculadoraRetrospectiva
{
    private int $ano;
    private array $abertos;
    private array $resolucoes;
    private array $pessoas;
    private array $chat;
    private array $chatEquipe;
    private array $ocultar;

    public function __construct(array $base, array $ocultar = [])
    {
        $this->ano = (int) $base['ano'];
        $this->abertos = array_map(
            fn ($c) => ['id' => (int) $c['id'], 'solicitante' => (int) $c['solicitante']] + $c,
            $base['abertos']
        );
        $this->resolucoes = array_values(array_map(
            fn ($r) => ['id' => (int) $r['id'], 'resolvedor' => (int) $r['resolvedor'], 'solicitante' => (int) $r['solicitante']] + $r,
            array_filter($base['resolucoes'], fn ($r) => $r['resolvedor'] !== null)
        ));
        $this->pessoas = $base['pessoas'];
        $this->chat = $base['chat'] ?? [];
        $this->chatEquipe = $base['chat_equipe'] ?? [];
        $this->ocultar = array_map('intval', $ocultar);
    }

    public function geral(): array
    {
        $serieAbertos = RecordesRetrospectiva::serie(array_column($this->abertos, 'aberto_em'));
        $serieResolvidos = RecordesRetrospectiva::serie(array_column($this->resolucoes, 'resolvido_em'));

        $idsResolvidos = array_flip(array_column($this->resolucoes, 'id'));
        $abertosResolvidos = count(array_filter($this->abertos, fn ($c) => isset($idsResolvidos[$c['id']])));

        $mes = RecordesRetrospectiva::melhorMes($serieAbertos);
        $semana = RecordesRetrospectiva::melhorSemana($serieAbertos, $this->ano);
        $dia = RecordesRetrospectiva::melhorDia($serieResolvidos);

        return [
            'totais' => [
                'abertos' => count($this->abertos),
                'resolvidos' => count($this->resolucoes),
                'percentual_resolvidos' => $this->percentual($abertosResolvidos, count($this->abertos)),
                'tempo_mediano_horas' => $this->tempoMediano($this->resolucoes),
                'percentual_em_24h' => $this->percentual(
                    count(array_filter($this->resolucoes, fn ($r) => $this->horas($r) <= 24)),
                    count($this->resolucoes)
                ),
                'mensagens_chat' => array_sum($this->chat),
                'solicitantes' => count(array_unique(array_column($this->abertos, 'solicitante'))),
                'dias_com_chamado' => count($serieAbertos),
            ],
            'por_mes' => array_values(RecordesRetrospectiva::porMes($serieAbertos)),
            'podio_tecnicos' => $this->ranking(array_column($this->resolucoes, 'resolvedor')),
            'top_solicitantes' => array_slice($this->ranking(array_column($this->abertos, 'solicitante')), 0, 3),
            'mes_campeao' => $mes === null ? null : $mes + [
                'responsaveis' => $this->responsaveisPorAbertura(fn (string $dia) => (int) substr($dia, 5, 2) === $mes['mes']),
            ],
            'semana_campea' => $semana === null ? null : $semana + [
                'responsaveis' => $this->responsaveisPorAbertura(fn (string $dia) => $dia >= $semana['inicio'] && $dia <= $semana['fim']),
            ],
            'dia_recorde' => $dia === null ? null : $dia + [
                'pessoas' => $this->ranking(array_column(
                    array_filter($this->resolucoes, fn ($r) => str_starts_with($r['resolvido_em'], $dia['data'])),
                    'resolvedor'
                )),
            ],
            'hora_pico' => RecordesRetrospectiva::pico($this->porHora($this->abertos, 'aberto_em')),
            'dia_semana_pico' => RecordesRetrospectiva::pico($this->porDiaDaSemana($this->abertos, 'aberto_em')),
            'motivo_do_ano' => $this->campeao(array_column($this->abertos, 'motivo')),
            'empresa_do_ano' => $this->campeao(array_column($this->abertos, 'empresa')),
            'localizacao_do_ano' => $this->campeao(array_column($this->abertos, 'localizacao')),
            'contribuicoes' => $serieAbertos,
        ];
    }

    public function pessoal(int $id): array
    {
        $abertos = array_values(array_filter($this->abertos, fn ($c) => $c['solicitante'] === $id));
        $resolvidos = array_values(array_filter($this->resolucoes, fn ($r) => $r['resolvedor'] === $id));
        $resolvidosDele = array_values(array_filter($this->resolucoes, fn ($r) => $r['solicitante'] === $id));

        $abriu = $abertos === [] ? null : $this->blocoAbriu($id, $abertos, $resolvidosDele);
        $resolveu = $resolvidos === [] ? null : $this->blocoResolveu($id, $resolvidos);

        $persona = null;
        if ($abriu !== null || $resolveu !== null) {
            $persona = RecordesRetrospectiva::persona([
                'posicao' => $resolveu['posicao'] ?? null,
                'resolvidos' => count($resolvidos),
                'tempo_mediano_horas' => $resolveu['tempo_mediano_horas'] ?? null,
                'sequencia' => $resolveu['sequencia']['dias'] ?? 0,
                'hora_pico' => $resolveu['hora_que_mais_fecha'] ?? $abriu['hora_favorita'] ?? null,
                'abertos' => count($abertos),
                'motivos_distintos' => count(RecordesRetrospectiva::contar(
                    array_merge(array_column($abertos, 'motivo'), array_column($resolvidos, 'motivo'))
                )),
            ]);
        }

        return [
            'abriu' => $abriu,
            'resolveu' => $resolveu,
            'mensagens_chat' => (int) ($this->chat[$id] ?? 0),
            'mensagens_equipe' => (int) ($this->chatEquipe[$id] ?? 0),
            'persona' => $persona,
            'contribuicoes' => RecordesRetrospectiva::serie(
                array_merge(array_column($abertos, 'aberto_em'), array_column($resolvidos, 'resolvido_em'))
            ),
        ];
    }

    private function blocoAbriu(int $id, array $abertos, array $resolvidosDele): array
    {
        $serie = RecordesRetrospectiva::serie(array_column($abertos, 'aberto_em'));
        $totaisPorSolicitante = array_values(RecordesRetrospectiva::contar(array_column($this->abertos, 'solicitante')));

        $maisRapido = null;
        foreach ($resolvidosDele as $r) {
            $horas = $this->horas($r);
            if ($maisRapido === null || $horas < $maisRapido['horas']) {
                $maisRapido = ['id' => $r['id'], 'titulo' => $r['titulo'], 'horas' => round($horas, 2)];
            }
        }

        $motivo = $this->campeao(array_column($abertos, 'motivo'));
        if ($motivo !== null) {
            $exemplo = array_values(array_filter($abertos, fn ($c) => (string) $c['motivo'] === $motivo['nome']))[0];
            $motivo['categoria'] = $exemplo['categoria'];
        }

        $anjos = $this->ranking(array_column(array_filter($resolvidosDele, fn ($r) => $r['resolvedor'] !== $id), 'resolvedor'));

        return [
            'total' => count($abertos),
            'top_percentual' => RecordesRetrospectiva::percentilTop(count($abertos), $totaisPorSolicitante),
            'mes_favorito' => RecordesRetrospectiva::melhorMes($serie),
            'dia_semana_favorito' => RecordesRetrospectiva::pico($this->porDiaDaSemana($abertos, 'aberto_em')),
            'hora_favorita' => RecordesRetrospectiva::pico($this->porHora($abertos, 'aberto_em')),
            'motivo_campeao' => $motivo,
            'anjo_da_guarda' => $anjos[0] ?? null,
            'resolvidos' => count($resolvidosDele),
            'tempo_mediano_horas' => $this->tempoMediano($resolvidosDele),
            'mais_rapido' => $maisRapido,
            'por_mes' => array_values(RecordesRetrospectiva::porMes($serie)),
        ];
    }

    private function blocoResolveu(int $id, array $resolvidos): array
    {
        $serie = RecordesRetrospectiva::serie(array_column($resolvidos, 'resolvido_em'));
        $ranking = $this->ranking(array_column($this->resolucoes, 'resolvedor'));

        $posicao = null;
        foreach ($ranking as $pessoa) {
            if ($pessoa['id'] === $id) {
                $posicao = RecordesRetrospectiva::posicao($pessoa['total'], array_column($ranking, 'total'));
                break;
            }
        }

        $clientes = $this->ranking(array_column(array_filter($resolvidos, fn ($r) => $r['solicitante'] !== $id), 'solicitante'));

        return [
            'total' => count($resolvidos),
            'posicao' => $posicao,
            'total_equipe' => count($ranking),
            'dias_ativos' => count($serie),
            'dia_recorde' => RecordesRetrospectiva::melhorDia($serie),
            'semana_campea' => RecordesRetrospectiva::melhorSemana($serie, $this->ano),
            'mes_campeao' => RecordesRetrospectiva::melhorMes($serie),
            'sequencia' => RecordesRetrospectiva::maiorSequencia($serie),
            'tempo_mediano_horas' => $this->tempoMediano($resolvidos),
            'especialidade' => $this->campeao(array_column($resolvidos, 'motivo')),
            'quem_mais_pediu' => $clientes[0] ?? null,
            'empresa_mais_atendida' => $this->campeao(array_column($resolvidos, 'empresa')),
            'hora_que_mais_fecha' => RecordesRetrospectiva::pico($this->porHora($resolvidos, 'resolvido_em')),
            'pessoas_atendidas' => count(array_unique(array_column($resolvidos, 'solicitante'))),
            'por_mes' => array_values(RecordesRetrospectiva::porMes($serie)),
        ];
    }

    /** Quem mais resolveu os chamados abertos no ano cujo dia de abertura passa no filtro (top 3). */
    private function responsaveisPorAbertura(callable $filtroDia): array
    {
        $prefixoAno = $this->ano.'-';
        $resolucoes = array_filter(
            $this->resolucoes,
            fn ($r) => str_starts_with($r['aberto_em'], $prefixoAno) && $filtroDia(substr($r['aberto_em'], 0, 10))
        );

        return array_slice($this->ranking(array_column($resolucoes, 'resolvedor')), 0, 3);
    }

    /** Pessoas por quantidade (maior primeiro; empate em ordem alfabética), sem os ocultos. */
    private function ranking(array $ids): array
    {
        $ids = array_filter($ids, fn ($id) => ! in_array((int) $id, $this->ocultar, true));

        $lista = [];
        foreach (RecordesRetrospectiva::contar($ids) as $id => $total) {
            $lista[] = $this->pessoa((int) $id) + ['total' => $total];
        }
        usort($lista, fn ($a, $b) => [$b['total'], $a['nome']] <=> [$a['total'], $b['nome']]);

        return $lista;
    }

    private function pessoa(int $id): array
    {
        return [
            'id' => $id,
            'nome' => $this->pessoas[$id]['nome'] ?? "Usuário #{$id}",
            'foto' => $this->pessoas[$id]['foto'] ?? null,
        ];
    }

    private function campeao(array $valores): ?array
    {
        $contagem = RecordesRetrospectiva::contar($valores);
        $nome = RecordesRetrospectiva::pico($contagem);

        return $nome === null ? null : ['nome' => (string) $nome, 'total' => $contagem[$nome]];
    }

    private function porHora(array $linhas, string $campo): array
    {
        $contagem = RecordesRetrospectiva::contar(array_map(fn ($l) => (int) substr($l[$campo], 11, 2), $linhas));
        ksort($contagem);

        return $contagem;
    }

    private function porDiaDaSemana(array $linhas, string $campo): array
    {
        $contagem = RecordesRetrospectiva::contar(array_map(fn ($l) => Carbon::parse($l[$campo])->dayOfWeekIso, $linhas));
        ksort($contagem);

        return $contagem;
    }

    /** Horas corridas da abertura até a resolução. */
    private function horas(array $resolucao): float
    {
        return max(0, strtotime($resolucao['resolvido_em']) - strtotime($resolucao['aberto_em'])) / 3600;
    }

    private function tempoMediano(array $resolucoes): ?float
    {
        return RecordesRetrospectiva::mediana(array_map(fn ($r) => $this->horas($r), $resolucoes));
    }

    private function percentual(int $parte, int $todo): int
    {
        return $todo === 0 ? 0 : (int) round($parte / $todo * 100);
    }
}
