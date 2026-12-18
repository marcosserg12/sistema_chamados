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
