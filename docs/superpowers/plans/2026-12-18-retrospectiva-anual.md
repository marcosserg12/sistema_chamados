# Retrospectiva Anual Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Retrospectiva de fim de ano em stories (pessoal + geral) em `/retrospectiva`, no ar de 15/12 a 20/01, repetindo sozinha todo ano.

**Architecture:** O banco é só lido. `RetrospectivaService` carrega os chamados abertos e as resoluções do ano em poucas consultas e entrega os dados a `CalculadoraRetrospectiva`, uma classe pura e testada que monta os números. O resultado fica em cache. `JanelaRetrospectiva`, também pura, decide se a página está aberta e qual ano ela mostra. No frontend, uma página Inertia em tela cheia (fora do AppLayout) usa um `StoryPlayer` próprio, framer-motion e SVG/canvas, sem dependências novas.

**Tech Stack:** Laravel 12, Inertia 2, React 18, Tailwind 3, framer-motion 12, lucide-react, PHPUnit 11.

**Spec:** `docs/superpowers/specs/2026-12-18-retrospectiva-anual-design.md`

## Global Constraints

- Nenhuma migration e nenhuma escrita no banco. O `.env` local aponta para um banco remoto: nas verificações manuais, use `config(['cache.default' => 'array'])` ou `CACHE_STORE=array`.
- Nenhuma dependência nova (npm ou composer).
- Janela: abre em 15/12 e fecha em 20/01, inclusive (`config/retrospectiva.php`).
- "Resolvido" = registro `st_status = 9` no histórico, contado uma vez por chamado pela última resolução do ano, creditado a `h.id_usuario`. Cancelado não conta.
- Conta oculta dos rankings: `[54]`.
- Textos em português do Brasil; títulos neutros em gênero ("Madrugador(a)", "Parceiro(a) fiel", "Explorador(a)").
- `prefers-reduced-motion`: sem contagem animada, sem fogos e sem avanço automático.
- Commits só quando o usuário pedir. Os passos "Commit" abaixo valem só nesse caso.
- Testes: `php artisan test --testsuite=Unit` (o phpunit.xml usa sqlite em memória e cache array).

## File Structure

| Arquivo | Responsabilidade |
|---|---|
| `config/retrospectiva.php` (novo) | Janela, ocultos, tempos de cache |
| `app/Support/JanelaRetrospectiva.php` (novo) | Aberta? Qual ano? Ano fechado? |
| `app/Support/RecordesRetrospectiva.php` (novo) | Funções puras sobre séries diárias + persona |
| `app/Support/CalculadoraRetrospectiva.php` (novo) | Números da geral e da pessoal a partir dos dados brutos |
| `app/Services/RetrospectivaService.php` (novo) | Consultas + cache |
| `app/Http/Controllers/RetrospectivaController.php` (novo) | Rota `/retrospectiva` |
| `routes/web.php` | Rota |
| `app/Http/Middleware/HandleInertiaRequests.php` | Prop compartilhada `retrospectiva` |
| `resources/css/app.css` | Keyframe `retro-progresso` |
| `resources/js/Components/retrospectiva/formato.js` (novo) | Formatação (meses, horas, nomes) |
| `resources/js/Components/retrospectiva/Pessoa.jsx` (novo) | Foto/iniciais |
| `resources/js/Components/retrospectiva/ContagemAnimada.jsx` (novo) | Número contando |
| `resources/js/Components/retrospectiva/GraficoContribuicoes.jsx` (novo) | Quadradinhos estilo GitHub |
| `resources/js/Components/retrospectiva/Fogos.jsx` (novo) | Fogos em canvas |
| `resources/js/Components/retrospectiva/StoryPlayer.jsx` (novo) | Player de stories |
| `resources/js/Components/retrospectiva/Slide.jsx` (novo) | Peças de slide (título, número, barras, pódio, final) |
| `resources/js/Components/retrospectiva/slidesPessoal.jsx` (novo) | Lista de slides da pessoal |
| `resources/js/Components/retrospectiva/slidesGeral.jsx` (novo) | Lista de slides da geral |
| `resources/js/Pages/Retrospectiva.jsx` (novo) | Tela inicial + player |
| `resources/js/Components/retrospectiva/ConviteRetrospectiva.jsx` (novo) | Modal-convite |
| `resources/js/Layouts/AppLayout.jsx` | Item no menu + convite |
| `tests/Unit/JanelaRetrospectivaTest.php` (novo) | Janela |
| `tests/Unit/RecordesRetrospectivaTest.php` (novo) | Recordes e persona |
| `tests/Unit/CalculadoraRetrospectivaTest.php` (novo) | Geral e pessoal com dados de exemplo |
| `README.md` | Seção da retrospectiva |

---

### Task 1: Janela da retrospectiva

**Files:**
- Create: `config/retrospectiva.php`
- Create: `app/Support/JanelaRetrospectiva.php`
- Test: `tests/Unit/JanelaRetrospectivaTest.php`

**Interfaces:**
- Produces: `JanelaRetrospectiva::doConfig(): self`, `->anoExibido(Carbon $hoje): ?int`, `->aberta(Carbon $hoje): bool`, `->fechamento(): string` ("20/01"), `JanelaRetrospectiva::anoFechado(int $ano, Carbon $hoje): bool`; config keys `retrospectiva.abre`, `retrospectiva.fecha`, `retrospectiva.ocultar`, `retrospectiva.cache_minutos`, `retrospectiva.cache_minutos_fechado`.

- [ ] **Step 1: Write the failing test** — `tests/Unit/JanelaRetrospectivaTest.php`

```php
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `php artisan test tests/Unit/JanelaRetrospectivaTest.php`
Expected: FAIL with `Class "App\Support\JanelaRetrospectiva" not found`

- [ ] **Step 3: Write the config** — `config/retrospectiva.php`

```php
<?php

/*
|--------------------------------------------------------------------------
| Retrospectiva do ano (/retrospectiva)
|--------------------------------------------------------------------------
|
| Fica no ar do dia `abre` (fim do ano) até o dia `fecha` (começo do ano
| seguinte), inclusive. Em dezembro mostra o ano corrente; em janeiro, o
| anterior. Repete todo ano sozinha.
|
*/

