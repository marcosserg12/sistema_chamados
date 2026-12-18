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
