<?php

namespace App\Support;

use Carbon\Carbon;

/**
 * Contas puras da retrospectiva, sobre séries diárias ['Y-m-d' => total].
 * Em empate vale o primeiro (a data mais antiga ou a primeira chave).
 */
class RecordesRetrospectiva
{
    public const PERSONAS = [
        'pilar' => ['emoji' => '🏆', 'titulo' => 'Pilar da equipe', 'descricao' => 'Ninguém resolveu mais chamados que você este ano.'],
        'maratonista' => ['emoji' => '🏃', 'titulo' => 'Maratonista', 'descricao' => 'Dia útil após dia útil, sempre tinha chamado resolvido por você.'],
        'velocista' => ['emoji' => '⚡', 'titulo' => 'Velocista', 'descricao' => 'Chamado com você não esquentava a fila: metade saiu resolvida em menos de um dia.'],
        'parceiro' => ['emoji' => '🤝', 'titulo' => 'Parceiro(a) fiel', 'descricao' => 'A TI já sabe seu nome de cor. Obrigado por confiar no suporte!'],
        'madrugador' => ['emoji' => '🌅', 'titulo' => 'Madrugador(a)', 'descricao' => 'Antes das 9h você já estava a todo vapor.'],
        'coruja' => ['emoji' => '🦉', 'titulo' => 'Coruja', 'descricao' => 'Seu horário nobre começava quando o expediente estava acabando.'],
        'explorador' => ['emoji' => '🧭', 'titulo' => 'Explorador(a)', 'descricao' => 'Você passou por um pouco de tudo: cinco ou mais motivos diferentes.'],
        'presenca' => ['emoji' => '✨', 'titulo' => 'Presença confirmada', 'descricao' => 'Você fez parte da história do suporte este ano.'],
    ];

    /** @param iterable<string> $datas datas ou datas/horas ('Y-m-d H:i:s') */
    public static function serie(iterable $datas): array
    {
        $serie = [];
        foreach ($datas as $data) {
            $dia = substr((string) $data, 0, 10);
            $serie[$dia] = ($serie[$dia] ?? 0) + 1;
        }
        ksort($serie);

        return $serie;
    }

    public static function contar(iterable $valores): array
    {
        $contagem = [];
        foreach ($valores as $valor) {
            if ($valor === null || $valor === '') {
                continue;
            }
            $contagem[$valor] = ($contagem[$valor] ?? 0) + 1;
        }

        return $contagem;
    }

    public static function pico(array $mapa): int|string|null
    {
        $melhor = null;
        $maior = 0;
        foreach ($mapa as $chave => $valor) {
            if ($valor > $maior) {
                $maior = $valor;
                $melhor = $chave;
            }
        }

        return $melhor;
    }

    public static function porMes(array $serie): array
    {
        $meses = array_fill(1, 12, 0);
        foreach ($serie as $dia => $total) {
            $meses[(int) substr($dia, 5, 2)] += $total;
        }

        return $meses;
    }

    public static function melhorDia(array $serie): ?array
    {
        ksort($serie);
        $dia = self::pico($serie);

        return $dia === null ? null : ['data' => (string) $dia, 'total' => $serie[$dia]];
    }

    public static function melhorSemana(array $serie, ?int $ano = null): ?array
    {
        $semanas = [];
        foreach ($serie as $dia => $total) {
            $segunda = Carbon::parse($dia)->startOfWeek(Carbon::MONDAY)->toDateString();
            $semanas[$segunda] = ($semanas[$segunda] ?? 0) + $total;
        }
        ksort($semanas);

        $segunda = self::pico($semanas);
        if ($segunda === null) {
            return null;
        }

        $inicio = Carbon::parse($segunda);
        $fim = $inicio->copy()->addDays(6);
        if ($ano !== null) {
            $inicio = $inicio->max(Carbon::create($ano, 1, 1));
            $fim = $fim->min(Carbon::create($ano, 12, 31));
        }

        return ['inicio' => $inicio->toDateString(), 'fim' => $fim->toDateString(), 'total' => $semanas[$segunda]];
    }

    public static function melhorMes(array $serie): ?array
    {
        $meses = self::porMes($serie);
        $mes = self::pico($meses);

        return $mes === null ? null : ['mes' => $mes, 'total' => $meses[$mes]];
    }

    /** Maior sequência de dias úteis seguidos com atividade. Fim de semana não soma nem quebra. */
    public static function maiorSequencia(array $serie): array
    {
        $melhor = ['dias' => 0, 'inicio' => null, 'fim' => null];
        $serie = array_filter($serie, fn ($total) => $total > 0);
        if ($serie === []) {
            return $melhor;
        }
        ksort($serie);

        $atual = 0;
        $inicioAtual = null;
        $ultimo = Carbon::parse(array_key_last($serie));
        for ($dia = Carbon::parse(array_key_first($serie)); $dia->lessThanOrEqualTo($ultimo); $dia->addDay()) {
            if ($dia->isWeekend()) {
                continue;
            }
            $chave = $dia->toDateString();
            if (! isset($serie[$chave])) {
                $atual = 0;
                continue;
            }
            if ($atual === 0) {
                $inicioAtual = $chave;
            }
            $atual++;
            if ($atual > $melhor['dias']) {
                $melhor = ['dias' => $atual, 'inicio' => $inicioAtual, 'fim' => $chave];
            }
        }

        return $melhor;
    }

    /**
     * Valor do meio (média dos dois do meio, se for par), com 1 casa.
     * Usada no tempo de resolução: meia dúzia de chamados parados meses
     * puxaria a média para cima e não representaria o atendimento típico.
     */
    public static function mediana(array $valores): ?float
    {
        if ($valores === []) {
            return null;
        }
        sort($valores);
        $meio = intdiv(count($valores), 2);
        $mediana = count($valores) % 2 === 1 ? $valores[$meio] : ($valores[$meio - 1] + $valores[$meio]) / 2;

        return round((float) $mediana, 1);
    }

    /** 1 = maior valor; empatados dividem a posição. */
    public static function posicao(int $valor, array $todos): int
    {
        return 1 + count(array_filter($todos, fn ($outro) => $outro > $valor));
    }

    /** "Top X%" entre todos (1º de 40 → 3). Nunca menos que 1. */
    public static function percentilTop(int $valor, array $todos): int
    {
        if ($todos === []) {
            return 100;
        }

        return max(1, (int) ceil(self::posicao($valor, $todos) / count($todos) * 100));
    }

    public static function persona(array $d): array
    {
        $chave = match (true) {
            $d['posicao'] === 1 && $d['resolvidos'] > 0 => 'pilar',
            $d['sequencia'] >= 10 => 'maratonista',
            $d['resolvidos'] >= 10 && $d['tempo_mediano_horas'] !== null && $d['tempo_mediano_horas'] <= 24 => 'velocista',
            $d['abertos'] >= 20 => 'parceiro',
            $d['hora_pico'] !== null && $d['hora_pico'] < 9 => 'madrugador',
            $d['hora_pico'] !== null && $d['hora_pico'] >= 17 => 'coruja',
            $d['motivos_distintos'] >= 5 => 'explorador',
            default => 'presenca',
        };

        return ['chave' => $chave] + self::PERSONAS[$chave];
    }
}