return [

    'abre' => ['mes' => 12, 'dia' => 15],
    'fecha' => ['mes' => 1, 'dia' => 20],

    // Fora dos rankings (os chamados contam nos totais). 54 = "Usuario Adm", conta genérica.
    'ocultar' => [54],

    // Cache dos números: curto enquanto o ano ainda está correndo, longo depois que fechou.
    'cache_minutos' => 30,
    'cache_minutos_fechado' => 1440,

];
```

- [ ] **Step 4: Write the implementation** — `app/Support/JanelaRetrospectiva.php`

```php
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
```

- [ ] **Step 5: Run test to verify it passes**

Run: `php artisan test tests/Unit/JanelaRetrospectivaTest.php`
Expected: PASS (9 tests)

- [ ] **Step 6: Commit**

```bash
git add config/retrospectiva.php app/Support/JanelaRetrospectiva.php tests/Unit/JanelaRetrospectivaTest.php
git commit -m "feat: janela da retrospectiva anual (15/12 a 20/01)"
```

---

### Task 2: Recordes e persona (funções puras)

**Files:**
- Create: `app/Support/RecordesRetrospectiva.php`
- Test: `tests/Unit/RecordesRetrospectivaTest.php`

**Interfaces:**
- Produces (todas `public static`):
  - `serie(iterable $datas): array` — `['Y-m-d' => n]`, ordenado por data;
  - `contar(iterable $valores): array` — `[valor => n]`, ignora null/'' (ordem da primeira aparição);
  - `pico(array $mapa): int|string|null` — chave de maior valor (empate: a primeira; tudo 0 ou vazio: null);
  - `porMes(array $serie): array` — `[1 => n, ..., 12 => n]`;
  - `melhorDia(array $serie): ?array{data:string,total:int}`;
  - `melhorSemana(array $serie, ?int $ano = null): ?array{inicio:string,fim:string,total:int}`;
  - `melhorMes(array $serie): ?array{mes:int,total:int}`;
  - `maiorSequencia(array $serie): array{dias:int,inicio:?string,fim:?string}`;
  - `posicao(int $valor, array $todos): int`;
  - `percentilTop(int $valor, array $todos): int`;
  - `persona(array $d): array{chave:string,emoji:string,titulo:string,descricao:string}` com `$d` = `posicao:?int, resolvidos:int, tempo_medio_horas:?float, sequencia:int, hora_pico:?int, abertos:int, motivos_distintos:int`.

- [ ] **Step 1: Write the failing test** — `tests/Unit/RecordesRetrospectivaTest.php`

```php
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

    private function dados(array $sobrescrever = []): array
    {
        return $sobrescrever + [
            'posicao' => null, 'resolvidos' => 0, 'tempo_medio_horas' => null, 'sequencia' => 0,
            'hora_pico' => 10, 'abertos' => 3, 'motivos_distintos' => 1,
        ];
    }

    public function test_persona_por_ordem_de_prioridade(): void
    {
        $this->assertSame('pilar', R::persona($this->dados(['posicao' => 1, 'resolvidos' => 50, 'sequencia' => 30]))['chave']);
        $this->assertSame('maratonista', R::persona($this->dados(['posicao' => 2, 'resolvidos' => 50, 'sequencia' => 10]))['chave']);
        $this->assertSame('velocista', R::persona($this->dados(['resolvidos' => 10, 'tempo_medio_horas' => 24.0]))['chave']);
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `php artisan test tests/Unit/RecordesRetrospectivaTest.php`
Expected: FAIL with `Class "App\Support\RecordesRetrospectiva" not found`

- [ ] **Step 3: Write the implementation** — `app/Support/RecordesRetrospectiva.php`

```php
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
        'velocista' => ['emoji' => '⚡', 'titulo' => 'Velocista', 'descricao' => 'Chamado com você não esquentava a fila: em média, resolvido em menos de um dia.'],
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
            $d['resolvidos'] >= 10 && $d['tempo_medio_horas'] !== null && $d['tempo_medio_horas'] <= 24 => 'velocista',
            $d['abertos'] >= 20 => 'parceiro',
            $d['hora_pico'] !== null && $d['hora_pico'] < 9 => 'madrugador',
            $d['hora_pico'] !== null && $d['hora_pico'] >= 17 => 'coruja',
            $d['motivos_distintos'] >= 5 => 'explorador',
            default => 'presenca',
        };

        return ['chave' => $chave] + self::PERSONAS[$chave];
    }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `php artisan test tests/Unit/RecordesRetrospectivaTest.php`
Expected: PASS (11 tests)

- [ ] **Step 5: Commit**

```bash
git add app/Support/RecordesRetrospectiva.php tests/Unit/RecordesRetrospectivaTest.php
git commit -m "feat: recordes e persona da retrospectiva (funções puras)"
```

---

### Task 3: Calculadora (geral e pessoal)

**Files:**
- Create: `app/Support/CalculadoraRetrospectiva.php`
- Test: `tests/Unit/CalculadoraRetrospectivaTest.php`

**Interfaces:**
- Consumes: `RecordesRetrospectiva::*` (Task 2).
- Produces: `new CalculadoraRetrospectiva(array $base, array $ocultar = [])`, `->geral(): array`, `->pessoal(int $id): array`.
  - `$base`: `ano:int`, `abertos: list<{id, solicitante, aberto_em, titulo, motivo, categoria, empresa, localizacao}>`, `resolucoes: list<{id, resolvedor:?int, resolvido_em, aberto_em, solicitante, titulo, motivo, empresa}>`, `pessoas: [id => {nome, foto}]`, `chat: [id => n]`, `chat_equipe: [id => n]`.
  - Pessoa nos resultados: `{id:int, nome:string, foto:?string, total:int}`.
  - `geral()` keys: `totais{abertos, resolvidos, percentual_resolvidos, tempo_medio_horas, mensagens_chat, solicitantes, dias_com_chamado}`, `por_mes` (lista de 12), `podio_tecnicos` (lista de pessoas), `top_solicitantes` (até 3), `mes_campeao{mes,total,responsaveis}`, `semana_campea{inicio,fim,total,responsaveis}`, `dia_recorde{data,total,pessoas}`, `hora_pico`, `dia_semana_pico` (1=seg..7=dom), `motivo_do_ano{nome,total}`, `empresa_do_ano`, `localizacao_do_ano`, `contribuicoes`.
  - `pessoal()` keys: `abriu` (null ou `{total, top_percentual, mes_favorito, dia_semana_favorito, hora_favorita, motivo_campeao{nome,total,categoria}, anjo_da_guarda, resolvidos, tempo_medio_horas, mais_rapido{id,titulo,horas}, por_mes}`), `resolveu` (null ou `{total, posicao, total_equipe, dias_ativos, dia_recorde, semana_campea, mes_campeao, sequencia, tempo_medio_horas, especialidade, quem_mais_pediu, empresa_mais_atendida, hora_que_mais_fecha, pessoas_atendidas, por_mes}`), `mensagens_chat`, `mensagens_equipe`, `persona` (null sem atividade), `contribuicoes`.

- [ ] **Step 1: Write the failing test** — `tests/Unit/CalculadoraRetrospectivaTest.php`

```php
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
        $this->assertSame(27.0, $totais['tempo_medio_horas']);   // (72+2+12+48+1)/5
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
        $this->assertSame(20.7, $abriu['tempo_medio_horas']); // (2+12+48)/3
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
        $this->assertSame(5.0, $resolveu['tempo_medio_horas']);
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `php artisan test tests/Unit/CalculadoraRetrospectivaTest.php`
Expected: FAIL with `Class "App\Support\CalculadoraRetrospectiva" not found`

- [ ] **Step 3: Write the implementation** — `app/Support/CalculadoraRetrospectiva.php`

```php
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
                'tempo_medio_horas' => $this->tempoMedio($this->resolucoes),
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
                'tempo_medio_horas' => $resolveu['tempo_medio_horas'] ?? null,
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
                $maisRapido = ['id' => $r['id'], 'titulo' => $r['titulo'], 'horas' => $horas];
            }
        }

        $motivo = $this->campeao(array_column($abertos, 'motivo'));
        if ($motivo !== null) {
            $exemplo = array_values(array_filter($abertos, fn ($c) => $c['motivo'] === $motivo['nome']))[0];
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
            'tempo_medio_horas' => $this->tempoMedio($resolvidosDele),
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
            'tempo_medio_horas' => $this->tempoMedio($resolvidos),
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

    private function horas(array $resolucao): float
    {
        return round(max(0, strtotime($resolucao['resolvido_em']) - strtotime($resolucao['aberto_em'])) / 3600, 1);
    }

    private function tempoMedio(array $resolucoes): ?float
    {
        if ($resolucoes === []) {
            return null;
        }

        return round(array_sum(array_map(fn ($r) => $this->horas($r), $resolucoes)) / count($resolucoes), 1);
    }

    private function percentual(int $parte, int $todo): int
    {
        return $todo === 0 ? 0 : (int) round($parte / $todo * 100);
    }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `php artisan test tests/Unit/CalculadoraRetrospectivaTest.php`
Expected: PASS (9 tests)

- [ ] **Step 5: Run the whole unit suite**

Run: `php artisan test --testsuite=Unit`
Expected: PASS (todos, inclusive os antigos)

- [ ] **Step 6: Commit**

```bash
git add app/Support/CalculadoraRetrospectiva.php tests/Unit/CalculadoraRetrospectivaTest.php
git commit -m "feat: cálculo da retrospectiva geral e pessoal"
```

---

### Task 4: Service, rota e prop compartilhada

**Files:**
- Create: `app/Services/RetrospectivaService.php`
- Create: `app/Http/Controllers/RetrospectivaController.php`
- Modify: `routes/web.php` (import + rota no grupo `auth`/`verified`, junto de `/escritorio`)
- Modify: `app/Http/Middleware/HandleInertiaRequests.php` (`share()`)

**Interfaces:**
- Consumes: `CalculadoraRetrospectiva` (Task 3), `JanelaRetrospectiva` (Task 1).
- Produces: `RetrospectivaService::geral(int $ano): array`, `::pessoal(int $idUsuario, int $ano): array`; rota `GET /retrospectiva` (`retrospectiva.index`) que renderiza `Retrospectiva` com props `ano, proximoAno, parcial, atualizadoEm, geral, pessoal, usuario{id,nome,foto}`; prop compartilhada `retrospectiva: {aberta:bool, ano:?int, ate:string}` (null sem login).

- [ ] **Step 1: Write the service** — `app/Services/RetrospectivaService.php`

```php
<?php

namespace App\Services;

use App\Support\CalculadoraRetrospectiva;
use App\Support\JanelaRetrospectiva;
use App\Support\StatusChamado;
use DateTimeInterface;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/**
 * Busca no banco os dados do ano (só leitura) e devolve os números da
 * retrospectiva, calculados por CalculadoraRetrospectiva. O cache é curto
 * enquanto o ano está correndo e longo depois que ele fecha.
 */
class RetrospectivaService
{
    /** @var array<int, CalculadoraRetrospectiva> */
    private array $calculadoras = [];

    public function geral(int $ano): array
    {
        return Cache::remember("retrospectiva:{$ano}:geral", $this->validade($ano), fn () => $this->calculadora($ano)->geral());
    }

    public function pessoal(int $idUsuario, int $ano): array
    {
        return Cache::remember(
            "retrospectiva:{$ano}:usuario:{$idUsuario}",
            $this->validade($ano),
            fn () => $this->calculadora($ano)->pessoal($idUsuario)
        );
    }

    private function validade(int $ano): DateTimeInterface
    {
        $minutos = JanelaRetrospectiva::anoFechado($ano, now())
            ? config('retrospectiva.cache_minutos_fechado')
            : config('retrospectiva.cache_minutos');

        return now()->addMinutes($minutos);
    }

    private function calculadora(int $ano): CalculadoraRetrospectiva
    {
        return $this->calculadoras[$ano] ??= new CalculadoraRetrospectiva(
            $this->carregarBase($ano),
            config('retrospectiva.ocultar', [])
        );
    }

    private function carregarBase(int $ano): array
    {
        $periodo = ["{$ano}-01-01 00:00:00", "{$ano}-12-31 23:59:59"];

        $abertos = DB::table('tb_chamados as c')
            ->leftJoin('tb_motivo_associado as ma', 'ma.id_motivo_associado', '=', 'c.id_motivo_associado')
            ->leftJoin('tb_motivo_principal as mp', 'mp.id_motivo_principal', '=', 'c.id_motivo_principal')
            ->leftJoin('tb_empresa as e', 'e.id_empresa', '=', 'c.id_empresa')
            ->leftJoin('tb_localizacao as l', 'l.id_localizacao', '=', 'c.id_localizacao')
            ->whereBetween('c.dt_data_chamado', $periodo)
            ->orderBy('c.dt_data_chamado')
            ->get([
                'c.id_chamado as id', 'c.id_usuario as solicitante', 'c.dt_data_chamado as aberto_em', 'c.ds_titulo as titulo',
                'ma.ds_descricao_motivo as motivo', 'mp.ds_descricao as categoria', 'e.ds_empresa as empresa', 'l.ds_localizacao as localizacao',
            ]);

        // Última resolução de cada chamado no ano: reaberto e resolvido de novo conta uma vez.
        $ultimas = DB::table('tb_historico_status_chamado')
            ->where('st_status', StatusChamado::RESOLVIDO)
            ->whereBetween('dt_update', $periodo)
            ->groupBy('id_chamado')
            ->selectRaw('MAX(id_historico) as id_historico');

        $resolucoes = DB::table('tb_historico_status_chamado as h')
            ->joinSub($ultimas, 'u', 'u.id_historico', '=', 'h.id_historico')
            ->join('tb_chamados as c', 'c.id_chamado', '=', 'h.id_chamado')
            ->leftJoin('tb_motivo_associado as ma', 'ma.id_motivo_associado', '=', 'c.id_motivo_associado')
            ->leftJoin('tb_empresa as e', 'e.id_empresa', '=', 'c.id_empresa')
            ->orderBy('h.dt_update')
            ->get([
                'c.id_chamado as id', 'h.id_usuario as resolvedor', 'h.dt_update as resolvido_em', 'c.dt_data_chamado as aberto_em',
                'c.id_usuario as solicitante', 'c.ds_titulo as titulo', 'ma.ds_descricao_motivo as motivo', 'e.ds_empresa as empresa',
            ]);

        $ids = $abertos->pluck('solicitante')
            ->merge($resolucoes->pluck('resolvedor'))
            ->merge($resolucoes->pluck('solicitante'))
            ->filter()
            ->unique()
            ->values();

        $pessoas = DB::table('tb_usuario_laravel')
            ->whereIn('id_usuario', $ids)
            ->get(['id_usuario', 'ds_nome', 'ds_foto'])
            ->mapWithKeys(fn ($u) => [(int) $u->id_usuario => ['nome' => trim((string) $u->ds_nome), 'foto' => $u->ds_foto]])
            ->all();

        $mensagens = fn (string $tabela) => DB::table($tabela)
            ->whereBetween('dt_envio', $periodo)
            ->groupBy('id_usuario')
            ->selectRaw('id_usuario, COUNT(*) as total')
            ->pluck('total', 'id_usuario')
            ->map(fn ($total) => (int) $total)
            ->all();

        $paraArray = fn ($linhas) => $linhas->map(fn ($linha) => (array) $linha)->all();

        return [
            'ano' => $ano,
            'abertos' => $paraArray($abertos),
            'resolucoes' => $paraArray($resolucoes),
            'pessoas' => $pessoas,
            'chat' => $mensagens('tb_chat_chamado'),
            'chat_equipe' => $mensagens('tb_chat_tecnico'),
        ];
    }
}
```

- [ ] **Step 2: Write the controller** — `app/Http/Controllers/RetrospectivaController.php`

```php
<?php

namespace App\Http\Controllers;

use App\Services\RetrospectivaService;
use App\Support\JanelaRetrospectiva;
use Illuminate\Http\Request;
use Inertia\Inertia;

class RetrospectivaController extends Controller
{
    public function index(Request $request, RetrospectivaService $retrospectiva)
    {
        $user = $request->user();
        $ano = JanelaRetrospectiva::doConfig()->anoExibido(now());

        // Super Admin vê qualquer ano, mesmo fora da janela (para conferir antes de abrir).
        if ((int) $user->id_perfil === 5 && $request->filled('ano')) {
            $pedido = $request->integer('ano');
            if ($pedido >= 2020 && $pedido <= now()->year) {
                $ano = $pedido;
            }
        }

        if ($ano === null) {
            return redirect()->route('dashboard');
        }

        return Inertia::render('Retrospectiva', [
            'ano' => $ano,
            'proximoAno' => $ano + 1,
            'parcial' => ! JanelaRetrospectiva::anoFechado($ano, now()),
            'atualizadoEm' => now()->format('d/m'),
            'geral' => $retrospectiva->geral($ano),
            'pessoal' => $retrospectiva->pessoal((int) $user->id_usuario, $ano),
            'usuario' => [
                'id' => (int) $user->id_usuario,
                'nome' => trim((string) $user->ds_nome),
                'foto' => $user->ds_foto,
            ],
        ]);
    }
}
```

- [ ] **Step 3: Register the route** — `routes/web.php`

Add the import after `use App\Http\Controllers\EscritorioController;`:

```php
use App\Http\Controllers\RetrospectivaController;
```

Add after the line `Route::put('/api/escritorio/aparencia/{id}', ...)`:

```php

    Route::get('/retrospectiva', [RetrospectivaController::class, 'index'])->name('retrospectiva.index');
```

- [ ] **Step 4: Share the window state** — `app/Http/Middleware/HandleInertiaRequests.php`

Inside `share()`, after the `'auth' => [...]` entry, add:

```php
            // Retrospectiva do ano: menu e convite aparecem só com a janela aberta.
            'retrospectiva' => fn () => $request->user() ? $this->retrospectiva() : null,
```

And add the method at the end of the class:

```php
    private function retrospectiva(): array
    {
        $janela = \App\Support\JanelaRetrospectiva::doConfig();
        $ano = $janela->anoExibido(now());

        return ['aberta' => $ano !== null, 'ano' => $ano, 'ate' => $janela->fechamento()];
    }
```

- [ ] **Step 5: Verify the route**

Run: `php artisan route:list --path=retrospectiva`
Expected: `GET|HEAD  retrospectiva ... retrospectiva.index › RetrospectivaController@index`

- [ ] **Step 6: Verify the service against the real data (read-only, cache in memory)**

Create `<scratchpad>/verificar_retro.php`:

```php
<?php
config(['cache.default' => 'array']);
$inicio = microtime(true);
$s = app(\App\Services\RetrospectivaService::class);
$g = $s->geral(2026);
$p = $s->pessoal(23, 2026);
$u = $s->pessoal(27, 2026);
echo json_encode([
    'ms' => round((microtime(true) - $inicio) * 1000),
    'totais' => $g['totais'],
    'podio' => array_map(fn ($x) => [$x['nome'], $x['total']], $g['podio_tecnicos']),
    'top_solicitantes' => array_map(fn ($x) => [$x['nome'], $x['total']], $g['top_solicitantes']),
    'mes' => [$g['mes_campeao']['mes'], $g['mes_campeao']['total'], array_column($g['mes_campeao']['responsaveis'], 'nome')],
    'semana' => [$g['semana_campea']['inicio'], $g['semana_campea']['fim'], $g['semana_campea']['total']],
    'dia' => [$g['dia_recorde']['data'], $g['dia_recorde']['total']],
    'tecnico_23' => ['total' => $p['resolveu']['total'] ?? null, 'posicao' => $p['resolveu']['posicao'] ?? null, 'persona' => $p['persona']['titulo'] ?? null],
    'solicitante_27' => ['total' => $u['abriu']['total'] ?? null, 'anjo' => $u['abriu']['anjo_da_guarda']['nome'] ?? null, 'persona' => $u['persona']['titulo'] ?? null],
], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
```

Run it with the bootstrap runner (`<scratchpad>/run.php`, que carrega o Laravel e faz `require $argv[1]`):
`php <scratchpad>/run.php <scratchpad>/verificar_retro.php`
Expected: o JSON tem ~963 abertos, ~970 resolvidos, Marcos Sergio e João Lima no topo do pódio e mês campeão = 4 (abril, 120). Tempo bem abaixo de 3 s.

- [ ] **Step 7: Commit**

```bash
git add app/Services/RetrospectivaService.php app/Http/Controllers/RetrospectivaController.php routes/web.php app/Http/Middleware/HandleInertiaRequests.php
git commit -m "feat: rota /retrospectiva com dados do ano e janela compartilhada"
```

---

### Task 5: Peças visuais (formatação, contagem, quadradinhos, fogos, player)

> Antes de escrever o gráfico de quadradinhos e as barras por mês, ler a skill `dataviz` (vale para qualquer gráfico).

**Files:**
- Modify: `resources/css/app.css` (keyframe)
- Create: `resources/js/Components/retrospectiva/formato.js`
- Create: `resources/js/Components/retrospectiva/Pessoa.jsx`
- Create: `resources/js/Components/retrospectiva/ContagemAnimada.jsx`
- Create: `resources/js/Components/retrospectiva/GraficoContribuicoes.jsx`
- Create: `resources/js/Components/retrospectiva/Fogos.jsx`
- Create: `resources/js/Components/retrospectiva/StoryPlayer.jsx`

**Interfaces:**
- Produces:
  - `formato.js`: `MESES`, `DIAS_SEMANA` (1..7), `primeiroNome(nome)`, `nomeCurto(nome)`, `duracao(horas)`, `dataCurta(iso)`, `dataLonga(iso)`, `hora(h)`, `plural(n, um, varios)`, `periodoDoDia(h) → {nome, emoji}`, `resumir(texto, max)`, `fotoUrl(foto)`;
  - `<FotoPessoa pessoa={{nome, foto}} tamanho={56} className />`;
  - `<ContagemAnimada valor duracao className />`;
  - `<GraficoContribuicoes serie={{'Y-m-d': n}} ano />`;
  - `<Fogos className />` (canvas absoluto, ocupa o pai posicionado);
  - `<StoryPlayer slides={[{id, fundo, conteudo, duracao?}]} rotulo onFechar />`.

- [ ] **Step 1: Keyframe da barra de progresso** — acrescentar ao fim de `resources/css/app.css`:

```css
/* Retrospectiva: barra de progresso dos stories (transform = barato de animar). */
@keyframes retro-progresso {
    from { transform: scaleX(0); }
    to { transform: scaleX(1); }
}
```

- [ ] **Step 2: Formatação** — `resources/js/Components/retrospectiva/formato.js`

```js
export const MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

export const DIAS_SEMANA = {
  1: "segunda-feira", 2: "terça-feira", 3: "quarta-feira", 4: "quinta-feira",
  5: "sexta-feira", 6: "sábado", 7: "domingo",
};

export function primeiroNome(nome) {
  return (nome || "").trim().split(/\s+/)[0] || "";
}

/** "Matheus Cabral Santos" → "Matheus Santos" */
export function nomeCurto(nome) {
  const partes = (nome || "").trim().split(/\s+/).filter(Boolean);
  return partes.length <= 2 ? partes.join(" ") : `${partes[0]} ${partes[partes.length - 1]}`;
}

/** 0.4 → "24 min", 5 → "5h", 24 → "1 dia", 50 → "2d 2h", 48 → "2 dias" */
export function duracao(horas) {
  if (horas == null) return "—";
  if (horas < 1) return `${Math.max(1, Math.round(horas * 60))} min`;
  if (horas < 24) return `${Math.round(horas)}h`;
  let dias = Math.floor(horas / 24);
  let resto = Math.round(horas % 24);
  if (resto === 24) {
    dias += 1;
    resto = 0;
  }
  if (resto === 0) return `${dias} ${dias === 1 ? "dia" : "dias"}`;
  return `${dias}d ${resto}h`;
}

export function dataCurta(iso) {
  const [, mes, dia] = iso.split("-");
  return `${dia}/${mes}`;
}

export function dataLonga(iso) {
  const [, mes, dia] = iso.split("-").map(Number);
  return `${dia} de ${MESES[mes - 1]}`;
}

export function hora(h) {
  return `${String(h).padStart(2, "0")}h`;
}

export function plural(n, um, varios) {
  return `${Number(n).toLocaleString("pt-BR")} ${n === 1 ? um : varios}`;
}

export function periodoDoDia(h) {
  if (h < 12) return { nome: "manhã", emoji: "☀️" };
  if (h < 18) return { nome: "tarde", emoji: "🌤️" };
  return { nome: "noite", emoji: "🌙" };
}

export function resumir(texto, max = 60) {
  const limpo = (texto || "").trim();
  return limpo.length > max ? `${limpo.slice(0, max - 1).trimEnd()}…` : limpo;
}

export function fotoUrl(foto) {
  return foto ? `/storage/${foto}` : null;
}
```

- [ ] **Step 3: Foto** — `resources/js/Components/retrospectiva/Pessoa.jsx`

```jsx
import { cn } from "@/lib/utils";
import { fotoUrl } from "./formato";

export function FotoPessoa({ pessoa, tamanho = 56, className }) {
  const url = fotoUrl(pessoa?.foto);
  const estilo = { width: tamanho, height: tamanho };

  if (url) {
    return (
      <img
        src={url}
        alt=""
        width={tamanho}
        height={tamanho}
        style={estilo}
        className={cn("shrink-0 rounded-full object-cover ring-2 ring-white/70", className)}
      />
    );
  }

  const iniciais = (pessoa?.nome || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0])
    .join("")
    .toUpperCase();

  return (
    <span
      aria-hidden="true"
      style={{ ...estilo, fontSize: tamanho * 0.36 }}
      className={cn("grid shrink-0 place-items-center rounded-full bg-white/20 font-bold text-white ring-2 ring-white/70", className)}
    >
      {iniciais}
    </span>
  );
}
```

- [ ] **Step 4: Contagem animada** — `resources/js/Components/retrospectiva/ContagemAnimada.jsx`

```jsx
import { useEffect, useState } from "react";
import { animate, useReducedMotion } from "framer-motion";

export default function ContagemAnimada({ valor, duracao = 1.6, className }) {
  const reduzir = useReducedMotion();
  const [atual, setAtual] = useState(reduzir ? valor : 0);

  useEffect(() => {
    if (reduzir) {
      setAtual(valor);
      return undefined;
    }
    const controle = animate(0, valor, {
      duration: duracao,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setAtual(Math.round(v)),
    });
    return () => controle.stop();
  }, [valor, duracao, reduzir]);

  return (
    <span className={className} style={{ fontVariantNumeric: "tabular-nums" }}>
      {atual.toLocaleString("pt-BR")}
    </span>
  );
}
```

- [ ] **Step 5: Gráfico de contribuições** — `resources/js/Components/retrospectiva/GraficoContribuicoes.jsx`

```jsx
import { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { MESES, dataCurta, plural } from "./formato";

// Mesma escala de verdes do GitHub no tema escuro (0 = vazio).
const CORES = ["rgba(255,255,255,0.10)", "#0e4429", "#006d32", "#26a641", "#39d353"];
const CELULA = 11;
const ESPACO = 3;
const PASSO = CELULA + ESPACO;
const TOPO = 16;

function montar(serie, ano) {
  const inicio = new Date(Date.UTC(ano, 0, 1));
  const fim = new Date(Date.UTC(ano, 11, 31));
  const cursor = new Date(inicio);
  cursor.setUTCDate(cursor.getUTCDate() - cursor.getUTCDay()); // domingo anterior, como no GitHub

  const semanas = [];
  const meses = [];
  let maximo = 0;
  while (cursor <= fim) {
    const semana = [];
    for (let d = 0; d < 7; d++) {
      const iso = cursor.toISOString().slice(0, 10);
      const dentro = cursor >= inicio && cursor <= fim;
      const total = dentro ? serie[iso] || 0 : null;
      if (total) maximo = Math.max(maximo, total);
      if (dentro && cursor.getUTCDate() === 1) meses.push({ semana: semanas.length, mes: cursor.getUTCMonth() });
      semana.push({ iso, total });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    semanas.push(semana);
  }
  return { semanas, meses, maximo };
}

function nivel(total, maximo) {
  if (!total) return 0;
  return Math.min(4, Math.ceil((total / maximo) * 4));
}

export default function GraficoContribuicoes({ serie = {}, ano }) {
  const reduzir = useReducedMotion();
  const { semanas, meses, maximo } = useMemo(() => montar(serie, ano), [serie, ano]);
  const largura = semanas.length * PASSO - ESPACO;
  const altura = TOPO + 7 * PASSO - ESPACO;
  const total = Object.values(serie).reduce((soma, n) => soma + n, 0);

  return (
    <figure>
      <svg
        viewBox={`0 0 ${largura} ${altura}`}
        className="h-auto w-full"
        role="img"
        aria-label={`${plural(total, "registro", "registros")} em ${plural(Object.keys(serie).length, "dia", "dias")} de ${ano}`}
      >
        {meses.map(({ semana, mes }) => (
          <text key={mes} x={semana * PASSO} y={10} fill="rgba(255,255,255,0.6)" fontSize="9" fontWeight="600">
            {MESES[mes].slice(0, 3)}
          </text>
        ))}
        {semanas.map((semana, i) => (
          <motion.g
            key={semana[0].iso}
            initial={reduzir ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.2 + i * 0.012 }}
          >
            {semana.map((dia, d) =>
              dia.total === null ? null : (
                <rect
                  key={dia.iso}
                  x={i * PASSO}
                  y={TOPO + d * PASSO}
                  width={CELULA}
                  height={CELULA}
                  rx={2}
                  fill={CORES[nivel(dia.total, maximo)]}
                >
                  <title>{`${plural(dia.total, "registro", "registros")} em ${dataCurta(dia.iso)}`}</title>
                </rect>
              )
            )}
          </motion.g>
        ))}
      </svg>
      <figcaption className="mt-2 flex items-center justify-end gap-1 text-[11px] font-medium text-white/60">
        Menos
        {CORES.map((cor) => (
          <span key={cor} className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: cor }} />
        ))}
        Mais
      </figcaption>
    </figure>
  );
}
```

- [ ] **Step 6: Fogos** — `resources/js/Components/retrospectiva/Fogos.jsx`

```jsx
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const CORES = ["#facc15", "#f472b6", "#60a5fa", "#34d399", "#fb923c", "#c084fc", "#ffffff"];
const INTERVALO_MS = 650;

