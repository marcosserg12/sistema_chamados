<?php

namespace Tests\Unit;

use App\Support\CalculadoraRetrospectiva;
use Tests\TestCase;

class CalculadoraRetrospectivaTest extends TestCase
{
    private function base(): array
    {
        $aberto = fn ($id, $sol, $em, $motivo, $categoria, $empresa, $loc) => [
            'id' => $id, 'solicitante' => $sol, 'aberto_em' => $em, 'titulo' => "Chamado $id",
            'motivo' => $motivo, 'categoria' => $categoria, 'empresa' => $empresa, 'localizacao' => $loc,
        ];
        $resolvido = fn ($id, $quem, $em, $abertoEm, $sol, $motivo, $empresa) => [
            'id' => $id, 'resolvedor' => $quem, 'resolvido_em' => $em, 'aberto_em' => $abertoEm,
            'solicitante' => $sol, 'titulo' => "Chamado $id", 'motivo' => $motivo, 'empresa' => $empresa,
        ];

        return [
            'ano' => 2026,
            'abertos' => [
                $aberto(1, 1, '2026-03-02 08:30:00', 'Gerencial', 'Sistemas', 'Matriz', 'Sede'),     // seg
                $aberto(2, 1, '2026-03-03 08:45:00', 'Gerencial', 'Sistemas', 'Matriz', 'Sede'),     // ter
                $aberto(3, 1, '2026-03-04 14:00:00', 'Impressora', 'Equipamentos', 'Matriz', 'Sede'), // qua
                $aberto(4, 2, '2026-05-11 10:00:00', 'Gerencial', 'Sistemas', 'Filial', 'Loja'),     // seg
                $aberto(5, 54, '2026-03-05 09:00:00', 'Liberação', 'Sistemas', 'Matriz', 'Sede'),    // qui, conta oculta
            ],
            'resolucoes' => [
                $resolvido(99, 11, '2026-01-02 09:00:00', '2025-12-30 09:00:00', 2, 'Liberação', 'Filial'), // 72h
                $resolvido(1, 10, '2026-03-02 10:30:00', '2026-03-02 08:30:00', 1, 'Gerencial', 'Matriz'),  // 2h
                $resolvido(2, 10, '2026-03-03 20:45:00', '2026-03-03 08:45:00', 1, 'Gerencial', 'Matriz'),  // 12h
                $resolvido(3, 11, '2026-03-06 14:00:00', '2026-03-04 14:00:00', 1, 'Impressora', 'Matriz'), // 48h
                $resolvido(4, 10, '2026-05-11 11:00:00', '2026-05-11 10:00:00', 2, 'Gerencial', 'Filial'),  // 1h
                $resolvido(5, null, '2026-03-05 10:00:00', '2026-03-05 09:00:00', 54, 'Liberação', 'Matriz'), // sem autor: ignorado
            ],
            'pessoas' => [
                1 => ['nome' => 'Ana Souza', 'foto' => null],
                2 => ['nome' => 'Bruno Lima', 'foto' => 'profiles/b.jpg'],
                10 => ['nome' => 'Téo Martins', 'foto' => null],
                11 => ['nome' => 'Lia Rocha', 'foto' => null],
                54 => ['nome' => 'Usuario Adm', 'foto' => null],
            ],
            'chat' => [1 => 7, 10 => 20],
            'chat_equipe' => [10 => 50],
        ];
    }

    private function calculadora(): CalculadoraRetrospectiva
    {
        return new CalculadoraRetrospectiva($this->base(), [54]);
    }

    public function test_totais_da_geral(): void
    {
        $totais = $this->calculadora()->geral()['totais'];

        $this->assertSame(5, $totais['abertos']);
        $this->assertSame(5, $totais['resolvidos']);
        $this->assertSame(80, $totais['percentual_resolvidos']); // 4 dos 5 abertos no ano
        $this->assertSame(12.0, $totais['tempo_mediano_horas']); // mediana de 1, 2, 12, 48, 72
        $this->assertSame(60, $totais['percentual_em_24h']);     // 1h, 2h e 12h
        $this->assertSame(27, $totais['mensagens_chat']);
        $this->assertSame(3, $totais['solicitantes']);
        $this->assertSame(5, $totais['dias_com_chamado']);
    }

    public function test_rankings_da_geral_escondem_a_conta_oculta(): void
    {
        $geral = $this->calculadora()->geral();

        $this->assertSame(
            [['id' => 10, 'nome' => 'Téo Martins', 'foto' => null, 'total' => 3], ['id' => 11, 'nome' => 'Lia Rocha', 'foto' => null, 'total' => 2]],
            $geral['podio_tecnicos']
        );
        $this->assertSame([1, 2], array_column($geral['top_solicitantes'], 'id'));
        $this->assertSame([3, 1], array_column($geral['top_solicitantes'], 'total'));
    }

    public function test_mes_semana_e_dia_recorde_da_geral(): void
    {
        $geral = $this->calculadora()->geral();

        $this->assertSame(3, $geral['mes_campeao']['mes']);
        $this->assertSame(4, $geral['mes_campeao']['total']);
        $this->assertSame([[10, 2], [11, 1]], array_map(fn ($p) => [$p['id'], $p['total']], $geral['mes_campeao']['responsaveis']));

        $this->assertSame('2026-03-02', $geral['semana_campea']['inicio']);
        $this->assertSame('2026-03-08', $geral['semana_campea']['fim']);
        $this->assertSame(4, $geral['semana_campea']['total']);
        $this->assertSame([10, 11], array_column($geral['semana_campea']['responsaveis'], 'id'));

        // Todos os dias têm 1 resolução: vale o primeiro.
        $this->assertSame('2026-01-02', $geral['dia_recorde']['data']);
        $this->assertSame([11], array_column($geral['dia_recorde']['pessoas'], 'id'));

        $this->assertSame([0, 0, 4, 0, 1, 0, 0, 0, 0, 0, 0, 0], $geral['por_mes']);
    }

