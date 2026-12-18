<?php

namespace Tests\Unit;

use App\Support\RecordesRetrospectiva as R;
use Tests\TestCase;

class RecordesRetrospectivaTest extends TestCase
{
    public function test_serie_agrupa_por_dia_e_ordena(): void
    {
        $serie = R::serie(['2026-03-02 15:00:00', '2026-01-10 08:00:00', '2026-03-02 09:00:00']);

        $this->assertSame(['2026-01-10' => 1, '2026-03-02' => 2], $serie);
    }

    public function test_contar_ignora_vazios(): void
    {
        $this->assertSame(['a' => 2, 'b' => 1], R::contar(['a', null, 'b', '', 'a']));
    }

    public function test_pico_empate_fica_com_o_primeiro_e_vazio_e_null(): void
    {
        $this->assertSame('b', R::pico(['a' => 1, 'b' => 3, 'c' => 3]));
        $this->assertNull(R::pico([]));
        $this->assertNull(R::pico(['a' => 0]));
    }

    public function test_melhor_dia(): void
    {
        $this->assertSame(['data' => '2026-02-01', 'total' => 4], R::melhorDia(['2026-01-05' => 2, '2026-02-01' => 4, '2026-03-01' => 4]));
        $this->assertNull(R::melhorDia([]));
    }

    public function test_melhor_semana_soma_segunda_a_domingo(): void
    {
        // Semana de 02/03 (seg) a 08/03 (dom): 2 + 1 + 3 = 6. Semana de 09/03: 5.
        $serie = ['2026-03-02' => 2, '2026-03-04' => 1, '2026-03-08' => 3, '2026-03-09' => 5];

        $this->assertSame(['inicio' => '2026-03-02', 'fim' => '2026-03-08', 'total' => 6], R::melhorSemana($serie));
    }

    public function test_melhor_semana_corta_nos_limites_do_ano(): void
    {
        // 01/01/2026 é quinta: a semana começa em 29/12/2025, mas mostra a partir de 01/01.
        $this->assertSame(['inicio' => '2026-01-01', 'fim' => '2026-01-04', 'total' => 3], R::melhorSemana(['2026-01-02' => 3], 2026));
        // 31/12/2026 é quinta: a semana termina em 03/01/2027, mas mostra até 31/12.
        $this->assertSame(['inicio' => '2026-12-28', 'fim' => '2026-12-31', 'total' => 2], R::melhorSemana(['2026-12-31' => 2], 2026));
    }

    public function test_por_mes_e_melhor_mes(): void
    {
        $serie = ['2026-01-05' => 2, '2026-04-01' => 3, '2026-04-20' => 1];

        $this->assertSame([1 => 2, 2 => 0, 3 => 0, 4 => 4, 5 => 0, 6 => 0, 7 => 0, 8 => 0, 9 => 0, 10 => 0, 11 => 0, 12 => 0], R::porMes($serie));
        $this->assertSame(['mes' => 4, 'total' => 4], R::melhorMes($serie));
        $this->assertNull(R::melhorMes([]));
    }

    public function test_sequencia_pula_fim_de_semana_e_quebra_em_dia_util_vazio(): void
    {
        // Qui 05/03, sex 06/03, (sáb/dom), seg 09/03, ter 10/03 = 4 dias úteis seguidos.
        // Qua 11/03 vazio quebra; qui 12/03 começa outra de 1.
        $serie = ['2026-03-05' => 1, '2026-03-06' => 2, '2026-03-07' => 1, '2026-03-09' => 1, '2026-03-10' => 1, '2026-03-12' => 1];

        $this->assertSame(['dias' => 4, 'inicio' => '2026-03-05', 'fim' => '2026-03-10'], R::maiorSequencia($serie));
        $this->assertSame(['dias' => 0, 'inicio' => null, 'fim' => null], R::maiorSequencia([]));
    }

    public function test_posicao_e_percentil(): void
    {
        $todos = [40, 10, 10, 5];

        $this->assertSame(1, R::posicao(40, $todos));
        $this->assertSame(2, R::posicao(10, $todos));
        $this->assertSame(25, R::percentilTop(40, $todos));
        $this->assertSame(50, R::percentilTop(10, $todos));
        $this->assertSame(1, R::percentilTop(500, array_fill(0, 200, 1)));
    }

    public function test_mediana(): void
    {
        $this->assertSame(12.0, R::mediana([48, 1, 12, 72, 2]));
        $this->assertSame(7.5, R::mediana([10, 5]));
        $this->assertNull(R::mediana([]));
    }

    private function dados(array $sobrescrever = []): array
    {
        return $sobrescrever + [
            'posicao' => null, 'resolvidos' => 0, 'tempo_mediano_horas' => null, 'sequencia' => 0,
            'hora_pico' => 10, 'abertos' => 3, 'motivos_distintos' => 1,
        ];
    }

    public function test_persona_por_ordem_de_prioridade(): void
    {
        $this->assertSame('pilar', R::persona($this->dados(['posicao' => 1, 'resolvidos' => 50, 'sequencia' => 30]))['chave']);
        $this->assertSame('maratonista', R::persona($this->dados(['posicao' => 2, 'resolvidos' => 50, 'sequencia' => 10]))['chave']);
        $this->assertSame('velocista', R::persona($this->dados(['resolvidos' => 10, 'tempo_mediano_horas' => 24.0]))['chave']);
        $this->assertSame('parceiro', R::persona($this->dados(['abertos' => 20, 'hora_pico' => 8]))['chave']);
        $this->assertSame('madrugador', R::persona($this->dados(['hora_pico' => 8]))['chave']);
        $this->assertSame('coruja', R::persona($this->dados(['hora_pico' => 17]))['chave']);
        $this->assertSame('explorador', R::persona($this->dados(['motivos_distintos' => 5]))['chave']);
        $this->assertSame('presenca', R::persona($this->dados())['chave']);
    }

    public function test_persona_traz_textos(): void
    {
        $persona = R::persona($this->dados());

        $this->assertSame(['chave', 'emoji', 'titulo', 'descricao'], array_keys($persona));
        $this->assertNotSame('', $persona['titulo']);
    }
}