/** Fogos de artifício em canvas. Ocupa o elemento pai (que precisa ser posicionado). */
export default function Fogos({ className }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const foguetes = [];
    const particulas = [];
    let largura = 0;
    let altura = 0;
    let quadro = 0;
    let ultimoLancamento = -INTERVALO_MS;

    function redimensionar() {
      largura = canvas.clientWidth;
      altura = canvas.clientHeight;
      canvas.width = largura * dpr;
      canvas.height = altura * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function lancar() {
      foguetes.push({
        x: largura * (0.15 + Math.random() * 0.7),
        y: altura,
        velocidade: altura * (0.011 + Math.random() * 0.005),
        alvo: altura * (0.12 + Math.random() * 0.33),
        cor: CORES[Math.floor(Math.random() * CORES.length)],
      });
    }

    function explodir(foguete) {
      const quantidade = 70;
      for (let i = 0; i < quantidade; i++) {
        const angulo = (Math.PI * 2 * i) / quantidade;
        const forca = 1.4 + Math.random() * 3;
        particulas.push({
          x: foguete.x,
          y: foguete.y,
          vx: Math.cos(angulo) * forca,
          vy: Math.sin(angulo) * forca,
          vida: 1,
          cor: Math.random() < 0.2 ? "#ffffff" : foguete.cor,
        });
      }
    }

    function passo(agora) {
      quadro = requestAnimationFrame(passo);
      if (agora - ultimoLancamento > INTERVALO_MS) {
        lancar();
        ultimoLancamento = agora;
      }

      // Rastro: apaga um pouco do quadro anterior em vez de limpar tudo.
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.fillRect(0, 0, largura, altura);
      ctx.globalCompositeOperation = "lighter";

      for (let i = foguetes.length - 1; i >= 0; i--) {
        const f = foguetes[i];
        f.y -= f.velocidade;
        ctx.fillStyle = f.cor;
        ctx.fillRect(f.x - 1, f.y, 2, 7);
        if (f.y <= f.alvo) {
          explodir(f);
          foguetes.splice(i, 1);
        }
      }

      for (let i = particulas.length - 1; i >= 0; i--) {
        const p = particulas[i];
        p.vx *= 0.985;
        p.vy = p.vy * 0.985 + 0.045;
        p.x += p.vx;
        p.y += p.vy;
        p.vida -= 0.012;
        if (p.vida <= 0) {
          particulas.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = p.vida;
        ctx.fillStyle = p.cor;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    redimensionar();
    window.addEventListener("resize", redimensionar);
    quadro = requestAnimationFrame(passo);
    return () => {
      cancelAnimationFrame(quadro);
      window.removeEventListener("resize", redimensionar);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className={cn("pointer-events-none absolute inset-0 h-full w-full", className)} />;
}
```

- [ ] **Step 7: Player de stories** — `resources/js/Components/retrospectiva/StoryPlayer.jsx`

```jsx
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Pause, Play, X } from "lucide-react";
import { cn } from "@/lib/utils";

const DURACAO_PADRAO = 8000;
const SEGURAR_MS = 220;

/**
 * Stories em tela cheia: avança sozinho, toque na direita avança e na esquerda
 * volta, segurar pausa. Setas do teclado navegam, espaço pausa, Esc fecha.
 * O último slide não avança sozinho. Com movimento reduzido nada avança sozinho.
 */
export default function StoryPlayer({ slides, rotulo, onFechar }) {
  const reduzir = useReducedMotion();
  const [indice, setIndice] = useState(0);
  const [pausado, setPausado] = useState(false);
  const toque = useRef({ timer: null, segurou: false });
  const ultimo = indice === slides.length - 1;
  const slide = slides[indice];
  const automatico = !reduzir && !ultimo;

  const avancar = useCallback(() => setIndice((i) => Math.min(i + 1, slides.length - 1)), [slides.length]);
  const voltar = useCallback(() => setIndice((i) => Math.max(i - 1, 0)), []);

  useEffect(() => {
    function tecla(e) {
      if (e.key === "ArrowRight") avancar();
      else if (e.key === "ArrowLeft") voltar();
      else if (e.key === "Escape") onFechar();
      else if (e.key === " ") {
        e.preventDefault();
        setPausado((p) => !p);
      }
    }
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [avancar, voltar, onFechar]);

  useEffect(() => {
    const aoTrocarAba = () => document.hidden && setPausado(true);
    document.addEventListener("visibilitychange", aoTrocarAba);
    return () => document.removeEventListener("visibilitychange", aoTrocarAba);
  }, []);

  useEffect(() => () => clearTimeout(toque.current.timer), []);

  function aoPressionar(e) {
    if (e.target.closest("a,button")) return;
    toque.current.segurou = false;
    toque.current.timer = setTimeout(() => {
      toque.current.segurou = true;
      setPausado(true);
    }, SEGURAR_MS);
  }

  function aoSoltar(e) {
    clearTimeout(toque.current.timer);
    if (e.target.closest("a,button")) return;
    if (toque.current.segurou) {
      toque.current.segurou = false;
      setPausado(false);
      return;
    }
    const { left, width } = e.currentTarget.getBoundingClientRect();
    if (e.clientX - left < width * 0.3) voltar();
    else avancar();
  }

  function aoSair() {
    clearTimeout(toque.current.timer);
    if (toque.current.segurou) {
      toque.current.segurou = false;
      setPausado(false);
    }
  }

  function estiloBarra(i, duracao) {
    if (i < indice || (i === indice && !automatico)) return { transform: "scaleX(1)" };
    if (i > indice) return { transform: "scaleX(0)" };
    return {
      animation: `retro-progresso ${duracao}ms linear forwards`,
      animationPlayState: pausado ? "paused" : "running",
    };
  }

  const botaoLateral =
    "hidden sm:grid h-12 w-12 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 disabled:opacity-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white";
  const botaoTopo =
    "grid h-11 w-11 place-items-center rounded-full text-white transition-colors hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center gap-6 bg-slate-950 text-white">
      <button type="button" onClick={voltar} disabled={indice === 0} aria-label="Slide anterior" className={botaoLateral}>
        <ChevronLeft className="h-6 w-6" />
      </button>

      <section
        aria-roledescription="carrossel"
        aria-label={rotulo}
        className={cn(
          "relative h-full w-full overflow-hidden bg-gradient-to-br",
          "sm:h-[min(92vh,860px)] sm:w-auto sm:aspect-[9/16] sm:rounded-3xl sm:shadow-2xl",
          slide.fundo
        )}
      >
        <div className="absolute inset-x-0 top-0 z-20 flex gap-1 px-3 pt-3">
          {slides.map((s, i) => (
            <div key={s.id} className="h-1 flex-1 overflow-hidden rounded-full bg-white/25">
              <div
                key={i === indice ? `ativo-${s.id}` : s.id}
                className="h-full origin-left rounded-full bg-white"
                style={estiloBarra(i, s.duracao ?? DURACAO_PADRAO)}
                onAnimationEnd={i === indice ? avancar : undefined}
              />
            </div>
          ))}
        </div>

        <div className="absolute inset-x-0 top-5 z-20 flex items-center justify-between pl-5 pr-2">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-white/80">{rotulo}</span>
          <div className="flex">
            {automatico && (
              <button type="button" onClick={() => setPausado((p) => !p)} aria-label={pausado ? "Continuar" : "Pausar"} className={botaoTopo}>
                {pausado ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}
              </button>
            )}
            <button type="button" onClick={onFechar} aria-label="Fechar retrospectiva" className={botaoTopo}>
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div
          className="absolute inset-0 z-10 select-none touch-manipulation"
          onPointerDown={aoPressionar}
          onPointerUp={aoSoltar}
          onPointerLeave={aoSair}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={slide.id}
              initial={reduzir ? false : { opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduzir ? { opacity: 0 } : { opacity: 0, scale: 1.02 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="relative flex h-full w-full flex-col justify-center overflow-y-auto px-7 pb-10 pt-24"
              aria-live="polite"
            >
              {slide.conteudo}
            </motion.div>
          </AnimatePresence>
        </div>

        <p className="sr-only" aria-live="polite">
          Slide {indice + 1} de {slides.length}
        </p>
      </section>

      <button type="button" onClick={avancar} disabled={ultimo} aria-label="Próximo slide" className={botaoLateral}>
        <ChevronRight className="h-6 w-6" />
      </button>
    </div>
  );
}
```

- [ ] **Step 8: Build to check for compile errors**

Run: `npm run build`
Expected: build ok, sem erros (os componentes ainda não são importados por nenhuma página; o build confere a sintaxe do CSS).

- [ ] **Step 9: Commit**

```bash
git add resources/css/app.css resources/js/Components/retrospectiva
git commit -m "feat: peças visuais da retrospectiva (player, quadradinhos, fogos)"
```

---

### Task 6: Slides e página

**Files:**
- Create: `resources/js/Components/retrospectiva/Slide.jsx`
- Create: `resources/js/Components/retrospectiva/slidesPessoal.jsx`
- Create: `resources/js/Components/retrospectiva/slidesGeral.jsx`
- Create: `resources/js/Pages/Retrospectiva.jsx`

**Interfaces:**
- Consumes: tudo da Task 5; props da Task 4.
- Produces: `slidesPessoal({ pessoal, usuario, ano, proximoAno, parcial, atualizadoEm, acoes })` e `slidesGeral({ geral, ano, proximoAno, parcial, atualizadoEm, acoes })` → `[{id, fundo, conteudo}]`; `acoes = { verGeral, verPessoal, reiniciar }`. A página aceita `?ver=pessoal|geral` para abrir direto no player.

- [ ] **Step 1: Peças de slide** — `resources/js/Components/retrospectiva/Slide.jsx`

```jsx
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import ContagemAnimada from "./ContagemAnimada";
import Fogos from "./Fogos";
import { FotoPessoa } from "./Pessoa";
import { MESES, nomeCurto } from "./formato";

// Fundos dos slides (classes completas para o Tailwind enxergar). Tons 600–900: texto branco legível.
export const FUNDOS = {
  intro: "from-indigo-700 via-violet-700 to-fuchsia-700",
  azul: "from-sky-700 via-blue-700 to-indigo-800",
  verde: "from-emerald-700 via-teal-700 to-cyan-800",
  laranja: "from-orange-600 via-rose-600 to-pink-700",
  rosa: "from-pink-700 via-rose-700 to-red-800",
  roxo: "from-violet-700 via-purple-800 to-indigo-900",
  ouro: "from-amber-600 via-orange-700 to-rose-800",
  escuro: "from-slate-900 via-slate-900 to-slate-950",
  festa: "from-indigo-950 via-violet-950 to-fuchsia-950",
};

const SUAVE = [0.16, 1, 0.3, 1];

export function Entrar({ as = "div", atraso = 0, className, children }) {
  const reduzir = useReducedMotion();
  const Componente = motion[as];
  return (
    <Componente
      className={className}
      initial={reduzir ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: atraso, ease: SUAVE }}
    >
      {children}
    </Componente>
  );
}

export function Rotulo({ children, atraso = 0 }) {
  return (
    <Entrar atraso={atraso}>
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/75">{children}</p>
    </Entrar>
  );
}

export function Titulo({ children, atraso = 0.1, className }) {
  return (
    <Entrar atraso={atraso}>
      <h2 className={cn("mt-2 font-display text-[2.1rem] font-extrabold leading-[1.05] tracking-tight text-balance", className)}>
        {children}
      </h2>
    </Entrar>
  );
}

export function Numero({ valor, legenda, atraso = 0.2 }) {
  return (
    <Entrar atraso={atraso} className="my-4">
      <ContagemAnimada valor={valor} className="block font-display text-[6.5rem] font-black leading-none tracking-tighter" />
      {legenda && <span className="mt-2 block text-xl font-semibold text-white/90">{legenda}</span>}
    </Entrar>
  );
}

export function Texto({ children, atraso = 0.35, className }) {
  return (
    <Entrar atraso={atraso}>
      <p className={cn("mt-3 text-lg leading-snug text-white/85 text-pretty", className)}>{children}</p>
    </Entrar>
  );
}

export function Destaque({ children }) {
  return <strong className="font-bold text-white">{children}</strong>;
}

export function Emoji({ children, className, atraso = 0 }) {
  return (
    <Entrar atraso={atraso}>
      <p aria-hidden="true" className={cn("text-7xl leading-none", className)}>
        {children}
      </p>
    </Entrar>
  );
}

export function ListaPessoas({ pessoas = [], atraso = 0.4 }) {
  return (
    <ol className="mt-4 space-y-2.5">
      {pessoas.map((p, i) => (
        <Entrar
          as="li"
          key={p.id}
          atraso={atraso + i * 0.12}
          className="flex items-center gap-3 rounded-2xl bg-white/10 px-3 py-2.5 backdrop-blur-sm"
        >
          <span className="w-5 text-center font-display text-lg font-black text-white/70">{i + 1}</span>
          <FotoPessoa pessoa={p} tamanho={40} />
          <span className="min-w-0 flex-1 truncate font-semibold">{nomeCurto(p.nome)}</span>
          <span className="font-display text-lg font-black tabular-nums">{p.total}</span>
        </Entrar>
      ))}
    </ol>
  );
}

export function Cartao({ titulo, valor, detalhe, pessoa, atraso = 0.2 }) {
  return (
    <Entrar atraso={atraso} className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 backdrop-blur-sm">
      {pessoa && <FotoPessoa pessoa={pessoa} tamanho={40} />}
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-white/65">{titulo}</p>
        <p className="truncate font-display text-lg font-extrabold">{valor}</p>
      </div>
      {detalhe && <span className="shrink-0 text-sm font-semibold text-white/80">{detalhe}</span>}
    </Entrar>
  );
}

export function BarrasMeses({ porMes = [], destaque, atraso = 0.3 }) {
  const reduzir = useReducedMotion();
  const maximo = Math.max(1, ...porMes);
  return (
    <figure className="mt-6" role="img" aria-label={`Por mês: ${porMes.map((n, i) => `${MESES[i]} ${n}`).join(", ")}`}>
      <div className="flex h-28 items-end gap-1.5">
        {porMes.map((n, i) => (
          <motion.div
            key={MESES[i]}
            className={cn("flex-1 origin-bottom rounded-t-md", i + 1 === destaque ? "bg-white" : "bg-white/30")}
            style={{ height: n ? `${(n / maximo) * 100}%` : "2px" }}
            initial={reduzir ? false : { scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ duration: 0.6, delay: atraso + i * 0.04, ease: SUAVE }}
          />
        ))}
      </div>
      <div className="mt-1.5 flex gap-1.5 text-[10px] font-semibold uppercase text-white/60" aria-hidden="true">
        {MESES.map((m, i) => (
          <span key={m} className={cn("flex-1 text-center", i + 1 === destaque && "text-white")}>
            {m[0]}
          </span>
        ))}
      </div>
    </figure>
  );
}

const PODIO = [
  { lugar: 2, altura: "h-24", foto: 56, atraso: 0.6 },
  { lugar: 1, altura: "h-32", foto: 72, atraso: 0.9 },
  { lugar: 3, altura: "h-16", foto: 56, atraso: 0.3 },
];

export function Podio({ pessoas = [] }) {
  return (
    <div className="mt-6 grid grid-cols-3 items-end gap-2">
      {PODIO.map(({ lugar, altura, foto, atraso }) => {
        const p = pessoas[lugar - 1];
        if (!p) return <div key={lugar} />;
        return (
          <Entrar key={lugar} atraso={atraso} className="flex flex-col items-center text-center">
            <FotoPessoa pessoa={p} tamanho={foto} />
            <span className="mt-2 line-clamp-2 text-sm font-bold leading-tight">{nomeCurto(p.nome)}</span>
            <span className="font-display text-xl font-black tabular-nums">{p.total}</span>
            <div className={cn("mt-2 grid w-full justify-center rounded-t-xl bg-white/20 pt-2 font-display text-2xl font-black", altura)}>
              {lugar}º
            </div>
          </Entrar>
        );
      })}
    </div>
  );
}

export function SlideFinal({ proximoAno, mensagem, acoes = [], children }) {
  const reduzir = useReducedMotion();
  return (
    <div className="flex h-full flex-col justify-center text-center">
      {!reduzir && <Fogos />}
      <Emoji className="relative z-10 text-6xl" atraso={0.2}>🎆</Emoji>
      <Entrar atraso={0.4} className="relative z-10">
        <h2 className="mt-3 font-display text-5xl font-black tracking-tight">Feliz {proximoAno}!</h2>
      </Entrar>
      <Entrar atraso={0.7} className="relative z-10">
        <p className="mt-3 text-xl font-semibold text-white/90 text-balance">{mensagem}</p>
      </Entrar>
      {children && <div className="relative z-10 mt-5">{children}</div>}
      <Entrar atraso={1.2} className="relative z-10 mt-7 flex flex-col gap-2">
        {acoes.map((acao) => (
          <button
            key={acao.rotulo}
            type="button"
            onClick={acao.onClick}
            className={cn(
              "h-12 rounded-full font-bold transition-transform active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
              acao.principal ? "bg-white text-slate-900" : "bg-white/15 text-white hover:bg-white/25"
            )}
          >
            {acao.rotulo}
          </button>
        ))}
      </Entrar>
    </div>
  );
}
```

- [ ] **Step 2: Slides da retrospectiva pessoal** — `resources/js/Components/retrospectiva/slidesPessoal.jsx`

```jsx
import GraficoContribuicoes from "./GraficoContribuicoes";
import { FotoPessoa } from "./Pessoa";
import { BarrasMeses, Cartao, Destaque, Emoji, Entrar, FUNDOS, Numero, Rotulo, SlideFinal, Texto, Titulo } from "./Slide";
import { DIAS_SEMANA, MESES, dataCurta, dataLonga, duracao, hora, nomeCurto, periodoDoDia, plural, primeiroNome, resumir } from "./formato";

const MEDALHAS = { 1: "🥇", 2: "🥈", 3: "🥉" };

export function slidesPessoal({ pessoal, usuario, ano, proximoAno, parcial, atualizadoEm, acoes }) {
  const { abriu, resolveu, persona } = pessoal;
  const slides = [];
  const adicionar = (id, fundo, conteudo) => slides.push({ id, fundo, conteudo });

  adicionar("intro", FUNDOS.intro, <>
    <Entrar><FotoPessoa pessoa={usuario} tamanho={88} /></Entrar>
    <Titulo className="mt-6 text-5xl">Oi, {primeiroNome(usuario.nome)}! 👋</Titulo>
    <Texto>Bora relembrar o seu {ano} no suporte?</Texto>
    {parcial && <Texto atraso={0.6} className="mt-8 text-sm text-white/65">Números até {atualizadoEm}. Até o fim do ano ainda dá para mudar alguma coisa.</Texto>}
  </>);

  if (!abriu && !resolveu) {
    adicionar("tranquilo", FUNDOS.verde, <>
      <Emoji>😌</Emoji>
      <Titulo className="mt-5">Ano tranquilo por aqui</Titulo>
      <Texto>Você não abriu nem resolveu chamados em {ano}. Sinal de que deu tudo certo, né?</Texto>
      <Texto atraso={0.6}>Mas a equipe trabalhou bastante: no fim, dá uma olhada na retrospectiva geral.</Texto>
    </>);
  }

  if (abriu) {
    adicionar("abriu-total", FUNDOS.azul, <>
      <Rotulo>Em {ano} você abriu</Rotulo>
      <Numero valor={abriu.total} legenda={abriu.total === 1 ? "chamado" : "chamados"} />
      {abriu.top_percentual <= 50 && (
        <Texto>Isso te coloca no <Destaque>top {abriu.top_percentual}%</Destaque> de quem mais acionou o suporte.</Texto>
      )}
      {abriu.resolvidos > 0 && (
        <Texto atraso={0.55}><Destaque>{plural(abriu.resolvidos, "chamado seu foi resolvido", "chamados seus foram resolvidos")}</Destaque> este ano. ✅</Texto>
      )}
    </>);

    if (abriu.mes_favorito) {
      adicionar("abriu-mes", FUNDOS.roxo, <>
        <Rotulo>Seu mês mais movimentado</Rotulo>
        <Titulo className="text-6xl capitalize">{MESES[abriu.mes_favorito.mes - 1]}</Titulo>
        <Texto>{plural(abriu.mes_favorito.total, "chamado aberto", "chamados abertos")} só nesse mês.</Texto>
        <BarrasMeses porMes={abriu.por_mes} destaque={abriu.mes_favorito.mes} />
      </>);
    }

    if (abriu.hora_favorita != null) {
      const periodo = periodoDoDia(abriu.hora_favorita);
      adicionar("abriu-habitos", FUNDOS.laranja, <>
        <Rotulo>Seus hábitos</Rotulo>
        <Titulo>Você é do time da {periodo.nome} {periodo.emoji}</Titulo>
        <Texto>
          Você costuma chamar a TI por volta das <Destaque>{hora(abriu.hora_favorita)}</Destaque>
          {abriu.dia_semana_favorito && <>, e o dia preferido é <Destaque>{DIAS_SEMANA[abriu.dia_semana_favorito]}</Destaque></>}.
        </Texto>
      </>);
    }

    if (abriu.motivo_campeao) {
      adicionar("abriu-motivo", FUNDOS.rosa, <>
        <Rotulo>Seu arqui-inimigo do ano 😤</Rotulo>
        <Titulo className="text-5xl">{abriu.motivo_campeao.nome}</Titulo>
        {abriu.motivo_campeao.categoria && <Texto atraso={0.25} className="text-base text-white/70">{abriu.motivo_campeao.categoria}</Texto>}
        <Texto atraso={0.45}>Apareceu em <Destaque>{plural(abriu.motivo_campeao.total, "chamado seu", "chamados seus")}</Destaque>.</Texto>
      </>);
    }

    if (abriu.anjo_da_guarda) {
      adicionar("abriu-anjo", FUNDOS.verde, <>
        <Rotulo>Seu anjo da guarda da TI 😇</Rotulo>
        <Entrar atraso={0.2} className="mt-6"><FotoPessoa pessoa={abriu.anjo_da_guarda} tamanho={120} /></Entrar>
        <Titulo atraso={0.4} className="mt-5">{nomeCurto(abriu.anjo_da_guarda.nome)}</Titulo>
        <Texto atraso={0.6}>
          Resolveu <Destaque>{plural(abriu.anjo_da_guarda.total, "chamado seu", "chamados seus")}</Destaque> este ano. Que tal mandar um obrigado? 💙
        </Texto>
      </>);
    }

    if (abriu.tempo_medio_horas != null) {
      adicionar("abriu-tempo", FUNDOS.azul, <>
        <Rotulo>Tempo de espera</Rotulo>
        <Titulo>Em média, seus chamados foram resolvidos em</Titulo>
        <Entrar atraso={0.3}><p className="my-4 font-display text-7xl font-black">{duracao(abriu.tempo_medio_horas)}</p></Entrar>
        {abriu.mais_rapido && (
          <Texto atraso={0.5}>
            O mais rápido foi o <Destaque>#{abriu.mais_rapido.id}</Destaque> “{resumir(abriu.mais_rapido.titulo)}”, resolvido em <Destaque>{duracao(abriu.mais_rapido.horas)}</Destaque>. ⚡
          </Texto>
        )}
      </>);
    }
  }

  if (resolveu) {
    adicionar("resolveu-total", FUNDOS.verde, <>
      <Rotulo>Em {ano} você resolveu</Rotulo>
      <Numero valor={resolveu.total} legenda={resolveu.total === 1 ? "chamado" : "chamados"} />
      <Texto>Para <Destaque>{plural(resolveu.pessoas_atendidas, "pessoa", "pessoas diferentes")}</Destaque>, em {plural(resolveu.dias_ativos, "dia", "dias")} do ano.</Texto>
      {resolveu.posicao && (
        <Texto atraso={0.55}>
          {resolveu.posicao === 1
            ? "🥇 Ninguém resolveu mais chamados que você!"
            : `${MEDALHAS[resolveu.posicao] ?? "🏅"} ${resolveu.posicao}º lugar entre ${resolveu.total_equipe} pessoas que resolveram chamados.`}
        </Texto>
      )}
    </>);

    if (resolveu.dia_recorde && resolveu.dia_recorde.total >= 2) {
      adicionar("resolveu-dia", FUNDOS.laranja, <>
        <Rotulo>Seu dia mais insano 🔥</Rotulo>
        <Titulo>{dataLonga(resolveu.dia_recorde.data)}</Titulo>
        <Numero valor={resolveu.dia_recorde.total} legenda="chamados resolvidos em um só dia" />
      </>);
    }

    if (resolveu.mes_campeao) {
      adicionar("resolveu-mes", FUNDOS.roxo, <>
        <Rotulo>Seu melhor mês</Rotulo>
        <Titulo className="text-6xl capitalize">{MESES[resolveu.mes_campeao.mes - 1]}</Titulo>
        <Texto>{plural(resolveu.mes_campeao.total, "chamado resolvido", "chamados resolvidos")}.</Texto>
        {resolveu.semana_campea && (
          <Texto atraso={0.5}>
            E a melhor semana foi de <Destaque>{dataCurta(resolveu.semana_campea.inicio)} a {dataCurta(resolveu.semana_campea.fim)}</Destaque>, com {plural(resolveu.semana_campea.total, "chamado", "chamados")}.
          </Texto>
        )}
        <BarrasMeses porMes={resolveu.por_mes} destaque={resolveu.mes_campeao.mes} />
      </>);
    }

    if (resolveu.sequencia?.dias >= 2) {
      adicionar("resolveu-sequencia", FUNDOS.azul, <>
        <Rotulo>Modo maratona 🏃</Rotulo>
        <Numero valor={resolveu.sequencia.dias} legenda="dias úteis seguidos resolvendo chamado" />
        <Texto>De {dataLonga(resolveu.sequencia.inicio)} a {dataLonga(resolveu.sequencia.fim)}, sem falhar um dia útil.</Texto>
      </>);
    }

    adicionar("resolveu-jeito", FUNDOS.rosa, <>
      <Rotulo>Seu jeito de resolver</Rotulo>
      <div className="mt-5 space-y-3">
        {resolveu.especialidade && (
          <Cartao atraso={0.2} titulo="Especialidade" valor={resolveu.especialidade.nome} detalhe={plural(resolveu.especialidade.total, "chamado", "chamados")} />
        )}
        {resolveu.quem_mais_pediu && (
          <Cartao atraso={0.35} titulo="Quem mais te chamou" pessoa={resolveu.quem_mais_pediu} valor={nomeCurto(resolveu.quem_mais_pediu.nome)} detalhe={plural(resolveu.quem_mais_pediu.total, "chamado", "chamados")} />
        )}
        {resolveu.empresa_mais_atendida && (
          <Cartao atraso={0.5} titulo="Empresa mais atendida" valor={resolveu.empresa_mais_atendida.nome} detalhe={plural(resolveu.empresa_mais_atendida.total, "chamado", "chamados")} />
        )}
        {resolveu.hora_que_mais_fecha != null && (
          <Cartao atraso={0.65} titulo="Horário em que mais fecha chamados" valor={hora(resolveu.hora_que_mais_fecha)} />
        )}
        {resolveu.tempo_medio_horas != null && (
          <Cartao atraso={0.8} titulo="Tempo médio de resolução" valor={duracao(resolveu.tempo_medio_horas)} />
        )}
      </div>
    </>);
  }

  const mensagens = pessoal.mensagens_chat + pessoal.mensagens_equipe;
  if (mensagens > 0) {
    adicionar("chat", FUNDOS.azul, <>
      <Rotulo>Papo em dia 💬</Rotulo>
      <Numero valor={mensagens} legenda={mensagens === 1 ? "mensagem trocada no sistema" : "mensagens trocadas no sistema"} />
      {pessoal.mensagens_chat > 0 && <Texto><Destaque>{plural(pessoal.mensagens_chat, "mensagem", "mensagens")}</Destaque> no chat dos chamados.</Texto>}
      {pessoal.mensagens_equipe > 0 && <Texto atraso={0.5}><Destaque>{plural(pessoal.mensagens_equipe, "mensagem", "mensagens")}</Destaque> no chat da equipe técnica.</Texto>}
    </>);
  }

  const diasAtivos = Object.keys(pessoal.contribuicoes || {}).length;
  if (diasAtivos > 0) {
    adicionar("quadradinhos", FUNDOS.escuro, <>
      <Rotulo>Seu {ano} em quadradinhos</Rotulo>
      <Titulo>{plural(diasAtivos, "dia", "dias")} com atividade no suporte</Titulo>
      <Entrar atraso={0.3} className="mt-6"><GraficoContribuicoes serie={pessoal.contribuicoes} ano={ano} /></Entrar>
      <Texto atraso={0.5} className="text-sm text-white/65">Cada quadrado é um dia. Quanto mais verde, mais chamados você abriu ou resolveu.</Texto>
    </>);
  }

  if (persona) {
    adicionar("persona", FUNDOS.intro, <>
      <Rotulo>Sua persona de {ano} é...</Rotulo>
      <Emoji atraso={0.5} className="mt-6 text-8xl">{persona.emoji}</Emoji>
      <Titulo atraso={0.8} className="mt-4 text-5xl">{persona.titulo}</Titulo>
      <Texto atraso={1}>{persona.descricao}</Texto>
    </>);
  }

  adicionar("final", FUNDOS.festa, (
    <SlideFinal
      proximoAno={proximoAno}
      mensagem={resolveu ? "Que venham mais chamados! 🚀" : "Que venham mais chamados… resolvidos rapidinho! 🚀"}
      acoes={[
        { rotulo: "Ver a retrospectiva geral", onClick: acoes.verGeral, principal: true },
        { rotulo: "Ver de novo", onClick: acoes.reiniciar },
      ]}
    >
      <Entrar atraso={0.95} className="rounded-3xl bg-white/10 p-4 text-left backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <FotoPessoa pessoa={usuario} tamanho={44} />
          <div className="min-w-0">
            <p className="truncate font-bold">{nomeCurto(usuario.nome)}</p>
            {persona && <p className="text-sm text-white/75">{persona.emoji} {persona.titulo}</p>}
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-center">
          <div className="rounded-xl bg-white/10 py-2">
            <p className="font-display text-2xl font-black tabular-nums">{abriu?.total ?? 0}</p>
            <p className="text-xs text-white/70">abertos</p>
          </div>
          <div className="rounded-xl bg-white/10 py-2">
            <p className="font-display text-2xl font-black tabular-nums">{resolveu?.total ?? 0}</p>
            <p className="text-xs text-white/70">resolvidos</p>
          </div>
        </div>
      </Entrar>
    </SlideFinal>
  ));

  return slides;
}
```

- [ ] **Step 3: Slides da retrospectiva geral** — `resources/js/Components/retrospectiva/slidesGeral.jsx`

```jsx
import GraficoContribuicoes from "./GraficoContribuicoes";
import { BarrasMeses, Cartao, Destaque, Entrar, FUNDOS, ListaPessoas, Numero, Podio, Rotulo, SlideFinal, Texto, Titulo } from "./Slide";
import { DIAS_SEMANA, MESES, dataLonga, duracao, hora, plural, primeiroNome } from "./formato";

export function slidesGeral({ geral, ano, proximoAno, parcial, atualizadoEm, acoes }) {
  const t = geral.totais;
  const slides = [];
  const adicionar = (id, fundo, conteudo) => slides.push({ id, fundo, conteudo });

  adicionar("intro", FUNDOS.festa, <>
    <Rotulo>Retrospectiva geral</Rotulo>
    <Titulo className="text-6xl">{ano} no suporte</Titulo>
    <Texto>Tudo o que a gente abriu, atendeu e resolveu junto.</Texto>
    {parcial && <Texto atraso={0.6} className="mt-8 text-sm text-white/65">Números até {atualizadoEm}.</Texto>}
  </>);

  adicionar("totais", FUNDOS.azul, <>
    <Rotulo>Em {ano} foram abertos</Rotulo>
    <Numero valor={t.abertos} legenda="chamados" />
    <Texto><Destaque>{plural(t.solicitantes, "pessoa pediu", "pessoas pediram")}</Destaque> ajuda ao suporte, em {plural(t.dias_com_chamado, "dia", "dias")} diferentes.</Texto>
    <Texto atraso={0.55}><Destaque>{t.percentual_resolvidos}%</Destaque> deles já estão resolvidos. ✅</Texto>
  </>);

  if (geral.podio_tecnicos.length > 0) {
    const resto = geral.podio_tecnicos.slice(3);
    adicionar("podio", FUNDOS.ouro, <>
      <Rotulo>Quem mais resolveu chamados 🏆</Rotulo>
      <Titulo>O pódio de {ano}</Titulo>
      <Podio pessoas={geral.podio_tecnicos.slice(0, 3)} />
      {resto.length > 0 && (
        <Texto atraso={1.2} className="text-base">
          E ainda: {resto.map((p) => `${primeiroNome(p.nome)} (${p.total})`).join(", ")}.
        </Texto>
      )}
    </>);
  }

  if (geral.mes_campeao) {
    const { mes, total, responsaveis } = geral.mes_campeao;
    adicionar("mes", FUNDOS.roxo, <>
      <Rotulo>O mês mais agitado</Rotulo>
      <Titulo className="text-6xl capitalize">{MESES[mes - 1]}</Titulo>
      <Texto>{plural(total, "chamado aberto", "chamados abertos")}.</Texto>
      <BarrasMeses porMes={geral.por_mes} destaque={mes} />
      {responsaveis.length > 0 && <>
        <Texto atraso={0.8} className="mt-5 text-base font-semibold">Quem segurou as pontas:</Texto>
        <ListaPessoas pessoas={responsaveis} atraso={0.9} />
      </>}
    </>);
  }

  if (geral.semana_campea) {
    const { inicio, fim, total, responsaveis } = geral.semana_campea;
    adicionar("semana", FUNDOS.verde, <>
      <Rotulo>A semana mais puxada</Rotulo>
      <Titulo>{dataLonga(inicio)} a {dataLonga(fim)}</Titulo>
      <Numero valor={total} legenda="chamados abertos em uma semana" />
      {responsaveis.length > 0 && <>
        <Texto atraso={0.5} className="text-base font-semibold">Quem resolveu:</Texto>
        <ListaPessoas pessoas={responsaveis} atraso={0.6} />
      </>}
    </>);
  }

  if (geral.dia_recorde) {
    const { data, total, pessoas } = geral.dia_recorde;
    adicionar("dia", FUNDOS.rosa, <>
      <Rotulo>Recorde do ano 🔥</Rotulo>
      <Titulo>{dataLonga(data)}</Titulo>
      <Numero valor={total} legenda={total === 1 ? "chamado resolvido em um só dia" : "chamados resolvidos em um só dia"} />
      <ListaPessoas pessoas={pessoas.slice(0, 4)} atraso={0.5} />
    </>);
  }

  if (geral.hora_pico != null) {
    adicionar("pico", FUNDOS.laranja, <>
      <Rotulo>Horário de pico ⏰</Rotulo>
      <Titulo className="text-7xl">{hora(geral.hora_pico)}</Titulo>
      <Texto>
        foi o horário com mais chamados abertos
        {geral.dia_semana_pico && <>, e <Destaque>{DIAS_SEMANA[geral.dia_semana_pico]}</Destaque> foi o dia mais movimentado da semana</>}.
      </Texto>
      {geral.dia_semana_pico && (
        <Texto atraso={0.6} className="mt-6 text-base text-white/75">
          Dica para {proximoAno}: se puder escolher, evite {DIAS_SEMANA[geral.dia_semana_pico]} às {hora(geral.hora_pico)}. 😅
        </Texto>
      )}
    </>);
  }

  adicionar("destaques", FUNDOS.escuro, <>
    <Rotulo>Os campeões de {ano}</Rotulo>
    <div className="mt-5 space-y-3">
      {geral.motivo_do_ano && <Cartao atraso={0.2} titulo="Motivo do ano" valor={geral.motivo_do_ano.nome} detalhe={plural(geral.motivo_do_ano.total, "chamado", "chamados")} />}
      {geral.empresa_do_ano && <Cartao atraso={0.35} titulo="Empresa que mais abriu chamados" valor={geral.empresa_do_ano.nome} detalhe={plural(geral.empresa_do_ano.total, "chamado", "chamados")} />}
      {geral.localizacao_do_ano && <Cartao atraso={0.5} titulo="Localização campeã" valor={geral.localizacao_do_ano.nome} detalhe={plural(geral.localizacao_do_ano.total, "chamado", "chamados")} />}
      {t.tempo_medio_horas != null && <Cartao atraso={0.65} titulo="Tempo médio até resolver" valor={duracao(t.tempo_medio_horas)} />}
      {t.mensagens_chat > 0 && <Cartao atraso={0.8} titulo="Mensagens no chat dos chamados" valor={t.mensagens_chat.toLocaleString("pt-BR")} />}
    </div>
  </>);

  if (geral.top_solicitantes.length > 0) {
    adicionar("solicitantes", FUNDOS.azul, <>
      <Rotulo>Quem mais acionou o suporte 📣</Rotulo>
      <Titulo>Obrigado pela confiança!</Titulo>
      <ListaPessoas pessoas={geral.top_solicitantes} atraso={0.4} />
    </>);
  }

  adicionar("quadradinhos", FUNDOS.escuro, <>
    <Rotulo>{ano} em quadradinhos</Rotulo>
    <Titulo>Todos os chamados do ano, dia a dia</Titulo>
    <Entrar atraso={0.3} className="mt-6"><GraficoContribuicoes serie={geral.contribuicoes} ano={ano} /></Entrar>
    <Texto atraso={0.5} className="text-sm text-white/65">Cada quadrado é um dia. Quanto mais verde, mais chamados abertos.</Texto>
  </>);

  adicionar("final", FUNDOS.festa, (
    <SlideFinal
      proximoAno={proximoAno}
      mensagem="Que venham mais chamados! 🚀"
      acoes={[
        { rotulo: "Ver minha retrospectiva", onClick: acoes.verPessoal, principal: true },
        { rotulo: "Ver de novo", onClick: acoes.reiniciar },
      ]}
    >
      <Texto atraso={0.95} className="text-base">
        Obrigado a todo mundo que abriu, atendeu, testou e resolveu chamados em {ano}. 💙
      </Texto>
    </SlideFinal>
  ));

  return slides;
}
```

- [ ] **Step 4: Página** — `resources/js/Pages/Retrospectiva.jsx`

```jsx
import { useMemo, useState } from "react";
import { Head, Link, usePage } from "@inertiajs/react";
import { useReducedMotion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import StoryPlayer from "@/Components/retrospectiva/StoryPlayer";
import Fogos from "@/Components/retrospectiva/Fogos";
import { FotoPessoa } from "@/Components/retrospectiva/Pessoa";
import { slidesPessoal } from "@/Components/retrospectiva/slidesPessoal";
import { slidesGeral } from "@/Components/retrospectiva/slidesGeral";

const MODOS = ["pessoal", "geral"];

function modoInicial() {
  const ver = new URLSearchParams(window.location.search).get("ver");
  return MODOS.includes(ver) ? ver : null;
}

function TelaInicial({ ano, usuario, equipe, ate, onEscolher }) {
  const reduzir = useReducedMotion();
  const cartao =
    "group rounded-3xl p-6 text-left shadow-xl transition-transform motion-safe:hover:-translate-y-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";

  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-950 text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(139,92,246,0.35),transparent_60%),radial-gradient(ellipse_at_bottom_right,rgba(236,72,153,0.22),transparent_55%)]"
      />
      {!reduzir && <Fogos className="opacity-50" />}

      <div className="relative z-10 mx-auto flex min-h-screen max-w-3xl flex-col px-6 py-8">
        <Link href="/dashboard" className="inline-flex items-center gap-2 self-start rounded-full px-2 py-1 text-sm font-semibold text-white/70 hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Voltar ao sistema
        </Link>

        <div className="flex flex-1 flex-col justify-center py-12">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-fuchsia-300">Retrospectiva</p>
          <h1 className="mt-2 font-display text-7xl font-black tracking-tighter sm:text-8xl">{ano}</h1>
          <p className="mt-4 max-w-md text-lg text-white/75 text-pretty">
            Um ano inteiro de chamados abertos, atendidos e resolvidos. Por onde você quer começar?
          </p>

          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            <button type="button" onClick={() => onEscolher("pessoal")} className={`${cartao} bg-gradient-to-br from-indigo-700 via-violet-700 to-fuchsia-700 shadow-violet-950/40`}>
              <FotoPessoa pessoa={usuario} tamanho={56} />
              <p className="mt-5 font-display text-2xl font-extrabold">Minha retrospectiva</p>
              <p className="mt-1 text-white/80">Seus números, seus recordes e sua persona do ano.</p>
            </button>
            <button type="button" onClick={() => onEscolher("geral")} className={`${cartao} bg-gradient-to-br from-sky-700 via-blue-700 to-indigo-800 shadow-blue-950/40`}>
              <div className="flex -space-x-3">
                {equipe.map((p) => <FotoPessoa key={p.id} pessoa={p} tamanho={44} />)}
              </div>
              <p className="mt-5 font-display text-2xl font-extrabold">Retrospectiva geral</p>
              <p className="mt-1 text-white/80">Pódio, recordes e os momentos mais agitados de {ano}.</p>
            </button>
          </div>
        </div>

        <p className="text-sm text-white/50">Disponível até {ate}. Feliz {ano + 1}! 🎉</p>
      </div>
    </main>
  );
}

export default function Retrospectiva({ ano, proximoAno, parcial, atualizadoEm, geral, pessoal, usuario }) {
  const ate = usePage().props.retrospectiva?.ate ?? "20/01";
  const [modo, setModo] = useState(modoInicial);
  const [rodada, setRodada] = useState(0);

  const slides = useMemo(() => {
    const acoes = {
      verGeral: () => setModo("geral"),
      verPessoal: () => setModo("pessoal"),
      reiniciar: () => setRodada((r) => r + 1),
    };
    const comum = { ano, proximoAno, parcial, atualizadoEm, acoes };
    if (modo === "pessoal") return slidesPessoal({ ...comum, pessoal, usuario });
    if (modo === "geral") return slidesGeral({ ...comum, geral });
    return [];
  }, [modo, ano, proximoAno, parcial, atualizadoEm, geral, pessoal, usuario]);

  return (
    <>
      <Head title={`Retrospectiva ${ano}`} />
      {modo ? (
        <StoryPlayer
          key={`${modo}-${rodada}`}
          slides={slides}
          rotulo={modo === "pessoal" ? `Sua retrospectiva ${ano}` : `Retrospectiva ${ano}`}
          onFechar={() => setModo(null)}
        />
      ) : (
        <TelaInicial ano={ano} usuario={usuario} equipe={geral.podio_tecnicos.slice(0, 4)} ate={ate} onEscolher={setModo} />
      )}
    </>
  );
}
```

- [ ] **Step 5: Build**

Run: `npm run build`
Expected: build ok, com o chunk `Retrospectiva-*.js` gerado.

- [ ] **Step 6: Commit**

```bash
git add resources/js/Components/retrospectiva resources/js/Pages/Retrospectiva.jsx
git commit -m "feat: stories da retrospectiva pessoal e geral"
```

---

### Task 7: Convite e item no menu

**Files:**
- Create: `resources/js/Components/retrospectiva/ConviteRetrospectiva.jsx`
- Modify: `resources/js/Layouts/AppLayout.jsx` (import do ícone `Sparkles`, `getNavigationGroups`, chamada em `filteredNavigation`, render do convite)

**Interfaces:**
- Consumes: prop compartilhada `retrospectiva {aberta, ano, ate}` (Task 4), rota `/retrospectiva?ver=pessoal` (Task 6).
- Produces: `<ConviteRetrospectiva bloqueado={bool} />`.

- [ ] **Step 1: Convite** — `resources/js/Components/retrospectiva/ConviteRetrospectiva.jsx`

```jsx
import { useEffect, useState } from "react";
import { Link, usePage } from "@inertiajs/react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/Components/ui/dialog";

/** Convida para a retrospectiva uma vez por pessoa e por ano (localStorage). */
export default function ConviteRetrospectiva({ bloqueado = false }) {
  const { props, url } = usePage();
  const usuario = props.auth?.user;
  const retro = props.retrospectiva;
  const chave = retro?.aberta && usuario ? `retrospectiva_vista_${retro.ano}_${usuario.id_usuario}` : null;
  const [aberto, setAberto] = useState(false);

  useEffect(() => {
    if (chave && !bloqueado && !url.startsWith("/retrospectiva") && !localStorage.getItem(chave)) {
      setAberto(true);
    }
  }, [chave, bloqueado, url]);

  if (!chave) return null;

  function dispensar() {
    localStorage.setItem(chave, "1");
    setAberto(false);
  }

  return (
    <Dialog open={aberto} onOpenChange={(valor) => !valor && dispensar()}>
      <DialogContent className="overflow-hidden border-0 bg-gradient-to-br from-indigo-700 via-violet-700 to-fuchsia-700 p-0 text-white sm:max-w-md">
        <div className="px-7 pb-7 pt-9 text-center">
          <p aria-hidden="true" className="text-6xl">🎉</p>
          <DialogTitle className="mt-4 font-display text-3xl font-black tracking-tight">
            Sua retrospectiva {retro.ano} chegou!
          </DialogTitle>
          <DialogDescription className="mt-2 text-base text-white/85">
            Seus chamados do ano, seus recordes, o pódio da equipe e uma surpresa no final. Fica no ar até {retro.ate}.
          </DialogDescription>
          <div className="mt-7 flex flex-col gap-2">
            <Link
              href="/retrospectiva?ver=pessoal"
              onClick={dispensar}
              className="grid h-12 place-items-center rounded-full bg-white font-bold text-slate-900 transition-transform active:scale-[0.98]"
            >
              Ver minha retrospectiva
            </Link>
            <button type="button" onClick={dispensar} className="h-11 rounded-full font-semibold text-white/85 hover:bg-white/15">
              Depois
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
```

> Antes, conferir se `DialogDescription` é exportado por `resources/js/Components/ui/dialog.jsx` (o export lista `DialogTitle`; se `DialogDescription` faltar, trocar por um `<p>`).

- [ ] **Step 2: Menu** — `resources/js/Layouts/AppLayout.jsx`

Acrescentar `Sparkles` à lista de ícones importados de `lucide-react` (depois de `CalendarClock`):

```jsx
  CalendarClock,
  Sparkles
} from "lucide-react";
```

Importar o convite junto dos outros componentes:

```jsx
import ConviteRetrospectiva from "@/Components/retrospectiva/ConviteRetrospectiva";
```

Mudar a assinatura e o grupo "Principal" de `getNavigationGroups`:

```jsx
const getNavigationGroups = (perfilId, veEscritorio, retrospectiva) => {
```

```jsx
        { name: "Quadro Tarefas", href: "/board", icon: Kanban, show:  isTecnico || isSuperAdmin }, // Tecnicos e admins
        { name: `Retrospectiva ${retrospectiva?.ano ?? ""}`, href: "/retrospectiva", icon: Sparkles, show: !!retrospectiva?.aberta }, // todos, só de 15/12 a 20/01
```

Passar a prop na chamada (linha ~373):

```jsx
  const filteredNavigation = getNavigationGroups(perfilId, user?.ve_escritorio, props.retrospectiva)
```

E renderizar o convite logo antes de `<Toaster richColors closeButton />`:

```jsx
      <ConviteRetrospectiva bloqueado={showPassModal} />
```

- [ ] **Step 3: Build**

Run: `npm run build`
Expected: build ok.

- [ ] **Step 4: Commit**

```bash
git add resources/js/Components/retrospectiva/ConviteRetrospectiva.jsx resources/js/Layouts/AppLayout.jsx
git commit -m "feat: convite e item de menu da retrospectiva"
```

---

### Task 8: README e conferência visual

**Files:**
- Modify: `README.md` (seção nova depois de "Escritório 3D" e linha em "Testes")
- Temporário (apagar no fim): `retro-preview.html`, `resources/js/retro-preview.jsx`

- [ ] **Step 1: README** — depois da seção "### Escritório 3D (`/escritorio`)" e antes de "## Stack":

```markdown
### Retrospectiva do ano (`/retrospectiva`)
Todo fim de ano, de 15/12 a 20/01, todo mundo ganha uma retrospectiva em stories (estilo "Wrapped"). Abre sozinha todo ano: em dezembro mostra o ano corrente (os números vão até o dia) e em janeiro, o ano que fechou.
- **Minha retrospectiva:** quem abre chamado vê quantos abriu, mês e horário favoritos, o motivo campeão, o técnico que mais resolveu os seus chamados e o tempo médio de espera. Quem resolve vê total e posição na equipe, recorde em um dia, melhor semana e melhor mês, maior sequência de dias úteis, especialidade e quem mais pediu. Todos ganham uma persona do ano e o gráfico de quadradinhos estilo GitHub.
- **Retrospectiva geral:** totais, pódio de quem mais resolveu, quem mais abriu chamados, mês e semana com mais chamados (com os responsáveis), recorde de resolvidos em um dia, horário de pico, motivo, empresa e localização do ano. Fecha com "Feliz {ano seguinte}! Que venham mais chamados".
- Durante a janela aparece o item "Retrospectiva" no menu e um convite (uma vez por pessoa por ano). Fora dela, a rota volta para o dashboard; o Super Admin pode conferir qualquer ano com `?ano=2026`.
- "Resolvido" é a última vez que o chamado foi marcado como Resolvido no ano, creditada a quem marcou. Janela, contas fora do ranking e tempo de cache ficam em `config/retrospectiva.php`. Nada é gravado no banco: os números são calculados na hora (`app/Support/CalculadoraRetrospectiva.php`) e ficam em cache.
```

Na seção "## Testes", depois do item de `LembretePrazoTest.php`:

```markdown
- `tests/Unit/JanelaRetrospectivaTest.php`, `RecordesRetrospectivaTest.php` e `CalculadoraRetrospectivaTest.php` cobrem a janela da retrospectiva (15/12 a 20/01), os recordes (melhor dia/semana/mês, sequência, persona) e os números da geral e da pessoal.
```

- [ ] **Step 2: Unit suite**

Run: `php artisan test --testsuite=Unit`
Expected: PASS.

- [ ] **Step 3: Visual check (temporary harness, real data, read-only)**

1. Gerar `<scratchpad>/retro-props.json` com o service (cache array): `geral(2026)`, `pessoal(23, 2026)` (técnico), `pessoal(27, 2026)` (quem abre) e `pessoal(9999, 2026)` (sem atividade).
2. Criar `resources/js/retro-preview.jsx`, que monta `Pages/Retrospectiva` com essas props (um seletor `?quem=` escolhe a pessoa) dentro de um `<App>` falso. Como `usePage` precisa do contexto do Inertia, o harness usa `createInertiaApp` com `page` inicial `{ component: 'Retrospectiva', props, url: '/retrospectiva', version: null }` e `resolve` apontando para a página.
3. Criar `retro-preview.html` na raiz, carregando `@vite/client` e `/resources/js/retro-preview.jsx`. Rodar `npx vite` e abrir `http://localhost:5173/retro-preview.html?quem=23&ver=pessoal`.
4. Tirar screenshots em 390×844 (celular) e 1440×900 (desktop) de cada slide (seta para a direita) e conferir: texto cabendo no card, contraste, pódio, quadradinhos e fogos no final.
5. Apagar `retro-preview.html` e `resources/js/retro-preview.jsx`, parar o Vite e confirmar com `git status` que não sobrou nenhum arquivo temporário.

- [ ] **Step 4: Commit**

```bash
git add README.md
git commit -m "docs: retrospectiva do ano no README"
```
