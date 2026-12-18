<?php

namespace Tests\Unit;

use App\Support\JanelaRetrospectiva;
use Carbon\Carbon;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class JanelaRetrospectivaTest extends TestCase
{
    public static function datas(): array
    {
        return [
            'véspera da abertura' => ['2026-12-14 23:59:59', null],
            'abertura' => ['2026-12-15 00:00:00', 2026],
            'último dia do ano' => ['2026-12-31 23:59:59', 2026],
            'primeiro dia do ano seguinte' => ['2027-01-01 00:00:00', 2026],
            'último dia da janela' => ['2027-01-20 23:59:59', 2026],
            'dia seguinte ao fechamento' => ['2027-01-21 00:00:00', null],
            'meio do ano' => ['2027-07-10 12:00:00', null],
        ];
    }

    #[DataProvider('datas')]
    public function test_ano_exibido(string $hoje, ?int $esperado): void
    {
        $janela = new JanelaRetrospectiva(12, 15, 1, 20);

        $this->assertSame($esperado, $janela->anoExibido(Carbon::parse($hoje)));
        $this->assertSame($esperado !== null, $janela->aberta(Carbon::parse($hoje)));
    }

    public function test_le_as_datas_do_config(): void
    {
        config([
            'retrospectiva.abre' => ['mes' => 12, 'dia' => 1],
            'retrospectiva.fecha' => ['mes' => 1, 'dia' => 5],
        ]);

        $janela = JanelaRetrospectiva::doConfig();

        $this->assertSame(2026, $janela->anoExibido(Carbon::parse('2026-12-01 08:00:00')));
        $this->assertNull($janela->anoExibido(Carbon::parse('2027-01-06 08:00:00')));
        $this->assertSame('05/01', $janela->fechamento());
    }

    public function test_ano_fechado_so_depois_da_virada(): void
    {
        $this->assertFalse(JanelaRetrospectiva::anoFechado(2026, Carbon::parse('2026-12-31 23:59:59')));
        $this->assertTrue(JanelaRetrospectiva::anoFechado(2026, Carbon::parse('2027-01-01 00:00:00')));
    }
}
