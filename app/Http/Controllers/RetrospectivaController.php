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