    public function test_picos_e_campeoes_da_geral(): void
    {
        $geral = $this->calculadora()->geral();

        $this->assertSame(8, $geral['hora_pico']);
        $this->assertSame(1, $geral['dia_semana_pico']); // segunda
        $this->assertSame(['nome' => 'Gerencial', 'total' => 3], $geral['motivo_do_ano']);
        $this->assertSame(['nome' => 'Matriz', 'total' => 4], $geral['empresa_do_ano']);
        $this->assertSame(['nome' => 'Sede', 'total' => 4], $geral['localizacao_do_ano']);
        $this->assertCount(5, $geral['contribuicoes']);
    }

    public function test_pessoal_de_quem_abre(): void
    {
        $ana = $this->calculadora()->pessoal(1);
        $abriu = $ana['abriu'];

        $this->assertNull($ana['resolveu']);
        $this->assertSame(3, $abriu['total']);
        $this->assertSame(34, $abriu['top_percentual']); // 1ª de 3
        $this->assertSame(['mes' => 3, 'total' => 3], $abriu['mes_favorito']);
        $this->assertSame(8, $abriu['hora_favorita']);
        $this->assertSame(1, $abriu['dia_semana_favorito']);
        $this->assertSame(['nome' => 'Gerencial', 'total' => 2, 'categoria' => 'Sistemas'], $abriu['motivo_campeao']);
        $this->assertSame(['id' => 10, 'nome' => 'Téo Martins', 'foto' => null, 'total' => 2], $abriu['anjo_da_guarda']);
        $this->assertSame(3, $abriu['resolvidos']);
        $this->assertSame(12.0, $abriu['tempo_mediano_horas']); // mediana de 2, 12, 48
        $this->assertSame(['id' => 1, 'titulo' => 'Chamado 1', 'horas' => 2.0], $abriu['mais_rapido']);
        $this->assertSame(7, $ana['mensagens_chat']);
        $this->assertSame('madrugador', $ana['persona']['chave']);
        $this->assertSame(['2026-03-02' => 1, '2026-03-03' => 1, '2026-03-04' => 1], $ana['contribuicoes']);
    }

    public function test_pessoal_de_quem_resolve(): void
    {
        $teo = $this->calculadora()->pessoal(10);
        $resolveu = $teo['resolveu'];

        $this->assertNull($teo['abriu']);
        $this->assertSame(3, $resolveu['total']);
        $this->assertSame(1, $resolveu['posicao']);
        $this->assertSame(2, $resolveu['total_equipe']);
        $this->assertSame(3, $resolveu['dias_ativos']);
        $this->assertSame(['data' => '2026-03-02', 'total' => 1], $resolveu['dia_recorde']);
        $this->assertSame(['inicio' => '2026-03-02', 'fim' => '2026-03-08', 'total' => 2], $resolveu['semana_campea']);
        $this->assertSame(['mes' => 3, 'total' => 2], $resolveu['mes_campeao']);
        $this->assertSame(['dias' => 2, 'inicio' => '2026-03-02', 'fim' => '2026-03-03'], $resolveu['sequencia']);
        $this->assertSame(2.0, $resolveu['tempo_mediano_horas']); // mediana de 1, 2, 12
        $this->assertSame(['nome' => 'Gerencial', 'total' => 3], $resolveu['especialidade']);
        $this->assertSame(1, $resolveu['quem_mais_pediu']['id']);
        $this->assertSame(2, $resolveu['quem_mais_pediu']['total']);
        $this->assertSame(['nome' => 'Matriz', 'total' => 2], $resolveu['empresa_mais_atendida']);
        $this->assertSame(10, $resolveu['hora_que_mais_fecha']);
        $this->assertSame(2, $resolveu['pessoas_atendidas']);
        $this->assertSame(50, $teo['mensagens_equipe']);
        $this->assertSame('pilar', $teo['persona']['chave']);
    }

    public function test_segundo_lugar_sem_destaque_vira_presenca(): void
    {
        $lia = $this->calculadora()->pessoal(11);

        $this->assertSame(2, $lia['resolveu']['posicao']);
        $this->assertSame('presenca', $lia['persona']['chave']);
    }

    public function test_pessoal_sem_atividade(): void
    {
        $ninguem = $this->calculadora()->pessoal(999);

        $this->assertNull($ninguem['abriu']);
        $this->assertNull($ninguem['resolveu']);
        $this->assertNull($ninguem['persona']);
        $this->assertSame([], $ninguem['contribuicoes']);
        $this->assertSame(0, $ninguem['mensagens_chat']);
    }

    public function test_conta_oculta_nao_tem_posicao(): void
    {
        $base = $this->base();
        $base['resolucoes'][] = [
            'id' => 50, 'resolvedor' => 54, 'resolvido_em' => '2026-06-01 10:00:00', 'aberto_em' => '2026-06-01 09:00:00',
            'solicitante' => 2, 'titulo' => 'Chamado 50', 'motivo' => 'Gerencial', 'empresa' => 'Filial',
        ];

        $oculto = (new CalculadoraRetrospectiva($base, [54]))->pessoal(54);

        $this->assertSame(1, $oculto['resolveu']['total']);
        $this->assertNull($oculto['resolveu']['posicao']);
    }
}
