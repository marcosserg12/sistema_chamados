<?php

namespace App\Support;

use Carbon\Carbon;

/**
 * Quando a retrospectiva fica no ar e qual ano ela mostra.
 *
 * A janela abre no fim de um ano (ex.: 15/12) e fecha no começo do seguinte
 * (ex.: 20/01, inclusive). Em dezembro mostra o ano corrente; em janeiro, o
 * anterior. Supõe que o fechamento vem antes da abertura no calendário.
 */
class JanelaRetrospectiva
{
    public function __construct(
        private int $mesAbre,
        private int $diaAbre,
        private int $mesFecha,
        private int $diaFecha,
    ) {}

    public static function doConfig(): self
    {
        $abre = config('retrospectiva.abre');
        $fecha = config('retrospectiva.fecha');

        return new self($abre['mes'], $abre['dia'], $fecha['mes'], $fecha['dia']);
    }

    public function anoExibido(Carbon $hoje): ?int
    {
        $abertura = Carbon::create($hoje->year, $this->mesAbre, $this->diaAbre, 0, 0, 0, $hoje->getTimezone());
        if ($hoje->greaterThanOrEqualTo($abertura)) {
            return $hoje->year;
        }

        $fechamento = Carbon::create($hoje->year, $this->mesFecha, $this->diaFecha, 0, 0, 0, $hoje->getTimezone())->endOfDay();
        if ($hoje->lessThanOrEqualTo($fechamento)) {
            return $hoje->year - 1;
        }

        return null;
    }

    public function aberta(Carbon $hoje): bool
    {
        return $this->anoExibido($hoje) !== null;
    }

    /** Último dia no ar, para os textos ("disponível até 20/01"). */
    public function fechamento(): string
    {
        return sprintf('%02d/%02d', $this->diaFecha, $this->mesFecha);
    }

    /** O ano já terminou? (enquanto não, os números ainda mudam) */
    public static function anoFechado(int $ano, Carbon $hoje): bool
    {
        return $hoje->year > $ano;
    }
}
