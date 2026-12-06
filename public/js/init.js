window.gameRunners = {};
if (window.gameTicTacToe) window.gameRunners['tic-tac-toe'] = window.gameTicTacToe;
if (window.gameChess) window.gameRunners['chess'] = window.gameChess;
if (window.gamePool) window.gameRunners['pool'] = window.gamePool;

const runner = window.gameRunners[window.gameType];
if (runner && runner.init) runner.init();
